import { withStorage } from '@/lib/d1-store';
import { handleReport } from './handler';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(request: Request) {
  if (process.env.SNAPDROP_MAINTENANCE === '1') {
    return Response.json({ error: 'SnapDrop is switching storage. Try again shortly.' }, {
      status: 503, headers: { 'Retry-After': '300', 'Cache-Control': 'no-store' },
    });
  }
  try { return await withStorage(() => handleReport(request, process.env)); }
  catch { return Response.json({ error: 'Service unavailable' }, { status: 503 }); }
}

export function GET() {
  return new Response(null, { status: 303, headers: { Location: '/report' } });
}
