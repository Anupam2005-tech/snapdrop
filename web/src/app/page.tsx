import { BrowserInstallLink } from '@/components/BrowserInstall';
import Link from 'next/link';
import Image from 'next/image';
import { CollabStage } from '@/components/hero/collab/CollabStage';
import { HeroMotion } from '@/components/hero/HeroMotion';
import { BrowserMarquee } from '@/components/BrowserMarquee';
import { ProductIcon } from '@/components/ProductIcon';
import { FeatureGrid } from '@/components/FeatureGrid';
import { HomeArtwork } from '@/components/HomeArtwork';
import { WorkflowRing } from '@/components/WorkflowRing';
import DotGrid from '@/components/ui/dot-grid';
import './home.css';
import { HowItWorks } from '@/components/ui/how-it-works';
import { RoadmapCards } from '@/components/RoadmapCards';
import { FaqSection } from '@/components/FaqSection';
import { PaperPlane } from '@/components/ui/paper-plane';
import { CtaBanner } from '@/components/CtaBanner';
import { Reveal } from '@/components/Reveal';
import { buildPageMetadata } from '@/lib/seo';
import { FAQ_ITEMS, ROADMAP_ITEMS, SITE_META, SUPPORTED_BROWSERS } from '@/config/site';
import { JsonLd } from '@/components/JsonLd';
import { applicationSchema, authorSchema, websiteSchema } from '@/lib/application-schema';
import { safeExternalLinkProps } from '@/lib/security';

const captureFlow = [
  { label: 'Capture', icon: 'capture', description: 'Grab a screenshot or record your screen.' },
  { label: 'Annotate', icon: 'annotate', description: 'Point out what matters.' },
  { label: 'Voice', icon: 'voiceover', description: 'Add context in your own words.' },
  { label: 'Drive', icon: 'drive', description: 'Save privately to Google Drive.' },
] as const;

export const metadata = buildPageMetadata('/');

export default function HomePage() {
  const googlePermissions = safeExternalLinkProps('https://myaccount.google.com/permissions');
  const googlePolicy = safeExternalLinkProps('https://developers.google.com/terms/api-services-user-data-policy');
  const shippedCount = ROADMAP_ITEMS.filter((item) => item.status === 'shipped').length;
  const upcomingCount = ROADMAP_ITEMS.length - shippedCount;

  return (
    <>
      <JsonLd id="home-schema" data={[websiteSchema, authorSchema, applicationSchema]} />
      <section className="hero snapdrop-hero" aria-labelledby="hero-heading">
        <HeroMotion>
          <DotGrid className="landing-dot-grid" baseColor="#a9a5c3" activeColor="#8066db"
            dotSize={1.65} gap={22.35} proximity={132} strength={0.32} bounce={0.28}
            tension={0.35} shockRadius={190} shockStrength={2.6} returnDuration={1.05}
            opacity={0.43} swell={0.4} stretch={0.16} glow={0.13} dpr={1.5} intro={false} />
          <div className="hero-copy">
            <h1 id="hero-heading" aria-label="Screenshots that explain themselves.">
              Screenshots that{' '}
              <span className="hero-inline">
                <span className="hero-inline-icon" aria-hidden="true">
                  <Image className="hero-icon-capture" src="/cam.svg" alt="" width={120} height={140} loading="eager" />
                  <Image className="hero-icon-annotate" src="/cursor.svg" alt="" width={120} height={140} loading="eager" />
                  <Image className="hero-icon-explain" src="/mic.svg" alt="" width={120} height={140} loading="eager" />
                </span>
                <em className="hero-highlight">explain</em>
              </span>{' '}
              themselves.
            </h1>
            <p className="hero-summary">Capture, annotate, add a voice note, and drop it privately into Google Drive.</p>
            <div className="button-row">
              <BrowserInstallLink className="button" />
              <a className="button-secondary" href="#watch-the-build">Watch the build <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3.3a.6.6 0 0 1 .94-.5l7.1 4.7a.6.6 0 0 1 0 1l-7.1 4.7a.6.6 0 0 1-.94-.5z" /></svg></a>
            </div>
          </div>
          <CollabStage />
        </HeroMotion>
        <BrowserMarquee browsers={SUPPORTED_BROWSERS.map(({ name }) => name)} />
      </section>

      <section className="section-block" aria-labelledby="tldr-heading">
        <div className="callout-box intro-card">
          <div className="intro-copy">
            <h2 id="tldr-heading">What is <em className="home-accent">SnapDrop?</em></h2>
            <p className="intro-lead">{SITE_META.descriptor}</p>
            <p className="intro-privacy">Screenshot and recording edits happen in your browser. Drive saves are private unless you choose link sharing.</p>
            <div className="intro-ai">
              <span className="product-icon"><ProductIcon name="ai-annotations" /></span>
              <p><strong>Optional AI</strong> suggests text annotations for visible software issues. SnapDrop does not generate or distribute AI-generated images or video, including non-consensual intimate imagery.</p>
            </div>
            <div className="intro-legal">
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Service</Link>
            </div>
          </div>
          <WorkflowRing steps={captureFlow} />
        </div>
      </section>

      <section className="section-block" aria-labelledby="google-access-heading">
        <div className="section-header">
          <h2 id="google-access-heading">Why SnapDrop asks for Google access</h2>
        </div>
        <div className="google-scope-grid">
          <article className="site-card google-scope">
            <HomeArtwork icon="key" />
            <div className="google-scope-title">
              <h3>Google sign-in</h3>
              <code>openid</code>
            </div>
            <p>SnapDrop asks you to sign in before you capture or record.</p>
            <ul>
              <li><span aria-hidden="true" className="scope-can">✓</span><span><strong>Can:</strong> Use your Google account ID to start a session.</span></li>
              <li><span aria-hidden="true" className="scope-cannot">✕</span><span><strong>Can’t:</strong> Access Drive files through this scope.</span></li>
            </ul>
          </article>
          <article className="site-card google-scope">
            <HomeArtwork icon="drive" />
            <div className="google-scope-title">
              <h3>Google Drive</h3>
              <code>drive.file</code>
            </div>
            <p>SnapDrop requests this scope when you connect Drive. Link sharing is optional.</p>
            <ul>
              <li><span aria-hidden="true" className="scope-can">✓</span><span><strong>Can:</strong> Work with files and folders it creates or you select.</span></li>
              <li><span aria-hidden="true" className="scope-cannot">✕</span><span><strong>Can’t:</strong> Access every file in your Drive.</span></li>
            </ul>
          </article>
        </div>
        <div className="google-revoke">
          <a {...googlePermissions}>Revoke anytime <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 12 8-8m-6 0h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
        </div>
        <p className="google-limited-use">
          SnapDrop&apos;s use and transfer to any other app of information received from Google APIs will adhere to the{' '}
          <a {...googlePolicy}>Google API Services User Data Policy</a>, including the Limited Use requirements.
        </p>
      </section>

      {/* Key Features */}
      <section id="features" className="section-block section-divider" aria-labelledby="features-heading">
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

      {/* Origin Story / Journey Teaser */}
      <section id="journey" className="section-block section-divider" aria-labelledby="journey-heading">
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

      {/* Roadmap */}
      <section
        id="next"
        className="section-block section-divider"
        aria-labelledby="roadmap-heading"
      >
        <Reveal>
          <div className="section-header">
            <div>
              <h2 id="roadmap-heading">What shipped &amp;<br /><em className="accent">what’s next.</em></h2>
              <p className="roadmap-count">{shippedCount} shipped · {upcomingCount} next</p>
            </div>
            <Link className="button-secondary" href="/roadmap">
              Detailed roadmap <span aria-hidden="true">→</span>
            </Link>
          </div>
        </Reveal>
        <RoadmapCards />
      </section>

      {/* FAQ + PaperPlane CTA */}
      <section id="faq" className="section-block section-divider" aria-label="Frequently asked questions">
        <Reveal>
          <FaqSection
            items={FAQ_ITEMS.slice(0, 10)}
            includeSchema={false}
            cta={
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <p style={{ margin: 0, fontSize: '1.125rem', fontWeight: 650, letterSpacing: '-0.02em', color: 'var(--ink)' }}>
                  Still have questions? Send us a note
                </p>
                <PaperPlane
                  to="SnapDrop"
                  watermark={false}
                  sentTitle="Your letter is in the air"
                  placeholder="Write anything — a hello, a bug, an idea…"
                />
              </div>
            }
            footer={
              <Link href="/faq" className="button-secondary">
                View all questions &amp; troubleshooting <span aria-hidden="true">→</span>
              </Link>
            }
          />
        </Reveal>
      </section>

      <CtaBanner />
    </>
  );
}
