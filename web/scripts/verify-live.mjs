import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const CANONICAL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sdrop.org').replace(/\/+$/, '');

const routes = ['/', '/journey', '/features', '/install', '/docs/oauth', '/roadmap', '/faq', '/report', '/privacy', '/terms']
  .map((path) => ({ path, canonical: `${CANONICAL}${path === '/' ? '' : path}` }));

for (const route of routes) {
  const res = await fetch(`${BASE}${route.path}`, { redirect: 'manual' });
  assert.equal(res.status, 200, `${route.path} should return 200`);

  // Security headers
  assert.ok(res.headers.get('content-security-policy'), `${route.path} missing CSP`);
  assert.equal(res.headers.get('x-frame-options'), 'DENY', `${route.path} missing X-Frame-Options`);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff', `${route.path} missing X-Content-Type-Options`);
  assert.ok(res.headers.get('strict-transport-security'), `${route.path} missing HSTS`);
  assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(res.headers.get('x-powered-by'), null, 'X-Powered-By must be disabled');

  const html = await res.text();
  if (route.path === '/') {
    assert.match(html, /<h1 id="hero-heading">SnapDrop<\/h1>/);
    assert.ok(html.includes('Capture screenshots and record your screen'));
    assert.ok(html.includes('href="/privacy"'));
  }
  if (route.path === '/privacy') {
    for (const text of ['Google sign-in and Drive access', 'drive.file', 'Limited Use requirements', 'Cloudflare Workers AI', 'Access, deletion, and privacy questions']) {
      assert.ok(html.includes(text), `Privacy policy missing ${text}`);
    }
  }
  const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0];
  assert.ok(footer?.includes('Made with love and passion by') && footer.includes('Anupam'));
  assert.doesNotMatch(footer, /href="\/(?:sitemap\.xml|llms\.txt)"/);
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
assert.ok(robotsTxt.includes(`Sitemap: ${CANONICAL}/sitemap.xml`));
assert.doesNotMatch(robotsTxt, /Disallow: \/_next\//);
assert.ok(robotsTxt.includes('GPTBot'));

const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
assert.equal(sitemapRes.status, 200);
const sitemapXml = await sitemapRes.text();
for (const route of routes) {
  const expectedLoc = route.canonical;
  assert.ok(sitemapXml.includes(`<loc>${expectedLoc}</loc>`), `sitemap missing ${expectedLoc}`);
}

const llmsRes = await fetch(`${BASE}/llms.txt`);
assert.equal(llmsRes.status, 200);
const llmsTxt = await llmsRes.text();
assert.ok(llmsTxt.includes('# SnapDrop'));

const ogRes = await fetch(`${BASE}/opengraph-image`);
assert.equal(ogRes.status, 200);
assert.ok(ogRes.headers.get('content-type')?.includes('image/png'));

// Security proxy check: this documentation site accepts only read requests.
const postRes = await fetch(`${BASE}/`, { method: 'POST' });
assert.equal(postRes.status, 405, 'POST to static page must return 405');

console.log(`Live verification passed across ${routes.length} routes, footer, crawler files, OG image and method policy.`);

