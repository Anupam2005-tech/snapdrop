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
              <div className={`marquee-card tone-${browser.tone}`} key={browser.name}>
                <div className="marquee-top"><span className="marquee-dot">●</span></div>
                <p>{browser.name}</p>
                <p className="marquee-meta"><code>{browser.where}</code></p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
    <div className="table-wrap">
      <table className="brutal-table">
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
                ? <a {...safeExternalLinkProps(browser.storeUrl)}>{browser.name} listing</a>
                : 'Coming soon'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
