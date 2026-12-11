'use client';
import { useState } from 'react';

export function ReportForm() {
  const [text, edit] = useState('');
  const [email, setEmail] = useState('');
  const [busy, wait] = useState(false);
  const [status, say] = useState('');

  async function submit() {
    if (busy || !text.trim() || !email.trim()) return;
    wait(true);
    say('Sending…');
    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send', email: email.trim(), text }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.accepted !== true) {
        throw new Error(result?.error || 'Report delivery could not be confirmed. Your report is still here.');
      }
      edit('');
      setEmail('');
      say('Report submitted. Thank you for telling us.');
    } catch (error) {
      say(error instanceof Error ? error.message : 'Please try again.');
    } finally {
      wait(false);
    }
  }

  return (
    <form
      className="report-card"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="report-tools"><label htmlFor="report-email">Your email</label></div>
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
        placeholder="you@example.com"
        className="report-email"
      />
      <div className="report-tools">
        <label htmlFor="report-text">Your report</label>
      </div>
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
        placeholder="When I click…"
      />
      <div className="report-actions">
        <small>{text.length} / 6000</small>
        <button className="button" disabled={busy || !text.trim() || !email.trim()}>
          Send report <span aria-hidden="true">↗</span>
        </button>
      </div>
      <p role="status">{status}</p>
    </form>
  );
}
