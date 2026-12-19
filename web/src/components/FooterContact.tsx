'use client';

import { TURNSTILE_SITE_KEY } from '@/config/turnstile';
import { useState, type FormEvent } from 'react';
import { useTurnstile } from './useTurnstile';

const siteKey = TURNSTILE_SITE_KEY;

export function FooterContact() {
  const [engaged, setEngaged] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const { token, resetWidget, widget } = useTurnstile(engaged ? siteKey : '', 'contact');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (!token) {
      setNotice(siteKey ? 'Complete the verification check before sending.' : 'Verification is temporarily unavailable.');
      return;
    }
    const form = event.currentTarget;
    const values = new FormData(form);
    setSending(true);
    setNotice('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.get('name'),
          email: values.get('email'),
          text: values.get('message'),
          action: 'send',
          turnstileToken: token,
        }),
      });
      const result = await response.json();
      if (!response.ok || result.accepted !== true) {
        setNotice(result.error || 'Message delivery could not be confirmed. Your message is still here.');
        return;
      }
      form.reset();
      setNotice('Message sent. Thanks for getting in touch.');
    } catch {
      setNotice('Message delivery could not be confirmed. Your message is still here.');
    } finally {
      resetWidget();
      setSending(false);
    }
  }

  return (
    <form id="contact" className="tpf-form" aria-labelledby="contact-heading" onSubmit={submit} onFocus={() => setEngaged(true)}>
      <h2 id="contact-heading">Contact SnapDrop</h2>
      <div className="tpf-form-fields">
        <label>Name<input name="name" autoComplete="name" maxLength={120} required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      </div>
      <label>Message<textarea name="message" rows={3} maxLength={6000} required /></label>
      {widget}
      <div className="tpf-form-actions">
        <span role="status">{notice}</span>
        <button className="button" type="submit" disabled={sending}>
          {sending ? 'Sending…' : 'Send message'} <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>
  );
}
