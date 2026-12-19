'use client';

import { useState } from 'react';
import { useTurnstile } from '@/components/useTurnstile';

export function ReportForm({ turnstileSiteKey: siteKey }: { turnstileSiteKey: string }) {
  const [text, edit] = useState('');
  const [email, setEmail] = useState('');
  const [busy, wait] = useState(false);
  const [status, say] = useState('');
  const [sent, setSent] = useState(false);
  const { token: turnstileToken, resetWidget, widget } = useTurnstile(siteKey, 'report');

  async function submit() {
    if (busy || !text.trim() || !email.trim()) return;
    if (siteKey && !turnstileToken) {
      say('Complete the verification check before sending.');
      return;
    }
    wait(true);
    setSent(false);
    say('Sending…');
    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send',
          email: email.trim(),
          text,
          ...(siteKey ? { turnstileToken } : {}),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.accepted !== true) {
        throw new Error(result?.error || 'Report delivery could not be confirmed. Your report is still here.');
      }
      edit('');
      setEmail('');
      setSent(true);
      say('Report submitted. Thank you for telling us.');
    } catch (error) {
      say(error instanceof Error ? error.message : 'Please try again.');
    } finally {
      resetWidget();
      wait(false);
    }
  }

  const ready = Boolean(text.trim() && email.trim() && (!siteKey || turnstileToken));

  return (
    <form
      className="report-card"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className="field" htmlFor="report-email">
        <span>Your email</span>
        <input
          id="report-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          readOnly={busy}
          value={email}
          onChange={(event) => { setEmail(event.target.value); say(''); }}
          placeholder=" "
          className="report-email"
        />
      </label>
      <label className="field" htmlFor="report-text">
        <span>Your report</span>
        <textarea
          id="report-text"
          required
          maxLength={6000}
          value={text}
          readOnly={busy}
          onChange={(e) => {
            edit(e.target.value);
            say('');
          }}
          placeholder=" "
        />
      </label>
      {widget}
      <div className="report-actions">
        <small>{text.length} / 6000</small>
        <button className="button" disabled={busy || !ready}>
          Send report <span aria-hidden="true">↗</span>
        </button>
      </div>
      <p role="status" className={sent ? 'report-success' : undefined}>{sent && <span aria-hidden="true">✦ </span>}{status}</p>
    </form>
  );
}
