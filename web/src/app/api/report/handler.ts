import { createHmac } from 'node:crypto';
import { upstashCredentials } from '../../../lib/upstash-config.ts';

interface ReportEnv extends Record<string, string | undefined> {
  WEB3FORMS_ACCESS_KEY?: string;
}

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

async function checkRateLimit(fetcher: typeof fetch, url: string, token: string, request: Request) {
  const ip = request.headers.get('x-real-ip')?.trim() || 'local';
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

async function web3FormsRejection(response: Response) {
  const result = await response.json().catch(() => null);
  if (!result) return 'non-json-response';
  const message = typeof result.message === 'string' ? result.message : '';
  // Log fixed categories only. Provider messages can echo submitted data.
  if (/access[ _-]?key|api[ _-]?key/i.test(message)) return 'access-key';
  if (/domain|origin|referr?er/i.test(message)) return 'domain-or-origin';
  if (/captcha|spam/i.test(message)) return 'spam-or-captcha';
  if (/ip address|server.side|cloud provider/i.test(message)) return 'network-or-server-policy';
  if (/verif|activat/i.test(message)) return 'verification-or-activation';
  return 'unclassified';
}

export async function handleReport(request: Request, env: ReportEnv, fetcher = fetch) {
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
    return fail('Enter a report of up to 6,000 characters.', 400);
  }

  if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    return fail('Enter a valid email address so we can reply.', 400);
  }

  const accessKey = env.WEB3FORMS_ACCESS_KEY?.trim();
  const credentials = upstashCredentials(env);
  const serviceUnavailable = 'The report service is unavailable. Your report is still here.';
  if (!accessKey || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(accessKey)) {
    return fail('Report delivery is unavailable. Your report is still here.', 503);
  }
  if (!credentials) {
    return fail(serviceUnavailable, 503);
  }

  try {
    if (!await checkRateLimit(fetcher, credentials.url, credentials.token, request)) {
      return fail('Please try again in a minute.', 429, 60);
    }
  } catch {
    return fail(serviceUnavailable, 503);
  }

  const unconfirmed = 'Report delivery could not be confirmed. Your report is still here.';
  try {
    const response = await providerPost(fetcher, 'https://api.web3forms.com/submit',
      { access_key: accessKey, subject: 'SnapDrop bug report', email, message: text }, 10000);
    if (!response.ok) {
      console.warn('SnapDrop report delivery rejected by Web3Forms', {
        status: response.status,
        reason: await web3FormsRejection(response),
      });
      if (response.status === 429) return fail('The report inbox is busy. Try again later.', 429);
      return fail(unconfirmed, 502);
    }
    const result = await response.json().catch(() => null);
    if (result?.success !== true) {
      console.warn('SnapDrop did not receive a Web3Forms success confirmation', { status: response.status });
      return fail(unconfirmed, 502);
    }
    return Response.json({ accepted: true });
  } catch {
    console.warn('SnapDrop could not reach Web3Forms');
    return fail(unconfirmed, 502);
  }
}
