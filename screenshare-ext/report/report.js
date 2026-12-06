const notes = document.getElementById('notes');
const draft = document.getElementById('draft');
const token = document.getElementById('token');
const status = document.getElementById('status');
const generate = document.getElementById('generate');
const template = document.getElementById('template');

function mayReplaceDraft() {
  return !draft.value.trim() || window.confirm('Replace the current report draft?');
}

template.addEventListener('click', () => {
  if (!mayReplaceDraft()) return;
  draft.value = [
    '# [Bug title]', '', '## Steps to reproduce', '', '1. ', '',
    '## Observed behavior', '', notes.value.trim(), '',
    '## Expected behavior', '', '## Evidence', '',
  ].join('\n');
  status.textContent = 'Template ready to edit.';
  draft.focus();
});

generate.addEventListener('click', async () => {
  const text = notes.value.trim();
  const accessToken = token.value.trim();
  if (!text || !accessToken) {
    status.textContent = 'Enter notes and your local gateway access token.';
    (!text ? notes : token).focus();
    return;
  }
  if (!mayReplaceDraft()) return;
  const previousDraft = draft.value;

  generate.disabled = true;
  status.textContent = 'Preparing to generate a draft…';
  try {
    const granted = await chrome.permissions.request({ origins: ['http://127.0.0.1/*'] });
    if (!granted) {
      status.textContent = 'Access to the local gateway was declined.';
      return;
    }
    status.textContent = 'Generating a draft with Gemini…';
    const response = await fetch('http://127.0.0.1:8787/v1/report', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: text }),
      signal: AbortSignal.timeout(35_000),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Gemini could not generate a draft.');
    if (typeof result.markdown !== 'string' || !result.markdown.trim()) throw new Error('The gateway returned an empty draft.');
    if (draft.value !== previousDraft && !mayReplaceDraft()) {
      status.textContent = 'Kept your current draft.';
      return;
    }
    draft.value = result.markdown;
    status.textContent = 'Draft ready. Check the details before sharing.';
    draft.focus();
  } catch (error) {
    status.textContent = error instanceof TypeError
      ? 'Could not reach the local Gemini gateway. Check that it is running.'
      : error.message;
  } finally {
    generate.disabled = false;
  }
});

document.getElementById('copy').addEventListener('click', async () => {
  if (!draft.value.trim()) {
    status.textContent = 'Add or generate a report first.';
    return;
  }
  try {
    await navigator.clipboard.writeText(draft.value);
    status.textContent = 'Markdown copied.';
  } catch {
    status.textContent = 'Could not copy automatically. Select and copy the draft.';
    draft.select();
  }
});
