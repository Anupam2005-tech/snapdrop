import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Google Drive OAuth Setup Guide',
  description:
    'Configure your Google Cloud Console OAuth 2.0 Chrome Extension Client ID, enable the Google Drive API, and verify minimal drive.file scopes for SnapDrop.',
  path: '/docs/oauth',
  keywords: ['Google Drive OAuth Chrome extension', 'drive.file scope', 'chrome.identity.getAuthToken'],
});

export default function OAuthDocsPage() {
  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'Configure Google Drive OAuth 2.0 for SnapDrop',
    description:
      'Create a Chrome Extension OAuth Client ID in Google Cloud Console and bind it to your SnapDrop Extension ID.',
    totalTime: 'PT5M',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Copy your SnapDrop Extension ID',
        text: 'Load screenshare-ext unpacked in chrome://extensions and copy its 32-character Extension ID.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Enable Google Drive API',
        text: 'Open Google Cloud Console → APIs & Services → Library and enable the Google Drive API.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Configure OAuth Consent Screen & Scopes',
        text: 'Add drive.file and drive.metadata.readonly scopes and add your Google account under Test users.',
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Create Chrome Extension OAuth Client ID',
        text: 'Under Credentials → Create OAuth client ID, select Chrome Extension, paste your Item ID, and copy the Client ID into screenshare-ext/manifest.json.',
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
          Self-hosting or testing SnapDrop with your own Google account? Create
          a Chrome Extension OAuth 2.0 Client ID in Google Cloud Console and
          link it to <code>screenshare-ext/manifest.json</code>.
        </p>
      </section>

      <section
        id="scopes"
        className="section-block section-divider"
        aria-labelledby="scopes-heading"
      >
        <div className="callout-box tone-lime">
          <span className="card-badge">LEAST-PRIVILEGE SCOPES</span>
          <h2 id="scopes-heading" style={{ marginTop: '0.4rem' }}>
            Only two Google Drive scopes required
          </h2>
          <ul className="card-list">
            <li>
              <code>https://www.googleapis.com/auth/drive.file</code> — Create
              folders and upload only the screenshots SnapDrop produces. Cannot
              read or delete unrelated Drive files.
            </li>
            <li>
              <code>
                https://www.googleapis.com/auth/drive.metadata.readonly
              </code>{' '}
              — Powers folder path autocomplete suggestions in the extension
              popup.
            </li>
          </ul>
        </div>
      </section>

      <section className="section-block section-divider" aria-labelledby="steps-heading">
        <span className="eyebrow">Step-by-step</span>
        <h2 id="steps-heading">Create your Chrome Extension Client ID</h2>

        <ol className="install-list">
          <li>
            <strong>Copy your Extension ID:</strong> Load{' '}
            <code>screenshare-ext</code> at <code>chrome://extensions</code> and
            copy the 32-character ID. (Because <code>manifest.json</code>{' '}
            pins a <code>&quot;key&quot;</code>, Chrome assigns a deterministic
            ID; remove <code>&quot;key&quot;</code> if you want a fresh one.)
          </li>
          <li>
            <strong>Create a Google Cloud Project:</strong> Open Google Cloud
            Console, go to <strong>APIs &amp; Services → Library</strong>,
            search for <strong>Google Drive API</strong>, and click{' '}
            <strong>Enable</strong>.
          </li>
          <li>
            <strong>Configure the OAuth consent screen:</strong> Choose{' '}
            <strong>External</strong> (or Internal for Workspace), enter app
            name <code>SnapDrop</code>, add the two scopes above, and add your
            email under <strong>Audience / Test users</strong>.
          </li>
          <li>
            <strong>Create Credentials → OAuth client ID:</strong> Select
            application type <strong>Chrome Extension</strong>, paste your
            Extension ID into <strong>Item ID</strong>, and click{' '}
            <strong>Create</strong>.
          </li>
          <li>
            <strong>Update <code>screenshare-ext/manifest.json</code>:</strong>
          </li>
        </ol>

        <pre>
          <code>{`"oauth2": {
  "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
  "scopes": [
    "https://www.googleapis.com/auth/drive.file",
    "https://www.googleapis.com/auth/drive.metadata.readonly"
  ]
}`}</code>
        </pre>

        <p>
          Return to <code>chrome://extensions</code>, click{' '}
          <strong>Reload</strong> on the SnapDrop card, then open the popup and
          click <strong>Connect Google Drive</strong>.
        </p>

        <div className="button-row">
          <Link href="/install" className="button">
            Back to Install Guide
          </Link>
          <Link href="/faq" className="button-secondary">
            Troubleshoot OAuth Errors
          </Link>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}

