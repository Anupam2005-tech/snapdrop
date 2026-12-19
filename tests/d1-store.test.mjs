import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { D1Store } from '../web/src/lib/d1-store.ts';

function storeFixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../web/migrations/0001_snapdrop.sql', import.meta.url), 'utf8'));
  return {
    db,
    store: new D1Store({
      prepare(sql) {
        return {
          bind(...values) {
            const command = db.prepare(sql);
            return {
              first: async () => command.get(...values) ?? null,
              run: async () => ({ meta: command.run(...values) }),
            };
          },
        };
      },
      async batch(statements) {
        db.exec('BEGIN');
        try {
          const result = await Promise.all(statements.map(statement => statement.run()));
          db.exec('COMMIT');
          return result;
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      },
    }),
  };
}

test('D1 preserves migrated sessions and credentials and deletes the whole account atomically', async () => {
  const { db, store } = storeFixture();
  db.exec(`INSERT INTO accounts VALUES ('google-account',NULL,NULL);
    INSERT INTO sessions VALUES ('old-token','google-account',0,NULL,'encrypted-drive-token');`);
  const first = await store.session('old-token');
  assert.equal(await store.credential(first), 'encrypted-drive-token');
  const issued = Date.now() - 100;
  assert.equal(await store.createSession('google-account', 'hash', issued, 'other-device'), true);
  assert.equal(await store.saveFeedback(first, 'hash', 'note-id', 'Correction'), true);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM accounts').get().n, 1);
  assert.ok(db.prepare('SELECT first_sign_in FROM accounts').get().first_sign_in);
  assert.equal(await store.deleteAccount(first, 'hash'), true);
  assert.equal(await store.session('old-token'), null);
  assert.equal(await store.session('other-device'), null);
  assert.equal(await store.credential(first), undefined);
  assert.equal(await store.takeBudget(Date.now() + 10000, [
    { scope: 'feedback', bucket: first.account, limit: 20 },
  ], first), false);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM accounts').get().n, 0);
  assert.equal(await store.deleteAccount(first, 'hash'), true);
  assert.equal(await store.createSession('google-account', 'hash', issued, 'in-flight-login'), false);
  assert.equal(await store.createSession('google-account', 'hash', Date.now() + 1, 'fresh-login'), true);
  await store.saveCredential(first, 'late-refresh');
  assert.equal(await store.credential(first), undefined);
});

test('D1 consumes tokens once and never increments half of a quota pair', async () => {
  const { db, store } = storeFixture();
  await store.putToken('oauth:nonce', 'proof', 30);
  assert.deepEqual(await Promise.all([store.consumeToken('oauth:nonce'), store.consumeToken('oauth:nonce')]), ['proof', null]);
  const deadline = Date.now() + 10000;
  const budgets = [
    { scope: 'ai-global', bucket: '*', limit: 1 },
    { scope: 'ai-account', bucket: 'first', limit: 4 },
  ];
  assert.equal(await store.takeBudget(deadline, budgets), true);
  assert.equal(await store.takeBudget(deadline, [{ ...budgets[1], bucket: 'second' }, budgets[0]]), false);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM rate_buckets').get().n, 2);
  await store.purgeExpired(deadline + 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM rate_buckets').get().n, 0);
});
