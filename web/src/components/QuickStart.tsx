'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';

const platforms = [
  { name: 'Chromium', steps: ['Extract the Chromium ZIP.', 'Open your browser’s extensions page and enable Developer mode.', 'Choose Load unpacked and select the extracted folder.'] },
  { name: 'Firefox 140+', steps: ['Extract the Firefox ZIP.', 'Open about:debugging and choose This Firefox.', 'Choose Load Temporary Add-on and select manifest.json. Firefox removes it on restart.'] },
];

export function QuickStart({ repo, archives }: { repo: string; archives: readonly [string, string] }) {
  const [active, setActive] = useState(0);
  const [copyStatus, setCopyStatus] = useState('');
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const command = `git clone ${repo}.git
cd snapdrop
python3 scripts/package-extension.py --out /tmp/snapdrop-builds`;

  return <div className="quickstart">
    <div className="quick-tabs" role="tablist" aria-label="Browser setup">
      {platforms.map((platform, i) => <button key={platform.name} ref={button => { buttons.current[i] = button; }}
        id={`quick-tab-${i}`} type="button" role="tab" aria-controls={`quick-panel-${i}`}
        aria-selected={active === i} tabIndex={active === i ? 0 : -1} onClick={() => setActive(i)}
        onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? platforms.length - 1
            : (i + (event.key === 'ArrowLeft' ? -1 : 1) + platforms.length) % platforms.length;
          setActive(next);
          buttons.current[next]?.focus();
        }}>{platform.name}</button>)}
    </div>
    {platforms.map((platform, i) => <div key={platform.name} role="tabpanel" id={`quick-panel-${i}`}
      aria-labelledby={`quick-tab-${i}`} hidden={active !== i} tabIndex={0}>
      <p><code>{archives[i]}</code></p>
      <ol className="install-list">{platform.steps.map(step => <li key={step}>{step}</li>)}</ol>
    </div>)}
    <Link className="button-secondary" href="/install">View installation guide <span aria-hidden="true">↗</span></Link>
    <details className="faq-item">
      <summary>Build from source</summary>
      <div className="copy-code">
        <pre><code>{command}</code></pre>
        <button className="button-secondary" type="button" onClick={async () => {
          try { await navigator.clipboard.writeText(command); setCopyStatus('Copied'); }
          catch { setCopyStatus('Select the command to copy it.'); }
        }}>{copyStatus === 'Copied' ? 'Copied ✓' : 'Copy'}</button>
        <span className="sr-only" role="status">{copyStatus}</span>
      </div>
    </details>
  </div>;
}
