import { Breadcrumbs } from '@/components/Breadcrumbs';
import { FeatureGrid } from '@/components/FeatureGrid';
import { CtaBanner } from '@/components/CtaBanner';
import { FORMATS, LIMITS, SHORTCUTS } from '@/config/site';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Features and keyboard shortcuts',
  description:
    'Explore SnapDrop screenshot annotations, screen recording, voice notes, Google Drive saves, keyboard shortcuts, and export formats.',
  path: '/features',
});

export default function FeaturesPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'Features', href: '/features' }]} />
        <h1 className="page-title">Capture, annotate, narrate, ship.</h1>
        <p className="section-lead">
          SnapDrop lets you mark up screenshots and screen recordings in your
          browser. Add a voice note and export one file, then download it or
          save it privately to a folder in Google Drive.
        </p>
      </section>
      <section className="section-block section-divider" aria-labelledby="features-heading">
        <h2 id="features-heading">Capture and editing tools</h2>
        <FeatureGrid />
      </section>
      <section id="shortcuts" className="section-block section-divider" aria-labelledby="shortcuts-heading">
        <h2 id="shortcuts-heading">Keyboard shortcuts</h2>
        <div className="table-wrap">
          <table className="brutal-table">
            <thead><tr><th scope="col">Operating system</th><th scope="col">Default shortcut</th><th scope="col">Notes</th></tr></thead>
            <tbody>
              {SHORTCUTS.map(({ os, shortcut, notes }) => (
                <tr key={os}><th scope="row">{os}</th><td><kbd>{shortcut}</kbd></td><td>{notes}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="section-block section-divider" aria-labelledby="formats-heading">
        <h2 id="formats-heading">Export formats</h2>
        <div className="table-wrap">
          <table className="brutal-table">
            <thead><tr><th scope="col">Capture</th><th scope="col">Output</th><th scope="col">Notes</th></tr></thead>
            <tbody>
              {FORMATS.map(({ input, output, notes }) => (
                <tr key={input}><th scope="row">{input}</th><td>{output}</td><td>{notes}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="section-block section-divider" aria-labelledby="limits-heading">
        <h2 id="limits-heading">Editor and history limits</h2>
        <div className="table-wrap">
          <table className="brutal-table">
            <thead><tr><th scope="col">Setting</th><th scope="col">Limit</th></tr></thead>
            <tbody>
              {LIMITS.map(({ item, limit }) => (
                <tr key={item}><th scope="row">{item}</th><td>{limit}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <CtaBanner />
    </>
  );
}
