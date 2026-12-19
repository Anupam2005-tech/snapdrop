import { AsyncLocalStorage } from 'node:async_hooks';

type SqlValue = string | number | null;

interface Statement {
  bind(...values: SqlValue[]): Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<{ meta: { changes: number } }>;
}

export interface SnapDropDatabase {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<{ meta: { changes: number } }[]>;
}

export type Session = { account: string; issued: number; tokenHash: string; legacy: boolean };
type Budget = { scope: string; bucket: string; limit: number };

const day = 86400_000;
const storage = new AsyncLocalStorage<D1Store>();

export function currentStore() { return storage.getStore(); }

export async function withStorage<T>(callback: () => Promise<T>, database?: SnapDropDatabase) {
  if (database) return storage.run(new D1Store(database), callback);
  if (process.env.SNAPDROP_STORAGE !== 'd1') return callback();
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  const context = await getCloudflareContext({ async: true });
  const binding = (context.env as unknown as { SNAPDROP_DB?: SnapDropDatabase }).SNAPDROP_DB;
  if (!binding) throw new Error('Missing SnapDrop D1 binding');
  return storage.run(new D1Store(binding), callback);
}

export class D1Store {
  private database: SnapDropDatabase;

  constructor(database: SnapDropDatabase) { this.database = database; }

  private sql(query: string, ...values: SqlValue[]) {
    return this.database.prepare(query).bind(...values);
  }

  async putToken(key: string, payload: string, ttl: number) {
    await this.sql('INSERT INTO transient_tokens VALUES (?, ?, ?)', key, payload, Date.now() + ttl * 1000).run();
  }

  async consumeToken(key: string) {
    const result = await this.sql(
      'DELETE FROM transient_tokens WHERE token = ? AND expires > ? RETURNING payload', key, Date.now(),
    ).first<{ payload: string }>();
    return result?.payload ?? null;
  }

  async session(tokenHash: string) {
    const row = await this.sql(
      'SELECT account, issued FROM sessions WHERE token_hash = ? AND (expires IS NULL OR expires > ?)',
      tokenHash, Date.now(),
    ).first<Pick<Session, 'account' | 'issued'>>();
    return row && { ...row, tokenHash, legacy: row.issued === 0 };
  }

  async createSession(account: string, accountHash: string, issued: number, tokenHash: string) {
    const now = Date.now();
    const barrier = 'NOT EXISTS (SELECT 1 FROM deletion_barriers WHERE account_hash = ? AND deleted_at >= ? AND expires > ?)';
    const [, result] = await this.database.batch([
      this.sql(`INSERT INTO accounts SELECT ?, ?, ? WHERE ${barrier}
        ON CONFLICT(id) DO UPDATE SET first_sign_in = COALESCE(accounts.first_sign_in, excluded.first_sign_in),
        last_sign_in = MAX(COALESCE(accounts.last_sign_in, 0), excluded.last_sign_in)`,
      account, now, now, accountHash, issued, now),
      this.sql(`INSERT INTO sessions (token_hash, account, issued) SELECT ?, ?, ? WHERE ${barrier}`,
        tokenHash, account, issued, accountHash, issued, now),
    ]);
    return result.meta.changes === 1;
  }

  async revoke(account: string, tokenHash: string) {
    await this.sql('DELETE FROM sessions WHERE token_hash = ? AND account = ?', tokenHash, account).run();
  }

  async credential(session: Session) {
    const row = await this.sql(
      'SELECT credential FROM sessions WHERE token_hash = ? AND account = ? AND (expires IS NULL OR expires > ?)',
      session.tokenHash, session.account, Date.now(),
    ).first<{ credential: string | null }>();
    return row?.credential;
  }

  async saveCredential(session: Session, value: string | null) {
    await this.sql('UPDATE sessions SET credential = ? WHERE token_hash = ? AND account = ? AND (expires IS NULL OR expires > ?)',
      value, session.tokenHash, session.account, Date.now()).run();
  }

  async saveFeedback(session: Session, accountHash: string, id: string, body: string) {
    const now = Date.now();
    const result = await this.sql(`INSERT INTO feedback SELECT ?, ?, ?, ? FROM sessions
      WHERE token_hash = ? AND account = ? AND (expires IS NULL OR expires > ?)`,
    accountHash, id, body, now + 90 * day, session.tokenHash, session.account, now).run();
    return result.meta.changes === 1;
  }

  async withdraw(accountHash: string, id: string) {
    await this.sql('DELETE FROM feedback WHERE account_hash = ? AND id = ?', accountHash, id).run();
  }

  async deleteAccount(session: Session, accountHash: string) {
    const now = Date.now();
    const [receipt] = await this.database.batch([
      this.sql(`INSERT INTO deletion_receipts SELECT token_hash, ? FROM sessions WHERE token_hash = ? AND account = ?
        AND (expires IS NULL OR expires > ?)`, now + 900_000, session.tokenHash, session.account, now),
      this.sql(`INSERT INTO deletion_barriers SELECT ?, ?, ? FROM sessions WHERE token_hash = ? AND account = ?
        AND (expires IS NULL OR expires > ?) ON CONFLICT(account_hash) DO UPDATE SET
        deleted_at = excluded.deleted_at, expires = excluded.expires`, accountHash, now, now + 8 * day,
      session.tokenHash, session.account, now),
      this.sql(`DELETE FROM rate_buckets WHERE bucket = ? AND scope IN ('ai-account', 'feedback')
        AND EXISTS (SELECT 1 FROM sessions WHERE token_hash = ? AND account = ? AND (expires IS NULL OR expires > ?))`,
      session.account, session.tokenHash, session.account, now),
      this.sql(`DELETE FROM feedback WHERE account_hash = ?
        AND EXISTS (SELECT 1 FROM sessions WHERE token_hash = ? AND account = ? AND (expires IS NULL OR expires > ?))`,
      accountHash, session.tokenHash, session.account, now),
      this.sql(`DELETE FROM accounts WHERE id IN (SELECT account FROM sessions WHERE token_hash = ? AND account = ?
        AND (expires IS NULL OR expires > ?))`, session.tokenHash, session.account, now),
    ]);
    return receipt.meta.changes === 1 || this.deleted(session.tokenHash);
  }

  async deleted(tokenHash: string) {
    return !!await this.sql(
      'SELECT 1 FROM deletion_receipts WHERE token_hash = ? AND expires > ?', tokenHash, Date.now(),
    ).first();
  }

  async takeBudget(deadline: number, budgets: Budget[], session?: Session) {
    // The SELECT checks both the per-account and global limits before any increment.
    const requested = budgets.map(({ scope, bucket, limit }) => [scope, bucket, deadline, limit]);
    const sql = `WITH requested(scope,bucket,deadline,cap) AS (VALUES ${budgets.map(() => '(?,?,?,?)').join(',')})
      INSERT INTO rate_buckets
      SELECT scope, bucket, deadline, 1 FROM requested
      WHERE NOT EXISTS (
        SELECT 1 FROM requested JOIN rate_buckets USING(scope,bucket,deadline) WHERE count >= cap
      ) ${session ? 'AND EXISTS (SELECT 1 FROM sessions WHERE token_hash = ? AND account = ? AND (expires IS NULL OR expires > ?))' : ''}
      ON CONFLICT(scope,bucket,deadline) DO UPDATE SET count = count + 1`;
    const sessionValues = session ? [session.tokenHash, session.account, Date.now()] : [];
    const result = await this.sql(sql, ...requested.flat(), ...sessionValues).run();
    return result.meta.changes === budgets.length;
  }

  async purgeExpired(now = Date.now()) {
    await this.database.batch([
      this.sql('DELETE FROM feedback WHERE expires <= ?', now),
      this.sql('DELETE FROM sessions WHERE expires <= ?', now),
      this.sql('DELETE FROM deletion_barriers WHERE expires <= ?', now),
      this.sql('DELETE FROM deletion_receipts WHERE expires <= ?', now),
      this.sql('DELETE FROM transient_tokens WHERE expires <= ?', now),
      this.sql('DELETE FROM rate_buckets WHERE deadline <= ?', now),
    ]);
  }
}
