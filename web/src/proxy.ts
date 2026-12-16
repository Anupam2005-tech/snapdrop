import { NextResponse, type NextRequest } from 'next/server';

const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const SUSPICIOUS_PATH_RE = /(\.\.|%2e%2e|%00|\\x00|<script|javascript:)/i;

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!ALLOWED_METHODS.has(request.method) && !(request.method === 'POST' && (pathname === '/api/report' || pathname === '/api/contact' || /^\/api\/studio\/(exchange|logout|delete|session|drive-token|picker-ticket|analyze|feedback|withdraw)$/.test(pathname)))) {
    return new NextResponse('Method Not Allowed', {
      status: 405,
      headers: { Allow: 'GET, HEAD, OPTIONS' },
    });
  }

  if (SUSPICIOUS_PATH_RE.test(pathname) || SUSPICIOUS_PATH_RE.test(search)) {
    return new NextResponse('Bad Request', { status: 400 });
  }

  const response = NextResponse.next();
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

