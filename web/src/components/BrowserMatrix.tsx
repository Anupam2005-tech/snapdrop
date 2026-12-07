import { SUPPORTED_BROWSERS } from '@/lib/site-config';

function BrowserTrack({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="marquee-group" aria-hidden={hidden || undefined}>
      {SUPPORTED_BROWSERS.map((browser) => (
        <article
          key={`${hidden ? 'dup-' : ''}${browser.name}`}
          className={`marquee-card tone-${browser.tone}`}
        >
          <div className="marquee-top">
            <span className="card-badge">{browser.engine}</span>
            <span className="marquee-dot" aria-hidden="true">●</span>
          </div>
          <h3>{browser.name}</h3>
          <p className="marquee-meta">
            <code>{browser.extensionsUrl}</code>
          </p>
          <p className="marquee-auth">{browser.driveAuth}</p>
        </article>
      ))}
    </div>
  );
}

export function BrowserMatrix() {
  return (
    <div className="browser-marquee" aria-label="Supported browsers marquee">
      <div className="marquee-track">
        <BrowserTrack />
        <BrowserTrack hidden />
      </div>
    </div>
  );
}
