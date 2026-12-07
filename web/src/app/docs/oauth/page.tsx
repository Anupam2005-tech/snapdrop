import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { Reveal } from '@/components/Reveal';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Multi-Browser Google Drive OAuth Guide',
  description:
    'Configure Google Drive OAuth 2.0 for Google Chrome (getAuthToken) and Edge, Opera, Ulaa, Brave, and Firefox 140+ (launchWebAuthFlow with --web-client-id).',
  path: '/docs/oauth',
  keywords: [
    'Google Drive OAuth Edge Brave Opera Ulaa Firefox',
    'launchWebAuthFlow Google Drive',
    'drive.file scope',
  ],
});

export default function OAuthDocsPage() {
  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'Configure Google Drive OAuth 2.0 across Chrome, Edge, Opera, Ulaa, Brave, and Firefox',
    description:
      'Set up Google Drive API scopes and either a Chrome Extension Client ID or a Web application Client ID for launchWebAuthFlow.',
    totalTime: 'PT5M',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Enable Google Drive API & scopes',
        text: 'Enable Google Drive API in Google Cloud Console and add drive.file and drive.metadata.readonly to your OAuth consent screen.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'For Edge, Opera, Ulaa, Brave & Firefox: create a Web application client',
        text: 'Register the exact redirect URL returned by chrome.identity.getRedirectURL() (or browser.identity.getRedirectURL()) as an authorized redirect URI.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Package with --web-client-id',
        text: 'Run python3 scripts/package-extension.py --out /tmp/snapdrop-builds --web-client-id YOUR_PUBLIC_CLIENT_ID and reload the extension.',
      },
    ],
  };

  return (
    <>
      <JsonLd data={howToSchema} />

      <section className="section-block">
        <Breadcrumbs
          items={[
            { label: 'Install', href: '/install' },
            { label: 'OAuth Guide', href: '/docs/oauth' },
          ]}
        />
        <span className="eyebrow eyebrow-lilac">Documentation</span>
        <h1 className="page-title">Google Drive OAuth Setup.</h1>
        <p className="section-lead">
          Local captures, annotations, screen recordings, and voiceover exports
          work with no sign-in. To upload straight to Google Drive, follow the
          Chrome or Web OAuth path below.
        </p>
      </section>

      <section
        id="scopes"
        className="section-block section-divider"
        aria-labelledby="scopes-heading"
      >
        <Reveal>
          <div className="callout-box tone-lime">
            <span className="card-badge">LEAST-PRIVILEGE SCOPES</span>
            <h2 id="scopes-heading" style={{ marginTop: '0.4rem' }}>
              Only two Google Drive scopes required
            </h2>
            <ul className="card-list">
              <li>
                <code>https://www.googleapis.com/auth/drive.file</code> — Create
                folders and upload only the files SnapDrop produces. Cannot read
                or modify unrelated Drive files.
              </li>
              <li>
                <code>
                  https://www.googleapis.com/auth/drive.metadata.readonly
                </code>{' '}
                — Powers folder path autocomplete suggestions in the editor.
              </li>
            </ul>
          </div>
        </Reveal>
      </section>

      <section className="section-block section-divider" aria-labelledby="multi-oauth-heading">
        <Reveal>
          <span className="eyebrow">Edge · Opera · Ulaa · Brave · Firefox 140+</span>
          <h2 id="multi-oauth-heading">Drive outside Google Chrome</h2>
          <p className="section-lead">
            Non-Chrome browsers use <code>identity.launchWebAuthFlow()</code>{' '}
            with a public Google OAuth <strong>Web application</strong> client ID:
          </p>
          <ol className="install-list">
            <li>
              Load the extension in your browser, open its background console,
              and run <code>chrome.identity.getRedirectURL()</code> (or{' '}
              <code>browser.identity.getRedirectURL()</code> in Firefox).
            </li>
            <li>
              In Google Cloud Console → <strong>APIs &amp; Services</strong>,
              enable <strong>Google Drive API</strong> and add the two scopes
              above plus your Test users.
            </li>
            <li>
              Create an OAuth 2.0 <strong>Web application</strong> Client ID
              and add the exact redirect URL from Step 1 to{' '}
              <strong>Authorized redirect URIs</strong>.
            </li>
            <li>
              Rebuild with your public Client ID and reload the extension:
            </li>
          </ol>

          <pre>
            <code>{`python3 scripts/package-extension.py \\
  --out /tmp/snapdrop-builds \\
  --web-client-id YOUR_PUBLIC_CLIENT_ID.apps.googleusercontent.com`}</code>
          </pre>
        </Reveal>
      </section>

      <section className="section-block section-divider" aria-labelledby="chrome-oauth-heading">
        <Reveal>
          <span className="eyebrow eyebrow-lilac">Google Chrome</span>
          <h2 id="chrome-oauth-heading">Native Chrome Extension Client ID</h2>
          <p className="section-lead">
            On desktop Google Chrome without <code>WEB_OAUTH_CLIENT_ID</code>,
            SnapDrop uses <code>chrome.identity.getAuthToken()</code> bound to
            your Extension ID in <code>screenshare-ext/manifest.json</code>.
          </p>
          <pre>
            <code>{`"oauth2": {
  "client_id": "YOUR_CHROME_CLIENT_ID.apps.googleusercontent.com",
  "scopes": [
    "https://www.googleapis.com/auth/drive.file",
    "https://www.googleapis.com/auth/drive.metadata.readonly"
  ]
}`}</code>
          </pre>
          <div className="button-row">
            <Link href="/install" className="button">
              Back to Install Guide
            </Link>
            <Link href="/faq" className="button-secondary">
              Troubleshoot OAuth Errors
            </Link>
          </div>
        </Reveal>
      </section>

      <CtaBanner />
    </>
  );
}
