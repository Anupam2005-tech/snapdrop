import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';

const { chromium } = createRequire(import.meta.url)('playwright');
const repo = new URL('../', import.meta.url);
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png' };
const asset = /^\/screenshare-ext\/(popup|report|icons)\/[a-z0-9-]+\.(html|js|css|png)$/;
const website = process.env.SNAPDROP_WEB_URL;
let server;
let browser;
let origin;

before(async () => {
  server = createServer(async (request, response) => {
    const path = request.url;
    const matched = asset.exec(path);
    if (matched) {
      try {
        const file = await readFile(new URL(path.slice(1), repo));
        response.writeHead(200, { 'Content-Type': mime[matched[2]] });
        response.end(file);
        return;
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    response.writeHead(404).end();
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.SNAPDROP_CHROMIUM_PATH || undefined,
    timeout: 15_000,
  });
});

after(async () => {
  await browser?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function open(t, viewport = { width: 380, height: 600 }) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  context.on('weberror', (error) => errors.push(error.error().message));
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, [], 'No uncaught browser script errors');
  });
  return { page, context };
}

async function mockExtension(context, authenticated = true) {
  await context.addInitScript(({ authenticated }) => {
    const state = window.fixture = { requests: [], clipboard: '', allowGateway: false };
    const captures = [{
      id: 'legacy',
      timestamp: Date.UTC(2026, 5, 2, 12),
      fileName: '<img alt=fixture>checkout.png',
      folder: 'QA/Checkout',
      format: 'image/png',
      link: 'https://drive.google.com/open?id=legacy',
    }];
    const listeners = new Set();
    window.chrome = {
      permissions: {
        request: async (request) => {
          state.permissions = request;
          return state.allowGateway;
        },
      },
      tabs: { create: ({ url }) => window.open(url, '_blank') },
      runtime: {
        getURL: (file) => new URL(`/screenshare-ext/${file}`, location.origin).href,
        onMessage: {
          addListener: (listener) => listeners.add(listener),
          removeListener: (listener) => listeners.delete(listener),
        },
        sendMessage: async (message) => {
          state.requests.push(message);
          switch (message.type) {
            case 'CHECK_AUTH': return { authenticated };
            case 'GET_SETTINGS': return { success: true, settings: { defaultFolder: 'QA/Checkout', defaultFormat: 'image/jpg' } };
            case 'GET_HISTORY': return { success: true, captures };
            case 'CAPTURE_SCREENSHOT': {
              const { audience, format, folder } = message.data;
              for (const listener of listeners) listener({ type: 'CAPTURE_PROGRESS', step: 'uploading' });
              const capture = {
                id: 'new',
                fileName: 'New capture.jpeg',
                timestamp: Date.now(),
                link: 'https://drive.google.com/open?id=new',
                copied: false,
                audience, format, folder,
              };
              captures.unshift(capture);
              return { success: true, capture };
            }
            default: throw new Error(`Unexpected browser message ${message.type}`);
          }
        },
      },
    };
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => { state.clipboard = text; } },
    });
  }, { authenticated });
}

test('popup keeps sharing private unless selected and clears the public choice after capture', async (t) => {
  const { page, context } = await open(t);
  await mockExtension(context);
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  const capture = page.getByRole('button', { name: 'Capture Screenshot' });
  const share = page.getByRole('checkbox', { name: /anyone with the link/ });
  await capture.waitFor();
  assert.equal(await share.isChecked(), false);
  await capture.click();
  await page.getByText('Saved privately', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => fixture.clipboard), 'https://drive.google.com/open?id=new');
  await share.check();
  await capture.click();
  await page.getByText('Anyone with the link can view', { exact: true }).waitFor();
  assert.equal(await share.isChecked(), false);
  assert.deepEqual(
    await page.evaluate(() => fixture.requests.filter((request) => request.type === 'CAPTURE_SCREENSHOT').map((request) => request.data)),
    [
      { audience: 'private', format: 'image/jpeg', folder: 'QA/Checkout' },
      { audience: 'anyone', format: 'image/jpeg', folder: 'QA/Checkout' },
    ],
  );
});

test('history searches legacy captures by filename, folder and date and copies their links', async (t) => {
  const { page, context } = await open(t);
  await mockExtension(context);
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  await page.getByRole('button', { name: 'History' }).click();
  const search = page.getByRole('searchbox', { name: 'Search captures' });
  const item = page.getByText('<img alt=fixture>checkout.png', { exact: true });
  for (const query of ['checkout.png', 'QA/', '2026-06-02']) {
    await search.fill(query);
    await item.waitFor();
  }
  await page.getByRole('button', { name: 'Copy link', exact: true }).click();
  assert.equal(await page.evaluate(() => fixture.clipboard), 'https://drive.google.com/open?id=legacy');
  await search.fill('nothing matches');
  await page.getByText('No matching captures', { exact: true }).waitFor();
  assert.equal(await item.count(), 0);
});

test('report opens from onboarding and supports an editable, copyable template', async (t) => {
  const { page, context } = await open(t);
  await mockExtension(context, false);
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  const opened = page.waitForEvent('popup');
  await page.getByRole('button', { name: /Write a bug report/ }).click();
  const report = await opened;
  await report.getByRole('textbox', { name: 'Your notes' }).fill('Checkout reloads when I click Pay.');
  await report.getByRole('button', { name: 'Use report template' }).click();
  const draft = report.getByRole('textbox', { name: 'Report draft' });
  assert.match(await draft.inputValue(), /## Observed behavior\n\nCheckout reloads when I click Pay\./);
  await draft.fill('# Checkout regression\nExpected a confirmation page.');
  await report.getByRole('button', { name: 'Copy Markdown' }).click();
  assert.equal(await report.evaluate(() => fixture.clipboard), '# Checkout regression\nExpected a confirmation page.');
});

test('report respects permission denial, submits only notes, and preserves drafts on gateway errors', async (t) => {
  const { page, context } = await open(t);
  await mockExtension(context);
  let calls = 0;
  await page.route('http://127.0.0.1:8787/v1/report', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Headers': 'authorization, content-type',
          'Access-Control-Allow-Methods': 'POST',
        },
      });
      return;
    }
    calls++;
    assert.equal(route.request().headers().authorization, 'Bearer fixture-access-token');
    assert.deepEqual(route.request().postDataJSON(), { notes: 'Checkout refreshed' });
    await route.fulfill({
      status: calls === 1 ? 200 : 429,
      headers: { 'Access-Control-Allow-Origin': origin },
      json: calls === 1 ? { markdown: '# Checkout bug' } : { error: 'Gemini quota is currently unavailable.' },
    });
  });
  await page.goto(`${origin}/screenshare-ext/report/index.html`);
  await page.getByText('Draft with Gemini', { exact: true }).click();
  const notes = page.getByRole('textbox', { name: 'Your notes' });
  await notes.fill('Checkout refreshed');
  await page.getByLabel('Local gateway access token').fill('fixture-access-token');
  const generate = page.getByRole('button', { name: 'Generate draft' });
  await generate.click();
  await page.getByText('Access to the local gateway was declined.').waitFor();
  assert.equal(calls, 0);
  assert.deepEqual(await page.evaluate(() => fixture.permissions), { origins: ['http://127.0.0.1/*'] });
  await page.evaluate(() => { fixture.allowGateway = true; });
  await generate.click();
  await page.getByText('Draft ready. Check the details before sharing.').waitFor();
  const draft = page.getByRole('textbox', { name: 'Report draft' });
  assert.equal(await draft.inputValue(), '# Checkout bug');
  await draft.fill('# My edited report');
  page.once('dialog', (dialog) => dialog.accept());
  await generate.click();
  await page.getByText('Gemini quota is currently unavailable.').waitFor();
  assert.equal(await draft.inputValue(), '# My edited report');
  assert.equal(await notes.inputValue(), 'Checkout refreshed');
  assert.equal(calls, 2);
});

test('production website shows the brand and navigates on mobile and desktop', {
  skip: !website && 'Set SNAPDROP_WEB_URL to a running Next.js site',
}, async (t) => {
  const { page } = await open(t);
  for (const width of [320, 980, 981, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto(website);
    await page.locator('.hero h1').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.locator('header img.brand-mark').evaluate((image) => image.complete && image.naturalWidth > 0), true);
    const footer = page.getByRole('contentinfo');
    await footer.getByText(/Made with love and passion by Anupam/).waitFor();
    assert.equal(await footer.locator('a[href="/llms.txt"], a[href="/sitemap.xml"]').count(), 0);
    await page.locator('.hero').getByRole('link', { name: /Get SnapDrop/ }).click();
    await page.waitForURL('**/install');
    if (width <= 980) await page.getByRole('button', { name: /Menu/ }).click();
    await page.getByRole('navigation', { name: width <= 980 ? 'Mobile navigation' : 'Primary', exact: true })
      .getByRole('link', { name: 'Roadmap' }).click();
    await page.waitForURL('**/roadmap');
  }
});
