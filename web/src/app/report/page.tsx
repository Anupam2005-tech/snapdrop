import { buildPageMetadata } from '@/lib/seo';
import { ReportForm } from './report-form';

export const metadata = buildPageMetadata({ title: 'Report a bug', path: '/report', description: 'Tell SnapDrop what happened so we can investigate.' });

export default function ReportPage() {
  return <section className="section-block report-page"><h1>Report a bug</h1>
    <p>Which browser were you using, what did you try, and what happened?</p>
    <ReportForm /></section>;
}
