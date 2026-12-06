import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { SITE_META, SITE_URL } from '@/lib/site-config';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata({
  title: 'Install SnapDrop in Chrome',
  description:
    'Step-by-step instructions to install SnapDrop on macOS, Windows, and Linux Chrome, load screenshare-ext unpacked, and connect Google Drive.',
  path: '/install',
  keywords: ['install Chrome extension', 'Load unpacked Chrome', 'SnapDrop setup'],
});

export default function InstallPage() {
  const repoLink = safeExternalLinkProps(SITE_META.githubRepo);

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to install SnapDrop in Google Chrome',
    description:
      'Load the SnapDrop Manifest V3 Chrome extension unpacked and connect it to Google Drive.',
    totalTime: 'PT3M',
    tool: [
      { '@type': 'HowToTool', name: 'Google Chrome' },
      { '@type': 'HowToTool', name: 'Google Account' },
    ],
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Get the extension files',
        text: 'Clone or download the SnapDrop project and locate the screenshare-ext subfolder containing manifest.json.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Enable Chrome Developer Mode',
        text: 'Open chrome://extensions in Google Chrome and toggle Developer mode ON in the top-right corner.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Load unpacked screenshare-ext folder',
        text: 'Click Load unpacked and select the screenshare-ext directory—not the outer repository root.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Open the screenshot editor',
        text: 'Pin SnapDrop, open it on a regular webpage and click Capture Screenshot. Crop or annotate the image, then download it or choose Save to Drive.',
        url: `${SITE_URL}/docs/oauth`,
      },
    ],
  };

  return (
    <>
      <JsonLd data={howToSchema} />

      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Install', href: '/install' }]} />
        <span className="eyebrow">Installation Guide</span>
        <h1 className="page-title">Load SnapDrop in Chrome.</h1>
        <p className="section-lead">
          Get running in under three minutes on macOS, Windows, or Linux. Always
          select the <code>screenshare-ext</code> folder when loading unpacked.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="prereq-heading">
        <div className="callout-box tone-lime">
          <span className="card-badge">PREREQUISITES</span>
          <h2 id="prereq-heading" style={{ marginTop: '0.4rem' }}>
            Before you start
          </h2>
          <ul className="card-list">
            <li>
              <strong>Google Chrome</strong> (official Chrome build recommended
              so <code>chrome.identity.getAuthToken()</code> works seamlessly).
            </li>
            <li>
              <strong>A Google Account</strong> signed into your Chrome profile.
            </li>
            <li>
              <strong>Google Cloud OAuth Client ID</strong> if you are running
              your own self-hosted build — see the{' '}
              <Link href="/docs/oauth">OAuth Setup Guide</Link>.
            </li>
          </ul>
        </div>
      </section>

      <section className="section-block section-divider" aria-labelledby="get-files-heading">
        <span className="eyebrow eyebrow-lilac">Step 1</span>
        <h2 id="get-files-heading">Download the extension package</h2>
        <p className="section-lead">
          Clone the project locally or extract the release archive, then confirm
          the <code>screenshare-ext/manifest.json</code> file is present:
        </p>
        <pre>
          <code>{`git clone ${SITE_META.githubRepo}.git
cd snapdrop
ls screenshare-ext/manifest.json`}</code>
        </pre>
        <p>
          Prefer a ZIP download? Grab the archive from the{' '}
          <a {...repoLink}>SnapDrop repository ↗</a> and unzip it before Step 2.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="os-steps-heading">
        <span className="eyebrow">Step 2</span>
        <h2 id="os-steps-heading" style={{ marginBottom: '1.5rem' }}>
          Load unpacked by operating system
        </h2>

        <div className="cards-3">
          <article className="brutal-card">
            <span className="card-badge">MACOS</span>
            <h3>macOS Chrome</h3>
            <ol className="install-list">
              <li>Sign into your Google account in Google Chrome.</li>
              <li>
                Open <code>chrome://extensions</code> and toggle{' '}
                <strong>Developer mode</strong> ON.
              </li>
              <li>
                Click <strong>Load unpacked</strong> and select{' '}
                <code>snapdrop/screenshare-ext</code>.
              </li>
              <li>
                Pin SnapDrop from the puzzle icon and allow Chrome notifications
                in System Settings.
              </li>
            </ol>
            <p>
              Shortcut: <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd>
            </p>
          </article>

          <article className="brutal-card tone-lilac">
            <span className="card-badge">WINDOWS</span>
            <h3>Windows Chrome</h3>
            <ol className="install-list">
              <li>Sign into your Google account in Google Chrome.</li>
              <li>
                Open <code>chrome://extensions</code> and enable{' '}
                <strong>Developer mode</strong>.
              </li>
              <li>
                Click <strong>Load unpacked</strong> and select{' '}
                <code>snapdrop\screenshare-ext</code>.
              </li>
              <li>
                Enable notifications for Google Chrome in Windows System
                Settings.
              </li>
            </ol>
            <p>
              Shortcut: <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd>
            </p>
          </article>

          <article className="brutal-card tone-lime">
            <span className="card-badge">LINUX</span>
            <h3>Linux Chrome</h3>
            <ol className="install-list">
              <li>
                Use official Google Chrome (unbranded Chromium lacks Google
                OAuth client support).
              </li>
              <li>
                Open <code>chrome://extensions</code> and enable{' '}
                <strong>Developer mode</strong>.
              </li>
              <li>
                Click <strong>Load unpacked</strong> and open{' '}
                <code>snapdrop/screenshare-ext</code>.
              </li>
              <li>
                Pin SnapDrop and adjust shortcuts at{' '}
                <code>chrome://extensions/shortcuts</code> if your WM uses{' '}
                <code>Ctrl+Shift+S</code>.
              </li>
            </ol>
            <p>
              Shortcut: <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd>
            </p>
          </article>
        </div>
      </section>

      <CtaBanner
        title="Need your own Google Drive OAuth Client ID?"
        description="If your Google account isn't listed as a Test User on the default development client, configure your own Client ID in 2 minutes."
        primaryLabel="Open OAuth Guide"
        primaryHref="/docs/oauth"
        secondaryLabel="Read FAQ"
        secondaryHref="/faq"
      />
    </>
  );
}

