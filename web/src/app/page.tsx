import { TURNSTILE_SITE_KEY } from '@/config/turnstile';
import { BrowserInstallLink } from '@/components/BrowserInstall';
import Image from 'next/image';
import Link from 'next/link';
import { ASSET_ORIGIN } from '@/config/assets';
import { CollabStage } from '@/components/hero/collab/CollabStage';
import { HeroMotion } from '@/components/hero/HeroMotion';
import { BrowserMarquee } from '@/components/BrowserMarquee';
import { HomeCapabilities } from '@/components/HomeCapabilities';
import { HeroDots } from '@/components/hero/HeroDots';
import './home.css';
import { HomeScrollSteps } from '@/components/HomeScrollSteps';
import { HomeScrollEffects } from '@/components/HomeScrollEffects';
import { WatchDemoButton } from '@/components/HomeDemo';
import { getSnapDropDemo } from '@/lib/demo';
import RoadmapMorph from '@/components/RoadmapMorph';
import { FaqSection } from '@/components/FaqSection';
import { PaperPlane } from '@/components/ui/paper-plane';
import { CtaBanner } from '@/components/CtaBanner';
import { Reveal } from '@/components/Reveal';
import { buildPageMetadata } from '@/lib/seo';
import { FAQ_ITEMS, SITE_META, SUPPORTED_BROWSERS } from '@/config/site';
import { JsonLd } from '@/components/JsonLd';
import { buildPageGraph } from '@/lib/application-schema';
import { safeExternalLinkProps } from '@/lib/security';

export const metadata = buildPageMetadata('/');

export default function HomePage() {
  const demo = getSnapDropDemo();
  const googlePermissions = safeExternalLinkProps('https://myaccount.google.com/permissions');
  const googlePolicy = safeExternalLinkProps('https://developers.google.com/terms/api-services-user-data-policy');

  return (
    <>
      <HomeScrollEffects />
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
                  <Image unoptimized src={`${ASSET_ORIGIN}/images/cam.svg`} alt="" width={72} height={72} className="hero-icon-capture" />
                  <Image unoptimized src={`${ASSET_ORIGIN}/images/cursor.svg`} alt="" width={72} height={72} className="hero-icon-annotate" />
                  <Image unoptimized src={`${ASSET_ORIGIN}/images/mic.svg`} alt="" width={72} height={72} className="hero-icon-explain" />
                </span>{' '}
                <em className="hero-highlight">
                  explain<span className="hero-handles" aria-hidden="true"><i /><i /><i /><i /></span>
                </em>
              </span>{' '}
              <span className="hero-line">themselves.</span>
            </h1>
            <p className="hero-summary">SnapDrop is a screenshot and screen recording extension for people who report bugs or share visual feedback in Chrome, Edge, Brave, Ulaa, and Firefox 140+.</p>
            <div className="button-row">
              <BrowserInstallLink className="button" arrow="→" />
              <WatchDemoButton path={demo.path} fallbackPath={demo.fallbackPath} poster={demo.poster} available={demo.available} />
            </div>
          </div>
          <CollabStage />
        </HeroMotion>
      </section>

      <section className="home-browsers" aria-label="Supported browsers">
        <BrowserMarquee browsers={SUPPORTED_BROWSERS.map(({ name }) => name)} />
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
        <p className="home-workflow-note home-workflow-ai">
          Optional AI suggests text annotations for visible software issues. SnapDrop does not generate or distribute AI-generated images or video, including non-consensual intimate imagery.
        </p>
        <p className="home-workflow-note">Screenshot and recording edits happen in your browser. Drive saves are private unless you choose link sharing.</p>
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
          </div>
        </Reveal>
        <HomeCapabilities />
      </section>

      <section className="section-block home-section home-google" aria-labelledby="google-access-heading">
        <div className="home-google-layout">
          <div className="home-google-intro">
            <h2 id="google-access-heading">Why SnapDrop asks for Google access</h2>
            <p className="section-lead">
              SnapDrop requests only the minimum scopes needed to sign you in and save to folders you choose.
            </p>
            <p className="google-limited-use">
              SnapDrop&apos;s use and transfer to any other app of information received from Google APIs will adhere to the{' '}
              <a {...googlePolicy}>Google API Services User Data Policy</a>, including the Limited Use requirements.
            </p>
            <div className="home-google-links">
              <a {...googlePermissions}>Revoke anytime <span aria-hidden="true">→</span></a>
              <Link href="/docs/oauth">OAuth guide <span aria-hidden="true">→</span></Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Service</Link>
            </div>
          </div>

          <div className="google-scope-panel">
            <article className="google-scope-row">
              <div className="google-scope-visual">
                <Image unoptimized src={`${ASSET_ORIGIN}/images/google-signin.svg`} alt="Google sign-in card" width={240} height={180} />
              </div>
              <div className="google-scope-body">
                <div className="google-scope-title">
                  <h3>Google sign-in</h3>
                  <code>openid</code>
                </div>
                <p>SnapDrop asks you to sign in before you capture or record.</p>
                <ul>
                  <li><span aria-hidden="true" className="scope-can">✓</span><span><strong>Can:</strong> Use your Google account ID to start a session.</span></li>
                  <li><span aria-hidden="true" className="scope-cannot">✕</span><span><strong>Can’t:</strong> Access Drive files through this scope.</span></li>
                </ul>
              </div>
            </article>
            <article className="google-scope-row">
              <div className="google-scope-visual">
                <Image unoptimized src={`${ASSET_ORIGIN}/images/google-drive.svg`} alt="Google Drive folder card" width={240} height={180} />
              </div>
              <div className="google-scope-body">
                <div className="google-scope-title">
                  <h3>Google Drive</h3>
                  <code>drive.file</code>
                </div>
                <p>SnapDrop requests this scope when you connect Drive. Link sharing is optional.</p>
                <ul>
                  <li><span aria-hidden="true" className="scope-can">✓</span><span><strong>Can:</strong> Work with files and folders it creates or you select.</span></li>
                  <li><span aria-hidden="true" className="scope-cannot">✕</span><span><strong>Can’t:</strong> Access every file in your Drive.</span></li>
                </ul>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Roadmap */}
      <RoadmapMorph />
      <p id="journey" className="home-origin-line">
        From a screenshot shortcut to capture tools for five browsers.{' '}
        <Link href="/journey">Read Our Journey <span aria-hidden="true">→</span></Link>
      </p>

      {/* FAQ + PaperPlane CTA */}
      <section id="faq" className="section-block section-divider home-section home-faq" aria-label="Frequently asked questions">
        <Reveal>
          <FaqSection
            items={FAQ_ITEMS.slice(0, 6)}
            eyebrow="FAQ"
            cta={
              <div className="home-faq-contact">
                <p className="home-faq-contact-lead">
                  Still have questions? Send us a note
                </p>
                <PaperPlane
                  to="SnapDrop"
                  accent="#4f2bd4"
                  watermark={false}
                  sentTitle="Your letter is in the air"
                  placeholder="Write anything — a hello, a bug, an idea…"
                  turnstileSiteKey={TURNSTILE_SITE_KEY}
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
