import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { buildPageMetadata } from '@/lib/seo';
import { safeExternalLinkProps } from '@/lib/security';
import { OAUTH_SCOPES, SITE_META, SITE_URL } from '@/config/site';

export const metadata = buildPageMetadata('/privacy');

export default function PrivacyPage() {
  const googlePermissions = safeExternalLinkProps('https://myaccount.google.com/permissions');
  const googlePolicy = safeExternalLinkProps(
    'https://developers.google.com/terms/api-services-user-data-policy',
  );
  const authorLink = safeExternalLinkProps(SITE_META.author.githubUrl);

  return (
    <div className="prose">
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Privacy Policy', href: '/privacy' }]} />
        <time className="eyebrow" dateTime={SITE_META.lastUpdated.privacy}>
          Last updated: {SITE_META.lastUpdated.privacyDisplay}
        </time>
        <h1 className="page-title">SnapDrop Privacy <em className="accent">Policy</em></h1>
        <p className="section-lead">
          SnapDrop is a browser extension built by {SITE_META.author.name} for
          capturing, annotating, narrating, and saving screenshots and screen
          recordings. This Privacy Policy explains how SnapDrop accesses, uses,
          stores, and deletes information across the extension and{' '}
          <code>{SITE_URL}</code>.
        </p>


      </section>

      <div className="prose-layout">
        <nav className="callout-box prose-toc" aria-label="Privacy policy table of contents">
          <strong>Contents</strong>
          <ol className="card-list">
            <li><a href="#at-a-glance">At a glance</a></li>
            <li><a href="#who-we-are">Who we are</a></li>
            <li><a href="#what-snapdrop-does">What SnapDrop is and does</a></li>
            <li><a href="#information-accessed">Information we access</a></li>
            <li><a href="#google-user-data">How we use Google user data</a></li>
            <li><a href="#limited-use">Google API Limited Use</a></li>
            <li><a href="#what-we-do-not-do">What we do not do</a></li>
            <li><a href="#optional-ai">Optional AI features</a></li>
            <li><a href="#security">Storage and security</a></li>
            <li><a href="#retention-deletion">Retention and deletion</a></li>
            <li><a href="#sharing">Sharing and disclosure</a></li>
            <li><a href="#children">Children’s privacy</a></li>
            <li><a href="#changes">Changes to this policy</a></li>
            <li><a href="#contact">Contact</a></li>
          </ol>
        </nav>
      <div className="prose-body">
      <section id="at-a-glance" className="section-block section-divider" aria-labelledby="glance-heading">
        <h2 id="glance-heading">1. At a glance</h2>
        <ul className="card-list">
          <li>
            <strong>Public website:</strong> Reading <code>{SITE_URL}</code> requires no account. The website loads optional Google Analytics only after you accept analytics cookies. Advertising storage stays disabled. You can change your choice under Cookie settings in the footer.
          </li>
          <li>
            <strong>Browser-local media processing:</strong> Screenshots, annotations, screen recordings, and voice notes are processed and bundled into one file inside your browser.
          </li>
          <li>
            <strong>Minimal Google scopes:</strong> Extension sign-in uses <code>openid</code> (your unique Google account ID). When you grant optional Drive access during sign-in or later, SnapDrop requests <code>drive.file</code> so SnapDrop can access only the files and folders it creates or that you select.
          </li>
          <li>
            <strong>Opt-in AI, text suggestions only:</strong> Optional AI annotations are off by default, send only a scaled single image to Cloudflare Workers AI, and never generate or synthesize images or video.
          </li>
          <li>
            <strong>No ads, no data sales:</strong> SnapDrop never sells Google user data, serves ads, or uses Google user data to train AI models.
          </li>
        </ul>
      </section>

      <section id="who-we-are" className="section-block section-divider" aria-labelledby="who-heading">
        <h2 id="who-heading">2. Who we are</h2>
        <p>
          SnapDrop is an independent software project built and maintained by{' '}
          <a {...authorLink}>{SITE_META.author.name}</a>. The official website is{' '}
          <Link href="/">{SITE_URL}</Link>.
        </p>
        <p>
          {SITE_META.supportEmail ? (
            <>
              For privacy questions or deletion requests, email{' '}
              <a href={`mailto:${SITE_META.supportEmail}`}>{SITE_META.supportEmail}</a>{' '}
              or use the <Link href="/#contact">SnapDrop contact form</Link>.
            </>
          ) : (
            <>
              For privacy questions or deletion requests, reach out through the{' '}
              <Link href="/#contact">SnapDrop contact form</Link>.
            </>
          )}
        </p>
      </section>

      <section id="what-snapdrop-does" className="section-block section-divider" aria-labelledby="purpose-heading">
        <h2 id="purpose-heading">3. What SnapDrop is and does</h2>
        <p>
          SnapDrop is a browser extension for Chrome, Microsoft Edge, Brave,
          Ulaa, and Firefox 140+ that helps you capture browser tabs or
          screen recordings, annotate them with crop, freehand drawing, arrows,
          text, and opaque redaction boxes, attach an optional microphone voice
          note into the same single file, and download the output locally or
          save it privately to your own Google Drive.
        </p>
        <p>
          The SnapDrop extension asks you to sign in with Google before you
          capture. This website does not require an account.
        </p>
      </section>

      <section id="information-accessed" className="section-block section-divider" aria-labelledby="table-heading">
        <h2 id="table-heading">4. Information we access</h2>
        <div className="table-wrap" role="region" aria-labelledby="table-heading" tabIndex={0} style={{ marginTop: '1rem' }}>
          <table className="site-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Source</th>
                <th>Why</th>
                <th>Stored where</th>
                <th>Shared with</th>
                <th>Retained</th>
                <th>How to delete</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Google account basics</strong> (unique <code>sub</code> identifier)</td>
                <td>Google Sign-In (<code>openid</code> ID token)</td>
                <td>Identify your account session, track the number of SnapDrop accounts, and enforce daily AI and feedback limits</td>
                <td>Hashed session token and account ID in the SnapDrop backend. Cloudflare D1 also records the first and most recent observed sign-in. The session token and ID are kept in extension local storage.</td>
                <td>Google (OAuth sign-in), Cloudflare Workers and D1 (hosting and storage), and Vercel and Upstash Redis during the migration</td>
                <td>Sessions last until sign-out, revocation, expiry, or account deletion. The D1 account record stays until account deletion. OAuth state lasts 5 minutes and exchange codes last 60 seconds.</td>
                <td>Choose Delete account to remove your SnapDrop account and all sessions. Sign out ends the current session. You can revoke Google access in Google Account Permissions.</td>
              </tr>
              <tr>
                <td><strong>Google Drive files &amp; folders created or selected</strong></td>
                <td>Google Drive API (<code>drive.file</code>) &amp; Google Picker</td>
                <td>Create destination folders, verify folder privacy, upload your chosen capture, and set link sharing only if you opt in</td>
                <td>Your Google Drive. A short-lived access token is in extension session storage and can appear for up to 60 seconds in a one-time exchange. Encrypted refresh credentials stay in the SnapDrop backend for the SnapDrop session so Google Drive access can renew without another prompt.</td>
                <td>Google Drive API directly from your browser</td>
                <td>Until you delete the files in Google Drive</td>
                <td>Delete files in Google Drive; revoke <code>drive.file</code> at Google Account Permissions</td>
              </tr>
              <tr>
                <td><strong>Screenshots, screen recordings &amp; voice notes</strong></td>
                <td>Active tab capture, screen picker, microphone (only when enabled)</td>
                <td>Crop, annotate, bundle optional audio into one file, and download or upload to your Drive</td>
                <td>Processed in browser memory; held temporarily in extension IndexedDB during transfer</td>
                <td>Only Google Drive if you click Save to Drive (or Cloudflare Workers AI for single scaled frames if AI is enabled)</td>
                <td>Removed from IndexedDB after retrieval or during a later cleanup if older than five minutes. The last 10 screenshot upload thumbnails and links stay local.</td>
                <td>Uninstall extension or clear extension storage; delete downloaded files from your device</td>
              </tr>
              <tr>
                <td><strong>Extension settings &amp; local history</strong></td>
                <td>User preferences (default folder, format, AI toggle, last 10 uploads)</td>
                <td>Remember your preferred folder, format, AI opt-in, and recent Drive links</td>
                <td><code>chrome.storage.sync</code> and <code>chrome.storage.local</code> in your browser</td>
                <td>Browser profile sync (if enabled in your browser)</td>
                <td>Until you change settings or uninstall</td>
                <td>Uninstall the extension or clear browser extension storage</td>
              </tr>
              <tr>
                <td><strong>Optional AI input &amp; text corrections</strong></td>
                <td>Single scaled JPEG frame (opt-in) &amp; optional correction text you submit</td>
                <td>Suggest short text labels/boxes for visible UI errors; optional corrections help maintainers improve prompts</td>
                <td>Frames are discarded. Text corrections are stored in the SnapDrop backend and associated with a hash of the account ID in D1.</td>
                <td>Cloudflare Workers AI (inference), SnapDrop backend (feedback storage)</td>
                <td>Images: 0 retention on SnapDrop backend; text corrections: up to 90 days</td>
                <td>Withdraw corrections inside the editor or disable AI annotations in popup</td>
              </tr>
              <tr>
                <td><strong>Bug report submissions</strong></td>
                <td>Email address and message entered in the bug report or contact form, plus an optional name for contact messages</td>
                <td>Investigate bugs and reply to the reporter</td>
                <td>Keyed IP hash used for the rate limit. The message is delivered to the maintainer inbox.</td>
                <td>Resend (email delivery), SnapDrop backend (rate limit)</td>
                <td>Rate-limit hash: ~1 min; delivered reports are stored in the maintainer’s inbox</td>
                <td>Request deletion via the contact form</td>
              </tr>
              <tr>
                <td><strong>Extension diagnostics / telemetry</strong></td>
                <td>None</td>
                <td>Not collected</td>
                <td>None</td>
                <td>None</td>
                <td>None</td>
                <td>Not applicable</td>
              </tr>
              <tr>
                <td><strong>Website analytics</strong></td>
                <td>Analytics cookies and measurement data such as the public page viewed and browser information, when you opt in</td>
                <td>Understand which website pages people use</td>
                <td>Processed by Google Analytics</td>
                <td>Google (website measurement)</td>
                <td>Subject to Google Analytics retention settings</td>
                <td>Reject optional cookies or change your choice in <a href="#cookie-settings">Cookie settings</a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="google-user-data" className="section-block section-divider" aria-labelledby="google-data-heading">
        <h2 id="google-data-heading">5. How we use Google user data</h2>
        <p>
          SnapDrop uses information received from Google APIs solely to provide
          and secure the user-facing sign-in and Google Drive features described
          on this page. The exact OAuth scopes requested are:
        </p>
        <ul className="card-list">
          {OAUTH_SCOPES.map((item) => (
            <li key={item.scope}>
              <code>{item.scope}</code> — Requested {item.whenRequested.toLowerCase()}.{' '}
              {item.purpose}
            </li>
          ))}
        </ul>
      </section>

      <section id="limited-use" className="section-block section-divider" aria-labelledby="limited-heading">
        <h2 id="limited-heading">6. Google API Services User Data Policy</h2>
        <p>
          SnapDrop&apos;s use and transfer to any other app of information received
          from Google APIs will adhere to the Google API Services User Data
          Policy, including the Limited Use requirements.
        </p>
        <p>
          Read the full policy at{' '}
          <a {...googlePolicy}>
            https://developers.google.com/terms/api-services-user-data-policy
          </a>
          .
        </p>
      </section>

      <section id="what-we-do-not-do" className="section-block section-divider" aria-labelledby="never-heading">
        <h2 id="never-heading">7. What we do not do</h2>
        <ul className="card-list">
          <li>We do not sell Google user data or any capture data.</li>
          <li>We do not use Google user data for advertising, retargeting, or profiling.</li>
          <li>We do not use Google user data, screenshots, or recordings to train AI models.</li>
          <li>
            No human reads your Google user data or private captures except with
            your explicit consent (for example, if you submit a bug report or
            correction text), or when strictly necessary for security or
            compliance with applicable law.
          </li>
        </ul>
      </section>

      <section id="optional-ai" className="section-block section-divider" aria-labelledby="ai-heading">
        <h2 id="ai-heading">8. Optional AI features</h2>
        <p>
          SnapDrop includes an optional, opt-in AI annotation helper that is{' '}
          <strong>off by default</strong>. When you explicitly turn on AI
          annotations in the extension popup and confirm the prompt, SnapDrop
          sends a single JPEG-compressed screenshot or sampled recording frame
          through <code>{SITE_URL}/api/studio/analyze</code> to{' '}
          <strong>Cloudflare Workers AI</strong> (model{' '}
          <code>@cf/google/gemma-4-26b-a4b-it</code>).
        </p>
        <p>
          The AI feature returns only a short text label, brief visible
          evidence text, and optional bounding-box coordinates for a visible
          software UI error. <strong>SnapDrop’s AI feature only suggests text
          annotations and coordinates—it does not generate, edit, or synthesize
          images or video.</strong> SnapDrop never sends audio, full video
          recordings, Google OAuth credentials, or files fetched from Google
          Drive to the AI model, and does not retain submitted images on the
          SnapDrop backend.
        </p>
        <p>
          Separately, if you click <strong>Share correction</strong> on an AI
          suggestion and confirm, only the edited text snippet (up to 400
          characters) is stored in the SnapDrop backend for up to 90 days so it can be
          reviewed to improve prompt guidance; you can withdraw a correction at
          any time from the editor.
        </p>
      </section>

      <section id="security" className="section-block section-divider" aria-labelledby="security-heading">
        <h2 id="security-heading">9. Storage and security</h2>
        <ul className="card-list">
          <li>
            <strong>In-browser processing:</strong> Image conversion,
            annotations, redactions, and voice-note muxing run locally in your
            browser.
          </li>
          <li>
            <strong>Transport &amp; token security:</strong> Authentication uses
            OAuth 2.0 Authorization Code flow with PKCE (<code>S256</code>) over
            HTTPS. Session tokens and OAuth exchange keys are hashed with SHA-256
            before storage in the SnapDrop backend.
          </li>
          <li>
            <strong>Private by default:</strong> Before uploading a private
            capture, SnapDrop inspects destination folder permissions and stops
            the upload if the folder is already shared, unless you explicitly
            enable link sharing for that upload.
          </li>
          <li>
            <strong>Short-lived temporary storage:</strong> Local transfer
            blobs in IndexedDB are deleted upon retrieval. An unfinished transfer
            older than five minutes is removed at a later cleanup.
          </li>
        </ul>
      </section>

      <section id="retention-deletion" className="section-block section-divider" aria-labelledby="retention-heading">
        <h2 id="retention-heading">10. Retention and deletion</h2>
        <ul className="card-list">
          <li>
            <strong>Google Drive files:</strong> Files uploaded to Drive stay in
            your own Google Drive until you delete them directly from Drive.
          </li>
          <li>
            <strong>Extension data:</strong> Sign out in SnapDrop to clear your
            session token and remove it from the SnapDrop backend. Uninstall SnapDrop or clear
            extension storage to delete local settings and the 10-item history.
          </li>
          <li>
            <strong>Delete SnapDrop account:</strong> Use Settings to revoke your SnapDrop sessions and remove stored Drive credentials, submitted corrections, and local history linked to your account. A temporary deletion record blocks reuse of revoked sessions while removal completes. Downloaded files and files in Drive are managed separately.
          </li>
          <li>
            <strong>Revoke Google access:</strong> Visit{' '}
            <a {...googlePermissions}>https://myaccount.google.com/permissions</a>{' '}
            at any time to remove SnapDrop’s access.
          </li>
          <li>
            <strong>Deletion requests:</strong> Use the{' '}
            <Link href="/#contact">SnapDrop contact form</Link>
            {SITE_META.supportEmail ? (
              <>
                {' '}
                or email{' '}
                <a href={`mailto:${SITE_META.supportEmail}`}>{SITE_META.supportEmail}</a>
              </>
            ) : null}{' '}
            to request deletion of any feedback or bug report data held by the
            maintainer.
          </li>
        </ul>
      </section>

      <section id="sharing" className="section-block section-divider" aria-labelledby="sharing-heading">
        <h2 id="sharing-heading">11. Sharing and disclosure</h2>
        <p>
          SnapDrop shares data only as necessary to provide the features you
          invoke (Google OAuth &amp; Google Drive APIs, Cloudflare Workers and D1 for hosting and storage,
          Vercel and Upstash Redis during the migration, Cloudflare Workers AI when you opt
          in, Cloudflare Turnstile and Resend for bug reports and contact messages, and Google Analytics for website measurement), or when
          required to comply with applicable law or protect the security and
          safety of users and the service.
        </p>
      </section>

      <section id="children" className="section-block section-divider" aria-labelledby="children-heading">
        <h2 id="children-heading">12. Children’s privacy</h2>
        <p>
          SnapDrop is a productivity and bug-reporting tool intended for general
          audiences and software workflows, not directed to children under 13
          (or the equivalent minimum age in your jurisdiction). We do not
          knowingly collect personal information from children.
        </p>
      </section>

      <section id="changes" className="section-block section-divider" aria-labelledby="changes-heading">
        <h2 id="changes-heading">13. Changes to this policy</h2>
        <p>
          When this Privacy Policy is updated, the revised policy will be
          published at <code>{SITE_URL}/privacy</code> with an updated{' '}
          <strong>Last updated</strong> date at the top of the page.
        </p>
      </section>

      <section id="contact" className="section-block section-divider" aria-labelledby="contact-heading">
        <h2 id="contact-heading">14. Contact</h2>
        <p>
          Questions about this Privacy Policy can be sent through the{' '}
          <Link href="/#contact">SnapDrop contact form</Link>
          {SITE_META.supportEmail ? (
            <>
              {' '}
              or by email to{' '}
              <a href={`mailto:${SITE_META.supportEmail}`}>{SITE_META.supportEmail}</a>
            </>
          ) : null}
          . You can also review our <Link href="/terms">Terms of Service</Link>.
        </p>
      </section>
      </div>
      </div>
    </div>
  );
}
