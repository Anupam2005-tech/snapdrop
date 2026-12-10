import Link from 'next/link';
import { HeroIllustration } from '@/components/HeroIllustration';
import { FeatureGrid } from '@/components/FeatureGrid';
import { BrowserMatrix } from '@/components/BrowserMatrix';
import { WorkflowSteps } from '@/components/WorkflowSteps';
import { RoadmapCards } from '@/components/RoadmapCards';
import { FaqSection } from '@/components/FaqSection';
import { CtaBanner } from '@/components/CtaBanner';
import { Reveal } from '@/components/Reveal';
import { buildPageMetadata } from '@/lib/seo';
import { FAQ_ITEMS, SITE_META } from '@/lib/site-config';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata({
  title: 'Screenshots & Screen Recordings to Drive',
  description: SITE_META.description,
  path: '/',
});

const BROWSER_NAMES = [
  'Chrome',
  'Edge',
  'Opera',
  'Ulaa',
  'Brave',
  'Firefox 140+',
];

export default function HomePage() {
  const repoLink = safeExternalLinkProps(SITE_META.githubRepo);

  return (
    <>
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <span className="eyebrow">Browser extension</span>
          <h1 id="hero-heading">SnapDrop</h1>
          <p>
            Capture screenshots and record your screen to document bugs, give
            feedback, or share a walkthrough. Annotate the capture, add an
            optional voice note, then download it or save it privately to
            Google Drive.
          </p>
          <div className="browser-strip" aria-label="Supported browsers">
            {BROWSER_NAMES.map((browser) => (
              <span key={browser} className="browser-chip">
                {browser}
              </span>
            ))}
          </div>
          <div className="button-row">
            <Link className="button" href="/install">
              Get SnapDrop <span aria-hidden="true">↘</span>
            </Link>
            <Link className="button-secondary" href="/journey">
              Our Journey →
            </Link>
          </div>
        </div>
        <HeroIllustration />
      </section>

      {/* AEO Direct-Answer Summary */}
      <section className="section-block section-divider" aria-labelledby="tldr-heading">
        <Reveal>
          <div className="callout-box tone-lime">
            <h2 id="tldr-heading">What is SnapDrop?</h2>
            <p className="section-lead">
              The SnapDrop website is public. Google sign-in unlocks the capture
              tools in the extension. Saving to Google Drive requires a separate
              permission for the files and folders you use with SnapDrop.
            </p>
            <p>
              Optional AI suggests text annotations for visible software issues
              in captures. SnapDrop’s AI feature does not generate images or
              video. Read the <Link href="/privacy">SnapDrop Privacy Policy</Link>{' '}
              for details about Google data and AI processing.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Key Features */}
      <section className="section-block section-divider" aria-labelledby="features-heading">
        <Reveal>
          <div className="section-header">
            <div>
              <span className="eyebrow eyebrow-lilac">Capabilities</span>
              <h2 id="features-heading">Built for fast visual handoffs.</h2>
              <p className="section-lead">
                Full annotation studio, single-file voiceover embedding, screen
                recording, and private-by-default Google Drive sync.
              </p>
            </div>
            <Link className="button-secondary" href="/features">
              All features →
            </Link>
          </div>
        </Reveal>
        <FeatureGrid />
      </section>

      {/* Multi-Browser Support Matrix */}
      <section className="section-block section-divider" aria-labelledby="browsers-heading">
        <Reveal>
          <div className="section-header">
            <div>
              <span className="eyebrow">Cross-Browser</span>
              <h2 id="browsers-heading">Runs on your favorite browser.</h2>
              <p className="section-lead">
                Packaged for Chromium browsers (Chrome, Edge, Brave, Opera,
                Ulaa) and Firefox 140+ from one unified codebase.
              </p>
            </div>
            <Link className="button-secondary" href="/install#browsers">
              Browser setup →
            </Link>
          </div>
        </Reveal>
        <BrowserMatrix />
      </section>

      {/* How It Works */}
      <section className="section-block section-divider" aria-labelledby="workflow-heading">
        <Reveal>
          <div className="section-header">
            <div>
              <span className="eyebrow eyebrow-lilac">Workflow</span>
              <h2 id="workflow-heading">How SnapDrop works.</h2>
              <p className="section-lead">
                Four deterministic steps inside your browser—zero third-party
                media servers.
              </p>
            </div>
          </div>
        </Reveal>
        <WorkflowSteps />
      </section>

      {/* Origin Story / Journey Teaser */}
      <section className="section-block section-divider" aria-labelledby="journey-heading">
        <Reveal>
          <div className="callout-box tone-lilac">
            <span className="card-badge">HOW IT STARTED</span>
            <h2 id="journey-heading" style={{ marginTop: '0.4rem' }}>
              From a screenshot shortcut to six browsers + voiceover.
            </h2>
            <p className="section-lead">
              SnapDrop started to eliminate cluttered screenshot folders, evolved
              into an in-browser annotation studio, and expanded in v1.3 with
              WebM screen recording, single-file voiceover notes, and Firefox &amp;
              Chromium browser packages.
            </p>
            <div className="button-row">
              <Link className="button" href="/journey">
                Read Our Journey <span aria-hidden="true">↘</span>
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Quick Install */}
      <section
        id="install"
        className="section-block section-divider"
        aria-labelledby="install-heading"
      >
        <Reveal>
          <div className="section-header">
            <div>
              <span className="eyebrow">Quick Start</span>
              <h2 id="install-heading">Load it in any supported browser.</h2>
            </div>
            <Link className="button" href="/install">
              Full Browser Install Guide <span aria-hidden="true">↘</span>
            </Link>
          </div>

          <div className="callout-box">
            <ol className="install-list">
              <li>
                Build the Chromium &amp; Firefox packages with{' '}
                <code>python3 scripts/package-extension.py --out /tmp/snapdrop-builds</code>{' '}
                (or download from the <a {...repoLink}>SnapDrop repository ↗</a>).
              </li>
              <li>
                For <strong>Chrome, Edge, Opera, Ulaa, or Brave</strong>: extract{' '}
                <code>SnapDrop-1.4.2-chromium.zip</code> and load unpacked at{' '}
                <code>chrome://extensions</code> (or your browser’s extensions
                page).
              </li>
              <li>
                For <strong>Firefox 140+</strong>: extract{' '}
                <code>SnapDrop-1.4.2-firefox.zip</code> and load{' '}
                <code>manifest.json</code> via <code>about:debugging</code> →{' '}
                <strong>This Firefox</strong> → <strong>Load Temporary Add-on</strong>.
              </li>
            </ol>
            <p style={{ marginBottom: 0 }}>
              Sign in to capture or record. For Drive uploads, see our{' '}
              <Link href="/docs/oauth">Multi-Browser Drive OAuth guide</Link>.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Roadmap */}
      <section
        id="next"
        className="section-block section-divider"
        aria-labelledby="roadmap-heading"
      >
        <Reveal>
          <div className="section-header">
            <div>
              <span className="eyebrow eyebrow-lilac">Roadmap</span>
              <h2 id="roadmap-heading">What shipped &amp; what’s next.</h2>
              <p className="section-lead">v1.3 highlights and upcoming releases.</p>
            </div>
            <Link className="button-secondary" href="/roadmap">
              Detailed roadmap →
            </Link>
          </div>
        </Reveal>
        <RoadmapCards />
      </section>

      {/* FAQ */}
      <section className="section-block section-divider" aria-label="Frequently asked questions">
        <Reveal>
          <FaqSection items={FAQ_ITEMS.slice(0, 5)} />
          <div className="button-row">
            <Link href="/faq" className="button-secondary">
              View all questions &amp; troubleshooting →
            </Link>
          </div>
        </Reveal>
      </section>

      <CtaBanner />
    </>
  );
}
