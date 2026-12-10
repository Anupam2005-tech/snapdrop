import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { SITE_META } from '@/lib/site-config';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata({
  title: 'Privacy Policy & Security Model',
  description:
    'Learn how SnapDrop handles screenshots, Google Drive OAuth tokens, local capture history, Chrome permissions, and optional AI copy editing for bug reports.',
  path: '/privacy',
  keywords: ['SnapDrop privacy policy', 'Chrome extension permissions', 'Google Drive OAuth security'],
});

export default function PrivacyPage() {
  const googlePerms = safeExternalLinkProps('https://myaccount.google.com/permissions');

  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Privacy Policy', href: '/privacy' }]} />
        <span className="eyebrow">Last Updated: December 2026</span>
        <h1 className="page-title">Privacy Policy.</h1>
        <p className="section-lead">
          SnapDrop is a Chrome extension that captures screenshots and uploads
          them directly to your personal Google Drive. If you enable AI annotations, our backend sends selected images to Google Cloud for analysis.
        </p>
      </section>

      <section
        id="security"
        className="section-block section-divider"
        aria-labelledby="data-heading"
      >
        <h2 id="data-heading">What we access &amp; how data moves</h2>
        <div className="cards-2" style={{ marginTop: '1.5rem' }}>
          <article className="brutal-card">
            <span className="card-badge">SCREENSHOTS &amp; DRIVE</span>
            <h3>Direct browser-to-Drive uploads</h3>
            <p>
              The editor processes screenshots locally. Save to Drive uploads images to your Google Drive account. Recordings stay local until you choose Save to Drive. Web sign-in stores the access token in extension session storage. SnapDrop only writes to{' '}
              <code>snapdrop/</code> or folders you specify. SnapDrop uses drive.file access to manage files it creates and folders you select.
            </p>
          </article>

          <article className="brutal-card tone-lilac">
            <span className="card-badge">TOKENS &amp; STORAGE</span>
            <h3>Zero external token storage</h3>
            <p>
              The SnapDrop backend exchanges Google sign-in codes and issues a revocable session. Your folder and format preferences live
              in <code>chrome.storage.sync</code>, and your last 10 captures stay
              locally in <code>chrome.storage.local</code>.
            </p>
          </article>
        </div>
      </section>

      <section className="section-block section-divider" aria-labelledby="perms-heading">
        <h2 id="perms-heading" style={{ marginBottom: '1.25rem' }}>
          Chrome permission justifications
        </h2>
        <div className="table-wrap">
          <table className="brutal-table">
            <thead>
              <tr>
                <th>Permission</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>activeTab</code></td>
                <td>Capture the currently visible tab when you initiate a screenshot.</td>
              </tr>
              <tr>
                <td><code>tabs</code></td>
                <td>Identify the active browser tab.</td>
              </tr>
              <tr>
                <td><code>identity</code></td>
                <td>Authenticate with Google to access your Drive via OAuth 2.0.</td>
              </tr>
              <tr>
                <td><code>storage</code></td>
                <td>Save folder/format preferences and your last 10 local captures.</td>
              </tr>
              <tr>
                <td><code>clipboardWrite</code></td>
                <td>Copy Drive links and report drafts when requested.</td>
              </tr>
              <tr>
                <td><code>notifications</code></td>
                <td>Show an error when a capture shortcut cannot open the editor.</td>
              </tr>
              <tr>
                <td><code>offscreen</code></td>
                <td>Copy Drive links after background captures.</td>
              </tr>
              <tr>
                <td><code>desktopCapture</code></td>
                <td>Reserved for experimental capture code. The current popup captures the visible tab.</td>
              </tr>
              <tr>
                <td><code>https://www.googleapis.com/*</code></td>
                <td>Communicate directly with Google Drive API v3.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section-block section-divider" aria-labelledby="control-heading">
        <div className="callout-box tone-lime">
          <h2 id="control-heading">Third-party services &amp; user control</h2>
          <ul className="card-list">
            <li>
              <strong>Google Drive:</strong> Receives your screenshot files,
              folder requests, and optional per-file sharing permissions.
            </li>
            <li>
              <strong>Google Cloud Vertex AI:</strong> With your consent, SnapDrop sends screenshots or sampled video frames for annotation. Audio and full recordings stay out of analysis. Separately shared text corrections expire from the review queue after 90 days.
            </li>
            <li>
              <strong>Formspree:</strong> Receives your report when you submit it
              and emails it to the SnapDrop maintainers.
            </li>
            <li>
              <strong>Upstash Redis:</strong> Stores short-lived rate-limit counters
              keyed by a hashed IP. It receives no report text.
            </li>
            <li>
              <strong>Revoke anytime:</strong> Disconnect Drive inside SnapDrop
              Settings, revoke access in{' '}
              <a {...googlePerms}>Google Account Permissions ↗</a>, or uninstall
              from <code>chrome://extensions</code>.
            </li>
          </ul>
          <p style={{ marginBottom: 0 }}>
            Questions? Review our <Link href="/faq">FAQ</Link> or open an issue
            on the{' '}
            <a {...safeExternalLinkProps(SITE_META.githubRepo)}>
              SnapDrop repository ↗
            </a>
            .
          </p>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}

