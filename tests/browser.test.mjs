import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';

const { chromium } = createRequire(import.meta.url)('playwright');
const repo = new URL('../', import.meta.url);
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png' };
const asset = /^\/screenshare-ext\/(popup|report|studio|icons)\/[a-z0-9-]+\.(html|js|css|png)$/;
const website = process.env.SNAPDROP_WEB_URL;
let server;
let browser;
let origin;

before(async () => {
  server = createServer(async (request, response) => {
    const path = request.url.split('?')[0];
    if (path === '/screenshare-ext/content.js') {
      response.writeHead(200, { 'Content-Type': mime.js });
      response.end(await readFile(new URL('screenshare-ext/content.js', repo)));
      return;
    }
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
        getURL: (file) => file ? new URL(`/screenshare-ext/${file}`, location.origin).href : location.origin + '/',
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
            case 'OPEN_EDITOR': {
              const { stageImage } = await import('/screenshare-ext/studio/transfers.js');
              const canvas = document.createElement('canvas');
              canvas.width = 240;
              canvas.height = 160;
              const ctx = canvas.getContext('2d');
              ctx.fillStyle = 'white';
              ctx.fillRect(0, 0, 240, 160);
              const id = await stageImage(await new Promise(resolve => canvas.toBlob(resolve)));
              state.panelMessage({ type: 'SNAPDROP_PANEL', open: true, mode: 'editor', key: id });
              return { success: true };
            }
            case 'OPEN_RECORDER': {
              state.panelMessage({ type: 'SNAPDROP_PANEL', open: true, mode: 'recorder' });
              return { success: true };
            }
            case 'SAVE_EDITED_IMAGE': {
              const { takeImage } = await import('/screenshare-ext/studio/transfers.js');
              const bitmap = await createImageBitmap(await takeImage(message.key));
              state.uploadedSize = [bitmap.width, bitmap.height];
              bitmap.close();
              if (state.rejectSave) return { success: false, error: 'This Drive folder is shared.' };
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

async function mountPanelFixture(page) {
  await page.evaluate(() => {
    // Expose the production shadow tree to Playwright only in this fixture.
    const attachShadow = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (options) {
      return attachShadow.call(this, { ...options, mode: 'open' });
    };
    fixture.panelMessage = message => chrome.runtime.routeToPanel(message, {}, () => {});
    const listen = chrome.runtime.onMessage.addListener;
    chrome.runtime.onMessage.addListener = listener => {
      chrome.runtime.routeToPanel = listener;
      listen(listener);
    };
    window.close = () => {};
  });
  await page.addScriptTag({ url: origin + '/screenshare-ext/content.js' });
}

test('capture opens a local editor with crop, annotation, undo and explicit export', async (t) => {
  const { page, context } = await open(t, { width: 1100, height: 800 });
  await mockExtension(context, false);
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  await mountPanelFixture(page);
  const originalUrl = page.url();
  await page.getByRole('button', { name: 'Capture Screenshot' }).click();
  const editor = page.frameLocator('iframe[title="Edit screenshot"]');
  const frameState = fn => editor.locator('body').evaluate(fn);
  assert.equal(page.url(), originalUrl);
  const image = editor.locator('#image');
  await image.waitFor();
  const drag = async (x, y, dx, dy) => {
    const box = await image.boundingBox();
    await page.mouse.move(box.x + x, box.y + y);
    await page.mouse.down();
    await page.mouse.move(box.x + x + dx, box.y + y + dy);
    await page.mouse.up();
  };
  const inkPixels = () => image.evaluate(el => {
    const { data } = el.getContext('2d').getImageData(0, 0, el.width, el.height);
    let pixels = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] < 200) pixels++;
    return pixels;
  });
  for (const name of ['Draw', 'Arrow', 'Text']) {
    await editor.getByRole('button', { name, exact: true }).click();
    if (name === 'Text') await editor.getByLabel('Annotation', { exact: true }).fill('Check');
    await drag(20, 20, 60, 30);
    assert.ok(await inkPixels() > 0, name + ' adds ink to the image');
    await editor.getByRole('button', { name: 'Undo' }).click();
    assert.equal(await inkPixels(), 0);
  }
  await editor.getByRole('button', { name: 'Cover', exact: true }).click();
  await drag(15, 15, 60, 30);
  assert.equal(await image.evaluate(el => el.getContext('2d').getImageData(20, 20, 1, 1).data[0]), 0);
  await editor.getByRole('button', { name: 'Crop', exact: true }).click();
  await drag(10, 10, 120, 80);
  assert.equal(await image.evaluate(el => el.width), 120);
  await editor.getByText('Undo', { exact: true }).click();
  assert.equal(await image.evaluate(el => el.width), 240);
  await editor.getByText('Redo', { exact: true }).click();
  await page.getByRole('button', { name: 'Minimize' }).click();
  assert.equal(await image.isVisible(), false);
  await page.getByRole('button', { name: 'Restore' }).click();
  assert.equal(await image.evaluate(el => el.width), 120);
  await page.getByRole('button', { name: 'Close Edit screenshot' }).click();
  await page.getByText('Discard your screenshot edits?').waitFor();
  await page.getByRole('button', { name: 'Keep working' }).click();
  const downloaded = page.waitForEvent('download');
  await editor.getByText('Download image', { exact: true }).click();
  assert.match((await downloaded).suggestedFilename(), /\.jpeg$/);
  assert.equal(await frameState(() => fixture.requests.some(m => m.type === 'SAVE_EDITED_IMAGE')), false);
  await frameState(() => { fixture.rejectSave = true; });
  await editor.getByText('Google Drive', { exact: true }).click();
  const save = editor.getByText('Save to Drive', { exact: true });
  await save.click();
  await editor.getByText('This Drive folder is shared.').waitFor();
  assert.equal(await editor.getByRole('checkbox').isChecked(), false);
  await editor.getByRole('checkbox').check();
  await frameState(() => { fixture.rejectSave = false; });
  await save.click();
  await editor.getByText('Anyone with the link can view.', { exact: true }).waitFor();
  assert.deepEqual(await frameState(() => fixture.uploadedSize), [120, 80]);
  assert.deepEqual(await frameState(() => fixture.requests.filter(m => m.type === 'SAVE_EDITED_IMAGE').map(m => m.data.audience)), ['private', 'anyone']);
  assert.equal(await editor.getByRole('checkbox').isChecked(), false);
});

test('recorder handles picker cancellation, pause, resume and a downloadable WebM', async (t) => {
  const { page, context } = await open(t, { width: 1000, height: 800 });
  await mockExtension(context);
  await context.addInitScript(() => {
    let attempts = 0;
    const NativeRecorder = window.MediaRecorder;
    window.MediaRecorder = class extends NativeRecorder {
      constructor(...args) {
        super(...args);
        this.addEventListener('dataavailable', event => {
          if (event.data.size) window.fixture.encoded = true;
        });
      }
    };
    navigator.mediaDevices.getDisplayMedia = async () => {
      if (!attempts++) throw new DOMException('Cancelled', 'NotAllowedError');
      const source = document.createElement('canvas');
      const stream = source.captureStream(15);
      const ctx = source.getContext('2d');
      let frame = 0;
      const timer = setInterval(() => {
        ctx.fillStyle = (++frame % 2) ? 'red' : 'blue';
        ctx.fillRect(0, 0, 20, 20);
      }, 50);
      window.fixture.track = stream.getVideoTracks()[0];
      window.addEventListener('pagehide', () => clearInterval(timer));
      return stream;
    };
  });
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  await mountPanelFixture(page);
  const originalUrl = page.url();
  await page.getByRole('button', { name: 'Record Screen' }).click();
  const recorder = page.frameLocator('iframe[title="Screen recorder"]');
  assert.equal(page.url(), originalUrl);
  const start = recorder.getByRole('button', { name: 'Start recording' });
  await start.click();
  await recorder.getByText(/selection cancelled/).waitFor();
  await start.click();
  const recordingFrame = await (await page.locator('iframe[title="Screen recorder"]').elementHandle()).contentFrame();
  await recordingFrame.waitForFunction(() => window.fixture.encoded, null, { timeout: 8000 });
  await page.getByRole('button', { name: 'Minimize' }).click();
  await page.getByText('Recording', { exact: true }).waitFor();
  assert.equal(await recordingFrame.evaluate(() => fixture.track.readyState), 'live');
  await page.getByRole('button', { name: 'Restore' }).click();
  await recorder.getByRole('button', { name: 'Pause' }).click();
  await recorder.getByText('Recording paused.').waitFor();
  await recorder.getByRole('button', { name: 'Resume' }).click();
  await recorder.getByRole('button', { name: 'Stop recording' }).click();
  const link = recorder.getByRole('link', { name: 'Download recording' });
  await link.waitFor();
  const downloaded = page.waitForEvent('download');
  await link.click();
  assert.match((await downloaded).suggestedFilename(), /\.webm$/);
  assert.equal(await recordingFrame.evaluate(() => fixture.track.readyState), 'ended');
  const header = await link.evaluate(async el => [...new Uint8Array(await (await fetch(el.href)).arrayBuffer()).slice(0, 4)]);
  assert.deepEqual(header, [0x1a, 0x45, 0xdf, 0xa3]);
  await page.getByRole('button', { name: 'Close Screen recorder' }).click();
  assert.equal(await page.locator('iframe[title="Screen recorder"]').count(), 0);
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
