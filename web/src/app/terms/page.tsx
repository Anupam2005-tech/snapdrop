import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Terms and Conditions',
  description:
    'Read the terms for using the SnapDrop browser extension and website, including capture permissions, Google Drive sharing, and optional AI annotations.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Terms and Conditions', href: '/terms' }]} />
        <time className="eyebrow" dateTime="2026-12-10">Effective December 10, 2026</time>
        <h1 className="page-title">Terms and Conditions.</h1>
        <p className="section-lead">
          These terms apply to your use of the SnapDrop browser extension, website, and
          related services. By using SnapDrop, you agree to these terms.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="capture-heading">
        <h2 id="capture-heading">Your account, captures, and sharing</h2>
        <p>
          You need a Google account to use the capture and recording tools. Use an account
          you are authorized to access. You retain any rights you hold in the content you
          capture. You are responsible for obtaining the permissions and consent required
          to capture, record, upload, or share it, including any screen content, audio, or
          personal information that belongs to other people.
        </p>
        <p>
          Saving to Google Drive requires your authorization and is subject to Google's
          terms and your Drive settings. Before sharing a file, check who can access it.
          If you enable access for anyone with the link, recipients can pass the link on.
          Export or back up files you need to keep.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="ai-heading">
        <h2 id="ai-heading">Optional AI annotations</h2>
        <p>
          When you enable AI annotations, SnapDrop sends screenshots or sampled recording
          frames to Cloudflare Workers AI for analysis. Enable this feature only for
          content you are allowed to send for processing. Suggestions can miss issues or
          describe them inaccurately. Review and edit them before relying on or sharing
          the result.
        </p>
        <p>
          You can choose to submit a text correction for review and improvement of the
          annotation feature. Remove sensitive information before sending it. The{' '}
          <Link href="/privacy">Privacy Policy</Link> explains how SnapDrop handles
          captures, corrections, sign-in, and bug reports.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="use-heading">
        <h2 id="use-heading">Acceptable use</h2>
        <p>
          Use SnapDrop lawfully and respect other people's privacy and intellectual
          property. Do not use it for unauthorized surveillance or access, to distribute
          harmful or unlawful content, or to disrupt the service. This includes creating,
          capturing, or sharing non-consensual intimate imagery, including synthetic
          imagery. SnapDrop may restrict
          access to its hosted services when needed to address abuse or protect users.
        </p>
      </section>

      <section className="section-block section-divider" aria-labelledby="availability-heading">
        <h2 id="availability-heading">Availability and changes</h2>
        <p>
          SnapDrop depends on your browser and third-party services. Features may change,
          be interrupted, or become unavailable. To the extent permitted by applicable
          law, SnapDrop is provided as is and as available, without additional warranties
          about availability, accuracy, or fitness for a particular purpose. Your
          mandatory rights under applicable law still apply.
        </p>
        <p>
          Updates to these terms will appear on this page with a revised effective date.
          You can stop using SnapDrop, uninstall the extension, and revoke Google access
          from your Google account settings.
        </p>
        <p>For questions about these terms, contact us through the <Link href="/report">SnapDrop contact form</Link>.</p>
      </section>
    </>
  );
}
