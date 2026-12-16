import { Breadcrumbs } from '@/components/Breadcrumbs';
import { FaqSection } from '@/components/FaqSection';
import { CtaBanner } from '@/components/CtaBanner';
import { buildPageMetadata } from '@/lib/seo';
import { FAQ_ITEMS } from '@/config/site';

export const metadata = buildPageMetadata('/faq');

export default function FaqPage() {
  return (
    <>
      <section className="section-block">
        <Breadcrumbs items={[{ label: 'FAQ', href: '/faq' }]} />
        <span className="eyebrow">Answers &amp; Diagnostics</span>
        <h1 className="page-title">SnapDrop FAQ &amp; <em className="accent">Troubleshooting.</em></h1>
        <p className="section-lead">
          Learn how to install SnapDrop, annotate screenshots, record your screen with audio, and save captures privately to Google Drive.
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
          <table className="site-table">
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
                <td>Open the listing for your browser and choose Add or Get. See <a href="/install">browser installation options</a>.</td>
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

