import {
  inspectFrame,
  workersAiCredentials,
  WORKERS_AI_CONSENT,
} from "../../../../lib/vision-model.ts";
import { upstashCredentials } from "../../../../lib/upstash-config.ts";
import { pickerPage } from "../picker.ts";
import { createHash, randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";

export const runtime = "nodejs";
export const maxDuration = 30;

const env = process.env;
const hash = (s: string) => createHash("sha256").update(s).digest("base64url");
const secret = () => randomBytes(32).toString("base64url");
const site = () =>
  (env.NEXT_PUBLIC_SITE_URL || "https://snapdrop.runs-on.dev").replace(
    /\/$/,
    "",
  );
const reply = (data: object, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
async function redis(...command: (string | number)[]) {
  const credentials = upstashCredentials(env);
  if (!credentials) throw Error();
  const r = await fetch(credentials.url, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + credentials.token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(4000),
  });
  const data = await r.json();
  if (!r.ok || data.error) throw Error();
  return data.result;
}
function oauth() {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) throw Error();
  return new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    site() + "/api/studio/callback",
  );
}
type Context = { params: Promise<{ operation: string }> };
export async function GET(req: Request, ctx: Context) {
  const q = new URL(req.url).searchParams;
  try {
    const { operation } = await ctx.params;
    if (operation === "login") {
      const redirect = q.get("redirect") || "",
        challenge = q.get("challenge") || "";
      if (
        !redirect.startsWith("https://") ||
        !env.EXTENSION_REDIRECT_URLS?.split(",")
          .map((x) => x.trim())
          .includes(redirect) ||
        !/^[\w-]{43}$/.test(challenge)
      )
        return reply({ error: "Unregistered extension" }, 403);
      const state = secret(),
        verifier = secret();
      const client = oauth();
      const picker = q.get("purpose") === "picker";
      const drive = picker || q.get("purpose") === "drive";
      await redis(
        "SET",
        "oauth:" + state,
        JSON.stringify({ redirect, challenge, verifier, drive, picker }),
        "EX",
        300,
      );
      const url = new URL(
        client.generateAuthUrl({
          scope: drive
            ? ["openid", "https://www.googleapis.com/auth/drive.file"]
            : ["openid"],
          state,
          prompt: "select_account",
        }),
      );
      url.searchParams.set("code_challenge", hash(verifier));
      url.searchParams.set("code_challenge_method", "S256");
      return Response.redirect(url);
    }
    if (operation !== "callback") return reply({}, 404);
    const state = q.get("state") || "";
    if (!/^[\w-]{43}$/.test(state)) return reply({}, 400);
    const saved = await redis("GETDEL", "oauth:" + state);
    if (!saved || !q.get("code"))
      return reply({ error: "Sign-in expired or cancelled" }, 400);
    const { redirect, challenge, verifier, drive, picker } = JSON.parse(saved);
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
    if (picker && tokens.access_token)
      return pickerPage(tokens.access_token, redirect);
    const code = secret();
    await redis(
      "SET",
      "exchange:" + hash(code) + ":" + challenge,
      JSON.stringify({
        account,
        ...(drive
          ? { driveToken: tokens.access_token, expires: tokens.expiry_date }
          : {}),
      }),
      "EX",
      60,
    );
    const destination = new URL(redirect);
    destination.hash = new URLSearchParams({ code }).toString();
    return Response.redirect(destination);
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
export async function POST(req: Request, ctx: Context) {
  let data;
  try {
    data = await payload(req);
  } catch {
    return reply({ error: "Invalid request" }, 400);
  }
  try {
    const { operation } = await ctx.params;
    if (operation === "exchange") {
      if (typeof data.code !== "string" || typeof data.verifier !== "string")
        return reply({}, 400);
      const packed = await redis(
        "GETDEL",
        "exchange:" + hash(data.code) + ":" + hash(data.verifier),
      );
      if (!packed) return reply({}, 401);
      const { account, driveToken, expires } = JSON.parse(packed);
      if (driveToken) {
        const bearer = req.headers.get("authorization")?.slice(7) || "";
        if (
          !bearer ||
          (await redis("GET", "session:" + hash(bearer))) !== account
        )
          return reply({ error: "Choose the same Google account." }, 403);
        return reply({ account, token: driveToken, expires });
      }
      const token = secret();
      await redis("SET", "session:" + hash(token), account, "EX", 604800);
      return reply({ token, account });
    }
    const token = req.headers
      .get("authorization")
      ?.match(/^Bearer ([\w-]{43})$/)?.[1];
    if (!token) return reply({}, 401);
    const key = "session:" + hash(token);
    const account = await redis("GET", key);
    if (!account) return reply({}, 401);
    if (operation === "session") return reply({ account });
    if (operation === "logout") {
      await redis("DEL", key);
      return reply({ ok: true });
    }
    if (operation === "feedback") {
      if (
        typeof data.text !== "string" ||
        !data.text.trim() ||
        data.text.length > 400
      )
        return reply({}, 400);
      const window = Math.floor(Date.now() / 86400000);
      const count = await redis(
        "EVAL",
        "local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],86400) end return n",
        1,
        "feedback-count:" + account + ":" + window,
      );
      if (count > 20) return reply({ error: "Feedback limit reached" }, 429);
      const id = secret();
      await redis(
        "SET",
        "feedback:" + account + ":" + id,
        data.text.trim(),
        "EX",
        7776000,
      );
      return reply({ id });
    }
    if (operation === "withdraw" && typeof data.id === "string") {
      await redis("DEL", "feedback:" + account + ":" + data.id);
      return reply({ ok: true });
    }
    if (operation !== "analyze") return reply({}, 404);
    if (data.provider !== WORKERS_AI_CONSENT)
      return reply({ error: "Update SnapDrop and enable Cloudflare AI annotations." }, 409);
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
    if (
      !(await redis(
        "EVAL",
        script,
        2,
        "{vision}:day:" + day,
        "{vision}:" + account + ":" + day,
        limit,
        Math.min(limit, 120),
      ))
    )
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
