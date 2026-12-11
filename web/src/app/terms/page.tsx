import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { buildPageMetadata } from '@/lib/seo';
import { safeExternalLinkProps } from '@/lib/security';
import { SITE_META, SITE_URL } from '@/config/site';

export const metadata = buildPageMetadata({
  title: 'Terms of Service',
  description:
    'Read the SnapDrop Terms of Service: extension license, Google accounts, user-owned captures, acceptable use including AI non-consensual imagery bans, disclaimers, and contact.',
  path: '/terms',
});

export default function TermsPage() {
  const googlePermissions = safeExternalLinkProps('https://myaccount.google.com/permissions');
  const repoLink = safeExternalLinkProps(SITE_META.repo);

  const termsSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${SITE_META.name} Terms of Service`,
    url: `${SITE_URL}/terms`,
    dateModified: SITE_META.lastUpdated.terms,
    isPartOf: { '@type': 'WebSite', name: SITE_META.name, url: SITE_URL },
  };

  return (
    <>
      <JsonLd id="terms-schema" data={termsSchema} />

      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Terms of Service', href: '/terms' }]} />
        <time className="eyebrow" dateTime={SITE_META.lastUpdated.terms}>
          Last updated: {SITE_META.lastUpdated.termsDisplay}
        </time>
        <h1 className="page-title">SnapDrop Terms of Service</h1>
        <p className="section-lead">
          These Terms of Service govern your use of the SnapDrop browser
          extension and the website at <code>{SITE_URL}</code>, maintained by{' '}
          {SITE_META.author.name}. By installing or using SnapDrop, you agree to
          these terms.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="license-heading">
        <h2 id="license-heading">1. Use and license</h2>
        <p>
          SnapDrop is provided for capturing, annotating, narrating, and saving
          screenshots and screen recordings in supported browsers (Chrome,
          Microsoft Edge, Brave, Opera, Ulaa, and Firefox 140+). Source code is
          available in the <a {...repoLink}>SnapDrop GitHub repository</a>. You
          may use the SnapDrop website and hosted APIs only in compliance with
          these terms and applicable law.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="accounts-heading">
        <h2 id="accounts-heading">2. Accounts via Google</h2>
        <p>
          This website is public and requires no account. Inside the SnapDrop
          extension, you sign in with a Google account you are authorized to
          use before capturing or recording. Saving files to Google Drive
          requires separate Google Drive authorization and is subject to
          Google’s terms and your own Drive sharing settings.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="content-heading">
        <h2 id="content-heading">3. Your content stays yours</h2>
        <p>
          You retain all rights you hold in the screenshots, screen recordings,
          annotations, and voice notes you create with SnapDrop. You are
          responsible for obtaining any permissions or consent required to
          capture, record, narrate, upload, or share content—including screen
          content, audio, or personal data belonging to other people.
        </p>
        <p>
          Always verify folder and file access before enabling link sharing in
          Google Drive, and export or back up files you want to keep.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="ai-heading">
        <h2 id="ai-heading">4. Optional AI annotations</h2>
        <p>
          If you opt in to AI annotations, SnapDrop sends single scaled
          screenshots or sampled frames to Cloudflare Workers AI to suggest
          short text labels and coordinates for visible UI issues.{' '}
          <strong>
            SnapDrop does not generate, edit, or synthesize images or video with
            AI.
          </strong>{' '}
          AI suggestions may be incomplete or inaccurate; review and edit any
          suggestion before relying on it. See the{' '}
          <Link href="/privacy">Privacy Policy</Link> for full details.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="acceptable-use-heading">
        <h2 id="acceptable-use-heading">5. Acceptable use</h2>
        <p>
          You must use SnapDrop lawfully and respect others’ rights and privacy.
          You must not use SnapDrop to create, capture, store, or distribute:
        </p>
        <ul className="card-list">
          <li>Illegal content or unauthorized surveillance.</li>
          <li>
            Non-consensual intimate imagery (NCII), including any AI-generated or
            synthetic intimate imagery.
          </li>
          <li>Content that sexualizes or exploits minors.</li>
          <li>Harassment, hate abuse, malware, or phishing material.</li>
          <li>Content that violates another person’s privacy or intellectual property rights.</li>
        </ul>
        <p>
          Violations of this Acceptable Use section may result in suspension or
          termination of access to SnapDrop’s hosted services.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="disclaimers-heading">
        <h2 id="disclaimers-heading">6. Availability and disclaimers</h2>
        <p>
          SnapDrop relies on browser APIs and third-party services such as
          Google Drive, Vercel, Upstash Redis, Cloudflare Workers AI, and
          Formspree. Features may change, pause, or become unavailable without
          notice. To the extent permitted by law, SnapDrop is provided &ldquo;as
          is&rdquo; and &ldquo;as available&rdquo; without warranties of
          uninterrupted availability, accuracy, or fitness for a particular
          purpose. Mandatory consumer rights under applicable law remain
          unaffected.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="termination-heading">
        <h2 id="termination-heading">7. Termination and changes</h2>
        <p>
          You may stop using SnapDrop at any time by uninstalling the extension
          and revoking Google access at{' '}
          <a {...googlePermissions}>myaccount.google.com/permissions</a>.
          Updates to these terms will appear on this page with an updated{' '}
          <strong>Last updated</strong> date.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="contact-heading">
        <h2 id="contact-heading">8. Contact</h2>
        <p>
          Questions about these Terms of Service can be submitted via the{' '}
          <Link href="/report">SnapDrop contact form</Link>
          {SITE_META.supportEmail ? (
            <>
              {' '}
              or emailed to{' '}
              <a href={`mailto:${SITE_META.supportEmail}`}>{SITE_META.supportEmail}</a>
            </>
          ) : null}
          . Read our <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </section>
    </>
  );
}
