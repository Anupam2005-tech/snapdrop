import assert from 'node:assert/strict';
import { get } from 'node:http';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const CANONICAL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sdrop.org').replace(/\/+$/, '');
const paths = ['/', '/journey', '/features', '/install', '/docs/oauth', '/roadmap', '/faq', '/report', '/privacy', '/terms', '/changelog'];
const contents = new Map();
const images = new Set();
const metadataRows = [];
const htmlText = (value) => value.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&quot;', '"');
const crawlerAgents = [
  'Googlebot', 'Google-InspectionTool', 'Googlebot-Image', 'bingbot',
  'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot',
];

function assertPermanentRedirect(source, expected, status, location) {
  assert.ok([301, 308].includes(status), `${source} returned ${status} instead of a permanent redirect`);
  assert.ok(location, source + ' missing redirect location');
  assert.equal(new URL(location, source).href, new URL(expected).href, source + ' redirect destination');
}

async function verifyPermanentRedirect(source, expected) {
  const response = await fetch(source, { redirect: 'manual' });
  assertPermanentRedirect(source, expected, response.status, response.headers.get('location'));
}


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
  assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /\b(?:noindex|nosnippet)\b/i, path + ' crawl header');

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
  const robotsTags = [...html.matchAll(/<meta name="(?:robots|googlebot|bingbot)" content="([^"]+)"/gi)];
  assert.ok(robotsTags.some(([, value]) => /\bindex, follow\b/i.test(value)), path + ' missing indexable robots meta');
  assert.ok(robotsTags.every(([, value]) => !/\b(?:noindex|nosnippet)\b/i.test(value)), path + ' blocked by robots meta');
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
    const hero = main.match(/<h1\b[^>]*\bid="hero-heading"[^>]*>([\s\S]*?)<\/h1>/)?.[1];
    assert.equal(hero?.replace(/<[^>]+>/g, ''), 'Screenshots that explain themselves.');
    assert.match(title, /^SnapDrop .*Screenshot & Screen Recorder Extension$/);
    assert.match(description, /SnapDrop browser extension.*Google Drive/);
    assert.match(main, /SnapDrop is a browser extension for screenshots and screen recording/);
    assert.match(main, /What is SnapDrop at sdrop\.org\?/);
    const site = schema.find(node => node['@type'] === 'WebSite');
    const app = schema.find(node => node['@type'] === 'SoftwareApplication');
    assert.equal(site['@id'], CANONICAL + '#website');
    assert.equal(site.url, CANONICAL);
    assert.equal(app['@id'], CANONICAL + '#snapdrop-extension');
    assert.equal(app.url, CANONICAL);
    assert.equal(app.isPartOf['@id'], site['@id']);
    assert.equal(site.mainEntity['@id'], app['@id']);
    assert.match(main, /Why SnapDrop asks for Google access/);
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
  for (const userAgent of [...crawlerAgents, 'Mozilla/5.0 (Linux; Android 13) Mobile Chrome']) {
    const response = await fetch(BASE + path, { redirect: 'manual', headers: { 'User-Agent': userAgent } });
    assert.equal(response.status, 200, `${userAgent} denied access to ${path}`);
    assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /\b(?:noindex|nosnippet)\b/i);
    const html = await response.text();
    assert.match(html, path === '/' ? /<h1[^>]*>Screenshots that/ : /<h1[^>]*>SnapDrop/);
    assert.match(html, /<meta name="application-name" content="SnapDrop"/);
  }
}

const canonicalOrigin = new URL(CANONICAL);
if (canonicalOrigin.origin === 'https://sdrop.org') {
  if (new URL(BASE).origin === canonicalOrigin.origin) {
    await verifyPermanentRedirect('http://sdrop.org/', CANONICAL);
    await verifyPermanentRedirect('https://www.sdrop.org/', CANONICAL);
  } else {
    const base = new URL(BASE);
    if (base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname)) {
      // Test the Next.js www redirect locally. The HTTP-to-HTTPS redirect runs at the production edge.
      const source = new URL('/features', base);
      const [status, location] = await new Promise((resolve, reject) => {
        const request = get(source, { headers: { Host: 'www.sdrop.org' } }, response => {
          response.resume();
          resolve([response.statusCode, response.headers.location]);
        });
        request.setTimeout(10000, () => request.destroy(new Error('Local www redirect check timed out')));
        request.on('error', reject);
      });
      assertPermanentRedirect('http://www.sdrop.org/features', CANONICAL + '/features', status, location);
    }
  }
}

const home = contents.get('/');
const iconLinks = [...home.matchAll(/<link\b[^>]*\brel="icon"[^>]*>/gi)];
assert.ok(iconLinks.some(([link]) => link.includes('href="/favicon-96x96.png"') && link.includes('sizes="96x96"')));
assert.ok(iconLinks.some(([link]) => link.includes('href="/favicon.ico"')));
for (const userAgent of ['Googlebot', 'Googlebot-Image']) {
  const options = { redirect: 'manual', headers: { 'User-Agent': userAgent } };
  const icon = await fetch(BASE + '/favicon-96x96.png', options);
  assert.equal(icon.status, 200, `${userAgent} could not fetch favicon`);
  assert.match(icon.headers.get('content-type'), /^image\/png\b/i);
  assert.doesNotMatch(icon.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i);
  const png = Buffer.from(await icon.arrayBuffer());
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 96);
  assert.equal(png.readUInt32BE(20), 96);
  const ico = await fetch(BASE + '/favicon.ico', options);
  assert.equal(ico.status, 200, `${userAgent} could not fetch favicon.ico`);
  assert.equal(Buffer.from(await ico.arrayBuffer()).subarray(0, 4).toString('hex'), '00000100');
}

const robotsResponse = await fetch(BASE + '/robots.txt', { redirect: 'manual' });
assert.equal(robotsResponse.status, 200, 'robots.txt');
const robots = await robotsResponse.text();
assert.ok(robots.includes(`Sitemap: ${CANONICAL}/sitemap.xml`));
assert.doesNotMatch(robots, /^Disallow:\s*\/(?:\s*$|(?:privacy|terms|_next|snapdrop-logo\.png)(?:\/|$))/im);
for (const bot of ['Googlebot', 'Google-InspectionTool', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended']) {
  assert.ok(robots.includes('User-Agent: ' + bot));
}
const sitemapResponse = await fetch(BASE + '/sitemap.xml', { redirect: 'manual' });
assert.equal(sitemapResponse.status, 200, 'sitemap.xml');
const sitemap = await sitemapResponse.text();
assert.deepEqual(new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])),
  new Set(metadataRows.map(({ canonical }) => canonical)));

for (const path of ['/llms.txt', '/llms-full.txt']) {
  const response = await fetch(BASE + path);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/plain/);
  const content = await response.text();
  assert.match(content, /^# SnapDrop/);
  assert.ok(content.includes(CANONICAL + '/privacy'));
  assert.match(content, /SnapDrop at sdrop\.org is a browser extension/);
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
console.log(`Verified ${paths.length} pages, internal links, canonical URLs, crawler access, favicon, JSON-LD, social cards, and security headers.`);
