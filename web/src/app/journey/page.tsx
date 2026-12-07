import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Reveal } from '@/components/Reveal';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { JOURNEY_MILESTONES } from '@/lib/site-config';

export const metadata = buildPageMetadata({
  title: 'Our Journey — How SnapDrop Started',
  description:
    'The story of how SnapDrop evolved from a simple Chrome screenshot-to-Drive tool into a multi-browser annotation, screen recording, and voiceover studio for Chrome, Edge, Opera, Ulaa, Brave, and Firefox.',
  path: '/journey',
  keywords: ['SnapDrop journey', 'how SnapDrop started', 'browser extension story'],
});

export default function JourneyPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Our Journey', href: '/journey' }]} />
        <span className="eyebrow">How It Started</span>
        <h1 className="page-title">From one shortcut to six browsers.</h1>
        <p className="section-lead">
          SnapDrop began as a lightweight fix for messy screenshot folders and
          slow bug handoffs—and grew into a local-first annotation, screen
          recording, and voiceover extension across Chrome, Edge, Opera, Ulaa,
          Brave, and Firefox 140+.
        </p>
      </section>

      <section className="section-block section-divider" aria-label="Milestones">
        <div className="cards-3">
          {JOURNEY_MILESTONES.map((item, idx) => (
            <Reveal key={item.era} delayMs={idx * 80}>
              <article className={`brutal-card tone-${item.tone}`} style={{ height: '100%' }}>
                <span className="card-badge">{item.era}</span>
                <h3>{item.title}</h3>
                <p>{item.story}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section-block section-divider" aria-labelledby="today-heading">
        <Reveal>
          <div className="callout-box tone-lime">
            <span className="card-badge">WHY LOCAL-FIRST MATTERS</span>
            <h2 id="today-heading" style={{ marginTop: '0.4rem' }}>
              No cloud video transcoding. No separate audio files.
            </h2>
            <p className="section-lead">
              Whether you snap a screenshot with a quick voice note or record a
              full tab walkthrough with arrows and text, everything is packaged
              inside your browser into one clean file—ready to download locally
              or drop straight into your Google Drive.
            </p>
            <div className="button-row">
              <Link href="/install" className="button">
                Get SnapDrop <span aria-hidden="true">↘</span>
              </Link>
              <Link href="/features" className="button-secondary">
                Explore all features
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <CtaBanner />
    </>
  );
}

