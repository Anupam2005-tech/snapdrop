import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EDITING_MODEL, handleReport } from '../web/src/app/api/report/handler.ts';

const origin = 'https://snapdrop.test';
const allowed = { REPORT_LIMIT: { limit: async () => ({ success: true }) } };
function request(data, headers = {}) {
  return new Request(origin + '/api/report', {
    method: 'POST', headers: { origin, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(data),
  });
}

test('report route rejects invalid origins, types, actions and oversized bodies', async () => {
  const data = { action: 'send', text: 'Broken capture' };
  assert.equal((await handleReport(request(data, { origin: 'https://other.test' }), allowed)).status, 403);
  assert.equal((await handleReport(request(data, { 'content-type': 'text/plain' }), allowed)).status, 415);
  assert.equal((await handleReport(request({ ...data, action: 'forward' }), allowed)).status, 400);
  assert.equal((await handleReport(request({ ...data, text: 'a'.repeat(33000) }), allowed)).status, 413);
});

test('Cloudflare Email Sending receives only the configured recipient', async () => {
  const data = { action: 'send', text: 'Broken capture', recipient: 'untrusted@example.test' };
  const env = {
    ...allowed,
    REPORT_FROM_EMAIL: 'reports@example.test',
    REPORT_RECIPIENT_EMAIL: 'inbox@example.test',
    REPORT_EMAIL: { send: async message => {
      assert.deepEqual(message, { from: 'reports@example.test', to: 'inbox@example.test', subject: 'SnapDrop bug report', text: 'Broken capture' });
      return { messageId: 'provider-id' };
    } },
  };
  assert.deepEqual(await (await handleReport(request(data), env)).json(), { accepted: true });
  env.REPORT_EMAIL.send = async () => { throw new Error('inbox@example.test'); };
  const error = await handleReport(request(data), env);
  assert.equal(error.status, 502);
  assert.doesNotMatch(await error.text(), /@example\.test/);
});

test('Workers AI polish returns only the completed message text', async () => {
  const env = { ...allowed, AI: { run: async (model, input) => {
    assert.equal(model, EDITING_MODEL);
    assert.equal(input.input, 'it fail');
    return { status: 'completed', output: [
      { type: 'reasoning', content: [{ type: 'reasoning_text', text: 'private' }] },
      { type: 'message', content: [{ type: 'output_text', text: 'It fails.' }] },
    ] };
  } } };
  assert.deepEqual(await (await handleReport(request({ action: 'polish', text: 'it fail' }), env)).json(), { text: 'It fails.' });
});

test('rate limited requests make no provider calls', async () => {
  const env = {
    REPORT_LIMIT: { limit: async ({ key }) => {
      assert.equal(key, '198.51.100.5');
      return { success: false };
    } },
    AI: { run: async () => assert.fail('AI call should be blocked') },
  };
  const response = await handleReport(request({ action: 'polish', text: 'it fail' }, { 'CF-Connecting-IP': '198.51.100.5' }), env);
  assert.equal(response.status, 429);
});
