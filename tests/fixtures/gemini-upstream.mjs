import assert from 'node:assert/strict';

// Installed only in the gateway test subprocess. Real provider requests are disabled.
globalThis.fetch = async (url, { headers, method, body }) => {
  assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-fixture:generateContent');
  assert.equal(headers['x-goog-api-key'], 'fixture-key');
  assert.equal(method, 'POST');
  const input = JSON.parse(body);
  assert.match(input.systemInstruction.parts[0].text, /Do not invent/);
  assert.ok(input.generationConfig.maxOutputTokens <= 4096);
  const { text } = input.contents[0].parts[0];
  if (text === 'Quota exhausted') return new Response(null, { status: 429 });
  if (text === 'Provider unavailable') throw new Error('Offline');
  if (text === 'Incomplete report') {
    return Response.json({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: 'Partial' }] } }] });
  }
  return Response.json({
    candidates: [{
      finishReason: 'STOP',
      content: { parts: [{ thought: true, text: 'Internal' }, { text: `# Report\n\n${text}` }] },
    }],
  });
};
