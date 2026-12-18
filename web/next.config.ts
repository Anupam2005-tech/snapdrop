import type { NextConfig } from 'next';
import { ASSET_ORIGIN } from './src/config/assets';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function loadRootEnv(): void {
  const rootEnv = join(import.meta.dirname, '../.env');
  if (!existsSync(rootEnv)) return;
  const lines = readFileSync(rootEnv, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadRootEnv();

function readExtensionVersion(): string {
  const manifest = JSON.parse(
    readFileSync(join(import.meta.dirname, '../screenshare-ext/manifest.json'), 'utf8'),
  );
  if (typeof manifest.version !== 'string' || !manifest.version.trim()) {
    throw Error('SnapDrop extension manifest is missing a version.');
  }
  return manifest.version;
}

const isProd = process.env.NODE_ENV === 'production';
const challengeOrigin = 'https://challenges.cloudflare.com';
const tagOrigin = 'https://www.googletagmanager.com';
const analyticsOrigins = 'https://*.google-analytics.com https://*.analytics.google.com';

const cspDirectives = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"} ${challengeOrigin} ${tagOrigin}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  `img-src 'self' data: blob: ${analyticsOrigins} ${tagOrigin} https://sitepatent.com https://shipx.live ${ASSET_ORIGIN}`,
  `font-src 'self' data: https://fonts.gstatic.com ${ASSET_ORIGIN}`,
  `media-src 'self' ${ASSET_ORIGIN}`,
  "frame-src 'self' https://challenges.cloudflare.com",
  `connect-src 'self'${isProd ? '' : ' ws: wss:'} ${challengeOrigin} ${analyticsOrigins} ${tagOrigin}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isProd ? ['upgrade-insecure-requests'] : []),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: cspDirectives },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  trailingSlash: false,
  env: {
    NEXT_PUBLIC_APP_VERSION: readExtensionVersion(),
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || '',
  },
  turbopack: {
    root: import.meta.dirname,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: ['/icons/**', '/images/**'].map(path => new URL(ASSET_ORIGIN + path)),
  },
  async redirects() {
    return [{
      source: '/:path*',
      has: [{ type: 'host', value: 'www.sdrop.org' }],
      destination: 'https://sdrop.org/:path*',
      permanent: true,
    }];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: '/:asset(favicon\\.ico|favicon-48x48\\.png|favicon-96x96\\.png|snapdrop-logo\\.png|icon\\.svg)',
        headers: [{ key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' }],
      },
    ];
  },
};

export default nextConfig;
