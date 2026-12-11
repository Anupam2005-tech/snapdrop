import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../', import.meta.url).pathname;

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.next') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full));
    } else if (/\.(ts|tsx|js|mjs)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

const errors = [];

// 1. Check next.config.ts security headers
const nextConfig = readFileSync(join(root, 'next.config.ts'), 'utf8');
for (const required of [
  'poweredByHeader: false',
  'Content-Security-Policy',
  'Strict-Transport-Security',
  'X-Frame-Options',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
]) {
  if (!nextConfig.includes(required)) {
    errors.push(`next.config.ts missing required security setting: ${required}`);
  }
}

// 2. Check source files for unsafe patterns
const srcFiles = walk(join(root, 'src'));
for (const file of srcFiles) {
  const content = readFileSync(file, 'utf8');
  if (content.includes('dangerouslySetInnerHTML') && !file.endsWith('JsonLd.tsx')) {
    errors.push(`Unexpected dangerouslySetInnerHTML in ${file}`);
  }
  if (content.includes('target="_blank"') && !content.includes('noopener')) {
    errors.push(`target="_blank" without noopener in ${file}`);
  }
  if (/eval\(|new Function\(/.test(content)) {
    errors.push(`Forbidden dynamic code execution in ${file}`);
  }
  if (file.endsWith('.tsx') || file.endsWith('/config/site.ts')) {
    const copy = content.replace(/https?:\/\/[^\s"'<>]+/g, '');
    const staleBranding = /\b(?:Snapdrop|Snap Drop|SnapDrop Extension|SaaS|getAuthToken|deterministic|v1\.[34](?:\.\d+)?)\b|zero third-party media servers|Load SnapDrop in Chrome|Store link pending|Made with love|>\s*snapdrop\b/;
    const reviewedCopy = file.endsWith('/components/Footer.tsx') ? copy.replace('Made with love and passion by', '') : copy;
    if (staleBranding.test(reviewedCopy)) errors.push(`Stale product copy in ${file}`);
    if (!file.endsWith('/install/page.tsx') && !file.endsWith('/components/QuickStart.tsx') && /package-extension|screenshare-ext\//.test(copy)) {
      errors.push(`Developer-only instructions in ${file}`);
    }
  }
}

// 3. Check SEO / GEO / AEO deliverables exist
for (const rel of [
  'src/app/robots.ts',
  'src/app/sitemap.ts',
  'src/app/manifest.ts',
  'src/app/llms.txt/route.ts',
  'src/app/llms-full.txt/route.ts',
  'src/lib/seo.ts',
  'src/lib/security.ts',
]) {
  try {
    statSync(join(root, rel));
  } catch {
    errors.push(`Missing required SEO/GEO/Security file: ${rel}`);
  }
}

// 4. Verify every page.tsx calls buildPageMetadata (canonical + robots)
const pages = srcFiles.filter((f) => f.endsWith('/page.tsx'));
for (const page of pages) {
  const content = readFileSync(page, 'utf8');
  if (!content.includes('buildPageMetadata')) {
    errors.push(`Page missing buildPageMetadata (canonical/robots): ${page}`);
  }
}

if (errors.length > 0) {
  console.error('Security & SEO static audit failed:\n- ' + errors.join('\n- '));
  process.exit(1);
}

console.log(`Security & SEO static audit passed (${pages.length} routes checked, ${srcFiles.length} source files scanned).`);

