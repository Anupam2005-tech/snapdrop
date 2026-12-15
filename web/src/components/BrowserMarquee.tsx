import { BrowserIcon } from './BrowserIcon';

export function BrowserMarquee({ browsers }: { browsers: readonly string[] }) {
  return (
    <div className="home-browser-marquee">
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
    </div>
  );
}
