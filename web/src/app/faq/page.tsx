import { Breadcrumbs } from '@/components/Breadcrumbs';
import { FaqSection } from '@/components/FaqSection';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { FAQ_ITEMS } from '@/config/site';

export const metadata = buildPageMetadata({
  title: 'FAQ & Troubleshooting',
  description:
    'Answers to common SnapDrop questions about browsers, Google sign-in and Drive access, private captures, AI annotations, and keyboard shortcuts.',
  path: '/faq',
});

export default function FaqPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'FAQ', href: '/faq' }]} />
        <span className="eyebrow">Answers &amp; Diagnostics</span>
        <h1 className="page-title">FAQ &amp; Troubleshooting.</h1>
        <p className="section-lead">
          Find answers about SnapDrop’s capture tools, browser installation, Google sign-in, and how your data is used.
        </p>
      </section>

      <section className="section-block section-divider" aria-label="Questions and answers">
        <FaqSection items={FAQ_ITEMS} heading="All questions." />
      </section>

      <section className="section-block section-divider" aria-labelledby="trouble-heading">
        <span className="eyebrow eyebrow-lilac">Troubleshooting</span>
        <h2 id="trouble-heading" style={{ marginBottom: '1.25rem' }}>
          Common issues &amp; fixes
        </h2>
        <div className="table-wrap">
          <table className="brutal-table">
            <thead>
              <tr>
                <th>Symptom</th>
                <th>Cause &amp; Resolution</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Google says access is blocked</th>
                <td>Check the account you selected. During Google’s OAuth testing period, sign-in is limited to approved test accounts. See the <a href="/docs/oauth">Google sign-in guide</a>.</td>
              </tr>
              <tr>
                <th scope="row">Browser cannot load the extension</th>
                <td>Extract the package for your browser and select the folder containing <code>manifest.json</code>. Follow the <a href="/install">installation instructions</a>.</td>
              </tr>
              <tr>
                <th scope="row">The capture editor cannot open</th>
                <td>Test on a regular webpage. Internal browser pages and extension stores restrict what extensions can do.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}

