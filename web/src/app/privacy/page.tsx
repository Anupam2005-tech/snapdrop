import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { buildPageMetadata } from '@/lib/seo';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata({
  title: 'Privacy Policy & Security Model',
  description:
    'See what SnapDrop collects, how it uses Google account and Drive data, when capture frames go to Cloudflare Workers AI, and how to delete your data.',
  path: '/privacy',
});

export default function PrivacyPage() {
  const googlePermissions = safeExternalLinkProps('https://myaccount.google.com/permissions');
  const googlePolicy = safeExternalLinkProps('https://developers.google.com/terms/api-services-user-data-policy');

  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Privacy Policy', href: '/privacy' }]} />
        <time className="eyebrow" dateTime="2026-12-10">Updated December 10, 2026</time>
        <h1 className="page-title">SnapDrop Privacy Policy</h1>
        <p className="section-lead">
          This policy applies to the SnapDrop browser extension and sdrop.org.
          SnapDrop captures tabs and records screens at your request. You can
          edit and download recordings and screenshots on your device, or save
          them to Google Drive after granting Drive access.
        </p>
      </section>

      <section id="security" className="section-block section-divider" aria-labelledby="google-heading">
        <h2 id="google-heading">Google sign-in and Drive access</h2>
        <p>
          When you sign in, Google sends SnapDrop an authorization code and
          an identity token. SnapDrop verifies the token and uses its unique
          Google account identifier to establish a session, associate settings
          and feedback with the account, and enforce usage limits. SnapDrop
          requests the <code>openid</code> scope for sign-in.
        </p>
        <p>
          When you choose to save to Drive or pick a Drive folder, SnapDrop
          requests the separate <code>drive.file</code> scope. It uses this
          permission to find or create destination folders, verify access to
          the destination, upload your selected file, and set a sharing
          permission if you request one. This scope covers files and folders
          created or opened with SnapDrop, including folders you select.
          Your browser uploads the capture directly to Google Drive.
        </p>
        <p>
          SnapDrop stores temporary OAuth state for up to five minutes and
          single-use exchange records for up to one minute in Upstash Redis.
          An exchange record can include a short-lived Drive access token.
          SnapDrop stores a hashed session token and the associated account
          identifier in Redis for up to seven days. The browser extension
          keeps its session token and Drive access token in extension session
          storage.
        </p>
        <p>
          SnapDrop uses information received from Google APIs to provide and
          secure sign-in and the Drive features you choose. SnapDrop does not
          sell Google user data or use it for advertising, profiling, or to
          train AI models. Its use and transfer of information received from
          Google APIs adhere to the{' '}
          <a {...googlePolicy}>Google API Services User Data Policy</a>,
          including the Limited Use requirements.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="capture-heading">
        <h2 id="capture-heading">Captures, audio, and browser storage</h2>
        <p>
          Captures are processed in the browser. SnapDrop accesses your
          microphone when you turn on the recording microphone or choose to
          record a voice note. Downloads are saved on your device. Media may be
          held temporarily in extension-local storage while the editor or
          uploader receives it. Completed transfers are removed after
          retrieval. Unfinished transfers older than five minutes are removed
          at a later cleanup.
        </p>
        <p>
          Preferences such as capture format and destination folder can sync
          through your browser. The extension stores its last 10 screenshot
          history entries locally, including thumbnails, filenames,
          timestamps, folder names, and Drive links. Access to a Drive file
          follows its folder and file permissions. Sharing a file with anyone
          who has the link lets recipients pass that link on.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="ai-heading">
        <h2 id="ai-heading">Optional AI annotations and feedback</h2>
        <p>
          If you enable AI annotations, SnapDrop sends selected screenshots
          or sampled recording frames through its server to Cloudflare
          Workers AI. The model returns text about a visible software issue
          and may suggest where to place the annotation. SnapDrop sends
          individual images for this feature and does not send audio, complete
          recordings, Google OAuth credentials, or files fetched from Drive.
          The SnapDrop backend does not retain images submitted for analysis.
        </p>
        <p>
          You can turn off AI annotations in the extension. You can separately
          choose to submit a text correction for review. Corrections are
          associated with your account, stored in Redis for up to 90 days, and
          can be withdrawn before expiry using the extension. Maintainers may
          use reviewed patterns to improve annotation instructions.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="services-heading">
        <h2 id="services-heading">Website, bug reports, and service providers</h2>
        <p>
          Vercel hosts the site and API endpoints and processes requests to
          deliver them. Upstash Redis holds session and sign-in records,
          correction text, and temporary counters for spam prevention and
          AI usage limits. Report rate limits use a keyed hash of the request's
          IP address when available. The counters expire after about one
          minute for reports and one day for AI and feedback.
        </p>
        <p>
          When you submit a bug report, SnapDrop sends the text you enter to
          Formspree, which delivers it to the maintainers by email. The report
          can remain in Formspree and in the maintainers' inbox after delivery.
          Include only information needed to explain the issue.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="controls-heading">
        <h2 id="controls-heading">Access, deletion, and privacy questions</h2>
        <ul className="card-list">
          <li>Sign out in SnapDrop to clear the extension session and request its revocation.</li>
          <li>Revoke access in <a {...googlePermissions}>Google Account Permissions</a> to withdraw Google authorization.</li>
          <li>Remove local extension settings and history by uninstalling the extension. Delete saved files separately from your device or Google Drive.</li>
          <li>Use the <Link href="/report">SnapDrop contact form</Link> for privacy questions and requests to access or delete data held by the maintainers.</li>
        </ul>
      </section>
    </>
  );
}
