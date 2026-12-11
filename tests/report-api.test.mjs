import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleReport } from '../web/src/app/api/report/handler.ts';

const origin = 'https://snapdrop.test';
const redis = 'https://snapdrop.upstash.io';
const env = {
  UPSTASH_REDIS_REST_URL: redis,
  UPSTASH_REDIS_REST_TOKEN: 'redis-secret',
  CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
  CLOUDFLARE_API_TOKEN: 'ai-secret',
  FORMSPREE_FORM_ID: 'abcd1234',
};
const send = { action: 'send', text: 'Broken capture', email: 'reporter@example.com' };
const polish = { action: 'polish', text: 'it fail' };

function request(data, headers = {}) {
  return new Request(origin + '/api/report', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(data),
  });
}

test('invalid reports make no provider requests', async () => {
  const fetcher = async () => assert.fail('Invalid input reached a provider');
  assert.equal((await handleReport(request(send, { origin: 'https://other.test' }), env, fetcher)).status, 403);
  assert.equal((await handleReport(request(send, { 'content-type': 'text/plain' }), env, fetcher)).status, 415);
  assert.equal((await handleReport(request({ ...send, email: '' }), env, fetcher)).status, 400);
  assert.equal((await handleReport(request({ ...send, email: 'reporter@example.com\nBcc: other@example.com' }), env, fetcher)).status, 400);
  assert.equal((await handleReport(request({ ...send, action: 'forward' }), env, fetcher)).status, 400);
  assert.equal((await handleReport(request({ ...send, text: 'a'.repeat(33000) }), env, fetcher)).status, 413);
});

test('canonical, Vercel preview and loopback browser origins survive Next URL normalization', async () => {
  const cases = [
    ['https://sdrop.org', 'localhost:3000', {}],
    ['https://snapdrop-preview.vercel.app', 'localhost:3000', { VERCEL_URL: 'snapdrop-preview.vercel.app' }],
    ['http://127.0.0.1:3000', '127.0.0.1:3000', {}],
  ];
  for (const [origin, host, options] of cases) {
    const result = await handleReport(new Request('http://localhost:3000/api/report', {
      method: 'POST', headers: { origin, host, 'content-type': 'application/json' },
      body: JSON.stringify(send),
    }), options);
    assert.equal(result.status, 503);
    assert.match((await result.json()).error, /Report delivery is unavailable/);
  }
});

test('Formspree delivery works without AI and keeps addresses private', async () => {
  const sendEnv = { ...env, CLOUDFLARE_API_TOKEN: undefined };
  const data = { ...send, recipient: 'untrusted@example.test' };
  const fetcher = async (url, init) => {
    if (url === redis) {
      const [command, , keyCount, key, limit, ttl] = JSON.parse(init.body);
      assert.equal(command, 'EVAL');
      assert.equal(keyCount, 1);
      assert.match(key, /^snapdrop:\{report\}:send:/);
      assert.equal(limit, 3);
      assert.equal(ttl, 60);
      return Response.json({ result: 1 });
    }
    assert.equal(url, 'https://formspree.io/f/abcd1234');
    assert.deepEqual(JSON.parse(init.body), { subject: 'SnapDrop bug report', message: 'Broken capture', email: 'reporter@example.com' });
    assert.equal(init.headers.Authorization, undefined);
    return Response.json({ next: 'https://formspree.io/thanks' });
  };
  assert.deepEqual(await (await handleReport(request(data), sendEnv, fetcher)).json(), { accepted: true });
  const marketplaceEnv = {
    FORMSPREE_FORM_ID: sendEnv.FORMSPREE_FORM_ID,
    KV_REST_API_URL: redis,
    KV_REST_API_TOKEN: 'redis-secret',
  };
  assert.deepEqual(await (await handleReport(request(data), marketplaceEnv, fetcher)).json(), { accepted: true });
  const error = await handleReport(request(data), sendEnv, async url => url === redis
    ? Response.json({ result: 1 }) : Response.json({ errors: ['inbox@example.test'] }, { status: 422 }));
  assert.equal(error.status, 502);
  assert.doesNotMatch(await error.text(), /@example\.test/);
});

test('report endpoint refuses AI actions without contacting providers', async () => {
  assert.equal((await handleReport(request(polish), env, () => assert.fail())).status, 400);
});
