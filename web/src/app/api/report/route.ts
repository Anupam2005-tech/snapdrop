// Keep a per-instance budget for this anonymous endpoint, including provider errors.
let windowStart = Date.now();
let sends = 0;
let rewrites = 0;

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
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
  if (request.headers.get('origin') !== new URL(request.url).origin) return fail('Request origin rejected.', 403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return fail('JSON required.', 415);
  let data;
  try { data = await readPayload(request); }
  catch (error) { return fail('Invalid report payload.', error instanceof RangeError ? 413 : 400); }
  const text = typeof data?.text === 'string' ? data.text.trim() : '';
  if (!text || text.length > 6000 || !['send', 'polish'].includes(data?.action)) return fail('Enter a report of up to 6,000 characters.', 400);
  if (Date.now() - windowStart >= 60000) { windowStart = Date.now(); sends = rewrites = 0; }
  try {
    if (data.action === 'polish') {
      const key = process.env.GEMINI_API_KEY;
      const model = process.env.GEMINI_MODEL;
      if (!key || !model) return fail('Gemini is unavailable. You can still send your report.', 503);
      if (++rewrites > 8) return fail('Please try again in a minute.', 429);
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: 'Copyedit this bug report for grammar, style and clarity. Preserve its language, meaning, technical details and uncertainty. Never invent steps or outcomes. Return only the revised report.' }] },
          contents: [{ role: 'user', parts: [{ text }] }],
          generationConfig: { maxOutputTokens: 2400 },
        }), signal: AbortSignal.timeout(25000),
      });
      const candidate = response.ok && (await response.json()).candidates?.[0];
      const revised = candidate?.content?.parts?.filter((p: { thought?: boolean }) => !p.thought).map((p: {text?: string}) => p.text || '').join('').trim();
      if (candidate?.finishReason !== 'STOP' || !revised || revised.length > 6000) return fail('Gemini could not finish editing. Your report is saved in this form.', 502);
      return Response.json({ text: revised });
    }
    const recipient = process.env.REPORT_RECIPIENT_EMAIL;
    if (!recipient) return fail('Report delivery is temporarily unavailable.', 503);
    if (++sends > 10) return fail('Please try again in a minute.', 429);
    const response = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(recipient), {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ _subject: 'SnapDrop bug report', message: text }),
      signal: AbortSignal.timeout(15000),
    });
    const accepted = response.ok && (await response.json()).success;
    if (accepted !== true && accepted !== 'true') return fail('Delivery failed. Your report is still here.', 502);
    return Response.json({ accepted: true });
  } catch { return fail('The service could not confirm completion. Your report is still here.', 502); }
}
