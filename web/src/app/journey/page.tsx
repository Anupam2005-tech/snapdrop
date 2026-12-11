import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Reveal } from '@/components/Reveal';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { JOURNEY_MILESTONES } from '@/config/site';

export const metadata = buildPageMetadata({
  title: 'How SnapDrop started',
  description:
    'Anupam describes why he built SnapDrop and how it grew from a screenshot shortcut into a browser extension for editing and recording.',
  path: '/journey',
});

export default function JourneyPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Our Journey', href: '/journey' }]} />
        <span className="eyebrow">How It Started</span>
        <h1 className="page-title">From one shortcut to six browsers.</h1>
        <p className="section-lead">
          I built SnapDrop to keep my screenshots organized and make it
          easier to explain what happened. I added annotations, recording,
          and voice notes as the extension grew.
        </p>
      </section>

      <section className="section-block section-divider" aria-label="Milestones">
        <div className="cards-3">
          {JOURNEY_MILESTONES.map((item, idx) => (
            <Reveal key={item.era} delayMs={idx * 80}>
              <article className={`brutal-card tone-${item.tone}`} style={{ height: '100%' }}>
                <span className="card-badge">{item.era}</span>
                <h2>{item.title}</h2>
                <p>{item.story}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section-block section-divider" aria-labelledby="today-heading">
        <Reveal>
          <div className="callout-box tone-lime">
            <h2 id="today-heading" style={{ marginTop: '0.4rem' }}>
              What stays on your device
            </h2>
            <p className="section-lead">
              Editing, voice notes, and file export run in your browser.
              Your capture goes to Google Drive when you choose to upload it.
              If you enable AI annotations, a screenshot or sampled frame goes
              to Cloudflare Workers AI for a text suggestion. See the{' '}
              <Link href="/privacy">Privacy Policy</Link> for details.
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

