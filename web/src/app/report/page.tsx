import { TURNSTILE_SITE_KEY } from '@/config/turnstile';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { SITE_META } from '@/config/site';
import { buildPageMetadata } from '@/lib/seo';
import { safeExternalLinkProps } from '@/lib/security';
import { ReportForm } from './report-form';

export const metadata = buildPageMetadata('/report');

export default function ReportPage() {
  const publicIssues = safeExternalLinkProps(SITE_META.repo + '/issues');
  return (
    <section className="section-block report-page">
      <Breadcrumbs items={[{ label: 'Report a bug', href: '/report' }]} />
      <h1 className="page-title">Report a <em className="accent">bug</em></h1>
      <p>Send a SnapDrop issue privately to the maintainer. Reports do not have a guaranteed response time.</p>
      <ul className="card-list">
        <li>Include your browser and extension version, the steps you tried, and what you expected to happen.</li>
        <li>Quote any relevant error message and omit passwords, tokens, and private file links.</li>
      </ul>
      <ReportForm turnstileSiteKey={TURNSTILE_SITE_KEY} />
      <p>For a public discussion, use <a {...publicIssues}>GitHub Issues</a>.</p>
      <p>
        {SITE_META.supportEmail
          ? <>For privacy or support questions, email <a href={`mailto:${SITE_META.supportEmail}`}>{SITE_META.supportEmail}</a>.</>
          : <>For general questions and privacy requests, <Link href="/#contact">contact SnapDrop</Link>.</>}
      </p>
    </section>
  );
}
