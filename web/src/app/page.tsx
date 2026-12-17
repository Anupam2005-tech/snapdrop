import { BrowserInstallLink } from '@/components/BrowserInstall';
import Link from 'next/link';
import { Camera, Mic, MousePointer2 } from 'lucide-react';
import { CollabStage } from '@/components/hero/collab/CollabStage';
import { HeroMotion } from '@/components/hero/HeroMotion';
import { BrowserMarquee } from '@/components/BrowserMarquee';
import { ProductIcon } from '@/components/ProductIcon';
import { HomeCapabilities } from '@/components/HomeCapabilities';
import { HomeArtwork } from '@/components/HomeArtwork';
import { HeroDots } from '@/components/hero/HeroDots';
import './home.css';
import { HomeScrollSteps } from '@/components/HomeScrollSteps';
import { HomeDemo } from '@/components/HomeDemo';
import { getSnapDropDemo } from '@/lib/demo';
import { RoadmapCards } from '@/components/RoadmapCards';
import { FaqSection } from '@/components/FaqSection';
import { CtaBanner } from '@/components/CtaBanner';
import { Reveal } from '@/components/Reveal';
import { buildPageMetadata } from '@/lib/seo';
import { FAQ_ITEMS, ROADMAP_ITEMS, SITE_META, SUPPORTED_BROWSERS } from '@/config/site';
import { JsonLd } from '@/components/JsonLd';
import { buildPageGraph } from '@/lib/application-schema';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata('/');

export default function HomePage() {
  const demo = getSnapDropDemo();
  const googlePermissions = safeExternalLinkProps('https://myaccount.google.com/permissions');
  const googlePolicy = safeExternalLinkProps('https://developers.google.com/terms/api-services-user-data-policy');
  const shippedCount = ROADMAP_ITEMS.filter((item) => item.status === 'shipped').length;
  const upcomingCount = ROADMAP_ITEMS.length - shippedCount;

  return (
    <>
      <JsonLd id="page-schema" data={buildPageGraph('/', [], demo)} />
      <section className="hero snapdrop-hero" aria-labelledby="hero-heading">
        <HeroMotion>
          <HeroDots />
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
            <p className="hero-summary">SnapDrop is a screenshot and screen recording extension for people who report bugs or share visual feedback in Chrome, Edge, Brave, Opera, Ulaa, and Firefox 140+.</p>
            <div className="button-row">
              <BrowserInstallLink className="button" arrow="→" />
              <a className="button-secondary" href="#watch-the-build">Watch demo <span aria-hidden="true">→</span></a>
            </div>
          </div>
          <CollabStage />
        </HeroMotion>
      </section>

      <section className="home-browsers" aria-label="Supported browsers">
        <BrowserMarquee browsers={SUPPORTED_BROWSERS.map(({ name }) => name)} />
      </section>

      <section id="watch-the-build" className="section-block home-section home-demo" aria-labelledby="demo-heading">
        <h2 id="demo-heading">See it in action</h2>
        <HomeDemo path={demo.path} poster={demo.poster} available={demo.available} />
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="section-block section-divider home-section home-how" aria-labelledby="workflow-heading">
        <Reveal>
          <div className="section-header">
            <div>
              <h2 id="workflow-heading">How SnapDrop works.</h2>
              <p className="section-lead">
                {SITE_META.descriptor}
              </p>
            </div>
          </div>
        </Reveal>
        <HomeScrollSteps />
        <p className="home-workflow-note">Screenshot and recording edits happen in your browser. Drive saves are private unless you choose link sharing.</p>
        <div className="home-workflow-note intro-ai">
          <span className="product-icon"><ProductIcon name="ai-annotations" /></span>
          <p><strong>Optional AI</strong> suggests text annotations for visible software issues. SnapDrop does not generate or distribute AI-generated images or video, including non-consensual intimate imagery.</p>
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
          <div className="home-google-links">
            <a {...googlePermissions}>Revoke anytime <span aria-hidden="true">→</span></a>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
          </div>
        </div>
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
        <p id="journey" className="home-origin-line">
          From a screenshot shortcut to capture tools for six browsers.{' '}
          <Link href="/journey">Read Our Journey <span aria-hidden="true">→</span></Link>
        </p>
      </section>

      {/* FAQ */}
      <section id="faq" className="section-block section-divider home-section home-faq" aria-label="Frequently asked questions">
        <Reveal>
          <FaqSection
            items={FAQ_ITEMS}
            initialVisibleCount={6}
            eyebrow={null}
            footer={
              <Link href="/faq" className="button-secondary">
                View all questions &amp; troubleshooting <span aria-hidden="true">→</span>
              </Link>
            }
          />
        </Reveal>
      </section>

      <div className="home-final-cta"><CtaBanner arrow="→" /></div>
    </>
  );
}
