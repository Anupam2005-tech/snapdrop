import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { BrowserMatrix } from '@/components/BrowserMatrix';
import { JsonLd } from '@/components/JsonLd';
import { Reveal } from '@/components/Reveal';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { SITE_META, SITE_URL } from '@/lib/site-config';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata({
  title: 'Install SnapDrop Across Browsers',
  description:
    'Install SnapDrop v1.4 on Google Chrome, Microsoft Edge, Brave, Opera, Ulaa, and Firefox 140+ using scripts/package-extension.py or unpacked loading.',
  path: '/install',
  keywords: [
    'install SnapDrop Edge',
    'install SnapDrop Brave',
    'install SnapDrop Opera',
    'install SnapDrop Ulaa',
    'install SnapDrop Firefox',
  ],
});

export default function InstallPage() {
  const stores = [
    ['Chrome, Brave and Ulaa','chromewebstore.google.com',process.env.CHROME_STORE_URL],
    ['Microsoft Edge','microsoftedge.microsoft.com',process.env.EDGE_STORE_URL],
    ['Opera','addons.opera.com',process.env.OPERA_STORE_URL],
    ['Firefox','addons.mozilla.org',process.env.FIREFOX_STORE_URL],
  ];
  const repoLink = safeExternalLinkProps(SITE_META.githubRepo);

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to install SnapDrop on Chrome, Edge, Opera, Ulaa, Brave, and Firefox 140+',
    description:
      'Build the SnapDrop v1.4 Chromium and Firefox ZIP packages and load them into your browser.',
    totalTime: 'PT3M',
    tool: [
      { '@type': 'HowToTool', name: 'Chrome, Edge, Opera, Ulaa, Brave, or Firefox 140+' },
      { '@type': 'HowToTool', name: 'Python 3 (for package-extension.py)' },
    ],
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Build browser packages',
        text: 'Run python3 scripts/package-extension.py --out /tmp/snapdrop-builds to generate SnapDrop-1.4.0-chromium.zip and SnapDrop-1.4.0-firefox.zip.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Load in Chromium browsers (Chrome, Edge, Opera, Ulaa, Brave)',
        text: 'Extract SnapDrop-1.4.0-chromium.zip, open your browser extensions page, enable Developer mode, and click Load unpacked.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Load in Firefox 140+',
        text: 'Extract SnapDrop-1.4.0-firefox.zip, open about:debugging → This Firefox → Load Temporary Add-on, and pick manifest.json.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Sign in with Google',
        text: 'Open the extension and sign in with Google.',
        url: `${SITE_URL}/docs/oauth`,
      },
    ],
  };

  return (
    <>
      <JsonLd data={howToSchema} />

      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Install', href: '/install' }]} />
        <span className="eyebrow">Multi-Browser Setup</span>
        <h1 className="page-title">Get SnapDrop v1.4.</h1>
        <p className="section-lead">
          Install on Google Chrome, Microsoft Edge, Brave, Opera, Ulaa, or
          Firefox 140+. Local captures, annotations, screen recording, and
          voiceover embedding are available after Google sign-in.
        </p>
      </section>

      <section className="section-block section-divider" aria-label="Browser stores">
        <h2>Install from your browser store</h2>
        <ul>{stores.map(([label,host,url])=><li key={host}>{url?.startsWith('https://'+host+'/') ? <a {...safeExternalLinkProps(url)}>Install for {label}</a> : <>{label} · Store link pending</>}</li>)}</ul>
        <p>After installation, open SnapDrop and choose Sign in with Google.</p>
      </section>
      <details><summary>Developer installation and local testing</summary>
      <section className="section-block section-divider" aria-labelledby="package-heading">
        <Reveal>
          <span className="eyebrow eyebrow-lilac">Step 1</span>
          <h2 id="package-heading">Build the browser packages</h2>
          <p className="section-lead">
            Clone the <a {...repoLink}>SnapDrop repository ↗</a> and run the
            cross-browser packager script to generate both ZIPs:
          </p>
          <pre>
            <code>{`git clone ${SITE_META.githubRepo}.git
cd snapdrop
python3 scripts/package-extension.py --out /tmp/snapdrop-builds`}</code>
          </pre>
          <p>
            Need Google Drive uploads on Edge, Opera, Ulaa, Brave, or Firefox?
            See the{' '}
            <Link href="/docs/oauth">OAuth Setup Guide</Link>.
          </p>
        </Reveal>
      </section>

      <section id="browsers" className="section-block section-divider" aria-labelledby="matrix-heading">
        <Reveal>
          <span className="eyebrow">Step 2</span>
          <h2 id="matrix-heading" style={{ marginBottom: '1.5rem' }}>
            Supported browsers &amp; loading steps
          </h2>
        </Reveal>
        <BrowserMatrix />
      </section>

      <section className="section-block section-divider" aria-labelledby="guide-details-heading">
        <Reveal>
          <h2 id="guide-details-heading" style={{ marginBottom: '1.25rem' }}>
            Chromium vs. Firefox loading
          </h2>
          <div className="cards-2">
            <article className="brutal-card">
              <span className="card-badge">CHROMIUM · CHROME / EDGE / BRAVE / OPERA / ULAA</span>
              <h3>Load unpacked</h3>
              <ol className="install-list">
                <li>
                  Extract <code>SnapDrop-1.4.0-chromium.zip</code> (or use{' '}
                  <code>screenshare-ext/</code> directly).
                </li>
                <li>
                  Open <code>chrome://extensions</code>,{' '}
                  <code>edge://extensions</code>, <code>brave://extensions</code>,{' '}
                  <code>opera://extensions</code>, or{' '}
                  <code>ulaa://extensions</code>.
                </li>
                <li>
                  Enable <strong>Developer mode</strong>, click{' '}
                  <strong>Load unpacked</strong>, and select the extracted
                  folder.
                </li>
                <li>Pin SnapDrop to your toolbar and allow mic access when adding voiceovers.</li>
              </ol>
            </article>

            <article className="brutal-card tone-lilac">
              <span className="card-badge">GECKO · FIREFOX 140+</span>
              <h3>Temporary Add-on (or signed XPI)</h3>
              <ol className="install-list">
                <li>
                  Extract <code>SnapDrop-1.4.0-firefox.zip</code>.
                </li>
                <li>
                  Navigate to <code>about:debugging</code> and click{' '}
                  <strong>This Firefox</strong>.
                </li>
                <li>
                  Click <strong>Load Temporary Add-on…</strong> and select the
                  extracted <code>manifest.json</code>.
                </li>
                <li>
                  For permanent installation outside developer mode, sign the
                  package through Mozilla Add-ons.
                </li>
              </ol>
            </article>
          </div>
        </Reveal>
      </section>

      </details>
      <CtaBanner
        title="Setting up Google Drive on Edge, Opera, Ulaa, Brave, or Firefox?"
        description="Learn how Google sign-in and Drive permissions work."
        primaryLabel="Open OAuth Guide"
        primaryHref="/docs/oauth"
        secondaryLabel="Read FAQ"
        secondaryHref="/faq"
      />
    </>
  );
}
