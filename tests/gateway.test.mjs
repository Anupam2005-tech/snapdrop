import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const token = 'test_token_snapdrop_report_00000000';
const repo = new URL('../', import.meta.url);

async function startGateway(t, limit) {
  const child = spawn(process.execPath, ['--import', './tests/fixtures/gemini-upstream.mjs', './server/gemini.mjs'], {
    cwd: fileURLToPath(repo),
    env: {
      ...process.env,
      GEMINI_API_KEY: 'fixture-key',
      GEMINI_MODEL: 'gemini-fixture',
      SNAPDROP_GATEWAY_TOKEN: token,
      SNAPDROP_GATEWAY_PORT: '0',
      SNAPDROP_REQUEST_LIMIT: String(limit),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const exit = once(child, 'exit');
  const output = createInterface({ input: child.stdout });
  t.after(async () => {
    output.close();
    child.kill();
    await exit;
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const [line] = await Promise.race([
    once(output, 'line', { signal: AbortSignal.timeout(4000) }),
    exit.then(() => { throw new Error(`Gateway failed to start: ${stderr}`); }),
  ]);
  const address = line.match(/127\.0\.0\.1:\d+$/)?.[0];
  assert.ok(address, line);
  return async (options = {}) => {
    const { notes = 'Checkout refreshed', access = token, type = 'application/json', body = JSON.stringify({ notes }), path = '/v1/report' } = options;
    const res = await fetch(`http://${address}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access}`, 'Content-Type': type },
      body,
      signal: AbortSignal.timeout(4000),
    });
    assert.equal(res.headers.get('cache-control'), 'no-store');
    return { status: res.status, payload: await res.json() };
  };
}

test('gateway authenticates, validates notes, and caps billable calls', async (t) => {
  const request = await startGateway(t, 1);
  assert.equal((await request({ path: '/missing' })).status, 404);
  assert.equal((await request({ access: token.slice(0, -1) + '1' })).status, 401);
  assert.equal((await request({ type: 'text/plain' })).status, 415);
  for (const options of [{ notes: ' ' }, { notes: [] }, { notes: 'x'.repeat(6001) }, { body: '{' }, { body: ' '.repeat(48_001) }]) {
    assert.equal((await request(options)).status, 400);
  }
  assert.deepEqual(await request({ notes: ' Checkout refreshed ' }), {
    status: 200,
    payload: { markdown: '# Report\n\nCheckout refreshed' },
  });
  const limited = await request();
  assert.equal(limited.status, 429);
  assert.match(limited.payload.error, /session request limit/);
});

test('gateway reports quota, provider, and incomplete output errors and can recover', async (t) => {
  const request = await startGateway(t, 4);
  const quota = await request({ notes: 'Quota exhausted' });
  assert.equal(quota.status, 429);
  assert.match(quota.payload.error, /Gemini quota/);
  assert.equal((await request({ notes: 'Provider unavailable' })).status, 502);
  const partial = await request({ notes: 'Incomplete report' });
  assert.equal(partial.status, 502);
  assert.equal(partial.payload.markdown, undefined);
  assert.equal((await request()).status, 200);
});
