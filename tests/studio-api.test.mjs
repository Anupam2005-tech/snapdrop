import assert from "node:assert/strict";
import { test } from "node:test";
import { POST, GET } from "../web/src/app/api/studio/[operation]/route.ts";
const ctx = (operation) => ({ params: Promise.resolve({ operation }) });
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
test("quota exhaustion cannot send images to Vertex AI", async (t) => {
  const original = { ...process.env };
  Object.assign(process.env, {
    UPSTASH_REDIS_REST_URL: "https://redis.test",
    UPSTASH_REDIS_REST_TOKEN: "fixture",
    VERTEX_FLASH_MODEL: "fixture",
    VERTEX_DAILY_REQUEST_LIMIT: "1",
    GOOGLE_CLOUD_PROJECT: "fixture",
  });
  t.after(() => {
    for (const name of [
      "UPSTASH_REDIS_REST_URL",
      "UPSTASH_REDIS_REST_TOKEN",
      "VERTEX_FLASH_MODEL",
      "VERTEX_DAILY_REQUEST_LIMIT",
      "GOOGLE_CLOUD_PROJECT",
    ]) {
      if (original[name]) process.env[name] = original[name];
      else delete process.env[name];
    }
  });
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://redis.test");
    return Response.json({
      result: JSON.parse(init.body)[0] === "GET" ? "user" : 0,
    });
  });
  assert.equal(
    (
      await POST(
        req("analyze", { image: "/9j/aA==" }, "a".repeat(43)),
        ctx("analyze"),
      )
    ).status,
    429,
  );
});
