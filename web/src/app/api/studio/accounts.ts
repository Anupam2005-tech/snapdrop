import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { currentStore, type Session } from "../../../lib/d1-store.ts";
import { upstashCredentials } from "../../../lib/upstash-config.ts";

const deletionSeconds = 8 * 86400;
export const hash = (value: string) => createHash("sha256").update(value).digest("base64url");
export const secret = () => randomBytes(32).toString("base64url");
export const accountKey = (account: string) => "studio:{" + hash(account) + "}";
export const sessionRecord = (account: string, tokenHash: string) =>
  accountKey(account) + ":session:" + tokenHash;

export async function redis(...command: (string | number)[]) {
  const credentials = upstashCredentials(process.env);
  if (!credentials) throw Error("Redis is unavailable");
  const response = await fetch(credentials.url, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + credentials.token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(4000),
  });
  const data = await response.json();
  if (!response.ok || data.error) throw Error("Redis is unavailable");
  return data.result;
}

function encryptionKey() {
  const raw = process.env.STUDIO_DRIVE_TOKEN_KEY;
  const key = raw && Buffer.from(raw, "base64");
  return key && key.length === 32 ? key : null;
}

export function sealRefreshToken(token: string | undefined, account: string) {
  const key = encryptionKey();
  if (!key || !token) return undefined;
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(account));
  const cipherText = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), cipherText]).toString("base64url");
}

export function openRefreshToken(sealed: string, account: string) {
  const key = encryptionKey();
  if (!key) return null;
  const data = Buffer.from(sealed, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  decipher.setAAD(Buffer.from(account));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8");
}

const tombstoneKey = (account: string) => accountKey(account) + ":deleted";
const sessionIndex = (account: string) => accountKey(account) + ":active-sessions";
type Deletion = { at: number; phase: number; cursor: string };

async function deletionState(account: string): Promise<Deletion | null> {
  const raw = await redis("GET", tombstoneKey(account));
  if (typeof raw !== "string" || !raw.startsWith("{")) return null;
  return JSON.parse(raw);
}

export async function sessionFor(token: string, deleting = false): Promise<Session | null> {
  if (!/^[\w-]{43}$/.test(token)) return null;
  return sessionForHash(hash(token), deleting);
}

export async function sessionForHash(tokenHash: string, deleting = false): Promise<Session | null> {
  const store = currentStore();
  if (store) return store.session(tokenHash);
  const value = await redis("GET", "session:" + tokenHash);
  if (typeof value !== "string") return null;
  const legacy = !value.startsWith("{");
  const { account, issued } = legacy ? { account: value, issued: 0 } : JSON.parse(value);
  const deletion = await deletionState(account);
  if (!deleting && deletion && issued <= deletion.at) return null;
  return { account, issued, tokenHash, legacy };
}

export async function createSession(account: string, issued: number) {
  const store = currentStore();
  if (store) {
    const token = secret();
    return await store.createSession(account, hash(account), issued, hash(token)) ? token : null;
  }
  const deletion = await deletionState(account);
  if (deletion && (deletion.phase < 3 || issued <= deletion.at)) return null;
  const token = secret();
  const tokenHash = hash(token);
  // Index first so an interrupted write cannot create an untracked persistent session.
  await redis("SADD", sessionIndex(account), tokenHash);
  await redis("PERSIST", sessionIndex(account));
  const currentDeletion = await deletionState(account);
  if (currentDeletion && (currentDeletion.phase < 3 || issued <= currentDeletion.at)) {
    await revokeSession(account, tokenHash);
    return null;
  }
  await redis("SET", "session:" + tokenHash, JSON.stringify({ account, issued }));
  if (!(await sessionForHash(tokenHash))) {
    await revokeSession(account, tokenHash);
    return null;
  }
  return token;
}

export async function revokeSession(account: string, tokenHash: string) {
  const store = currentStore();
  if (store) return store.revoke(account, tokenHash);
  await redis("DEL", "session:" + tokenHash);
  await redis("DEL", sessionRecord(account, tokenHash));
  await redis("SREM", sessionIndex(account), tokenHash);
}

export async function saveCredential(session: Session, sealed: string) {
  const store = currentStore();
  if (store) return store.saveCredential(session, sealed);
  const script = "local marker=redis.call('GET',KEYS[1]); if marker and cjson.decode(marker).at>=tonumber(ARGV[1]) then return 0 end if tonumber(ARGV[3])==-1 then return redis.call('SET',KEYS[2],ARGV[2]) end if tonumber(ARGV[3])<=0 then return 0 end return redis.call('SET',KEYS[2],ARGV[2],'EX',ARGV[3])";
  const ttl = await redis("TTL", "session:" + session.tokenHash);
  if (ttl !== -1 && ttl <= 0) return;
  await redis("EVAL", script, 2, tombstoneKey(session.account), sessionRecord(session.account, session.tokenHash), session.issued, sealed, ttl);
  // A simultaneous logout may have removed the session after the TTL check.
  if (!(await redis("EXISTS", "session:" + session.tokenHash))) {
    await redis("DEL", sessionRecord(session.account, session.tokenHash));
  }
}

export async function saveFeedback(session: Session, id: string, text: string) {
  const store = currentStore();
  if (store) return store.saveFeedback(session, hash(session.account), id, text);
  const script = "local marker=redis.call('GET',KEYS[1]); if marker and cjson.decode(marker).at>=tonumber(ARGV[1]) then return 0 end redis.call('SET',KEYS[2],ARGV[2],'EX',7776000); return 1";
  return redis("EVAL", script, 2, tombstoneKey(session.account), accountKey(session.account) + ":feedback:" + id, session.issued, text);
}

export async function deleteAccount(session: Session) {
  const store = currentStore();
  if (store) return store.deleteAccount(session, hash(session.account));
  const lock = accountKey(session.account) + ":deleting";
  const nonce = secret();
  if (!(await redis("SET", lock, nonce, "EX", 35, "NX"))) return false;
  try {
    return await deleteAccountBatch(session, lock);
  } finally {
    await redis("EVAL", "if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end return 0", 1, lock, nonce);
  }
}

async function deleteAccountBatch(session: Session, lock: string) {
  const marker = tombstoneKey(session.account);
  let progress = await deletionState(session.account);
  if (!progress || (progress.phase === 3 && session.issued > progress.at)) {
    await redis("SET", marker, JSON.stringify({ at: Date.now(), phase: 0, cursor: "0" }));
    progress = await deletionState(session.account);
  }
  if (!progress) throw Error("Deletion unavailable");
  // Keep the cursor server-side so a retry cannot skip account records.
  const legacyAccount = session.account.replace(/[\\*?\[\]]/g, "\\$&");
  const patterns = [accountKey(session.account) + ":*", "feedback:" + legacyAccount + ":*"];
  for (let page = 0; page < 2 && progress.phase < 3; page++) {
    const [cursor, entries]: [string | number, string[]] = progress.phase === 0
      ? await redis("SSCAN", sessionIndex(session.account), progress.cursor, "COUNT", 100)
      : await redis("SCAN", progress.cursor, "MATCH", patterns[progress.phase - 1], "COUNT", 100);
    const keys: string[] = progress.phase === 0
      ? entries.filter((tokenHash: string) => tokenHash !== session.tokenHash).map((tokenHash: string) => "session:" + tokenHash)
      : entries;
    // Individual deletes also work when Redis routes the keys to different slots.
    for (let offset = 0; offset < keys.length; offset += 16) {
      await Promise.all(keys.slice(offset, offset + 16).filter((key: string) => key !== marker && key !== lock).map((key: string) => redis("DEL", key)));
    }
    progress = { at: progress.at, phase: progress.phase + (String(cursor) === "0" ? 1 : 0), cursor: String(cursor) };
    await redis("SET", marker, JSON.stringify(progress));
  }
  if (progress.phase < 3) return false;
  // A revoked lookup can confirm a retry if the first success response was lost.
  await redis("EXPIRE", "session:" + session.tokenHash, 900, "LT");
  await redis("EXPIRE", marker, deletionSeconds);
  return true;
}

export async function issueTemporaryToken(key: string, payload: string, ttl: number) {
  const store = currentStore();
  if (store) return store.putToken(key, payload, ttl);
  await redis("SET", key, payload, "EX", ttl);
}

export async function takeTemporaryToken(key: string) {
  const store = currentStore();
  return store ? store.consumeToken(key) : redis("GETDEL", key);
}

export async function readCredential(session: Session) {
  const store = currentStore();
  return store ? store.credential(session) : redis("GET", sessionRecord(session.account, session.tokenHash));
}

export async function clearCredential(session: Session) {
  const store = currentStore();
  return store ? store.saveCredential(session, null) : redis("DEL", sessionRecord(session.account, session.tokenHash));
}

export async function withdrawFeedback(account: string, id: string) {
  const store = currentStore();
  if (store) return store.withdraw(hash(account), id);
  await redis("DEL", accountKey(account) + ":feedback:" + id);
  await redis("DEL", "feedback:" + account + ":" + id);
}
