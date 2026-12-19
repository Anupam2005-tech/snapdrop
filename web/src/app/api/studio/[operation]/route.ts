import {
  inspectFrame,
  workersAiCredentials,
  WORKERS_AI_CONSENT,
} from "../../../../lib/vision-model.ts";
import { pickerPage } from "../picker.ts";
import {
  createSession, deleteAccount, hash, openRefreshToken, redis,
  revokeSession, saveCredential, saveFeedback, sealRefreshToken, secret, sessionFor, sessionForHash,
  issueTemporaryToken, takeTemporaryToken, readCredential, clearCredential, withdrawFeedback,
} from "../accounts.ts";
import { currentStore, withStorage } from "../../../../lib/d1-store.ts";
import { OAuth2Client } from "google-auth-library";

export const runtime = "nodejs";
export const maxDuration = 30;

const env = process.env;
const site = () =>
  (env.STUDIO_OAUTH_ORIGIN || env.NEXT_PUBLIC_SITE_URL || "https://sdrop.org").replace(
    /\/$/,
    "",
  );
const reply = (data: object, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
function oauth() {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) throw Error();
  return new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    site() + "/api/studio/callback",
  );
}
const driveScope = "https://www.googleapis.com/auth/drive.file";
const validProof = (value: unknown) => typeof value === "string" && /^[\w-]{43}$/.test(value);
const registered = (url: unknown): url is string =>
  typeof url === "string" && url.startsWith("https://") &&
  Boolean(env.EXTENSION_REDIRECT_URLS?.split(",").some((entry) => entry.trim() === url));

function destination(redirect: string, values: Record<string, string>) {
  const url = new URL(redirect);
  url.hash = new URLSearchParams(values).toString();
  return Response.redirect(url);
}

async function driveAccess(session: NonNullable<Awaited<ReturnType<typeof sessionFor>>>) {
  const sealed = await readCredential(session);
  if (!sealed) return null;
  const refreshToken = openRefreshToken(sealed, session.account);
  if (!refreshToken) return null;
  const client = oauth();
  client.setCredentials({ refresh_token: refreshToken });
  try {
    const { credentials } = await client.refreshAccessToken();
    return credentials.access_token ? { token: credentials.access_token, expires: credentials.expiry_date } : null;
  } catch (error) {
    if ((error as { response?: { data?: { error?: string } } }).response?.data?.error !== "invalid_grant") throw error;
    await clearCredential(session);
    return null;
  }
}
type Context = { params: Promise<{ operation: string }> };
async function handleGet(req: Request, ctx: Context) {
  const q = new URL(req.url).searchParams;
  try {
    const { operation } = await ctx.params;
    if (operation === "login") {
      const redirect = q.get("redirect") || "",
        challenge = q.get("challenge") || "";
      if (!registered(redirect) || !validProof(challenge))
        return reply({ error: "Unregistered extension" }, 403);
      const state = secret(),
        verifier = secret();
      const client = oauth();
      const picker = q.get("purpose") === "picker";
      const combined = q.get("purpose") === "login-drive";
      const drive = combined || picker || q.get("purpose") === "drive";
      await issueTemporaryToken(
        "oauth:" + state,
        JSON.stringify({ redirect, challenge, verifier, drive, picker, combined, issued: Date.now() }),
        300,
      );
      const url = new URL(
        client.generateAuthUrl({
          scope: drive
            ? ["openid", driveScope]
            : ["openid"],
          state,
          prompt: drive && !picker ? "consent select_account" : "select_account",
          ...(drive && !picker ? { access_type: "offline" as const } : {}),
        }),
      );
      url.searchParams.set("code_challenge", hash(verifier));
      url.searchParams.set("code_challenge_method", "S256");
      return Response.redirect(url);
    }
    if (operation === "picker") {
      const ticket = q.get("ticket");
      if (!validProof(ticket)) return reply({ error: "Folder picker expired" }, 400);
      const packed = await takeTemporaryToken("picker:" + hash(ticket!));
      if (!packed) return reply({ error: "Folder picker expired" }, 400);
      const { tokenHash, redirect } = JSON.parse(packed);
      if (!registered(redirect)) return reply({}, 403);
      const session = await sessionForHash(tokenHash);
      if (!session) return reply({ error: "Sign in to choose a folder." }, 401);
      const drive = await driveAccess(session);
      if (!drive?.token) return destination(redirect, { error: "drive_required" });
      if (!(await sessionForHash(tokenHash))) return reply({}, 401);
      return pickerPage(drive.token, redirect);
    }
    if (operation !== "callback") return reply({}, 404);
    const state = q.get("state") || "";
    if (!/^[\w-]{43}$/.test(state)) return reply({}, 400);
    const saved = await takeTemporaryToken("oauth:" + state);
    if (!saved) return reply({ error: "Sign-in expired or cancelled" }, 400);
    const { redirect, challenge, verifier, drive, picker, combined, issued } = JSON.parse(saved);
    if (!registered(redirect)) return reply({}, 403);
    if (!q.get("code")) return destination(redirect, { error: q.get("error") === "access_denied" ? "access_denied" : "cancelled" });
    const client = oauth();
    const { tokens } = await client.getToken({
      code: q.get("code")!,
      codeVerifier: verifier,
    });
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token!,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const account = ticket.getPayload()?.sub;
    if (!account) throw Error();
    const granted = drive && tokens.scope?.split(/\s+/).includes(driveScope) && tokens.access_token;
    if (picker) return granted ? pickerPage(tokens.access_token!, redirect) : destination(redirect, { error: "access_denied" });
    const code = secret();
    await issueTemporaryToken(
      "exchange:" + hash(code) + ":" + challenge,
      JSON.stringify({
        account, issued: issued || 0, driveOnly: drive && !combined,
        ...(granted ? {
          driveToken: tokens.access_token,
          expires: tokens.expiry_date,
          refresh: sealRefreshToken(tokens.refresh_token ?? undefined, account),
        } : {}),
      }),
      60,
    );
    return destination(redirect, { code });
  } catch {
    return reply({ error: "Sign-in unavailable" }, 503);
  }
}
async function payload(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) throw Error();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 750000) {
      await reader.cancel();
      throw Error();
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}
async function handlePost(req: Request, ctx: Context) {
  let data;
  try {
    data = await payload(req);
  } catch {
    return reply({ error: "Invalid request" }, 400);
  }
  try {
    const { operation } = await ctx.params;
    const bearer = req.headers.get("authorization")?.match(/^Bearer ([\w-]{43})$/)?.[1] || "";
    if (operation === "exchange") {
      if (typeof data.code !== "string" || typeof data.verifier !== "string" || data.verifier.length > 128)
        return reply({}, 400);
      const packed = await takeTemporaryToken("exchange:" + hash(data.code) + ":" + hash(data.verifier));
      if (!packed) return reply({}, 401);
      const { account, issued = 0, driveOnly, driveToken, expires, refresh } = JSON.parse(packed);
      if (driveOnly ?? Boolean(driveToken && !issued)) {
        const session = await sessionFor(bearer);
        if (!session || session.account !== account) return reply({ error: "Choose the same Google account." }, 403);
        if (!driveToken) return reply({ error: "Google Drive access was declined." }, 403);
        if (refresh) await saveCredential(session, refresh);
        return reply({ account, token: driveToken, expires });
      }

      const token = await createSession(account, issued);
      if (!token) return reply({ error: "This account’s deletion is still in progress. Try again after it finishes." }, 409);
      if (refresh) await saveCredential({ account, issued, tokenHash: hash(token), legacy: false }, refresh);
      return reply({ token, account, ...(driveToken ? { drive: { account, token: driveToken, expires } } : {}) });
    }
    const session = await sessionFor(bearer, operation === "delete");
    if (!session) {
      if (operation === 'delete' && data.confirm === 'delete' && bearer) {
        if (await currentStore()?.deleted(hash(bearer))) return reply({ ok: true });
      }
      return reply({}, 401);
    }
    const { account, tokenHash } = session;
    if (operation === "session") return reply({ account });
    if (operation === "logout") {
      await revokeSession(account, tokenHash);
      return reply({ ok: true });
    }
    if (operation === "delete") {
      if (data.confirm !== "delete") return reply({ error: "Confirm account deletion." }, 400);
      const complete = await deleteAccount(session);
      return reply({ ok: complete }, complete ? 200 : 202);
    }
    if (operation === "drive-token") {
      const drive = await driveAccess(session);
      if (!drive) return reply({ error: "Connect Google Drive to continue." }, 409);
      if (!(await sessionFor(bearer))) return reply({}, 401);
      return reply({ account, ...drive });
    }
    if (operation === "picker-ticket") {
      if (!env.GOOGLE_PICKER_API_KEY || !/^\d+$/.test(env.GOOGLE_PROJECT_NUMBER || ""))
        return reply({ error: "Choose existing folder is unavailable. Enter the Drive folder manually." }, 503);
      if (!registered(data.redirect)) return reply({}, 403);
      const ticket = secret();
      await issueTemporaryToken("picker:" + hash(ticket), JSON.stringify({
        tokenHash, redirect: data.redirect,
      }), 60);
      return reply({ ticket });
    }
    if (operation === "feedback") {
      if (
        typeof data.text !== "string" ||
        !data.text.trim() ||
        data.text.length > 400
      )
        return reply({}, 400);
      const window = Math.floor(Date.now() / 86400000);
      const store = currentStore();
      const allowed = store ? await store.takeBudget((window + 1) * 86400000, [
        { scope: 'feedback', bucket: account, limit: 20 },
      ], session) : (await redis(
        "EVAL",
        "local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],86400) end return n",
        1,
        "feedback-count:" + account + ":" + window,
      )) <= 20;
      if (!allowed) return reply({ error: "Feedback limit reached" }, 429);
      const id = secret();
      if (!(await saveFeedback(session, id, data.text.trim()))) return reply({}, 401);
      return reply({ id });
    }
    if (operation === "withdraw" && typeof data.id === "string" && validProof(data.id)) {
      await withdrawFeedback(account, data.id);
      return reply({ ok: true });
    }
    if (operation !== "analyze") return reply({}, 404);
    if (data.provider !== WORKERS_AI_CONSENT)
      return reply({ error: "Update SnapDrop and enable AI Agent annotations." }, 409);
    const credentials = workersAiCredentials(env);
    const limit = Number(env.WORKERS_AI_DAILY_REQUEST_LIMIT);
    if (!credentials || !Number.isSafeInteger(limit) || limit < 1)
      return reply({ error: "AI is unavailable" }, 503);
    if (
      typeof data.image !== "string" ||
      !/^\/9j\/[A-Za-z0-9+/=]+$/.test(data.image)
    )
      return reply({}, 400);
    const day = Math.floor(Date.now() / 86400000);
    const script =
      "for i,k in ipairs(KEYS) do if tonumber(redis.call('GET',k) or '0')>=tonumber(ARGV[i]) then return 0 end end for i,k in ipairs(KEYS) do if redis.call('INCR',k)==1 then redis.call('EXPIRE',k,86400) end end return 1";
    const store = currentStore();
    const allowed = store ? await store.takeBudget((day + 1) * 86400000, [
      { scope: 'ai-global', bucket: '*', limit },
      { scope: 'ai-account', bucket: account, limit: Math.min(limit, 120) },
    ], session) : await redis(
      "EVAL", script, 2, "{vision}:day:" + day, "{vision}:" + account + ":" + day,
      limit, Math.min(limit, 120),
    );
    if (!allowed)
      return reply({ error: "AI limit reached" }, 429);
    try {
      return reply(await inspectFrame(data.image, credentials, env.VISION_REVIEWED_GUIDANCE));
    } catch (error) {
      return reply(
        { error: "AI unavailable. Continue annotating manually." },
        error instanceof Error && error.message === "AI limit reached"
          ? 429
          : 502,
      );
    }
  } catch {
    return reply({ error: "Service unavailable" }, 503);
  }
}

export async function GET(request: Request, context: Context) {
  if (process.env.SNAPDROP_MAINTENANCE === '1') {
    return Response.json({ error: 'SnapDrop is switching storage. Try again shortly.' }, {
      status: 503, headers: { 'Retry-After': '300', 'Cache-Control': 'no-store' },
    });
  }
  try { return await withStorage(() => handleGet(request, context)); }
  catch { return reply({ error: 'Service unavailable' }, 503); }
}

export async function POST(request: Request, context: Context) {
  if (process.env.SNAPDROP_MAINTENANCE === '1') {
    return Response.json({ error: 'SnapDrop is switching storage. Try again shortly.' }, {
      status: 503, headers: { 'Retry-After': '300', 'Cache-Control': 'no-store' },
    });
  }
  try { return await withStorage(() => handlePost(request, context)); }
  catch { return reply({ error: 'Service unavailable' }, 503); }
}
