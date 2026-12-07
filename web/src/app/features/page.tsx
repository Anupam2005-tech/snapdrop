import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { FeatureGrid } from '@/components/FeatureGrid';
import { WorkflowSteps } from '@/components/WorkflowSteps';
import { Reveal } from '@/components/Reveal';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Features, Voiceover & Shortcuts',
  description:
    'Explore SnapDrop v1.3 features: tab capture, annotation studio with adjustable brush & text sizes, mic voiceover embedded into a single file, screen recording, and multi-browser support for Chrome, Edge, Opera, Ulaa, Brave, and Firefox 140+.',
  path: '/features',
  keywords: [
    'voiceover screenshot Chrome extension',
    'annotate screen recording WebM',
    'Edge Brave Opera Ulaa Firefox extension',
  ],
});

export default function FeaturesPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Features', href: '/features' }]} />
        <span className="eyebrow">SnapDrop v1.3 Capabilities</span>
        <h1 className="page-title">Capture, annotate, narrate &amp; ship.</h1>
        <p className="section-lead">
          SnapDrop runs across Chrome, Edge, Opera, Ulaa, Brave, and Firefox
          140+—turning active tabs and screen recordings into annotated,
          voice-narrated handoffs in one single file.
        </p>
      </section>

      <section className="section-block section-divider" aria-label="Feature matrix">
        <FeatureGrid />
      </section>

      <section
        id="shortcuts"
        className="section-block section-divider"
        aria-labelledby="shortcuts-heading"
      >
        <Reveal>
          <div className="section-header">
            <div>
              <span className="eyebrow eyebrow-lilac">Keyboard, Sizes &amp; Formats</span>
              <h2 id="shortcuts-heading">Shortcuts, brush sizes &amp; export formats.</h2>
            </div>
          </div>

          <div className="cards-2">
            <div className="brutal-card">
              <h3>Default Keyboard Shortcuts</h3>
              <p>
                Trigger the screenshot studio from any normal webpage without
                opening the popup:
              </p>
              <ul className="card-list">
                <li>
                  <strong>macOS:</strong> <kbd>Cmd</kbd> + <kbd>Shift</kbd> +{' '}
                  <kbd>S</kbd>
                </li>
                <li>
                  <strong>Windows / Linux:</strong> <kbd>Ctrl</kbd> +{' '}
                  <kbd>Shift</kbd> + <kbd>S</kbd>
                </li>
                <li>
                  <strong>Rebind anytime:</strong>{' '}
                  <code>chrome://extensions/shortcuts</code> (or your browser’s
                  extension shortcuts page)
                </li>
              </ul>
              <p>
                Customize stroke thickness (1–28px) and annotation text size
                (12–72px) right inside both Screenshot Editor and Screen Recorder.
              </p>
            </div>

            <div className="brutal-card tone-lime">
              <h3>Supported Export Formats</h3>
              <p>
                Everything encodes locally inside your browser before saving or
                uploading to Drive:
              </p>
              <ul className="card-list">
                <li>
                  <strong>WebP / PNG / JPEG:</strong> Fast local image exports
                  for clean screenshots and redactions.
                </li>
                <li>
                  <strong>Single-File WebM (Image + Voiceover):</strong> When you
                  record a mic voice note on a screenshot, SnapDrop packages the
                  annotated image + voice audio into one single WebM file.
                </li>
                <li>
                  <strong>Single-File WebM (Screen Recording):</strong> Combines
                  screen video, live or post-recording mic voiceover, crops, and
                  annotations into one WebM (plus optional PNG frame snapshot).
                </li>
              </ul>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="section-block section-divider" aria-labelledby="pipeline-heading">
        <Reveal>
          <div className="section-header">
            <div>
              <span className="eyebrow">Architecture</span>
              <h2 id="pipeline-heading">Capture-to-Drive pipeline.</h2>
            </div>
          </div>
        </Reveal>
        <WorkflowSteps />
      </section>

      <section
        id="gemini-report"
        className="section-block section-divider"
        aria-labelledby="gemini-heading"
      >
        <Reveal>
          <div className="callout-box tone-lilac">
            <span className="card-badge">PROTOTYPE · DEVELOPER WORKFLOW</span>
            <h2 id="gemini-heading" style={{ marginTop: '0.4rem' }}>
              Optional Gemini Bug Report Generator
            </h2>
            <p className="section-lead">
              Click <strong>Report a bug</strong> from the popup to turn typed
              notes into an editable Markdown template. When running the local
              developer gateway (<code>node server/gemini.mjs</code> bound to{' '}
              <code>127.0.0.1:8787</code>), you can draft structured reports
              with Gemini and review every word before sharing.
            </p>
            <div className="button-row">
              <Link href="/install" className="button">
                Get SnapDrop <span aria-hidden="true">↘</span>
              </Link>
              <Link href="/privacy" className="button-secondary">
                Read Privacy Guarantees
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <CtaBanner />
    </>
  );
}
