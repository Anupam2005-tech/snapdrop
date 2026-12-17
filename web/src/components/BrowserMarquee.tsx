import { BrowserIcon } from './BrowserIcon';

export function BrowserMarquee({ browsers }: { browsers: readonly string[] }) {
  return (
    <div className="home-browser-marquee">
      <div className="browser-marquee">
        <div className="marquee-track">
          {[0, 1].map(set => (
            <div key={set} className="marquee-set" aria-hidden={set > 0 || undefined}>
              {[0, 1].map(copy => (
                <ul key={copy} className="marquee-group" aria-label={set === 0 && copy === 0 ? 'Supported browsers' : undefined}
                  aria-hidden={copy > 0 || undefined}>
                  {browsers.map(name => (
                    <li className="marquee-card" key={name}><BrowserIcon name={name} />{name}</li>
                  ))}
                </ul>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
