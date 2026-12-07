'use client';
import { useState } from 'react';

export function ReportForm() {
  const [text, edit] = useState('');
  const [original, undo] = useState('');
  const [busy, wait] = useState(false);
  const [status, say] = useState('');

  async function submit(action: 'send' | 'polish') {
    if (busy || !text.trim()) return;
    wait(true);
    say(action === 'send' ? 'Sending…' : 'Polishing your report…');
    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, text }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error);
      }
      if (action === 'polish') {
        undo(text);
        edit(result.text);
        say('Review the edits before sending.');
      } else {
        edit('');
        undo('');
        say('Report submitted. Thank you for telling us.');
      }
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
        void submit('send');
      }}
    >
      <div className="report-tools">
        <label htmlFor="report-text">Your report</label>
        <button
          className="polish"
          type="button"
          disabled={busy || !text.trim()}
          onClick={() => submit('polish')}
          aria-label="Polish grammar and style with AI"
          title="Send text to Cloudflare Workers AI to polish grammar and style"
        >
          ✦
        </button>
      </div>
      <textarea
        id="report-text"
        required
        maxLength={6000}
        value={text}
        readOnly={busy}
        onChange={(e) => {
          edit(e.target.value);
          undo('');
          say('');
        }}
        placeholder="When I click…"
      />
      <div className="report-actions">
        <small>{text.length} / 6000</small>
        {original && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              edit(original);
              undo('');
              say('Original restored.');
            }}
          >
            Undo polish
          </button>
        )}
        <button className="button" disabled={busy || !text.trim()}>
          Send report ↗
        </button>
      </div>
      <p role="status">{status}</p>
    </form>
  );
}
