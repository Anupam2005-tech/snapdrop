import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { BrowserMatrix } from '@/components/BrowserMatrix';
import { CtaBanner } from '@/components/CtaBanner';
import { archiveName, releaseArchive, SITE_META, SUPPORTED_BROWSERS } from '@/config/site';
import { buildPageMetadata } from '@/lib/seo';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata({
  title: 'Install the browser extension',
  description:
    'Install SnapDrop for Chrome, Edge, Brave, Opera, Ulaa, or Firefox. See browser store availability and instructions for manual installation.',
  path: '/install',
});

export default function InstallPage() {
  const stores = [...new Set(SUPPORTED_BROWSERS.flatMap((browser) => browser.storeUrl ? [browser.storeUrl] : []))];
  const archives = [
    { type: 'chromium', url: process.env.CHROMIUM_RELEASE_URL },
    { type: 'firefox', url: process.env.FIREFOX_RELEASE_URL },
  ] as const;
  const downloads = archives.flatMap(({ type, url }) => {
    const listing = releaseArchive(url, type);
    return listing ? [{ label: archiveName(type), url: listing }] : [];
  });
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Install', href: '/install' }]} />
        <h1 className="page-title">Get SnapDrop.</h1>
        <p className="section-lead">
          SnapDrop has extension builds for Chrome, Edge, Brave, Opera, Ulaa,
          and Firefox 140+. Open the extension and sign in with Google to
          start capturing or recording.
        </p>
      </section>
      <section className="section-block section-divider" aria-labelledby="store-heading">
        <h2 id="store-heading">{stores.length ? 'Install from a browser store' : 'Browser stores: coming soon'}</h2>
        <p>{stores.length ? 'Find your browser’s store link in the table below.' : 'Follow the repository for listing announcements.'}</p>
        <a {...safeExternalLinkProps(SITE_META.repo)}>Watch the repository</a>
      </section>
      <section className="section-block section-divider" aria-labelledby="manual-heading">
        <h2 id="manual-heading">Early access (manual install)</h2>
        {downloads.length
          ? <ul className="card-list">{downloads.map(({ label, url }) => <li key={label}><a {...safeExternalLinkProps(url)}>{label}</a></li>)}</ul>
          : <p>Release ZIP links will appear here when available. Developers can build both packages using the instructions below.</p>}
        <div className="cards-2">
          <article className="brutal-card">
            <h3>Chrome, Edge, Brave, Opera, and Ulaa</h3>
            <ol className="install-list">
              <li>Extract <code>{archiveName('chromium')}</code>.</li>
              <li>Open your browser’s extensions page from the table below.</li>
              <li>Enable <strong>Developer mode</strong>, choose <strong>Load unpacked</strong>, and select the extracted folder.</li>
            </ol>
          </article>
          <article className="brutal-card tone-lilac">
            <h3>Firefox 140+</h3>
            <ol className="install-list">
              <li>Extract <code>{archiveName('firefox')}</code>.</li>
              <li>Open <code>about:debugging</code> and choose <strong>This Firefox</strong>.</li>
              <li>Click <strong>Load Temporary Add-on</strong> and select the extracted <code>manifest.json</code>.</li>
            </ol>
            <p>Firefox removes a temporary installation when you restart the browser.</p>
          </article>
        </div>
        <p>After installation, open the extension and follow the <Link href="/docs/oauth">Google sign-in and Drive guide</Link>.</p>
      </section>
      <section id="browsers" className="section-block section-divider" aria-labelledby="browsers-heading">
        <h2 id="browsers-heading">Supported browsers</h2>
        <BrowserMatrix />
      </section>
      <section className="section-block section-divider" aria-label="Developer installation">
        <details className="faq-item">
          <summary>For developers</summary>
          <pre><code>{`git clone ${SITE_META.repo}.git
cd snapdrop
python3 scripts/package-extension.py --out /tmp/snapdrop-builds`}</code></pre>
          <p>Use the generated ZIPs with the manual installation steps above. A local extension ID must be allowed by the SnapDrop backend before Google sign-in works.</p>
        </details>
      </section>
      <CtaBanner
        title="Set up Google sign-in and Drive"
        description="See what SnapDrop requests when you sign in, pick a folder, or save a file."
        primaryLabel="Google sign-in and Drive guide"
        primaryHref="/docs/oauth"
        secondaryLabel="Read FAQ"
        secondaryHref="/faq"
      />
    </>
  );
}
