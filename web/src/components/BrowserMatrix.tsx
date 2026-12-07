import { SUPPORTED_BROWSERS } from '@/lib/site-config';
import { Reveal } from './Reveal';

export function BrowserMatrix() {
  return (
    <div className="cards-3">
      {SUPPORTED_BROWSERS.map((browser, idx) => (
        <Reveal key={browser.name} delayMs={idx * 65}>
          <article className={`brutal-card tone-${browser.tone}`} style={{ height: '100%' }}>
            <span className="card-badge">{browser.engine}</span>
            <h3>{browser.name}</h3>
            <p>
              <strong>Load at:</strong> <code>{browser.extensionsUrl}</code>
            </p>
            <p>
              <strong>Package:</strong> <code>{browser.packageFile}</code>
            </p>
            <p style={{ fontSize: '0.92rem', opacity: 0.9 }}>
              {browser.driveAuth}
            </p>
          </article>
        </Reveal>
      ))}
    </div>
  );
}

