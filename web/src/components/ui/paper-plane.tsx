'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useTurnstile } from '@/components/useTurnstile';
import './paper-plane.css';

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || '';

export function PaperPlane() {
  const [engaged, engage] = useState(false);
  const [phase, setPhase] = useState<'write' | 'sending' | 'flying' | 'sent'>('write');
  const [error, setError] = useState('');
  const { token, resetWidget, widget } = useTurnstile(engaged ? siteKey : '', 'pp-turnstile');
  const stop = useRef<(() => void) | null>(null);
  const sentHeading = useRef<HTMLHeadingElement>(null);
  const sending = phase === 'sending';
  const sent = phase === 'sent';

  useEffect(() => () => stop.current?.(), []);
  useEffect(() => {
    if (sent) sentHeading.current?.focus();
  }, [sent]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase !== 'write' || !token) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get('name') ?? '').trim();
    const email = String(values.get('email') ?? '').trim();
    const message = String(values.get('message') ?? '').trim();
    if (!message) {
      setError('Write a message before sending.');
      return;
    }
    setError('');
    setPhase('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, text: message, action: 'send', turnstileToken: token }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.accepted !== true) {
        throw new Error(result?.error || 'Delivery could not be confirmed. Your message is still here.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to send. Please try again.');
      setPhase('write');
      return;
    } finally {
      resetWidget();
    }

    engage(false);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      try {
        const { animatePaperPlane } = await import('./paper-plane-animation');
        setPhase('flying');
        stop.current = animatePaperPlane(form, { name, email, message }, () => setPhase('sent'));
        return;
      } catch {
        // Delivery is already confirmed when the animation starts.
      }
    }
    setPhase('sent');
  }

  return (
    <section id="contact" className="pp-contact" aria-labelledby="contact-title">
      <h2 id="contact-title">Contact SnapDrop</h2>
      <p>Questions, ideas, or privacy requests. For an issue, <Link href="/report">report a bug</Link>.</p>
      {sent ? (
        <div className="pp-letter pp-sent">
          <h3 tabIndex={-1} ref={sentHeading}>Message sent</h3>
          <p>Thanks for writing to SnapDrop.</p>
          <button className="pp-send" type="button" onClick={() => setPhase('write')}>Write another</button>
        </div>
      ) : (
        <form className="pp-letter" aria-labelledby="contact-title" onFocus={() => engage(true)}
          onSubmit={send} data-flying={phase === 'flying'} aria-busy={sending}>
          <div className="pp-address">
            <span>To · SnapDrop</span>
            <span className="pp-stamp" aria-hidden="true">↗</span>
          </div>
          <label>Your message
            <textarea name="message" placeholder="Dear SnapDrop…" required maxLength={6000} readOnly={sending} rows={3} />
          </label>
          <label>Your name <span>(optional)</span>
            <input name="name" autoComplete="name" maxLength={120} readOnly={sending} />
          </label>
          <label>Your email
            <input name="email" type="email" autoComplete="email" required maxLength={254} readOnly={sending} />
          </label>
          {widget}
          {!siteKey && <p className="pp-error">Contact verification is currently unavailable.</p>}
          {error && <p className="pp-error" role="alert">{error}</p>}
          <button className="pp-send" type="submit" disabled={phase !== 'write' || !token}>
            {sending ? 'Sending…' : 'Fold & send'} <span aria-hidden="true">↗</span>
          </button>
        </form>
      )}
    </section>
  );
}
