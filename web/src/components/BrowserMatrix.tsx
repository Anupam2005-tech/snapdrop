import { BrowserIcon } from './BrowserIcon';
import { SUPPORTED_BROWSERS } from '@/config/site';
import { safeExternalLinkProps } from '@/lib/security';

export function BrowserMatrix() {
  return (
    <>
    <div className="browser-marquee" aria-hidden="true">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <div className="marquee-group" key={copy}>
            {SUPPORTED_BROWSERS.map((browser) => (
              <div className="marquee-card" key={browser.name}><BrowserIcon name={browser.name} />{browser.name}</div>
            ))}
          </div>
        ))}
      </div>
    </div>
    <p className="marquee-caption">Chromium MV3 · Firefox 140+</p>
    <div className="table-wrap" role="region" aria-label="Browser installation table" tabIndex={0}>
      <table className="site-table">
        <thead>
          <tr>
            <th scope="col">Browser</th>
            <th scope="col">Extensions page</th>
            <th scope="col">Sign-in</th>
            <th scope="col">Store</th>
          </tr>
        </thead>
        <tbody>
          {SUPPORTED_BROWSERS.map((browser) => (
            <tr key={browser.name}>
              <th scope="row">{browser.name}</th>
              <td><code>{browser.where}</code></td>
              <td>Google account</td>
              <td>{browser.storeUrl
                ? <a {...safeExternalLinkProps(browser.storeUrl)} data-install-destination="store" data-install-browser={browser.installName}>Add to {browser.installName}</a>
                : <a href="/install#manual-install" data-install-destination="instructions" data-install-browser={browser.installName}>Manual installation</a>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
