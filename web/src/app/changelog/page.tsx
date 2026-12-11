import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { CHANGELOG_ENTRIES, SITE_META, SITE_URL } from '@/config/site';
import { buildPageMetadata } from '@/lib/seo';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata({
  title: 'Changelog',
  path: '/changelog',
  description: 'See dated SnapDrop changes for browser packages, capture and annotation tools, and Google sign-in.',
});

export default function ChangelogPage() {
  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'SnapDrop Changelog',
        url: SITE_URL + '/changelog',
        dateModified: SITE_META.lastUpdated.changelog,
      }} />
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Changelog', href: '/changelog' }]} />
        <h1 className="page-title">SnapDrop Changelog</h1>
        <p className="section-lead">See when capture tools, browser support, and sign-in changed in the SnapDrop repository.</p>
      </section>
      {CHANGELOG_ENTRIES.map(({ version, date, title, highlights, commit }) => (
        <section className="section-block section-divider" key={version} aria-labelledby={`release-${version}`}>
          <time className="eyebrow" dateTime={date}>{date}</time>
          <h2 id={`release-${version}`}>{version} · {title}</h2>
          <ul className="card-list">{highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
          <a {...safeExternalLinkProps(SITE_META.repo + '/commit/' + commit)}>View the source change</a>
        </section>
      ))}
      <p className="section-block"><Link href="/install">See installation options</Link></p>
    </>
  );
}
