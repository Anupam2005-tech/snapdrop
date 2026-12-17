import { BrowserInstallLink } from '@/components/BrowserInstall';
import Link from 'next/link';
import { Camera, Mic, MousePointer2 } from 'lucide-react';
import { CollabStage } from '@/components/hero/collab/CollabStage';
import { HeroMotion } from '@/components/hero/HeroMotion';
import { BrowserMarquee } from '@/components/BrowserMarquee';
import { ProductIcon } from '@/components/ProductIcon';
import { HomeCapabilities } from '@/components/HomeCapabilities';
import { HomeArtwork } from '@/components/HomeArtwork';
import { HomeWorkflow } from '@/components/HomeWorkflow';
import DotGrid from '@/components/ui/dot-grid';
import './home.css';
import { HomeSteps } from '@/components/HomeSteps';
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
            dotSize={1.2} gap={24} proximity={132} strength={0.32} bounce={0.28}
            tension={0.35} shockRadius={190} shockStrength={2.6} returnDuration={1.05}
            opacity={0.18} swell={0.4} stretch={0.16} glow={0.13} dpr={1.5} intro={false} />
          <div className="hero-copy">
            <h1 id="hero-heading" aria-label="Screenshots that explain themselves.">
              <span className="hero-line">Screenshots</span>{' '}
              <span className="hero-line hero-inline">
                that{' '}
                <span className="hero-inline-icon" aria-hidden="true">
                  <Camera className="hero-icon-capture" />
                  <MousePointer2 className="hero-icon-annotate" />
                  <Mic className="hero-icon-explain" />
                </span>{' '}
                <em className="hero-highlight">
                  explain<span className="hero-handles" aria-hidden="true"><i /><i /><i /><i /></span>
                </em>
              </span>{' '}
              <span className="hero-line">themselves.</span>
            </h1>
            <p className="hero-summary">Capture, annotate, add a voice note, and drop it privately into Google Drive.</p>
            <div className="button-row">
              <BrowserInstallLink className="button" arrow="→" />
              <a className="button-secondary" href="#watch-the-build">Watch the build <span aria-hidden="true">→</span></a>
            </div>
          </div>
          <CollabStage />
        </HeroMotion>
      </section>

      <section className="section-block home-section home-intro" aria-labelledby="tldr-heading">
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
          <HomeWorkflow />
        </div>
        <BrowserMarquee browsers={SUPPORTED_BROWSERS.map(({ name }) => name)} />
      </section>

      <section className="section-block home-section home-google" aria-labelledby="google-access-heading">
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
        <div className="home-google-footer">
          <p className="google-limited-use">
            SnapDrop&apos;s use and transfer to any other app of information received from Google APIs will adhere to the{' '}
            <a {...googlePolicy}>Google API Services User Data Policy</a>, including the Limited Use requirements.
          </p>
          <a {...googlePermissions}>Revoke anytime <span aria-hidden="true">→</span></a>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="section-block section-divider home-section home-capabilities" aria-labelledby="features-heading">
        <Reveal>
          <div className="section-header">
            <div>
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
        <HomeCapabilities />
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="section-block section-divider home-section home-how" aria-labelledby="workflow-heading">
        <Reveal>
          <div className="section-header">
            <div>
              <h2 id="workflow-heading">How SnapDrop works.</h2>
              <p className="section-lead">
                Capture, edit, and combine your notes in your browser before you export.
              </p>
            </div>
          </div>
        </Reveal>
        <HomeSteps />
      </section>

      {/* Origin Story / Journey Teaser */}
      <section id="journey" className="section-block section-divider home-section home-journey" aria-labelledby="journey-heading">
        <Reveal>
          <div className="callout-box home-journey-card">
            <div>
              <h2 id="journey-heading">From a shortcut to six <em className="accent">browsers.</em></h2>
              <p className="section-lead">
                I built SnapDrop to organize my screenshots, then added an editor,
                screen recording, and voice notes that travel with a capture.
              </p>
              <div className="button-row">
                <Link className="button" href="/journey">
                  Read Our Journey <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
            <ol className="home-journey-timeline">
              <li>Screenshot shortcut</li>
              <li>Annotation studio</li>
              <li>Recording, voice notes and Firefox</li>
            </ol>
          </div>
        </Reveal>
      </section>

      {/* Roadmap */}
      <section
        id="next"
        className="section-block section-divider home-section home-roadmap"
        aria-labelledby="roadmap-heading"
      >
        <Reveal>
          <div className="section-header">
            <div>
              <h2 id="roadmap-heading">What shipped &amp; what’s next.</h2>
              <p className="roadmap-count">{shippedCount} shipped · {upcomingCount} planned</p>
            </div>
            <Link className="button-secondary" href="/roadmap">
              Detailed roadmap <span aria-hidden="true">→</span>
            </Link>
          </div>
        </Reveal>
        <RoadmapCards />
      </section>

      {/* FAQ + PaperPlane CTA */}
      <section id="faq" className="section-block section-divider home-section home-faq" aria-label="Frequently asked questions">
        <Reveal>
          <FaqSection
            items={FAQ_ITEMS}
            eyebrow={null}
            initialVisibleCount={6}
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
