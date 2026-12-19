import { createHmac, randomUUID } from 'node:crypto';
import { currentStore } from '../../../lib/d1-store.ts';
import { upstashCredentials } from '../../../lib/upstash-config.ts';

interface ReportEnv extends Record<string, string | undefined> {
  RESEND_API_KEY?: string;
  REPORT_EMAIL_TO?: string;
  REPORT_EMAIL_FROM?: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Check every budget before incrementing any of them, atomically across instances.
const RATE_LIMIT_SCRIPT = `
for i, key in ipairs(KEYS) do
  if tonumber(redis.call('GET', key) or '0') >= tonumber(ARGV[2*i-1]) then
    return 0
  end
end
for i, key in ipairs(KEYS) do
  if redis.call('INCR', key) == 1 then
    redis.call('EXPIRE', key, ARGV[2*i])
  end
end
return 1
`;

function fail(error: string, status: number, retryAfter?: number) {
  return Response.json({ error }, {
    status,
    headers: retryAfter ? { 'Retry-After': String(retryAfter) } : undefined,
  });
}

async function readPayload(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  let bytes = 0;
  const decoder = new TextDecoder();
  let body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 32000) {
      await reader.cancel();
      throw new RangeError();
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode());
}

async function providerPost(fetcher: typeof fetch, url: string, body: unknown, timeout: number, token?: string) {
  return fetcher(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(timeout),
  });
}

function clientIp(request: Request): string {
  const cf = request.headers.get('cf-connecting-ip')?.trim();
  if (cf) return cf;
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;
  return request.headers.get('x-real-ip')?.trim() || 'local';
}

async function checkRateLimit(fetcher: typeof fetch, url: string, token: string, request: Request) {
  const ip = clientIp(request);
  const visitor = createHmac('sha256', token).update(`snapdrop-report:${ip}`).digest('hex');
  const now = Math.floor(Date.now() / 1000);
  const keys = [`snapdrop:{report}:send:${visitor}:${Math.floor(now / 60)}`];
  const limits = [3, 60];
  const response = await providerPost(fetcher, url, ['EVAL', RATE_LIMIT_SCRIPT, keys.length, ...keys, ...limits], 3000, token);
  if (!response.ok) throw new Error('Rate limit request failed');
  const { result, error } = await response.json();
  if (error || (result !== 0 && result !== 1)) throw new Error('Invalid rate limit response');
  return result === 1;
}

async function verifyTurnstile(
  fetcher: typeof fetch,
  secret: string,
  token: string,
  request: Request,
  action: 'report' | 'contact',
  hostnames: string[],
): Promise<'ok' | 'rejected' | 'unavailable'> {
  const remoteip = clientIp(request);
  try {
    const response = await providerPost(
      fetcher,
      TURNSTILE_VERIFY_URL,
      {
        secret,
        response: token,
        ...(remoteip !== 'local' ? { remoteip } : {}),
        idempotency_key: randomUUID(),
      },
      5000,
    );
    if (!response.ok) return 'unavailable';
    const result = await response.json().catch(() => null);
    if (!result || typeof result.success !== 'boolean') return 'unavailable';
    const codes = result['error-codes'];
    if (Array.isArray(codes) && codes.some(code =>
      code === 'invalid-input-secret' || code === 'missing-input-secret' || code === 'internal-error'
    )) return 'unavailable';
    return result.success && result.action === action && hostnames.includes(result.hostname) ? 'ok' : 'rejected';
  } catch {
    return 'unavailable';
  }
}

function acceptsOrigin(request: Request, env: ReportEnv) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const url = new URL(request.url);
  const configuredSite = (env.NEXT_PUBLIC_SITE_URL || 'https://sdrop.org').replace(/\/+$/, '');
  if (origin === url.origin || origin === configuredSite) return true;
  if ([env.VERCEL_URL, env.VERCEL_BRANCH_URL].some(host => host && origin === `https://${host}`)) return true;

  // Next can normalize the request URL to localhost even when the browser used 127.0.0.1.
  const host = request.headers.get('host');
  const loopback = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;
  return url.protocol === 'http:' && loopback.test(url.host) && host !== null
    && loopback.test(host) && origin === `http://${host}`;
}

export async function handleReport(request: Request, env: ReportEnv, fetcher = fetch, kind: 'report' | 'contact' = 'report') {
  const contact = kind === 'contact';
  const subject = contact ? 'SnapDrop contact message' : 'SnapDrop bug report';
  const draftNotice = contact ? 'Your message is still here.' : 'Your report is still here.';
  if (!acceptsOrigin(request, env)) {
    return fail('Request origin rejected.', 403);
  }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return fail('JSON required.', 415);
  }

  let data;
  try {
    data = await readPayload(request);
  } catch (error) {
    return fail('Invalid report payload.', error instanceof RangeError ? 413 : 400);
  }
  const text = typeof data?.text === 'string' ? data.text.trim() : '';
  const email = typeof data?.email === 'string' ? data.email.trim() : '';
  const action = data?.action;
  if (!text || text.length > 6000 || action !== 'send') {
    return fail(contact ? 'Enter a message of up to 6,000 characters.' : 'Enter a report of up to 6,000 characters.', 400);
  }

  if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    return fail('Enter a valid email address so we can reply.', 400);
  }

  const name = contact && typeof data?.name === 'string' ? data.name.trim() : '';
  if (name.length > 120) return fail('Enter a name of up to 120 characters.', 400);

  const turnstileSecret = env.TURNSTILE_SECRET?.trim() || env.TURNSTILE_SECRET_KEY?.trim();
  const hostnames = (env.TURNSTILE_HOSTNAMES ?? 'sdrop.org').split(',').map(host => host.trim()).filter(Boolean);
  if (!turnstileSecret || !hostnames.length) {
    return fail(`Verification service is unavailable. ${draftNotice}`, 503);
  }
  const turnstileToken = typeof data?.turnstileToken === 'string' ? data.turnstileToken.trim() : '';
  if (!turnstileToken || turnstileToken.length > 2048) {
    return fail('Complete the verification check before sending.', 400);
  }

  const accessKey = env.RESEND_API_KEY?.trim();
  const recipient = env.REPORT_EMAIL_TO?.trim();
  const sender = env.REPORT_EMAIL_FROM?.trim() || 'SnapDrop <reports@sdrop.org>';
  const credentials = upstashCredentials(env);
  const serviceUnavailable = `The ${kind} service is unavailable. ${draftNotice}`;
  if (!accessKey || !recipient) {
    return fail(`${contact ? 'Message' : 'Report'} delivery is unavailable. ${draftNotice}`, 503);
  }
  const store = currentStore();
  if (!store && !credentials) {
    return fail(serviceUnavailable, 503);
  }

  try {
    const allowed = credentials && !store
      ? await checkRateLimit(fetcher, credentials.url, credentials.token, request)
      : await store?.takeBudget((Math.floor(Date.now() / 60000) + 1) * 60000, [{
        scope: 'report', limit: 3,
        bucket: createHmac('sha256', turnstileSecret).update(clientIp(request)).digest('hex'),
      }]);
    if (!allowed) {
      return fail('Please try again in a minute.', 429, 60);
    }
  } catch {
    return fail(serviceUnavailable, 503);
  }

  const check = await verifyTurnstile(fetcher, turnstileSecret, turnstileToken, request, kind, hostnames);
  if (check === 'rejected') {
    return fail('Verification failed or expired. Please complete the check again.', 403);
  }
  if (check === 'unavailable') {
    return fail(`Verification service is unavailable. ${draftNotice}`, 503);
  }

  const unconfirmed = `${contact ? 'Message' : 'Report'} delivery could not be confirmed. ${draftNotice}`;
  try {
    const response = await providerPost(fetcher, 'https://api.resend.com/emails', {
      from: sender,
      to: [recipient],
      reply_to: [email],
      subject,
      text: name ? `Name: ${name}\n\n${text}` : text,
    }, 10000, accessKey);
    if (!response.ok) {
      console.warn('SnapDrop report delivery rejected by Resend', {
        status: response.status,
      });
      if (response.status === 429) return fail('The report inbox is busy. Try again later.', 429);
      return fail(unconfirmed, 502);
    }
    const result = await response.json().catch(() => null);
    if (typeof result?.id !== 'string' || !result.id) {
      console.warn('SnapDrop did not receive a Resend success confirmation', { status: response.status });
      return fail(unconfirmed, 502);
    }
    return Response.json({ accepted: true });
  } catch {
    console.warn('SnapDrop could not reach Resend');
    return fail(unconfirmed, 502);
  }
}
