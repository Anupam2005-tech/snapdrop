/**
 * Security utilities for safe JSON-LD embedding and URL sanitization.
 */

const SAFE_EXTERNAL_PROTOCOLS = new Set(['https:', 'http:']);

/**
 * Serializes JSON-LD safely for inline <script type="application/ld+json"> tags,
 * neutralizing characters that could break out of the script context (XSS).
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Validates that a URL is either an internal relative path or an http(s) URL,
 * rejecting javascript:, data:, vbscript:, or protocol-relative bypasses.
 */
export function isSafeUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return SAFE_EXTERNAL_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function safeExternalLinkProps(url: string) {
  if (!isSafeUrl(url) || url.startsWith('/')) {
    throw new Error(`Invalid external URL: ${url}`);
  }
  return {
    href: url,
    target: '_blank' as const,
    rel: 'noopener noreferrer',
  };
}

