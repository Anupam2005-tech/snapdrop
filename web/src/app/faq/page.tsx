import { Breadcrumbs } from '@/components/Breadcrumbs';
import { FaqSection } from '@/components/FaqSection';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { FAQ_ITEMS } from '@/lib/site-config';

export const metadata = buildPageMetadata({
  title: 'FAQ & Troubleshooting',
  description:
    'Answers to common questions about SnapDrop Chrome extension: privacy, Google Drive OAuth scopes, Chrome vs Chromium support, shortcuts, and troubleshooting.',
  path: '/faq',
  keywords: ['SnapDrop FAQ', 'chrome.identity.getAuthToken error', 'captureVisibleTab chrome://'],
});

export default function FaqPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'FAQ', href: '/faq' }]} />
        <span className="eyebrow">Answers &amp; Diagnostics</span>
        <h1 className="page-title">FAQ &amp; Troubleshooting.</h1>
        <p className="section-lead">
          Direct answers for users, teams, and AI search assistants on how
          SnapDrop captures, secures, and uploads browser screenshots.
        </p>
      </section>

      <section className="section-block section-divider" aria-label="Questions and answers">
        <FaqSection items={FAQ_ITEMS} heading="All questions." />
      </section>

      <section className="section-block section-divider" aria-labelledby="trouble-heading">
        <span className="eyebrow eyebrow-lilac">Troubleshooting</span>
        <h2 id="trouble-heading" style={{ marginBottom: '1.25rem' }}>
          Common issues &amp; fixes
        </h2>
        <div className="table-wrap">
          <table className="brutal-table">
            <thead>
              <tr>
                <th>Symptom</th>
                <th>Cause &amp; Resolution</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>OAuth2 not granted / bad client id</strong>
                </td>
                <td>
                  Your Google account is not listed as a Test User on the
                  bundled development Client ID. Follow the{' '}
                  <a href="/docs/oauth">OAuth Setup Guide</a> to add your own
                  Chrome Extension Client ID.
                </td>
              </tr>
              <tr>
                <td>
                  <strong>getAuthToken fails on Linux or Brave</strong>
                </td>
                <td>
                  <code>chrome.identity.getAuthToken</code> requires official
                  Google Chrome signed into a Google profile. Unbranded Chromium
                  and forks cannot complete that flow.
                </td>
              </tr>
              <tr>
                <td>
                  <strong>Manifest error on Load unpacked</strong>
                </td>
                <td>
                  Ensure you selected the <code>screenshare-ext/</code>{' '}
                  subfolder (where <code>manifest.json</code> lives), not the
                  outer repository root.
                </td>
              </tr>
              <tr>
                <td>
                  <strong>Capture fails on chrome:// or Web Store</strong>
                </td>
                <td>
                  Chrome restricts <code>captureVisibleTab</code> on internal{' '}
                  <code>chrome://</code> URLs, extension pages, and the Chrome
                  Web Store. Test on any regular <code>https://</code> site.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}

