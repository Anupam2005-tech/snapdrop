'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './SitePreferences.module.css';

type Preferences = { analytics: boolean; termsAccepted: boolean };

const storageKey = 'snapdrop-site-preferences-v1';
const PreferencesContext = createContext({ analytics: false, openSettings: () => {} });

function readPreferences(): Preferences | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    return typeof saved?.analytics === 'boolean' && typeof saved?.termsAccepted === 'boolean'
      ? saved : null;
  } catch {
    return null;
  }
}

export function SitePreferences({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences | null>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const saved = readPreferences();
    setPreferences(saved);
    setTermsAccepted(saved?.termsAccepted ?? false);

    const sync = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      const saved = readPreferences();
      setPreferences(saved);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    if (settingsOpen) heading.current?.focus();
  }, [settingsOpen]);

  function openSettings() {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setTermsAccepted(preferences?.termsAccepted ?? false);
    setSettingsOpen(true);
  }

  function closeSettings() {
    setSettingsOpen(false);
    opener.current?.focus();
    opener.current = null;
  }

  function save(analytics: boolean) {
    const next = { analytics, termsAccepted };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Keep the choice for this page session if the browser blocks storage.
    }
    setPreferences(next);
    closeSettings();
  }

  return (
    <PreferencesContext.Provider value={{ analytics: preferences?.analytics === true, openSettings }}>
      {children}
      {(settingsOpen || preferences === null) && (
        <aside className={styles.panel} aria-labelledby="site-preferences-heading">
          <h2 id="site-preferences-heading" ref={heading} tabIndex={-1}>Cookie preferences</h2>
          <p>We save your choices in this browser. Optional Google Analytics helps us understand how people use SnapDrop. You can browse and install either way. <Link href="/privacy">Privacy Policy</Link></p>
          <div className={styles.terms}>
            <input id="site-terms-agreement" type="checkbox" aria-label="I agree to the SnapDrop Terms of Service" checked={termsAccepted}
              onChange={event => setTermsAccepted(event.target.checked)} />
            <label htmlFor="site-terms-agreement">I agree to the</label>
            <Link href="/terms">Terms of Service</Link>
          </div>
          <div className={styles.actions}>
            {settingsOpen && preferences && <button type="button" className="button-secondary" onClick={closeSettings}>Cancel</button>}
            <button type="button" className="button-secondary" onClick={() => save(false)}>Reject optional cookies</button>
            <button type="button" className="button" onClick={() => save(true)}>Accept optional cookies</button>
          </div>
        </aside>
      )}
    </PreferencesContext.Provider>
  );
}

export function useSitePreferences() {
  return useContext(PreferencesContext);
}

export function CookieSettingsButton() {
  const { openSettings } = useSitePreferences();
  return <button id="cookie-settings" type="button" className={styles.settings} onClick={openSettings}>Cookie settings</button>;
}
