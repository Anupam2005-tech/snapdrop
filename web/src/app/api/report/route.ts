import { handleReport } from './handler';

export const runtime = 'nodejs';
export const maxDuration = 30;

export function POST(request: Request) {
  return handleReport(request, {
    ...process.env,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  });
}

export function GET() {
  return new Response(null, { status: 303, headers: { Location: '/report' } });
}
