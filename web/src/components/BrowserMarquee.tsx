'use client';

import { useState } from 'react';
import { BrowserIcon } from './BrowserIcon';

export function BrowserMarquee({ browsers }: { browsers: readonly string[] }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="home-browser-marquee" data-paused={paused}>
      <div className="browser-marquee">
        <div className="marquee-track">
          {[false, true].map(copy => (
            <ul key={String(copy)} className="marquee-group" aria-label="Supported browsers" aria-hidden={copy || undefined}>
              {browsers.map(name => (
                <li className="marquee-card" key={name}><BrowserIcon name={name} />{name}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <button className="marquee-toggle" type="button"
        aria-label={paused ? 'Play browser marquee' : 'Pause browser marquee'}
        onClick={() => setPaused(value => !value)}>
        <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" fill="none">
          {paused
            ? <path d="m6 3 7 5-7 5z" stroke="currentColor" strokeWidth="1.5" />
            : <path d="M6 3.5v9m4-9v9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
        </svg>
      </button>
    </div>
  );
}
