'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action: 'report' | 'contact';
      theme?: 'light' | 'dark' | 'auto';
      size?: 'normal' | 'compact';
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

export function useTurnstile(siteKey: string, action: 'report' | 'contact', className = "report-turnstile") {
  const [turnstileToken, setTurnstileToken] = useState('');
  const [scriptReady, setScriptReady] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState('');
  const widgetContainer = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    if (siteKey && window.turnstile) {
      setScriptReady(true);
    }
  }, [siteKey]);

  useEffect(() => {
    if (!siteKey || !scriptReady) return;
    const api = window.turnstile;
    if (!api || !widgetContainer.current) return;
    let active = true;

    try {
      widgetId.current = api.render(widgetContainer.current, {
        sitekey: siteKey,
        action,
        theme: 'light',
        size: widgetContainer.current.clientWidth < 300 ? 'compact' : 'normal',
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

    return () => {
      active = false;
      if (widgetId.current !== null) {
        api.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [siteKey, scriptReady, action]);

  function resetWidget() {
    if (siteKey) {
      setTurnstileToken('');
      if (widgetId.current !== null && window.turnstile) {
        window.turnstile.reset(widgetId.current);
      }
    }
  }

  const widget = siteKey ? (
    <>
          <Script
            id="snapdrop-turnstile"
            src={TURNSTILE_SCRIPT_SRC}
            strategy="afterInteractive"
            onReady={() => {
              if (window.turnstile) setScriptReady(true);
              else setVerificationStatus('Verification could not start. Please refresh the page.');
            }}
            onError={() => setVerificationStatus('Verification could not load. Please refresh the page.')}
          />
          <div ref={widgetContainer} className={className} />
          {verificationStatus && <p role="status">{verificationStatus}</p>}
        </>
  ) : null;

  return { token: turnstileToken, resetWidget, widget };
}
