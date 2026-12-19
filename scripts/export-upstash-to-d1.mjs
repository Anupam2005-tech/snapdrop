#!/usr/bin/env node
// Run with production writes paused. This exporter never writes to Redis.
import { createHash } from 'node:crypto';
import { open, unlink } from 'node:fs/promises';

const output = process.argv[2];
if (!output || process.argv.length !== 3) throw Error('Usage: node scripts/export-upstash-to-d1.mjs /secure/path/snapdrop.sql');
const endpoint = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const secret = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
if (!endpoint || !secret || new URL(endpoint).protocol !== 'https:') throw Error('Set the existing HTTPS Redis credentials in the environment.');

async function redis(args) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error('Redis rejected a migration read.');
  const { result, error } = await response.json();
  if (error) throw Error('Redis migration read failed.');
  return result;
}

async function scan(pattern) {
  const keys = new Set();
  let cursor = '0';
  do {
    const [next, batch] = await redis(['SCAN', cursor, 'MATCH', pattern, 'COUNT', 100]);
    for (const key of batch) keys.add(key);
    cursor = String(next);
  } while (cursor !== '0');
  return keys;
}

const hash = value => createHash('sha256').update(value).digest('base64url');
const literal = value => typeof value === 'number' && Number.isSafeInteger(value) ? String(value)
  : typeof value === 'string' ? "CAST(X'" + Buffer.from(value).toString('hex') + "' AS TEXT)" : 'NULL';
const now = Date.now();
const accounts = new Map();
const barriers = new Map();
const sessions = [];
const receipts = [];
const feedback = new Map();
const budgets = [];

async function read(key) {
  const value = await redis(['GET', key]);
  if (value === null) return null;
  const ttl = await redis(['PTTL', key]);
  if (!Number.isSafeInteger(ttl) || ttl < -1) return null;
  return { value, expires: ttl < 0 ? null : Date.now() + ttl };
}

for (const key of await scan('studio:*:deleted')) {
  const item = await read(key);
  if (!item) continue;
  const match = /^studio:\{([\w-]{43})\}:deleted$/.exec(key);
  if (!match) throw Error('An account deletion record has an unrecognized key.');
  const marker = JSON.parse(item.value);
  if (marker.phase !== 3) throw Error('Account deletion in progress. Finish the deletion on the source before exporting.');
  if (!Number.isSafeInteger(marker.at)) throw Error('An account deletion record is invalid.');
  barriers.set(match[1], { at: marker.at, expires: item.expires ?? now + 8 * 86400_000 });
}
for (const key of await scan('session:*')) {
  const item = await read(key);
  if (!item) continue;
  const token = key.slice('session:'.length);
  if (!/^[\w-]{43}$/.test(token) || typeof item.value !== 'string') throw Error('A session record is invalid.');
  const { account, issued } = item.value.startsWith('{') ? JSON.parse(item.value) : { account: item.value, issued: 0 };
  if (typeof account !== 'string' || !account || !Number.isSafeInteger(issued)) throw Error('A session payload is invalid.');
  const accountHash = hash(account);
  const deletion = barriers.get(accountHash);
  if (deletion && issued <= deletion.at) {
    if (item.expires !== null) receipts.push([token, Math.min(item.expires, now + 900_000)]);
    continue;
  }
  const credential = await read('studio:{' + accountHash + '}:session:' + token);
  sessions.push([token, account, issued, item.expires, credential?.value ?? null]);
  accounts.set(account, null);
}
for (const pattern of ['feedback:*', 'studio:*:feedback:*']) {
  for (const key of await scan(pattern)) {
    const item = await read(key);
    if (!item) continue;
    const current = /^studio:\{([\w-]{43})\}:feedback:([\w-]+)$/.exec(key);
    const legacy = /^feedback:([^:]+):([\w-]+)$/.exec(key);
    if (!current && !legacy) throw Error('A feedback record has an unrecognized key.');
    const id = (current ?? legacy)[2];
    const accountHash = current ? current[1] : hash(legacy[1]);
    // Legacy feedback from a deleted account must not be resurrected. The
    // source should have removed it, so abort if its age cannot be proved.
    if (barriers.has(accountHash)) {
      const earliest = item.expires === null ? 0 : item.expires - 90 * 86400_000;
      if (earliest <= barriers.get(accountHash).at) throw Error('Feedback from a deleted account remains in the source.');
    }
    feedback.set(accountHash + ':' + id, [accountHash, id, item.value, item.expires ?? now + 90 * 86400_000]);
  }
}
for (const pattern of ['{vision}:*', 'feedback-count:*']) {
  for (const key of await scan(pattern)) {
    const item = await read(key);
    if (!item) continue;
    const match = /^(\{vision\}|feedback-count):([^:]+):(\d+)$/.exec(key);
    const count = Number(item.value);
    if (!match || !Number.isSafeInteger(count) || count < 0) throw Error('An active rate counter is invalid.');
    const deadline = (Number(match[3]) + 1) * 86400_000;
    if (deadline <= now) continue;
    const global = match[1] === '{vision}' && match[2] === 'day';
    budgets.push([global ? 'ai-global' : match[1] === '{vision}' ? 'ai-account' : 'feedback', global ? '*' : match[2], deadline, count]);
  }
}

const file = await open(output, 'wx', 0o600);
try {
  const writeRows = async (table, rows) => {
    for (const row of rows) await file.write(`INSERT INTO ${table} VALUES (${row.map(literal).join(', ')});\n`);
  };
  // Fail on a second import over live data rather than overwriting newer rows.
  await writeRows('accounts', [...accounts.keys()].map(account => [account, null, null]));
  await writeRows('sessions', sessions);
  await writeRows('deletion_barriers', [...barriers].map(([key, value]) => [key, value.at, value.expires]));
  await writeRows('deletion_receipts', receipts);
  await writeRows('feedback', feedback.values());
  await writeRows('rate_buckets', budgets);
  await file.close();
} catch (error) {
  await file.close().catch(() => {});
  await unlink(output);
  throw error;
}
console.log(JSON.stringify({ accounts: accounts.size, sessions: sessions.length, feedback: feedback.size, rateBuckets: budgets.length, deletionBarriers: barriers.size, deletionReceipts: receipts.length }));
