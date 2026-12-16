'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface TurnstileApi {
  ready: (callback: () => void) => void;
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'light' | 'dark' | 'auto';
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export function ReportForm({ turnstileSiteKey: siteKey }: { turnstileSiteKey: string }) {
  const [text, edit] = useState('');
  const [email, setEmail] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [scriptReady, setScriptReady] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState('');
  const [busy, wait] = useState(false);
  const [status, say] = useState('');
  const [sent, setSent] = useState(false);
  const widgetContainer = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    if (!siteKey || !scriptReady) return;
    const api = window.turnstile;
    if (!api) return;
    let active = true;

    api.ready(() => {
      if (!active || !widgetContainer.current) return;
      try {
        widgetId.current = api.render(widgetContainer.current, {
          sitekey: siteKey,
          theme: 'light',
          callback: (token) => {
            if (!active) return;
            setTurnstileToken(token);
            setVerificationStatus('');
          },
          'expired-callback': () => {
            if (!active) return;
            setTurnstileToken('');
            setVerificationStatus('Verification expired. Please complete the check again.');
          },
          'error-callback': () => {
            if (!active) return;
            setTurnstileToken('');
            setVerificationStatus('Verification could not load. Refresh the page if it does not retry.');
          },
        });
      } catch {
        setVerificationStatus('Verification could not start. Please refresh the page.');
      }
    });

    return () => {
      active = false;
      if (widgetId.current !== null) {
        api.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [siteKey, scriptReady]);

  function resetWidget() {
    if (siteKey) {
      setTurnstileToken('');
      if (widgetId.current !== null && window.turnstile) {
        window.turnstile.reset(widgetId.current);
      }
    }
  }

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
      {siteKey && (
        <>
          <Script
            id="report-turnstile"
            src={TURNSTILE_SCRIPT_SRC}
            strategy="afterInteractive"
            onReady={() => {
              if (window.turnstile) setScriptReady(true);
              else setVerificationStatus('Verification could not start. Please refresh the page.');
            }}
            onError={() => setVerificationStatus('Verification could not load. Please refresh the page.')}
          />
          <div ref={widgetContainer} className="report-turnstile" />
          {verificationStatus && <p role="status">{verificationStatus}</p>}
        </>
      )}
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
