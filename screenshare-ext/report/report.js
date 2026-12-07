const RECIPIENT_EMAIL = 'bhowmikanupam33@gmail.com';
const GATEWAY_ORIGIN = 'http://127.0.0.1:8787';

const notes = document.getElementById('notes');
const draft = document.getElementById('draft');
const subject = document.getElementById('subject');
const reporterEmail = document.getElementById('reporter-email');
const token = document.getElementById('token');
const status = document.getElementById('status');
const stepper = document.getElementById('state-stepper');
const generate = document.getElementById('generate');
const template = document.getElementById('template');
const sendBtn = document.getElementById('send-report');
const copyBtn = document.getElementById('copy');
const sendResult = document.getElementById('send-result');
const resultTitle = document.getElementById('result-title');
const resultDetail = document.getElementById('result-detail');
const resetBtn = document.getElementById('reset-report');

let currentState = 'idle';

function setUiState(nextState, message = '') {
  currentState = nextState;
  stepper.dataset.state = nextState;
  if (message) status.textContent = message;
}

function mayReplaceDraft() {
  return !draft.value.trim() || window.confirm('Replace the current report draft?');
}

function showResultCard({ tone = 'success', title, detail, showReset = true }) {
  sendResult.dataset.tone = tone;
  resultTitle.textContent = title;
  resultDetail.textContent = detail;
  resetBtn.hidden = !showReset;
  sendResult.hidden = false;
}

function hideResultCard() {
  sendResult.hidden = true;
}

draft.addEventListener('input', () => {
  if (currentState === 'sent' || currentState === 'mailto') {
    hideResultCard();
  }
  setUiState(draft.value.trim() ? 'ready' : 'idle');
});

template.addEventListener('click', () => {
  if (!mayReplaceDraft()) return;
  hideResultCard();
  draft.value = [
    '# [Bug title]',
    '',
    '## Steps to reproduce',
    '',
    '1. ',
    '',
    '## Observed behavior',
    '',
    notes.value.trim(),
    '',
    '## Expected behavior',
    '',
    '## Evidence',
    '',
  ].join('\n');
  setUiState('ready', 'Template ready to edit.');
  draft.focus();
});

generate.addEventListener('click', async () => {
  const text = notes.value.trim();
  const accessToken = token?.value.trim() || '';
  if (!text) {
    setUiState('idle', 'Enter your notes first so SnapDrop AI can draft a report.');
    notes.focus();
    return;
  }
  if (!mayReplaceDraft()) return;
  const previousDraft = draft.value;

  generate.disabled = true;
  hideResultCard();
  setUiState('drafting', 'Preparing to generate a draft…');

  try {
    const granted = await chrome.permissions.request({ origins: ['http://127.0.0.1/*'] });
    if (!granted) {
      setUiState(previousDraft.trim() ? 'ready' : 'idle', 'Access to the local gateway was declined.');
      return;
    }

    setUiState('drafting', 'Generating a draft with Gemini…');
    const headers = { 'Content-Type': 'application/json' };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    const response = await fetch(`${GATEWAY_ORIGIN}/v1/report`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ notes: text }),
      signal: AbortSignal.timeout(35_000),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Gemini could not generate a draft.');
    if (typeof result.markdown !== 'string' || !result.markdown.trim()) {
      throw new Error('The gateway returned an empty draft.');
    }
    if (draft.value !== previousDraft && !mayReplaceDraft()) {
      setUiState('ready', 'Kept your current draft.');
      return;
    }
    draft.value = result.markdown;
    setUiState('ready', 'Draft ready. Check the details before sharing.');
    draft.focus();
  } catch (error) {
    setUiState(
      previousDraft.trim() ? 'ready' : 'idle',
      error instanceof TypeError
        ? 'Could not reach the local Gemini gateway. Check that it is running.'
        : error.message,
    );
  } finally {
    generate.disabled = false;
  }
});

copyBtn.addEventListener('click', async () => {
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

sendBtn.addEventListener('click', async () => {
  const reportBody = (draft.value.trim() || notes.value.trim());
  const reportSubject = subject.value.trim() || 'SnapDrop Bug Report';
  const senderEmail = reporterEmail.value.trim();

  if (!reportBody) {
    setUiState('idle', 'Write notes or a report draft before sending.');
    notes.focus();
    return;
  }

  sendBtn.disabled = true;
  hideResultCard();
  setUiState('sending', `Sending bug report to ${RECIPIENT_EMAIL}…`);

  let delivered = false;
  try {
    const granted = await chrome.permissions
      .request({ origins: ['http://127.0.0.1/*'] })
      .catch(() => false);

    if (granted) {
      const response = await fetch(`${GATEWAY_ORIGIN}/v1/send-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: reportSubject,
          markdown: reportBody,
          notes: notes.value.trim(),
          reporterEmail: senderEmail,
        }),
        signal: AbortSignal.timeout(18_000),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.delivered) {
        delivered = true;
        setUiState('sent', `Bug report sent to ${RECIPIENT_EMAIL}.`);
        showResultCard({
          tone: 'success',
          title: `✓ Report sent to ${RECIPIENT_EMAIL}`,
          detail: 'Thank you! Your bug report was delivered successfully.',
        });
      }
    }
  } catch {
    delivered = false;
  } finally {
    sendBtn.disabled = false;
  }

  if (!delivered) {
    const bodyWithContact = senderEmail
      ? `From: ${senderEmail}\n\n${reportBody}`
      : reportBody;
    const mailtoUrl =
      `mailto:${encodeURIComponent(RECIPIENT_EMAIL)}` +
      `?subject=${encodeURIComponent(reportSubject)}` +
      `&body=${encodeURIComponent(bodyWithContact.slice(0, 1800))}`;
    window.open(mailtoUrl, '_blank', 'noopener');
    setUiState('mailto', `Opened your email app to send to ${RECIPIENT_EMAIL}.`);
    showResultCard({
      tone: 'warn',
      title: `Ready in your email app → ${RECIPIENT_EMAIL}`,
      detail: 'We opened a pre-filled email to bhowmikanupam33@gmail.com. Hit Send in your mail client (or click Copy Markdown).',
    });
  }
});

resetBtn.addEventListener('click', () => {
  notes.value = '';
  draft.value = '';
  subject.value = 'SnapDrop Bug Report';
  hideResultCard();
  setUiState('idle', 'Ready for a new bug report.');
  notes.focus();
});
