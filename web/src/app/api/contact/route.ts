import { handleReport } from '../report/handler';

export const runtime = 'nodejs';
export const maxDuration = 30;

export function POST(request: Request) {
  return handleReport(request, {
    ...process.env,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  }, fetch, 'contact');
}
