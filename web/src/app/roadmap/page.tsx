import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { RoadmapCards } from '@/components/RoadmapCards';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Product Roadmap',
  description:
    'SnapDrop screenshot editing, WebM recording and upcoming clip editing features.',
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
          what you can use now and what is planned for future releases.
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
            Edit screenshots and record video inside Chrome. Choose Save to
            Drive in the screenshot editor when you want to upload your work.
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

