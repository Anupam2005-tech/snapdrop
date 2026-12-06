import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { RoadmapCards } from '@/components/RoadmapCards';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Product Roadmap',
  description:
    'Upcoming SnapDrop releases: Mark it up (in-browser annotations), Roll tape (tab video walkthroughs & frame extraction), and Write it up (AI bug reports).',
  path: '/roadmap',
  keywords: ['SnapDrop roadmap', 'Chrome screenshot annotation', 'AI bug report'],
});

export default function RoadmapPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Roadmap', href: '/roadmap' }]} />
        <span className="eyebrow eyebrow-lilac">What’s Next</span>
        <h1 className="page-title">On the drawing board.</h1>
        <p className="section-lead">
          SnapDrop stays focused on fast capture-to-Drive workflows. Here is
          what is planned for the next releases—without bloating the extension.
        </p>
      </section>

      <section className="section-block section-divider" aria-label="Release milestones">
        <RoadmapCards detailed />
      </section>

      <section className="section-block section-divider" aria-labelledby="principles-heading">
        <div className="callout-box">
          <span className="card-badge">PRODUCT PRINCIPLES</span>
          <h2 id="principles-heading" style={{ marginTop: '0.4rem' }}>
            Local first. Private by default.
          </h2>
          <p className="section-lead">
            Every upcoming feature—image markup, clip trimming, and AI bug
            report drafting—keeps raw media processing inside your browser and
            writes straight to your personal Google Drive.
          </p>
          <div className="button-row">
            <Link href="/features" className="button">
              See Current Features <span aria-hidden="true">↘</span>
            </Link>
            <Link href="/privacy" className="button-secondary">
              Privacy Policy
            </Link>
          </div>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}

