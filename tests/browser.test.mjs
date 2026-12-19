import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';

const { chromium } = createRequire(import.meta.url)('playwright');
const repo = new URL('../', import.meta.url);
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', woff2: 'font/woff2' };
const asset = /^\/screenshare-ext\/(popup|report|studio|icons|fonts)\/[a-z0-9-]+\.(html|js|css|png|woff2)$/;
const website = process.env.SNAPDROP_WEB_URL;
let server;
let browser;
let origin;

before(async () => {
  server = createServer(async (request, response) => {
    const path = request.url.split('?')[0];
    if (['/screenshare-ext/content.js', '/screenshare-ext/overlay.js'].includes(path)) {
      response.writeHead(200, { 'Content-Type': mime.js });
      response.end(await readFile(new URL(path.slice(1), repo)));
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
      storage:{local:{get:async(key)=>({'ai:fixture':true,[key]:JSON.parse(localStorage.getItem(key) || 'null')}),set:async(values)=>{
        for (const [key,value] of Object.entries(values)) localStorage.setItem(key,JSON.stringify(value));
      }},onChanged:{addListener(){}}},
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
            case 'CHECK_AUTH': return { authenticated, account: authenticated?'fixture':undefined };
            case 'STUDIO_SIGN_IN':
              return new Promise(resolve => { state.finishSignIn = resolve; });
            case 'STUDIO_REQUEST': {
              if (message.operation === 'analyze' && message.data.provider !== 'cloudflare-workers-ai')
                throw new Error('Cloudflare consent is required');
              return {label:'Payment failed',evidence:'Payment failed',box:[100,120,250,600]};
            }
            case 'ACCOUNT_ACTION_STATUS': return { pending: false };
            case 'GET_SETTINGS': return { success: true, settings: { defaultFolder: 'QA/Checkout', defaultFormat: 'image/jpg' } };
            case 'GET_HISTORY': return { success: true, captures };
            case 'OPEN_AREA':
            case 'OPEN_EDITOR': {
              const canvas = document.createElement('canvas');
              [canvas.width, canvas.height] = state.captureSize || [240, 160];
              const ctx = canvas.getContext('2d');
              ctx.fillStyle = 'white';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              const claim = crypto.randomUUID();
              localStorage.setItem('fixture-capture-' + claim, JSON.stringify({ image: canvas.toDataURL('image/png'), area: message.type === 'OPEN_AREA' }));
              return new Promise(resolve => {
                for (const listener of listeners) listener({ type: 'SNAPDROP_EDITOR_OPEN', claim }, {}, resolve);
              }).then(result => ({ success: result.opened }));
            }
            case 'EDITOR_CAPTURE': {
              const key = 'fixture-capture-' + message.claim;
              const image = localStorage.getItem(key);
              localStorage.removeItem(key);
              return image ? JSON.parse(image) : {};
            }
            case 'EDITOR_CLOSE': return { ok: true };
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
    const handlers = [];
    fixture.panelMessage = message => handlers.forEach(handler => handler(message, {}, () => {}));
    const listen = chrome.runtime.onMessage.addListener;
    chrome.runtime.onMessage.addListener = listener => {
      handlers.push(listener);
      listen(listener);
    };
    window.close = () => {};
  });
  await page.addScriptTag({ url: origin + '/screenshare-ext/content.js' });
  await page.addScriptTag({ url: origin + '/screenshare-ext/overlay.js' });
}

test('capture opens a local editor with crop, annotation, undo and explicit export', async (t) => {
  const { page, context } = await open(t, { width: 1100, height: 800 });
  await mockExtension(context);
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  await mountPanelFixture(page);
  const originalUrl = page.url();
  await page.getByRole('button', { name: 'Settings' }).click();
  const permission = page.getByRole('checkbox', { name: 'AI Agent' });
  await permission.check();
  await page.getByRole('button', { name: 'Enable AI Agent' }).click();
  await page.waitForFunction(() => document.getElementById('ai-permission').checked &&
    !document.getElementById('ai-permission').disabled);
  await page.getByRole('button', { name: 'Back' }).click();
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
  assert.equal(await editor.locator('#ai-enabled').isVisible(), false);
  for (const viewport of [{ width: 1100, height: 800 }, { width: 1100, height: 660 }, { width: 720, height: 600 }]) {
    await page.setViewportSize(viewport);
    assert.equal(await editor.locator('#tools').evaluate(el => el.scrollWidth <= el.clientWidth), true);
    assert.equal(await editor.locator('body').evaluate(el => el.scrollHeight <= innerHeight), true);
  }
  await editor.locator('#ai-selection').getByText('Payment failed', { exact: false }).waitFor();
  assert.ok(await inkPixels()>0);
  await editor.getByRole('button',{name:'Undo',exact:true}).click();
  assert.equal(await inkPixels(),0);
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
  await editor.getByRole('button', { name: 'Apply crop' }).click();
  assert.equal(await image.evaluate(el => el.width), 120);
  await editor.getByRole('button', { name: 'Undo', exact: true }).click();
  assert.equal(await image.evaluate(el => el.width), 240);
  await editor.getByRole('button', { name: 'Redo', exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await editor.getByRole('button', { name: 'Download image', exact: true }).click();
  assert.match((await downloaded).suggestedFilename(), /\.jpeg$/);
  assert.equal(await frameState(() => fixture.requests.some(m => m.type === 'SAVE_EDITED_IMAGE')), false);
  await frameState(() => { fixture.rejectSave = true; });
  await editor.locator('#drive summary').click();
  const save = editor.locator('#upload');
  await save.click();
  await editor.getByText('This Drive folder is shared.').waitFor();
  assert.equal(await editor.locator('#share').isChecked(), false);
  await editor.locator('#share').check();
  await frameState(() => { fixture.rejectSave = false; });
  await save.click();
  await editor.getByText('Anyone with the link can view.', { exact: true }).waitFor();
  assert.deepEqual(await frameState(() => fixture.uploadedSize), [120, 80]);
  assert.deepEqual(await frameState(() => fixture.requests.filter(m => m.type === 'SAVE_EDITED_IMAGE').map(m => m.data.audience)), ['private', 'anyone']);
  assert.equal(await editor.locator('#share').isChecked(), false);
});

test('in-page screenshot editor uses the available preview at both desktop sizes', async (t) => {
  const { page, context } = await open(t, { width: 1920, height: 1080 });
  await mockExtension(context);
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  await mountPanelFixture(page);
  await page.evaluate(() => { fixture.captureSize = [1920, 1080]; });
  await page.evaluate(() => document.documentElement.style.setProperty('overflow', 'scroll'));
  const url = page.url();
  await page.getByRole('button', { name: 'Capture Screenshot' }).click();
  const editor = page.frameLocator('iframe[title="Edit screenshot"]');
  for (const [width, height] of [[1920, 1080], [1366, 768], [900, 660]]) {
    await page.setViewportSize({ width, height });
    const preview = editor.locator('#image');
    await preview.waitFor();
    const bounds = await preview.boundingBox();
    assert.ok(bounds.width * bounds.height >= 2 * (530 * .6) ** 2 * (16 / 9));
    assert.equal(await editor.locator('#tools').evaluate(el => el.scrollWidth <= el.clientWidth), true);
    assert.equal(await editor.locator('body').evaluate(el => el.scrollHeight <= innerHeight), true);
  }
  assert.equal(page.url(), url);
  assert.equal(context.pages().length, 1);
  await editor.getByRole('button', { name: 'Close screenshot editor' }).click();
  await page.locator('iframe[title="Edit screenshot"]').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), 'scroll');
});

test('crop maps a scaled capture to image pixels and keeps the selection when exporting', async (t) => {
  const { page, context } = await open(t, { width: 900, height: 660 });
  await mockExtension(context);
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  await mountPanelFixture(page);
  await page.evaluate(() => { fixture.captureSize = [960, 1920]; });
  await page.getByRole('button', { name: 'Capture Screenshot' }).click();
  const editor = page.frameLocator('iframe[title="Edit screenshot"]');
  const image = editor.locator('#image');
  await image.waitFor();
  const box = await image.boundingBox();
  assert.ok(Math.abs(box.height - box.width * 2) < 2);
  assert.match(await editor.locator('#tools').evaluate(el => getComputedStyle(el).backgroundColor), /^rgba?\(255, 255, 255/);

  await page.mouse.move(box.x + box.width / 4, box.y + box.height / 4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 3 / 4, box.y + box.height * 3 / 4);
  await page.mouse.up();
  const apply = editor.getByRole('button', { name: 'Apply crop' });
  await apply.waitFor();
  assert.match(await editor.locator('#crop-size').textContent(), /^48[01] × 96[01]$/);
  await editor.getByRole('button', { name: 'PNG', exact: true }).click();
  const started = page.waitForEvent('download');
  await editor.getByRole('button', { name: 'Download image', exact: true }).click();
  const file = await readFile(await (await started).path());
  assert.ok(Math.abs(file.readUInt32BE(16) - 480) <= 2);
  assert.ok(Math.abs(file.readUInt32BE(20) - 960) <= 2);
  assert.equal(await apply.isVisible(), false);
});

test('recorder handles picker cancellation, live AI consent, pause, resume and a downloadable WebM', async (t) => {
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
      source.width = 128;
      source.height = 96;
      const stream = source.captureStream(15);
      const ctx = source.getContext('2d');
      let frame = 0;
      const timer = setInterval(() => {
        ctx.fillStyle = (++frame % 2) ? 'red' : 'blue';
        ctx.fillRect(0, 0, source.width, source.height);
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
  const recordingFrame = await (await page.locator('iframe[title="Screen recorder"]').elementHandle()).contentFrame();
  await recorder.locator('#ai-enabled').check();
  await recorder.getByRole('button', { name: 'Confirm', exact: true }).click();
  await start.click();
  await recorder.getByText('Allow AI to analyze frames from this window or screen for this recording?').waitFor();
  assert.equal(await recordingFrame.evaluate(() => fixture.requests.some(m => m.type === 'STUDIO_REQUEST')), false);
  await recorder.getByRole('button', { name: 'Confirm', exact: true }).click();
  await recorder.getByText('Suggested by AI · Payment failed').waitFor();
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
  const suggestions = recorder.getByLabel('AI suggestions');
  await suggestions.waitFor();
  assert.match(await suggestions.locator('option:checked').textContent(), /\ds · Payment failed/);
  await recorder.getByRole('button', { name: 'Remove suggestion', exact: true }).click();
  assert.equal(await suggestions.isVisible(), false);
  const overlay = recorder.locator('#overlay');
  const box = await overlay.boundingBox();
  assert.ok(box && box.height > 0);
  await recorder.getByRole('button', { name: 'Crop', exact: true }).click();
  await page.mouse.move(box.x + 4, box.y + 4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 3, box.y + box.height / 3);
  await page.mouse.up();
  await page.mouse.move(box.x + box.width / 4, box.y + box.height / 4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 3 / 4, box.y + box.height * 3 / 4);
  await page.mouse.up();
  const frameSaved = page.waitForEvent('download');
  await recorder.getByRole('button', { name: 'Save frame PNG' }).click();
  const png = await readFile(await (await frameSaved).path());
  assert.ok(Math.abs(png.readUInt32BE(16) - 64) <= 2);
  assert.ok(Math.abs(png.readUInt32BE(20) - 48) <= 2);
  for (let attempt = 0; attempt < 2; attempt++) {
    const downloaded = page.waitForEvent('download');
    await link.click();
    const webm = await downloaded;
    assert.match(webm.suggestedFilename(), /\.webm$/);
    const file = await readFile(await webm.path());
    assert.deepEqual([...file.subarray(0, 4)], [0x1a, 0x45, 0xdf, 0xa3]);
    const dimensions = await page.evaluate(async data => {
      const video = document.createElement('video');
      const ready = new Promise((resolve, reject) => {
        video.onloadedmetadata = () => resolve([video.videoWidth, video.videoHeight]);
        video.onerror = () => reject(new Error('Downloaded video could not be decoded'));
      });
      video.src = 'data:video/webm;base64,' + data;
      return ready;
    }, file.toString('base64'));
    assert.ok(Math.abs(dimensions[0] - 64) <= 2);
    assert.ok(Math.abs(dimensions[1] - 48) <= 2);
  }
  assert.equal(await recordingFrame.evaluate(() => fixture.track.readyState), 'ended');
  await page.getByRole('button', { name: 'Close Screen recorder' }).click();
  assert.equal(await page.locator('iframe[title="Screen recorder"]').count(), 0);
});

test('history searches legacy captures by filename, folder and date and copies their links', async (t) => {
  const { page, context } = await open(t);
  await mockExtension(context);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  await page.getByRole('button', { name: 'Settings' }).click();
  assert.equal(await page.locator('#view-settings').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'History' }).click();
  await page.getByRole('button', { name: 'Search captures' }).click();
  assert.equal(await page.getByRole('dialog').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)');
  const search = page.getByRole('searchbox', { name: 'Filename, folder or date' });
  const item = page.locator('#history-list').getByText('<img alt=fixture>checkout.png', { exact: true });
  for (const query of ['checkout.png', 'QA/', '2026-06-02']) {
    await search.fill(query);
    await page.locator('#history-suggestions button').first().waitFor();
  }
  await search.press('Enter');
  await item.waitFor();
  await page.getByRole('button', { name: 'Copy link', exact: true }).click();
  assert.equal(await page.evaluate(() => fixture.clipboard), 'https://drive.google.com/open?id=legacy');
  await page.getByRole('button', { name: 'Search captures' }).click();
  await search.fill('nothing matches');
  await search.press('Enter');
  await page.getByText('No matching captures', { exact: true }).waitFor();
  assert.equal(await item.count(), 0);
});

test('popup opens the hosted private report form', async t => {
  const { page, context } = await open(t);
  await mockExtension(context);
  await context.route('https://sdrop.org/report', route => route.fulfill({ body: 'Report' }));
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  const opened = page.waitForEvent('popup');
  await page.getByRole('button', { name: /Write a bug report/ }).click();
  await (await opened).waitForURL('https://sdrop.org/report');
});

test('report form requires a reply address and keeps the draft after a delivery failure', {
  skip: !website && 'Set SNAPDROP_WEB_URL to a running Next.js site',
}, async (t) => {
  const { page, context } = await open(t);
  let widgetEnabled = false;
  await context.route(url => url.origin === 'https://challenges.cloudflare.com'
    && url.pathname === '/turnstile/v0/api.js' && url.searchParams.get('render') === 'explicit', route => route.fulfill({
    contentType: 'text/javascript',
    body: `
      window.turnstile = {
        ready(callback) { callback(); },
        render(container, options) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = 'Verify test challenge';
          button.onclick = () => options.callback('test-token');
          this.clear = options['expired-callback'];
          container.append(button);
          return 'test-widget';
        },
        reset() { this.clear(); },
        remove() {},
      };
    `,
  }));
  await context.route('**/api/report', async (route) => {
    assert.deepEqual(route.request().postDataJSON(), {
      action: 'send', email: 'reporter@example.com', text: 'The folder picker did not open.',
      ...(widgetEnabled ? { turnstileToken: 'test-token' } : {}),
    });
    await route.fulfill({ status: 502, contentType: 'text/plain', body: 'Bad gateway' });
  });
  await page.goto(website + '/report');
  const email = page.locator('.report-card').getByRole('textbox', { name: 'Your email' });
  const message = page.getByRole('textbox', { name: 'Your report' });
  const send = page.getByRole('button', { name: 'Send report' });
  await message.fill('The folder picker did not open.');
  assert.ok(await send.isDisabled());
  await email.fill('reporter@example.com');
  widgetEnabled = await page.locator('.report-turnstile').count() > 0;
  if (widgetEnabled) {
    assert.ok(await send.isDisabled());
    await page.getByRole('button', { name: 'Verify test challenge' }).click();
  }
  await send.click();
  await page.getByText(/Report delivery could not be confirmed/).waitFor();
  assert.equal(await email.inputValue(), 'reporter@example.com');
  assert.equal(await message.inputValue(), 'The folder picker did not open.');
  if (widgetEnabled) assert.ok(await send.isDisabled());
});

test('production website shows the brand and navigates on mobile and desktop', {
  skip: !website && 'Set SNAPDROP_WEB_URL to a running Next.js site',
}, async (t) => {
  const { page } = await open(t);
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 740 });
    await page.goto(website);
    await page.locator('.hero h1').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.locator('header .sd-nav-logo img').evaluate((image) => image.complete && image.naturalWidth > 0), true);
    const footer = page.getByRole('contentinfo');
    await footer.getByText('Anupam', { exact: true }).waitFor();
    assert.equal(await footer.locator('a[href="/llms.txt"], a[href="/sitemap.xml"]').count(), 0);
    await page.locator('.hero').getByRole('link', { name: /Get SnapDrop/ }).click();
    await page.waitForURL('**/install');
    await page.goto(website);
    const header = page.locator('.sd-header');
    const menu = page.getByRole('button', { name: 'Open menu' });
    const overlay = page.getByRole('navigation', { name: 'Primary', exact: true });
    assert.equal(await header.getAttribute('data-compact'), 'false');
    assert.equal(await overlay.count(), 0);
    const topBar = header.getByRole('navigation', { name: 'SnapDrop', exact: true });
    assert.equal(await topBar.getByRole('link').count(), width >= 768 ? 3 : 2);
    const logo = await topBar.getByRole('link', { name: 'SnapDrop home' }).boundingBox();
    assert.ok(width < 768 ? logo.x < 32 : Math.abs(logo.x + logo.width / 2 - width / 2) < 2);
    await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));
    await page.waitForFunction(() => document.querySelector('.sd-header')?.getAttribute('data-compact') === 'true');
    await menu.waitFor();
    await topBar.waitFor({ state: 'hidden' });
    assert.equal(await topBar.count(), 0);
    assert.equal(await header.locator('.sd-nav-frame').evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
    const cluster = header.locator('.sd-nav-cluster');
    const clusterStar = cluster.getByRole('link', { name: /Star SnapDrop on GitHub/ });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.sd-nav-cluster')).transform === 'none');
    const clusterBounds = await cluster.boundingBox();
    assert.ok(Math.abs(width - clusterBounds.x - clusterBounds.width - 14) < 2);
    assert.ok(await clusterStar.isVisible());
    await menu.evaluate(el => el.focus({ preventScroll: true }));
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.documentElement.style.overflow), 'hidden');
    assert.equal(await overlay.getByRole('link', { name: 'Features' }).evaluate(el => document.activeElement === el), true);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.getByRole('button', { name: 'Close menu' }).evaluate(el => document.activeElement === el), true);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await clusterStar.evaluate(el => document.activeElement === el), true);
    await page.keyboard.press('Shift+Tab');
    assert.equal(await overlay.getByRole('link', { name: /Star SnapDrop on GitHub/ }).evaluate(el => document.activeElement === el), true);
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    await page.waitForFunction(() => document.activeElement?.matches('.sd-hamburger, .sd-nav-logo'));
    await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));
    await menu.waitFor();
    await menu.evaluate(el => el.focus({ preventScroll: true }));
    await page.keyboard.press('Enter');
    assert.equal(await overlay.getByRole('link', { name: 'Features' }).evaluate(el => document.activeElement === el), true);
    await page.keyboard.press('Enter');
    await page.waitForURL('**/#features');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '');
    await footer.getByRole('link', { name: 'Roadmap' }).click();
    await page.waitForURL('**/roadmap');
  }
});

test('signed-out popup exposes sign-in as its only action',async t=>{
  const {page,context}=await open(t);await mockExtension(context,false);
  await page.goto(origin+'/screenshare-ext/popup/popup.html');await page.getByRole('button',{name:'Sign in with Google'}).waitFor();
  assert.equal(await page.getByRole('button').count(),1);
  assert.ok(await page.locator('#app').evaluate(el => el.getBoundingClientRect().height <= 600 && el.scrollWidth === 380));
  const signIn = page.getByRole('button', { name: 'Sign in with Google' });
  await signIn.click();
  await page.getByText('Opening the Google account picker…').waitFor();
  assert.equal(await signIn.isDisabled(), true);
  await page.evaluate(() => fixture.finishSignIn({ success: false, code: 'access_denied' }));
  await page.getByText(/Drive access was declined/).waitFor();
  assert.equal(await signIn.isDisabled(), false);
  assert.equal(await page.getByRole('checkbox', { name: 'Connect Google Drive' }).isChecked(), false);
  assert.equal(await page.getByRole('button', { name: 'Capture Screenshot' }).count(), 0);
});

test('popup advertises its full width before Chromium sizes the toolbar panel', async (t) => {
  const { page, context } = await open(t, { width: 25, height: 376 });
  await mockExtension(context, false);
  await page.goto(origin + '/screenshare-ext/popup/popup.html');
  await page.getByRole('button', { name: 'Sign in with Google' }).waitFor();
  assert.deepEqual(await page.evaluate(() => [
    document.documentElement.offsetWidth,
    document.body.offsetWidth,
    document.querySelector('#app').offsetWidth,
  ]), [380, 380, 380]);
  await page.setViewportSize({ width: 380, height: 600 });
  assert.equal(await page.locator('#app').evaluate(el => el.scrollWidth), 380);
});

test('public homepage and legal copy work without JavaScript or sign-in', {
  skip: !website && 'Set SNAPDROP_WEB_URL to a running Next.js site',
}, async () => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(website);
    await page.getByRole('heading', { name: 'Why SnapDrop asks for Google access' }).waitFor();
    const legal = page.locator('main').getByRole('link', { name: 'Privacy Policy', exact: true }).first();
    assert.equal(await legal.evaluate(el => getComputedStyle(el.closest('section')).opacity), '1');
    await legal.click();
    await page.getByRole('heading', { name: 'SnapDrop Privacy Policy', exact: true }).waitFor();
    await page.getByRole('contentinfo').getByRole('link', { name: 'Terms of Service' }).first().click();
    await page.getByRole('heading', { name: 'SnapDrop Terms of Service', exact: true }).waitFor();
  } finally {
    await context.close();
  }
});
test('a delayed old auth check cannot unlock the popup after logout',async t=>{
  const {page,context}=await open(t);
  await mockExtension(context);
  await page.route('**/popup.js',async route=>{
    const response=await route.fetch();
    const script=await response.text();
    const fixture=`let count=0, finish, signal; const previousSend=chrome.runtime.sendMessage;
      chrome.storage.onChanged.addListener=fn=>{signal=fn;};
      chrome.runtime.sendMessage=async msg=>msg.type!=='CHECK_AUTH'?previousSend(msg):(++count===1?new Promise(done=>{finish=done;}):{authenticated:false});
      window.signOutWhileChecking=()=>{signal({studioSession:{newValue:undefined}},'local');finish({authenticated:true,account:'old'});};`;
    await route.fulfill({response,body:fixture+script});
  });
  await page.goto(origin+'/screenshare-ext/popup/popup.html');
  await page.getByRole('status', { name: 'Loading account' }).waitFor();
  await page.evaluate(()=>window.signOutWhileChecking());
  await page.getByRole('button',{name:'Sign in with Google'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Capture Screenshot'}).count(),0);
});

test('area capture exports only the selected pixels and allows opaque circle covers', async (t) => {
  const { page, context } = await open(t, { width: 1100, height: 800 });
  await mockExtension(context);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${origin}/screenshare-ext/popup/popup.html`);
  await mountPanelFixture(page);
  await page.getByRole('button', { name: 'Capture area', exact: true }).click();
  const editor = page.frameLocator('iframe[title="Edit screenshot"]');
  const image = editor.locator('#image');
  await image.waitFor();
  assert.equal(await editor.locator('#export').evaluate(el => el.disabled), true);
  await image.press('ArrowRight');
  await image.press('Enter');
  await image.evaluate(el => {
    if (el.width === 240) return new Promise(resolve => {
      const observer = new MutationObserver(() => {
        if (el.width < 240) { observer.disconnect(); resolve(); }
      });
      observer.observe(el, { attributes: true });
    });
  });
  assert.deepEqual(await image.evaluate(el => [el.width, el.height]), [120, 80]);
  await editor.getByRole('button', { name: 'Cover', exact: true }).click();
  await editor.getByLabel('Cover shape').selectOption('circle');
  const box = await image.boundingBox();
  await page.mouse.move(box.x + box.width * .2, box.y + box.height * .2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .7, box.y + box.height * .8);
  await page.mouse.up();
  const pixels = await image.evaluate(el => {
    const ctx = el.getContext('2d');
    return [ctx.getImageData(25, 17, 1, 1).data[0], ctx.getImageData(45, 37, 1, 1).data[0]];
  });
  assert.deepEqual(pixels, [255, 0]);
});
