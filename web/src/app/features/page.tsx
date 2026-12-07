import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { FeatureGrid } from '@/components/FeatureGrid';
import { WorkflowSteps } from '@/components/WorkflowSteps';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Features & Shortcuts',
  description:
    'Explore SnapDrop features: screenshot cropping and annotation, screen recording, nested Google Drive folder creation, WebP/PNG/JPEG conversion, private-by-default uploads, local history, and optional Gemini bug reports.',
  path: '/features',
  keywords: ['Chrome capture shortcuts', 'Google Drive folder autocomplete', 'WebP screenshot'],
});

export default function FeaturesPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Features', href: '/features' }]} />
        <span className="eyebrow">Extension Capabilities</span>
        <h1 className="page-title">Everything SnapDrop ships today.</h1>
        <p className="section-lead">
          Crop and annotate a screenshot before choosing where to save it, or
          record a tab, window or screen and download the video.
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
        <div className="section-header">
          <div>
            <span className="eyebrow eyebrow-lilac">Keyboard &amp; Formats</span>
            <h2 id="shortcuts-heading">Shortcuts &amp; format comparison.</h2>
          </div>
        </div>

        <div className="cards-2">
          <div className="brutal-card">
            <h3>Default Keyboard Shortcuts</h3>
            <p>
              Trigger a background capture from any normal webpage without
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
                <code>chrome://extensions/shortcuts</code>
              </li>
            </ul>
            <p>
              The shortcut opens the screenshot editor over the current webpage.
              Use Save to Drive in the editor to upload the image.
            </p>
          </div>

          <div className="brutal-card tone-lime">
            <h3>Supported Image Formats</h3>
            <p>
              Conversions happen locally inside Chrome’s offscreen canvas
              before upload:
            </p>
            <ul className="card-list">
              <li>
                <strong>WebP (Default):</strong> Best compression-to-sharpness
                ratio for fast Drive uploads.
              </li>
              <li>
                <strong>PNG:</strong> Lossless pixel fidelity for UI specs and
                typography audits.
              </li>
              <li>
                <strong>JPEG:</strong> Compact photographic output for
                media-heavy pages.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section-block section-divider" aria-labelledby="pipeline-heading">
        <div className="section-header">
          <div>
            <span className="eyebrow">Architecture</span>
            <h2 id="pipeline-heading">Capture-to-Drive pipeline.</h2>
          </div>
        </div>
        <WorkflowSteps />
      </section>

      <section
        id="gemini-report"
        className="section-block section-divider"
        aria-labelledby="gemini-heading"
      >
        <div className="callout-box tone-lilac">
          <span className="card-badge">PROTOTYPE · DEVELOPER WORKFLOW</span>
          <h2 id="gemini-heading" style={{ marginTop: '0.4rem' }}>
            Optional Gemini Bug Report Generator
          </h2>
          <p className="section-lead">
            Open <strong>Write a bug report</strong> from the popup to turn
            typed QA notes into an editable Markdown template. When running the
            local developer gateway (<code>node server/gemini.mjs</code> bound
            to <code>127.0.0.1:8787</code>), you can generate a draft with
            Gemini. The gateway needs a Gemini API key. In the extension,
            enter the separate gateway access token and review the notes
            you choose to send to Google.
          </p>
          <div className="button-row">
            <Link href="/install" className="button">
              Install Extension <span aria-hidden="true">↘</span>
            </Link>
            <Link href="/privacy" className="button-secondary">
              Read Privacy Guarantees
            </Link>
          </div>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}

