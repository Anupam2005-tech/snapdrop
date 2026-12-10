import assert from "node:assert/strict";
import { test } from "node:test";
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
  assert.deepEqual(commands.splice(0), ["GET"]);
  assert.equal(
    (await POST(req("analyze", capture, token), ctx("analyze"))).status,
    429,
  );
  assert.deepEqual(commands, ["GET", "EVAL"]);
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
  assert.equal(calls.mock.callCount(), 3);
});
