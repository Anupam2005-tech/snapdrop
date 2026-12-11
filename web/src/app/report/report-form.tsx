'use client';
import { useState } from 'react';

export function ReportForm() {
  const [text, edit] = useState('');
  const [busy, wait] = useState(false);
  const [status, say] = useState('');

  async function submit() {
    if (busy || !text.trim()) return;
    wait(true);
    say('Sending…');
    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send', text }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error);
      }
      edit('');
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
        <button className="button" disabled={busy || !text.trim()}>
          Send report <span aria-hidden="true">↗</span>
        </button>
      </div>
      <p role="status">{status}</p>
    </form>
  );
}
