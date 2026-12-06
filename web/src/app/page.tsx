import Link from 'next/link';
import { HeroIllustration } from '@/components/HeroIllustration';
import { FeatureGrid } from '@/components/FeatureGrid';
import { WorkflowSteps } from '@/components/WorkflowSteps';
import { RoadmapCards } from '@/components/RoadmapCards';
import { FaqSection } from '@/components/FaqSection';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { FAQ_ITEMS, SITE_META } from '@/lib/site-config';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata({
  title: 'Screenshots to Google Drive',
  description: SITE_META.description,
  path: '/',
});

export default function HomePage() {
  const repoLink = safeExternalLinkProps(SITE_META.githubRepo);

  return (
    <>
      {/* Exact Hero preserved from site/index.html */}
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <span className="eyebrow">Chrome Extension · Manifest V3</span>
          <h1 id="hero-heading">
            Catch it.
            <br />
            <em>Drop it.</em>
          </h1>
          <p>
            Turn the tab in front of you into a screenshot in your Google Drive.
            Your shareable link lands on the clipboard.
          </p>
          <div className="button-row">
            <Link className="button" href="/install">
              Get SnapDrop <span aria-hidden="true">↘</span>
            </Link>
            <Link className="button-secondary" href="/features">
              Explore features
            </Link>
          </div>
        </div>
        <HeroIllustration />
      </section>

      {/* AEO Direct-Answer Summary */}
      <section className="section-block section-divider" aria-labelledby="tldr-heading">
        <div className="callout-box tone-lime">
          <span className="card-badge">TL;DR · WHAT IS SNAPDROP?</span>
          <h2 id="tldr-heading" style={{ marginTop: '0.4rem' }}>
            One shortcut from browser tab to Drive link.
          </h2>
          <p className="section-lead">
            SnapDrop captures the active Chrome tab locally in WebP, PNG, or
            JPEG, uploads directly to your Google Drive folder (default{' '}
            <code>snapdrop/photos</code>) via OAuth 2.0, and copies the link
            automatically—staying private unless you opt into sharing per
            capture.
          </p>
        </div>
      </section>

      {/* Key Features */}
      <section className="section-block section-divider" aria-labelledby="features-heading">
        <div className="section-header">
          <div>
            <span className="eyebrow eyebrow-lilac">Capabilities</span>
            <h2 id="features-heading">Built for fast visual handoffs.</h2>
            <p className="section-lead">
              Local browser processing, smart Drive folder autocomplete, and
              optional AI bug-report drafting.
            </p>
          </div>
          <Link className="button-secondary" href="/features">
            All features →
          </Link>
        </div>
        <FeatureGrid />
      </section>

      {/* How It Works */}
      <section className="section-block section-divider" aria-labelledby="workflow-heading">
        <div className="section-header">
          <div>
            <span className="eyebrow">Workflow</span>
            <h2 id="workflow-heading">How SnapDrop works.</h2>
            <p className="section-lead">
              Four deterministic steps inside Chrome—zero intermediate image
              storage servers.
            </p>
          </div>
        </div>
        <WorkflowSteps />
      </section>

      {/* Load it in Chrome (matches site/index.html #install, routed natively!) */}
      <section
        id="install"
        className="section-block section-divider"
        aria-labelledby="install-heading"
      >
        <div className="section-header">
          <div>
            <span className="eyebrow">Quick Start</span>
            <h2 id="install-heading">Load it in Chrome.</h2>
          </div>
          <Link className="button" href="/install">
            Full OS Install Guide <span aria-hidden="true">↘</span>
          </Link>
        </div>

        <div className="callout-box">
          <ol className="install-list">
            <li>
              Follow our{' '}
              <Link href="/install">step-by-step installation guide</Link> (or
              download the project from the{' '}
              <a {...repoLink}>SnapDrop repository ↗</a>).
            </li>
            <li>
              Open <code>chrome://extensions</code>, enable Developer mode, and
              choose <strong>Load unpacked</strong>. Select the{' '}
              <code>screenshare-ext</code> folder.
            </li>
            <li>
              Connect Drive and capture a regular webpage. The development
              version saves privately by default and lets you enable link
              sharing for each capture.
            </li>
          </ol>
          <p style={{ marginBottom: 0 }}>
            Drive sign-in requires an authorized Google account. Read our native{' '}
            <Link href="/docs/oauth">Google Drive OAuth setup guide</Link> for
            Client ID and scope instructions.
          </p>
        </div>
      </section>

      {/* On the drawing board (exact cards preserved + link to /roadmap) */}
      <section
        id="next"
        className="section-block section-divider"
        aria-labelledby="roadmap-heading"
      >
        <div className="section-header">
          <div>
            <span className="eyebrow eyebrow-lilac">Roadmap</span>
            <h2 id="roadmap-heading">On the drawing board.</h2>
            <p className="section-lead">Planned for the next releases.</p>
          </div>
          <Link className="button-secondary" href="/roadmap">
            Detailed roadmap →
          </Link>
        </div>
        <RoadmapCards />
      </section>

      {/* AEO FAQ Section */}
      <section className="section-block section-divider" aria-label="Frequently asked questions">
        <FaqSection items={FAQ_ITEMS.slice(0, 5)} />
        <div className="button-row">
          <Link href="/faq" className="button-secondary">
            View all questions &amp; troubleshooting →
          </Link>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}

