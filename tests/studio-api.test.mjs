import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { accountKey, createSession, hash, sealRefreshToken, sessionRecord } from "../web/src/app/api/studio/accounts.ts";
const { OAuth2Client } = createRequire(new URL("../web/package.json", import.meta.url))("google-auth-library");
import { POST, GET } from "../web/src/app/api/studio/[operation]/route.ts";
const ctx = (operation) => ({ params: Promise.resolve({ operation }) });
const redis = "https://snapdrop.upstash.io";
const account = "a".repeat(32);
const token = "a".repeat(43);
const capture = { image: "/9j/aA==", provider: "cloudflare-workers-ai" };
const req = (operation, data = {}, token = "") =>
  new Request("https://snapdrop.test/api/studio/" + operation, {
    method: "POST",
    headers: { authorization: "Bearer " + token },
    body: JSON.stringify(data),
  });
test("studio rejects anonymous analysis and unregistered OAuth redirects", async () => {
  assert.equal((await POST(req("analyze"), ctx("analyze"))).status, 401);
  assert.equal(
    (
      await GET(
        new Request(
          "https://snapdrop.test/api/studio/login?redirect=https://other.test",
        ),
        ctx("login"),
      )
    ).status,
    403,
  );
});
function configure(t, overrides = {}) {
  const values = {
    UPSTASH_REDIS_REST_URL: undefined,
    UPSTASH_REDIS_REST_TOKEN: undefined,
    KV_REST_API_URL: redis,
    KV_REST_API_TOKEN: "redis-token",
    CLOUDFLARE_ACCOUNT_ID: account,
    CLOUDFLARE_API_TOKEN: "workers-token",
    WORKERS_AI_DAILY_REQUEST_LIMIT: "25",
    ...overrides,
  };
  const original = { ...process.env };
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  t.after(() => {
    for (const name of Object.keys(values)) {
      if (original[name] !== undefined) process.env[name] = original[name];
      else delete process.env[name];
    }
  });
}

test("Google sign-in uses the new production callback", async (t) => {
  const extensionRedirect = "https://snapdrop-fixture.chromiumapp.org/";
  configure(t, {
    NEXT_PUBLIC_SITE_URL: undefined,
    GOOGLE_CLIENT_ID: "fixture.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "fixture",
    EXTENSION_REDIRECT_URLS: extensionRedirect,
  });
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, redis);
    assert.equal(JSON.parse(init.body)[0], "SET");
    return Response.json({ result: "OK" });
  });
  const login = new URL("https://sdrop.org/api/studio/login");
  login.searchParams.set("redirect", extensionRedirect);
  login.searchParams.set("challenge", "a".repeat(43));
  const response = await GET(new Request(login), ctx("login"));
  assert.equal(response.status, 302);
  const destination = new URL(response.headers.get("location"));
  assert.equal(destination.origin, "https://accounts.google.com");
  assert.equal(destination.searchParams.get("redirect_uri"), "https://sdrop.org/api/studio/callback");
});

test("legacy consent and exhausted quota cannot send images to Cloudflare", async (t) => {
  configure(t);
  const commands = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, redis);
    const [command] = JSON.parse(init.body);
    commands.push(command);
    return Response.json({
      result: command === "GET" ? "user" : 0,
    });
  });
  assert.equal(
    (await POST(req("analyze", { image: capture.image }, token), ctx("analyze"))).status,
    409,
  );
  assert.deepEqual(commands.splice(0), ["GET", "GET"]);
  assert.equal(
    (await POST(req("analyze", capture, token), ctx("analyze"))).status,
    429,
  );
  assert.deepEqual(commands, ["GET", "GET", "EVAL"]);
});

test("studio sends a consented JPEG to Gemma on Workers AI and returns a normalized suggestion", async (t) => {
  configure(t);
  const calls = t.mock.method(globalThis, "fetch", async (url, init) => {
    const body = JSON.parse(init.body);
    if (url === redis) {
      assert.equal(init.headers.Authorization, "Bearer redis-token");
      if (body[0] === "GET") return Response.json({ result: "user" });
      assert.equal(body[0], "EVAL");
      assert.deepEqual(body.slice(-2), [25, 25]);
      return Response.json({ result: 1 });
    }
    assert.equal(url, `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`);
    assert.equal(init.headers.Authorization, "Bearer workers-token");
    assert.equal(body.model, "@cf/google/gemma-4-26b-a4b-it");
    assert.deepEqual(body.messages[1].content[0], {
      type: "image_url", image_url: { url: "data:image/jpeg;base64," + capture.image },
    });
    assert.equal(body.response_format.type, "json_object");
    return Response.json({ choices: [{
      finish_reason: "stop",
      message: { content: JSON.stringify({ label: " Payment failed ", evidence: "Visible error", box: [30, 20, 200, 800] }) },
    }] });
  });
  const response = await POST(req("analyze", capture, token), ctx("analyze"));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    label: "Payment failed",
    evidence: "Visible error",
    box: [30, 20, 200, 800],
  });
  assert.equal(calls.mock.callCount(), 4);
});

test("sign-in requests offline Drive authorization only when the user opts in", async (t) => {
  const redirect = "https://snapdrop-fixture.chromiumapp.org/";
  configure(t, { GOOGLE_CLIENT_ID: "test", GOOGLE_CLIENT_SECRET: "test", EXTENSION_REDIRECT_URLS: redirect });
  t.mock.method(globalThis, "fetch", async () => Response.json({ result: "OK" }));
  for (const purpose of ["login", "login-drive"]) {
    const url = new URL("https://sdrop.org/api/studio/login");
    url.search = new URLSearchParams({ redirect, challenge: "a".repeat(43), purpose });
    const response = await GET(new Request(url), ctx("login"));
    assert.equal(response.status, 302);
    const params = new URL(response.headers.get("location")).searchParams;
    if (purpose === "login-drive") {
      assert.equal(params.get("access_type"), "offline");
      assert.ok(params.get("scope").includes("https://www.googleapis.com/auth/drive.file"));
    } else {
      assert.equal(params.get("access_type"), null);
      assert.equal(params.get("scope"), "openid");
    }
  }
});

test("Drive access refresh stays authenticated and never returns the refresh credential", async (t) => {
  configure(t, {
    GOOGLE_CLIENT_ID: "fixture",
    GOOGLE_CLIENT_SECRET: "fixture",
    STUDIO_DRIVE_TOKEN_KEY: Buffer.alloc(32, 7).toString("base64"),
  });
  const tokenHash = hash(token);
  const sealed = sealRefreshToken("drive-refresh", account);
  assert.ok(sealed && !sealed.includes("drive-refresh"));
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, redis);
    const [command, key] = JSON.parse(init.body);
    assert.equal(command, "GET");
    const result = key === "session:" + tokenHash ? JSON.stringify({ account, issued: Date.now() })
      : key === sessionRecord(account, tokenHash) ? sealed : null;
    return Response.json({ result });
  });
  t.mock.method(OAuth2Client.prototype, "refreshAccessToken", async function () {
    assert.equal(this.credentials.refresh_token, "drive-refresh");
    return { credentials: { access_token: "access", expiry_date: 1234 } };
  });
  const response = await POST(req("drive-token", {}, token), ctx("drive-token"));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { account, token: "access", expires: 1234 });
});

test("account deletion removes corrections and Drive credentials and invalidates previously issued sessions", async (t) => {
  configure(t);
  const tokenHash = hash(token);
  const sessionKey = "session:" + tokenHash;
  const session = JSON.stringify({ account, issued: Date.now() - 1000 });
  const namespace = accountKey(account);
  const feedback = namespace + ":feedback:sample";
  const legacy = "feedback:" + account + ":sample";
  const drive = sessionRecord(account, tokenHash);
  const otherHash = hash("b".repeat(43));
  const otherSession = "session:" + otherHash;
  const records = new Map([[sessionKey, session], [otherSession, session], [feedback, "example"], [legacy, "example"], [drive, "encrypted"]]);
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, redis);
    const [command, key, value, pattern] = JSON.parse(init.body);
    let result;
    switch (command) {
      case "GET": result = records.get(key) ?? null; break;
      case "SET": records.set(key, value); result = "OK"; break;
      case "DEL": records.delete(key); result = 1; break;
      case "SSCAN": result = ["0", [tokenHash, otherHash]]; break;
      case "SCAN": result = ["0", [...records.keys()].filter(item => item.startsWith(pattern.slice(0, -1)))]; break;
      case "EXPIRE":
      case "EVAL": result = 1; break;
      default: assert.fail("Unexpected Redis command " + command);
    }
    return Response.json({ result });
  });
  assert.equal((await POST(req("delete", {}, token), ctx("delete"))).status, 400);
  assert.equal((await POST(req("delete", { confirm: "delete" }, token), ctx("delete"))).status, 202);
  assert.equal((await POST(req("session", {}, "b".repeat(43)), ctx("session"))).status, 401);
  assert.equal((await POST(req("delete", { confirm: "delete" }, token), ctx("delete"))).status, 200);
  assert.equal((await POST(req("session", {}, token), ctx("session"))).status, 401);
  for (const key of [feedback, legacy, drive, otherSession]) assert.equal(records.has(key), false);
});

test("new sessions and associated index entries have no fixed expiry", async (t) => {
  configure(t);
  const records = new Map();
  const requests = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const args = JSON.parse(init.body);
    const [command, key, value] = args;
    requests.push(args);
    if (command === "SET") records.set(key, value);
    return Response.json({ result: command === "GET" ? records.get(key) ?? null : 1 });
  });
  const session = await createSession(account, Date.now());
  const key = "session:" + hash(session);
  assert.ok(records.has(key));
  assert.equal(requests.find(([command, name]) => command === "SET" && name === key).length, 3);
  assert.ok(requests.some(([command, name]) => command === "PERSIST" && name === accountKey(account) + ":active-sessions"));
});
