import { siteText } from '@/lib/site-text';

export const dynamic = 'force-static';

export function GET() {
  return new Response(siteText(true), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
