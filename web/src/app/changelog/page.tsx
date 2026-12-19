import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CHANGELOG_ENTRIES, SITE_META } from '@/config/site';
import { buildPageMetadata } from '@/lib/seo';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata('/changelog');

export default function ChangelogPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Changelog', href: '/changelog' }]} />
        <h1 className="page-title">SnapDrop <em className="accent">Changelog</em></h1>
        <p className="section-lead">See when capture tools, browser support, and sign-in changed in the SnapDrop repository.</p>
      </section>
      {CHANGELOG_ENTRIES.map(({ version, date, title, highlights, commit }) => (
        <section className="section-block section-divider" key={version} aria-labelledby={`release-${version}`}>
          <time className="eyebrow" dateTime={date}>{date}</time>
          <h2 id={`release-${version}`}>{version} · {title}</h2>
          <ul className="card-list">{highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
          {commit && <a {...safeExternalLinkProps(SITE_META.repo + '/commit/' + commit)}>View the source change</a>}
        </section>
      ))}
      <p className="section-block"><Link href="/install">See installation options</Link></p>
    </>
  );
}
