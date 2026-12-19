import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleReport } from '../web/src/app/api/report/handler.ts';

const origin = 'https://snapdrop.test';
const siteverify = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const validProof = { success: true, hostname: 'sdrop.org', action: 'report' };
const redis = 'https://snapdrop.upstash.io';
const env = {
  UPSTASH_REDIS_REST_URL: redis,
  UPSTASH_REDIS_REST_TOKEN: 'redis-secret',
  CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
  CLOUDFLARE_API_TOKEN: 'ai-secret',
  RESEND_API_KEY: 're_fixture',
  TURNSTILE_SECRET: 'turnstile-secret-fixture',
  REPORT_EMAIL_TO: 'maintainer@example.test',
};
const send = { action: 'send', text: 'Broken capture', email: 'reporter@example.com', turnstileToken: 'fixture-token' };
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
    assert.match((await result.json()).error, /Verification service is unavailable/);
  }
});

test('Resend delivery works without AI and keeps the key and recipient private', async () => {
  const sendEnv = { ...env, CLOUDFLARE_API_TOKEN: undefined };
  const data = { ...send, to: ['untrusted@example.test'], from: 'untrusted@example.test', reply_to: 'untrusted@example.test' };
  const fetcher = async (url, init, settings = sendEnv) => {
    if (url === redis) {
      const [command, , keyCount, key, limit, ttl] = JSON.parse(init.body);
      assert.equal(command, 'EVAL');
      assert.equal(keyCount, 1);
      assert.match(key, /^snapdrop:\{report\}:send:/);
      assert.equal(limit, 3);
      assert.equal(ttl, 60);
      return Response.json({ result: 1 });
    }
    if (url === siteverify) return Response.json(validProof);
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(init.method, 'POST');
    assert.equal(init.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(init.body), {
      from: settings.REPORT_EMAIL_FROM || 'SnapDrop <reports@sdrop.org>',
      to: [sendEnv.REPORT_EMAIL_TO],
      reply_to: [send.email],
      subject: 'SnapDrop bug report',
      text: send.text,
    });
    assert.equal(init.headers.Authorization, 'Bearer re_fixture');
    return Response.json({ id: 'accepted-email-id' });
  };
  assert.deepEqual(await (await handleReport(request(data), sendEnv, fetcher)).json(), { accepted: true });
  const marketplaceEnv = {
    RESEND_API_KEY: sendEnv.RESEND_API_KEY,
    REPORT_EMAIL_TO: sendEnv.REPORT_EMAIL_TO,
    REPORT_EMAIL_FROM: 'SnapDrop <notifications@example.test>',
    KV_REST_API_URL: redis,
    KV_REST_API_TOKEN: 'redis-secret',
    TURNSTILE_SECRET: env.TURNSTILE_SECRET,
  };
  assert.deepEqual(await (await handleReport(request(data), marketplaceEnv, (url, init) => fetcher(url, init, marketplaceEnv))).json(), { accepted: true });
});

test('delivery failures keep provider details private and never claim the report was sent', async () => {
  for (const [status, expected] of [[200, 502], [403, 502], [429, 429]]) {
    const response = await handleReport(request(send), env, async url => url === redis
      ? Response.json({ result: 1 })
      : url === siteverify ? Response.json(validProof)
      : Response.json({ success: false, message: 'inbox@example.test' }, { status }));
    assert.equal(response.status, expected);
    assert.doesNotMatch(await response.text(), /@example\.test|accepted/);
  }
});

test('report endpoint refuses AI actions without contacting providers', async () => {
  assert.equal((await handleReport(request(polish), env, () => assert.fail())).status, 400);
});

test('Turnstile enforces human verification when TURNSTILE_SECRET_KEY is configured', async () => {
  const guardedEnv = { ...env, TURNSTILE_SECRET: undefined, TURNSTILE_SECRET_KEY: 'turnstile-secret-fixture' };
  const fetcherNoCall = async () => assert.fail('Unverified request should not reach providers');

  const siteKeyOnly = { ...env, TURNSTILE_SECRET: undefined, NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'turnstile-site-key-fixture' };
  assert.equal((await handleReport(request(send), siteKeyOnly, fetcherNoCall)).status, 503);

  // Missing or empty Turnstile token -> 400 before external calls
  assert.equal((await handleReport(request({ ...send, turnstileToken: undefined }), guardedEnv, fetcherNoCall)).status, 400);
  assert.equal((await handleReport(request({ ...send, turnstileToken: '   ' }), guardedEnv, fetcherNoCall)).status, 400);

  // Rejected verification token -> 403 before Resend
  const rejected = await handleReport(
    request({ ...send, turnstileToken: 'bad-token' }),
    guardedEnv,
    async (url) => {
      if (url === redis) return Response.json({ result: 1 });
      if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        return Response.json({ success: false, 'error-codes': ['invalid-input-response'] });
      }
      return assert.fail('Rejected Turnstile token reached email provider');
    },
  );
  assert.equal(rejected.status, 403);

  // Valid Turnstile token -> verifies and sends email via Resend
  let verified = false;
  let emailed = false;
  const accepted = await handleReport(
    request({ ...send, turnstileToken: 'valid-token' }, { 'cf-connecting-ip': '203.0.113.5' }),
    guardedEnv,
    async (url, init) => {
      if (url === redis) return Response.json({ result: 1 });
      if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        const body = JSON.parse(init.body);
        assert.equal(body.secret, 'turnstile-secret-fixture');
        assert.equal(body.response, 'valid-token');
        assert.equal(body.remoteip, '203.0.113.5');
        assert.ok(body.idempotency_key);
        verified = true;
        return Response.json(validProof);
      }
      if (url === 'https://api.resend.com/emails') {
        emailed = true;
        return Response.json({ id: 'accepted-email-id' });
      }
      return assert.fail(`Unexpected URL: ${url}`);
    },
  );
  assert.equal(accepted.status, 200);
  assert.deepEqual(await accepted.json(), { accepted: true });
  assert.ok(verified && emailed);
});

test('contact requires Turnstile and sends a distinct contact email', async () => {
  const payload = { ...send, name: 'SnapDrop User', text: 'A question about local exports' };
  const protectedEnv = { ...env, NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'site-fixture', TURNSTILE_SECRET_KEY: 'secret-fixture' };
  const noProvider = async () => assert.fail('Unverified contact contacted a provider');
  assert.equal((await handleReport(request(payload), { ...env, TURNSTILE_SECRET: undefined }, noProvider, 'contact')).status, 503);
  assert.equal((await handleReport(request({ ...payload, turnstileToken: undefined }), protectedEnv, noProvider, 'contact')).status, 400);

  const calls = [];
  const result = await handleReport(request({ ...payload, turnstileToken: 'contact-token' }), protectedEnv, async (url, init) => {
    calls.push(url);
    if (url === redis) return Response.json({ result: 1 });
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      assert.equal(JSON.parse(init.body).response, 'contact-token');
      return Response.json({ ...validProof, action: 'contact' });
    }
    assert.equal(url, 'https://api.resend.com/emails');
    const message = JSON.parse(init.body);
    assert.equal(message.subject, 'SnapDrop contact message');
    assert.equal(message.reply_to[0], send.email);
    assert.equal(message.text, 'Name: SnapDrop User\n\nA question about local exports');
    return Response.json({ id: 'contact-email' });
  }, 'contact');
  assert.equal(result.status, 200);
  assert.equal(calls.length, 3);
  assert.deepEqual(await result.json(), { accepted: true });
});

test('Siteverify rejects tokens for another form or hostname, and rejects a replay before delivery', async () => {
  for (const proof of [
    { ...validProof, action: 'contact' },
    { ...validProof, hostname: 'localhost' },
    { success: false, 'error-codes': ['timeout-or-duplicate'] },
  ]) {
    let called = false;
    const response = await handleReport(request(send), env, async url => {
      if (url === redis) return Response.json({ result: 1 });
      assert.equal(url, siteverify);
      called = true;
      return Response.json(proof);
    });
    assert.equal(response.status, 403);
    assert.ok(called);
  }
});
