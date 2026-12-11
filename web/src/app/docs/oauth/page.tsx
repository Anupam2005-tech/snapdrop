import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { safeExternalLinkProps } from '@/lib/security';
import { OAUTH_SCOPES, SUPPORTED_BROWSERS } from '@/config/site';

export const metadata = buildPageMetadata({
  title: 'Google Sign-In and Drive Setup',
  description:
    'Understand how SnapDrop requests Google sign-in (openid) and Google Drive access (drive.file) across Chrome, Edge, Brave, Opera, Ulaa, and Firefox 140+, and how to revoke access.',
  path: '/docs/oauth',
});

export default function OAuthDocsPage() {
  const googlePermissions = safeExternalLinkProps('https://myaccount.google.com/permissions');

  return (
    <>
      <section className="section-block">
        <Breadcrumbs
          items={[
            { label: 'Install', href: '/install' },
            { label: 'Google Drive OAuth', href: '/docs/oauth' },
          ]}
        />
        <span className="eyebrow eyebrow-lilac">Google Access</span>
        <h1 className="page-title">Google sign-in and Drive access</h1>
        <p className="section-lead">
          This website is public and requires no account. Inside the SnapDrop
          extension, Google sign-in identifies your account session, and Google
          Drive access is requested separately only when you save or pick a
          Drive folder.
        </p>
      </section>

      <section id="scopes" className="section-block section-divider" aria-labelledby="scopes-heading">
        <div className="callout-box tone-lime">
          <h2 id="scopes-heading">Exact Google permissions requested</h2>
          <div className="table-wrap" style={{ marginTop: '1rem' }}>
            <table className="brutal-table">
              <thead>
                <tr>
                  <th>Scope</th>
                  <th>When requested</th>
                  <th>What SnapDrop uses it for</th>
                </tr>
              </thead>
              <tbody>
                {OAUTH_SCOPES.map((item) => (
                  <tr key={item.scope}>
                    <td><code>{item.scope}</code></td>
                    <td>{item.whenRequested}</td>
                    <td>{item.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section-block section-divider" aria-labelledby="steps-heading">
        <h2 id="steps-heading">How sign-in and Drive work in each browser</h2>
        <p className="section-lead">
          All six supported browsers ({SUPPORTED_BROWSERS.map((b) => b.name).join(', ')})
          follow the exact same two-step consent flow:
        </p>
        <ol className="install-list">
          <li>
            <strong>Sign in to SnapDrop:</strong> Open the SnapDrop popup in
            your browser toolbar and choose <strong>Sign in with Google</strong>.
            Google asks only for basic sign-in (<code>openid</code>) so the
            extension can verify your account ID.
          </li>
          <li>
            <strong>Capture, annotate, or record:</strong> Capture a tab or
            record your screen, mark it up, and optionally add a voice note. You
            can download the file directly to your device without granting Drive
            access.
          </li>
          <li>
            <strong>Save to Google Drive (optional):</strong> Expand{' '}
            <strong>Google Drive</strong> in the editor and click{' '}
            <strong>Save to Drive</strong> (or{' '}
            <strong>Choose existing folder</strong>). Google then asks for{' '}
            <code>drive.file</code> permission. Choose the same Google account
            you used to sign in.
          </li>
          <li>
            <strong>Private by default:</strong> Captures save privately unless
            you check <em>Let anyone with the link view this capture</em>.
          </li>
        </ol>
      </section>

      <section className="section-block section-divider" aria-labelledby="revoke-heading">
        <h2 id="revoke-heading">How to revoke access</h2>
        <ul className="card-list">
          <li>
            Open SnapDrop Settings and click <strong>Sign out</strong> to clear
            your extension session.
          </li>
          <li>
            Visit{' '}
            <a {...googlePermissions}>myaccount.google.com/permissions</a> at any
            time to withdraw SnapDrop’s Google authorization.
          </li>
          <li>
            Read the full <Link href="/privacy">Privacy Policy</Link> and{' '}
            <Link href="/terms">Terms of Service</Link>.
          </li>
        </ul>
      </section>

      <CtaBanner />
    </>
  );
}
