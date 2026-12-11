import Link from 'next/link';
import { CollabStage } from '@/components/hero/collab/CollabStage';
import { BrowserIcon } from '@/components/BrowserIcon';
import { QuickStart } from '@/components/QuickStart';
import { FeatureGrid } from '@/components/FeatureGrid';
import { BrowserMatrix } from '@/components/BrowserMatrix';
import { DiaText } from '@/components/ui/text-dia';
import { HowItWorks } from '@/components/ui/how-it-works';
import { RoadmapCards } from '@/components/RoadmapCards';
import { FaqSection } from '@/components/FaqSection';
import { CtaBanner } from '@/components/CtaBanner';
import { Reveal } from '@/components/Reveal';
import { buildPageMetadata } from '@/lib/seo';
import { archiveName, FAQ_ITEMS, SITE_META, SITE_URL, SUPPORTED_BROWSERS } from '@/config/site';
import { JsonLd } from '@/components/JsonLd';
import { applicationSchema } from '@/lib/application-schema';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata('/');

export default function HomePage() {
  const googlePermissions = safeExternalLinkProps('https://myaccount.google.com/permissions');
  const googlePolicy = safeExternalLinkProps('https://developers.google.com/terms/api-services-user-data-policy');

  return (
    <>
      <JsonLd id="home-schema" data={[
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE_META.name,
          alternateName: SITE_META.alternateName,
          url: SITE_URL,
          description: SITE_META.descriptor,
          inLanguage: 'en-US',
        },
        {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: SITE_META.author.name,
          url: SITE_META.author.githubUrl,
        },
        applicationSchema,
      ]} />
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <span className="eyebrow"><i className="release-dot" aria-hidden="true" /> v{SITE_META.version} · Browser extension</span>
          <h1 id="hero-heading">Screenshots that <em className="accent"><DiaText words={['explain', 'describe', 'clarify']} /></em> themselves.</h1>
          <p className="hero-summary">Capture, annotate, add a voice note, and drop it privately into Google Drive.</p>
          <div className="button-row">
            <Link className="button" href="/install">Get SnapDrop <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 4 8 8m0-6v6H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></Link>
            <a className="button-secondary" href="#watch-the-build">Watch the build <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3.3a.6.6 0 0 1 .94-.5l7.1 4.7a.6.6 0 0 1 0 1l-7.1 4.7a.6.6 0 0 1-.94-.5z" /></svg></a>
          </div>
          <div className="browser-strip" aria-label="Supported browsers">
            {SUPPORTED_BROWSERS.map(({ name }) => (
              <span key={name} className="browser-chip"><BrowserIcon name={name} />{name}</span>
            ))}
          </div>
          <p className="hero-public">This website is public. You don&apos;t need to sign in to read about SnapDrop.</p>
        </div>
        <CollabStage />
      </section>

      {/* AEO Direct-Answer Summary */}
      <section className="section-block section-divider" aria-labelledby="tldr-heading">
        <Reveal>
          <div className="callout-box tone-lime">
            <h2 id="tldr-heading">What is <em className="accent">SnapDrop?</em></h2>
            <p className="section-lead">
              {SITE_META.descriptor}
            </p>
            <p>
              Optional AI suggests text annotations for visible software issues.
              SnapDrop does not generate or distribute AI-generated images or video,
              including non-consensual intimate imagery. See the{' '}
              <Link href="/privacy">Privacy Policy</Link> and{' '}
              <Link href="/terms">Terms of Service</Link>.
            </p>
          </div>
        </Reveal>
      </section>

      <section className="section-block section-divider" aria-labelledby="google-access-heading">
        <h2 id="google-access-heading">Why SnapDrop asks for Google access</h2>
        <ul className="card-list">
          <li><strong>Google sign-in.</strong> The extension uses your unique Google account ID to start a session before you capture or record. It requests <code>openid</code>.</li>
          <li><strong>Google Drive.</strong> When you connect Google Drive during sign-in or later, SnapDrop requests <code>drive.file</code> to work with files and folders it creates or that you select. Link sharing is optional.</li>
          <li>SnapDrop does not sell Google user data, use it for advertising, or use it to train AI models. You can withdraw access in <a {...googlePermissions}>Google Account Permissions</a>.</li>
        </ul>
        <p>
          SnapDrop&apos;s use and transfer to any other app of information received from Google APIs will adhere to the{' '}
          <a {...googlePolicy}>Google API Services User Data Policy</a>, including the Limited Use requirements.
        </p>
        <p>
          Read the <Link href="/privacy">Privacy Policy</Link> and <Link href="/terms">Terms of Service</Link>.
          For questions, {SITE_META.supportEmail
            ? <a href={`mailto:${SITE_META.supportEmail}`}>{SITE_META.supportEmail}</a>
            : <Link href="/report">contact SnapDrop</Link>}.
        </p>
      </section>

      {/* Key Features */}
      <section className="section-block section-divider" aria-labelledby="features-heading">
        <Reveal>
          <div className="section-header">
            <div>
              <span className="eyebrow eyebrow-lilac">Capabilities</span>
              <h2 id="features-heading">Built for fast visual <em className="accent">handoffs.</em></h2>
              <p className="section-lead">
                Full annotation studio, single-file voiceover embedding, screen
                recording, and private-by-default Google Drive sync.
              </p>
            </div>
            <Link className="button-secondary" href="/features">
              All features <span aria-hidden="true">→</span>
            </Link>
          </div>
        </Reveal>
        <FeatureGrid bento />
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
              Browser setup <span aria-hidden="true">→</span>
            </Link>
          </div>
        </Reveal>
        <BrowserMatrix />
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="section-block section-divider" aria-labelledby="workflow-heading">
        <Reveal>
          <div className="section-header">
            <div>
              <span className="eyebrow eyebrow-lilac">Workflow</span>
              <h2 id="workflow-heading">How SnapDrop works.</h2>
              <p className="section-lead">
                Capture, edit, and combine your notes in your browser before you export.
              </p>
            </div>
          </div>
        </Reveal>
        <HowItWorks />
      </section>

      <section className="section-block" aria-labelledby="privacy-band">
        <div className="callout-box tone-lilac">
          <h2 id="privacy-band">Private by <em className="accent">default.</em></h2>
          <ul className="card-list">
            <li>Your Drive saves are private unless you choose link sharing.</li>
            <li>Screenshot and recording edits are processed in your browser.</li>
            <li>Optional AI suggests text annotations for visible issues.</li>
          </ul>
          <Link href="/privacy">Read the Privacy Policy <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      {/* Origin Story / Journey Teaser */}
      <section className="section-block section-divider" aria-labelledby="journey-heading">
        <Reveal>
          <div className="callout-box tone-lilac">
            <span className="card-badge">Origin story</span>
            <h2 id="journey-heading" style={{ marginTop: '0.4rem' }}>
              From a shortcut to six <em className="accent">browsers.</em>
            </h2>
            <p className="section-lead">
              I built SnapDrop to organize my screenshots, then added an editor,
              screen recording, and voice notes that travel with a capture.
            </p>
            <div className="mini-timeline"><span>Screenshot shortcut</span><span>Annotation studio</span><span>Recording, voice notes and Firefox</span></div>
            <div className="button-row">
              <Link className="button" href="/journey">
                Read Our Journey <span aria-hidden="true">↘</span>
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="section-block section-divider" aria-labelledby="quick-heading">
        <div className="section-header"><h2 id="quick-heading">Quick <em className="accent">start.</em></h2></div>
        <QuickStart repo={SITE_META.repo} archives={[archiveName('chromium'), archiveName('firefox')]} />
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
              <p className="section-lead">See what is available today and what is planned.</p>
            </div>
            <Link className="button-secondary" href="/roadmap">
              Detailed roadmap <span aria-hidden="true">→</span>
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
              View all questions &amp; troubleshooting <span aria-hidden="true">→</span>
            </Link>
          </div>
        </Reveal>
      </section>

      <CtaBanner />
    </>
  );
}
