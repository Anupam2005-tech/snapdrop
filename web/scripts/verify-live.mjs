import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const CANONICAL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sdrop.org').replace(/\/+$/, '');
const paths = ['/', '/journey', '/features', '/install', '/docs/oauth', '/roadmap', '/faq', '/report', '/privacy', '/terms', '/changelog'];
const contents = new Map();
const images = new Set();
const metadataRows = [];
const htmlText = (value) => value.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&quot;', '"');

for (const path of paths) {
  const response = await fetch(BASE + path, { redirect: 'manual' });
  assert.equal(response.status, 200, path + ' should return 200 directly');
  for (const header of ['content-security-policy', 'strict-transport-security']) {
    assert.ok(response.headers.get(header), path + ' missing ' + header);
  }
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(response.headers.get('x-powered-by'), null);

  const html = await response.text();
  contents.set(path, html);
  const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0];
  const main = html.match(/<main[^>]*>[\s\S]*?<\/main>/)?.[0];
  assert.ok(footer?.includes('Made with love and passion by') && footer.includes('Anupam'));
  assert.match(footer, /href="\/privacy"[^>]*>Privacy Policy/);
  assert.match(footer, /href="\/terms"[^>]*>Terms of Service/);
  assert.doesNotMatch(footer, /href="\/(?:sitemap\.xml|llms(?:-full)?\.txt)"/);
  assert.ok(main, path + ' missing main landmark');
  assert.equal([...main.matchAll(/<h1(?:\s|>)/g)].length, 1, path + ' H1 count');

  const canonical = path === '/' ? CANONICAL : CANONICAL + path;
  assert.ok(html.includes(`<link rel="canonical" href="${canonical}"`), path + ' canonical');
  const title = htmlText(html.match(/<title>([^<]+)<\/title>/)?.[1] || '');
  const description = htmlText(html.match(/<meta name="description" content="([^"]+)"/)?.[1] || '');
  assert.ok(title.includes('SnapDrop') && title.length <= 60, path + ' title: ' + title);
  assert.ok(description.length && description.length <= 155, path + ' description');
  assert.doesNotMatch(html, /<meta name="keywords"/);
  assert.ok(html.includes('name="robots"') && html.includes('index, follow'));
  assert.ok(html.includes('property="og:site_name" content="SnapDrop"'));
  const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image, path + ' missing OG image');
  images.add(new URL(image).pathname);

  const schema = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .flatMap((match) => JSON.parse(match[1]));
  assert.ok(schema.length, path + ' missing JSON-LD');
  for (const data of schema) {
    assert.equal(data['@context'], 'https://schema.org');
    assert.ok(data['@type'], path + ' JSON-LD needs a type');
  }
  const types = schema.map((data) => data['@type']);
  if (path === '/') {
    for (const type of ['WebSite', 'Person', 'SoftwareApplication']) assert.ok(types.includes(type));
    const hero = main.match(/<h1 id="hero-heading">([\s\S]*?)<\/h1>/)?.[1];
    const visibleCopy = hero?.replace(/<span class="(?:sr-only|dia-text-measure)">[^<]*<\/span>/g, '')
      .replace(/<[^>]+>/g, '');
    assert.equal(visibleCopy, 'Screenshots that explain themselves.');
    assert.ok(main.includes('Capture, annotate, add a voice note'));
    assert.match(main, /Why SnapDrop asks for Google access/);
    assert.match(main, /This website is public/);
    assert.match(main, /href="\/privacy"/);
    assert.match(main, /href="\/terms"/);
  } else {
    assert.ok(types.includes('BreadcrumbList'), path + ' missing breadcrumb schema');
  }
  if (path === '/install') assert.ok(types.includes('SoftwareApplication'));
  if (path === '/faq') assert.ok(types.includes('FAQPage'));
  if (path === '/privacy') {
    for (const text of ['Information we access', 'openid', 'drive.file', 'Limited Use requirements', 'Cloudflare Workers AI', 'Retention and deletion', 'myaccount.google.com/permissions']) {
      assert.ok(main.includes(text), 'Privacy policy missing ' + text);
    }
  }
  if (path === '/terms') assert.match(main, /non-consensual intimate imagery/i);
  metadataRows.push({ path, title, description, canonical, h1: 1 });
}

assert.equal(new Set(metadataRows.map(({ title }) => title)).size, paths.length);
assert.equal(new Set(metadataRows.map(({ description }) => description)).size, paths.length);
for (const [path, html] of contents) {
  for (const [, href] of html.matchAll(/<a [^>]*href="([/#][^"]*)"/g)) {
    const linked = new URL(htmlText(href), BASE + path);
    if (linked.origin !== new URL(BASE).origin) continue;
    const target = contents.get(linked.pathname);
    assert.ok(target, `${path} links to unknown page ${href}`);
    if (linked.hash) {
      assert.ok(target.includes(`id="${decodeURIComponent(linked.hash.slice(1))}"`), `${path} links to missing anchor ${href}`);
    }
  }
}

for (const path of ['/', '/privacy', '/terms']) {
  for (const userAgent of ['Googlebot', 'Google-InspectionTool', 'Mozilla/5.0 (Linux; Android 13) Mobile Chrome']) {
    const response = await fetch(BASE + path, { redirect: 'manual', headers: { 'User-Agent': userAgent } });
    assert.equal(response.status, 200, `${userAgent} denied access to ${path}`);
    const html = await response.text();
    assert.match(html, path === '/' ? /<h1[^>]*>Screenshots that/ : /<h1[^>]*>SnapDrop/);
    assert.match(html, /<meta name="application-name" content="SnapDrop"/);
  }
}

const robots = await fetch(BASE + '/robots.txt').then((response) => response.text());
assert.ok(robots.includes(`Sitemap: ${CANONICAL}/sitemap.xml`));
assert.doesNotMatch(robots, /Disallow: \/(?:privacy|terms|_next)\//);
for (const bot of ['Googlebot', 'Google-InspectionTool', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended']) {
  assert.ok(robots.includes('User-Agent: ' + bot));
}
const sitemap = await fetch(BASE + '/sitemap.xml').then((response) => response.text());
assert.deepEqual(new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])),
  new Set(metadataRows.map(({ canonical }) => canonical)));

for (const path of ['/llms.txt', '/llms-full.txt']) {
  const response = await fetch(BASE + path);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/plain/);
  const content = await response.text();
  assert.match(content, /^# SnapDrop/);
  assert.ok(content.includes(CANONICAL + '/privacy'));
}
assert.equal(images.size, paths.length, 'Each page must have its own social card');
for (const path of images) {
  const response = await fetch(BASE + path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get('content-type'), /image\/png/);
  const png = Buffer.from(await response.arrayBuffer());
  assert.equal(png.readUInt32BE(16), 1200, path + ' width');
  assert.equal(png.readUInt32BE(20), 630, path + ' height');
}

const post = await fetch(BASE + '/', { method: 'POST' });
assert.equal(post.status, 405, 'POST to a static page must return 405');

if (process.env.SHOW_METADATA) console.table(metadataRows);
console.log(`Verified ${paths.length} pages, internal links, crawler access, JSON-LD, social cards, and security headers.`);
