import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';

const routes = [
  { path: '/', canonical: 'https://snapdrop.app' },
  { path: '/features', canonical: 'https://snapdrop.app/features' },
  { path: '/install', canonical: 'https://snapdrop.app/install' },
  { path: '/docs/oauth', canonical: 'https://snapdrop.app/docs/oauth' },
  { path: '/roadmap', canonical: 'https://snapdrop.app/roadmap' },
  { path: '/faq', canonical: 'https://snapdrop.app/faq' },
  { path: '/privacy', canonical: 'https://snapdrop.app/privacy' },
];

for (const route of routes) {
  const res = await fetch(`${BASE}${route.path}`);
  assert.equal(res.status, 200, `${route.path} should return 200`);

  // Security headers
  assert.ok(res.headers.get('content-security-policy'), `${route.path} missing CSP`);
  assert.equal(res.headers.get('x-frame-options'), 'DENY', `${route.path} missing X-Frame-Options`);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff', `${route.path} missing X-Content-Type-Options`);
  assert.ok(res.headers.get('strict-transport-security'), `${route.path} missing HSTS`);
  assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(res.headers.get('x-powered-by'), null, 'X-Powered-By must be disabled');

  const html = await res.text();
  assert.ok(
    html.includes(`<link rel="canonical" href="${route.canonical}"`),
    `${route.path} missing canonical ${route.canonical}`
  );
  assert.ok(
    html.includes('name="robots"') && html.includes('index, follow'),
    `${route.path} missing robots meta tag`
  );
  assert.ok(
    html.includes('application/ld+json'),
    `${route.path} missing JSON-LD structured data`
  );
}

// Check robots.txt, sitemap.xml, llms.txt, opengraph-image
const robotsRes = await fetch(`${BASE}/robots.txt`);
assert.equal(robotsRes.status, 200);
const robotsTxt = await robotsRes.text();
assert.ok(robotsTxt.includes('Sitemap: https://snapdrop.app/sitemap.xml'));
assert.ok(robotsTxt.includes('GPTBot'));

const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
assert.equal(sitemapRes.status, 200);
const sitemapXml = await sitemapRes.text();
for (const route of routes) {
  const expectedLoc = route.canonical;
  assert.ok(sitemapXml.includes(expectedLoc), `sitemap missing ${expectedLoc}`);
}

const llmsRes = await fetch(`${BASE}/llms.txt`);
assert.equal(llmsRes.status, 200);
const llmsTxt = await llmsRes.text();
assert.ok(llmsTxt.includes('# SnapDrop'));

const ogRes = await fetch(`${BASE}/opengraph-image`);
assert.equal(ogRes.status, 200);
assert.ok(ogRes.headers.get('content-type')?.includes('image/png'));

// Security proxy checks: reject POST and path traversal
const postRes = await fetch(`${BASE}/`, { method: 'POST' });
assert.equal(postRes.status, 405, 'POST to static page must return 405');

const traversalRes = await fetch(`${BASE}/?q=..%2fetc%2fpasswd`);
assert.equal(traversalRes.status, 400, 'Suspicious query must return 400');

console.log(`Live verification passed across ${routes.length} routes + robots.txt + sitemap.xml + llms.txt + OG image + security probes.`);

