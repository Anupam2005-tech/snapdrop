import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Keep a per-instance budget for this anonymous endpoint, including provider errors.
let windowStart = Date.now();
let sends = 0;
let rewrites = 0;

function readRootEnv(key: string): string | undefined {
  if (process.env[key]) return process.env[key];
  try {
    const rootEnv = resolve(process.cwd(), '../.env');
    if (!existsSync(rootEnv)) return undefined;
    for (const rawLine of readFileSync(rootEnv, 'utf8').split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq > 0 && line.slice(0, eq).trim() === key) {
        return line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      }
    }
  } catch { /* ignore */ }
  return undefined;
}

function fail(error: string, status: number, extra: Record<string, unknown> = {}) {
  return Response.json({ error, ...extra }, { status });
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

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return fail('Request origin rejected.', 403);
  }
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return fail('JSON required.', 415);
  }
  let data;
  try {
    data = await readPayload(request);
  } catch (error) {
    return fail('Invalid report payload.', error instanceof RangeError ? 413 : 400);
  }
  const text = typeof data?.text === 'string' ? data.text.trim() : '';
  if (!text || text.length > 6000 || !['send', 'polish'].includes(data?.action)) {
    return fail('Enter a report of up to 6,000 characters.', 400);
  }
  if (Date.now() - windowStart >= 60000) {
    windowStart = Date.now();
    sends = rewrites = 0;
  }

  try {
    if (data.action === 'polish') {
      const key = readRootEnv('GEMINI_API_KEY');
      const model = readRootEnv('GEMINI_MODEL') || 'gemini-2.5-flash';
      if (!key || !model) {
        return fail('Gemini is unavailable. You can still send your report.', 503);
      }
      if (++rewrites > 8) return fail('Please try again in a minute.', 429);
      const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' +
          encodeURIComponent(model) +
          ':generateContent',
        {
          method: 'POST',
          headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text: 'Copyedit this bug report for grammar, style and clarity. Preserve its language, meaning, technical details and uncertainty. Never invent steps or outcomes. Return only the revised report.',
                },
              ],
            },
            contents: [{ role: 'user', parts: [{ text }] }],
            generationConfig: { maxOutputTokens: 2400 },
          }),
          signal: AbortSignal.timeout(25000),
        },
      );
      const candidate = response.ok && (await response.json()).candidates?.[0];
      const revised = candidate?.content?.parts
        ?.filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text || '')
        .join('')
        .trim();
      if (candidate?.finishReason !== 'STOP' || !revised || revised.length > 6000) {
        return fail('Gemini could not finish editing. Your report is saved in this form.', 502);
      }
      return Response.json({ text: revised });
    }

    const recipient = readRootEnv('REPORT_RECIPIENT_EMAIL') || 'bhowmikanupam33@gmail.com';
    if (++sends > 10) return fail('Please try again in a minute.', 429);

    const resendKey = readRootEnv('RESEND_API_KEY');
    if (resendKey) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'SnapDrop <onboarding@resend.dev>',
          to: [recipient],
          subject: 'SnapDrop bug report',
          text,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (resendRes.ok) {
        return Response.json({ accepted: true, recipient });
      }
    }

    const response = await fetch(
      'https://formsubmit.co/ajax/' + encodeURIComponent(recipient),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ _subject: 'SnapDrop bug report', message: text }),
        signal: AbortSignal.timeout(12000),
      },
    );
    const body = response.ok ? await response.json().catch(() => ({})) : {};
    const accepted = body?.success;
    if (accepted === true || accepted === 'true') {
      return Response.json({ accepted: true, recipient });
    }

    // Relay is down (e.g., FormSubmit 521): persist locally and provide mailto fallback
    try {
      const dir = resolve(process.cwd(), '../reports');
      mkdirSync(dir, { recursive: true });
      appendFileSync(
        resolve(dir, 'inbox.jsonl'),
        JSON.stringify({ timestamp: new Date().toISOString(), recipient, text }) + '\n',
      );
    } catch { /* ignore disk fallback errors */ }

    const mailto =
      `mailto:${encodeURIComponent(recipient)}` +
      `?subject=${encodeURIComponent('SnapDrop bug report')}` +
      `&body=${encodeURIComponent(text.slice(0, 1800))}`;
    return fail(
      `Email relay is currently unreachable (${response.status}). Saved locally — click below to send via your email app to ${recipient}.`,
      502,
      { mailto, recipient, savedLocally: true },
    );
  } catch {
    return fail('The service could not confirm completion. Your report is still here.', 502);
  }
}
