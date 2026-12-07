import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POST } from '../web/src/app/api/report/route.ts';

const origin = 'https://snapdrop.test';
function request(data, headers = {}) {
  return new Request(origin + '/api/report', {
    method: 'POST', headers: { origin, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(data),
  });
}

test('report route rejects invalid origins, types, actions and oversized bodies', async () => {
  const data = { action: 'send', text: 'Broken capture' };
  assert.equal((await POST(request(data, { origin: 'https://other.test' }))).status, 403);
  assert.equal((await POST(request(data, { 'content-type': 'text/plain' }))).status, 415);
  assert.equal((await POST(request({ ...data, action: 'forward' }))).status, 400);
  assert.equal((await POST(request({ ...data, text: 'a'.repeat(33000) }))).status, 413);
});

test('relay receives only the configured destination and its response stays private', async t => {
  process.env.REPORT_RECIPIENT_EMAIL = 'fixture@example.test';
  const data = { action: 'send', text: 'Broken capture', recipient: 'untrusted@example.test' };
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, 'https://formsubmit.co/ajax/fixture%40example.test');
    return Response.json({ success: 'true', message: process.env.REPORT_RECIPIENT_EMAIL });
  });
  assert.deepEqual(await (await POST(request(data))).json(), { accepted: true });
});

test('Gemini polish returns only the revised text', async t => {
  process.env.GEMINI_API_KEY = 'fixture';
  process.env.GEMINI_MODEL = 'fixture';
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    assert.equal(JSON.parse(options.body).contents[0].parts[0].text, 'it fail');
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'It fails.' }] } }] });
  });
  assert.deepEqual(await (await POST(request({ action: 'polish', text: 'it fail' }))).json(), { text: 'It fails.' });
});
