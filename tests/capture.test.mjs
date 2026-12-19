import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const workerSource = readFileSync(new URL('../screenshare-ext/background.js', import.meta.url), 'utf8');
const clipboardSource = readFileSync(new URL('../screenshare-ext/clipboard.js', import.meta.url), 'utf8');
const offscreenSource = readFileSync(new URL('../screenshare-ext/offscreen.js', import.meta.url), 'utf8');
const screenshot = 'data:image/png;base64,aW1hZ2U=';
const link = 'https://drive.google.com/open?id=test-file';

function captureFixture(options = {}) {
  const calls = { captures: 0, clipboard: [], uploads: [], writes: [], notifications: [], removedTokens: [], thumbnails: [] };
  let history = options.history ?? [];
  let token = 'first';
  let captureMessage;
  let command;
  let offscreenMessage;
  let clipboardField;
  let panelMode;
  let screenshotOverlay;
  const editorBindings = {};

  runInNewContext(offscreenSource, {
    chrome: { runtime: { onMessage: { addListener: (fn) => { offscreenMessage = fn; } } } },
    document: {
      createElement() {
        clipboardField = { select() {}, remove() {} };
        return clipboardField;
      },
      body: { appendChild() {} },
      execCommand(action) {
        assert.equal(action, 'copy');
        if (options.clipboardFails) return false;
        calls.clipboard.push(clipboardField.value);
        return true;
      },
    },
  });
  const drafts = new Map();
  const localAccount = options.localAccount || {};
  const edited = new Blob(['edited'], { type: 'image/png' });
  runInNewContext(clipboardSource.replace(/^export /m, '') + workerSource.replace(/^import .*?;\n/gm, ''), {
    stageImage: async blob => { drafts.set('draft', blob); return 'draft'; },
    takeImage: async key => {
      if (key === 'video') return new Blob(['webm-content'], { type: 'video/webm' });
      if (key === 'edited') return edited;
      const blob = drafts.get(key);
      if (!blob) throw new Error('Missing image');
      drafts.delete(key);
      return blob;
    },
    Blob, AbortSignal, URLSearchParams, crypto, btoa, setTimeout: () => {},
    createImageBitmap: async () => ({ width: 1600, height: 900, close() {} }),
    OffscreenCanvas: class {
      constructor(width, height) { calls.thumbnails.push({ width, height }); }
      getContext() { return { drawImage() {} }; }
      convertToBlob({ type }) { return new Blob(['image'], { type }); }
    },
    fetch: async (url, request = {}) => {
      if (url.endsWith('/api/studio/session')) {
        if (options.offline) throw new Error('Offline');
        return Response.json({ account: 'fixture' });
      }
      if (url.endsWith('/api/studio/logout')) return Response.json({ ok: true });
      if (url === screenshot) return fetch(screenshot);
      const { pathname, searchParams } = new URL(url);
      if (pathname === '/drive/v3/files') {
        if (options.expiredAuth && request.headers.Authorization === 'Bearer first') {
          return new Response(null, { status: 401 });
        }
        return Response.json({ files: [{ id: 'folder' }] });
      }
      if (pathname === '/drive/v3/files/folder/permissions') {
        if (options.unverifiableFolder) return Response.json({ permissions: [] });
        if (searchParams.get('pageToken') === 'next') return Response.json({ permissions: [{ role: 'reader' }] });
        return Response.json({
          permissions: [{ role: 'owner' }],
          nextPageToken: options.sharedFolder ? 'next' : undefined,
        });
      }
      if (pathname === '/upload/drive/v3/files') {
        calls.uploads.push({ type: request.headers['Content-Type'], body: await request.body.text() });
        return Response.json({ id: 'test-file', name: 'capture.png' });
      }
      if (pathname === '/drive/v3/files/test-file/permissions') {
        calls.writes.push(JSON.parse(request.body));
        return options.sharingDenied
          ? Response.json({ error: { message: 'Sharing disabled' } }, { status: 403 })
          : Response.json({});
      }
      throw new Error(`Unexpected request: ${pathname}`);
    },
    chrome: {
      tabs: {
        query: async () => [{ id: 7, windowId: 3 }],
        captureVisibleTab: async windowId => {
          assert.equal(windowId, 3);
          calls.captures++;
          return screenshot;
        },
        sendMessage: async (id, message, { documentId }) => {
          assert.equal(id, 7);
          if (message.type === 'SNAPDROP_EDITOR_QUERY') return { opened: Boolean(screenshotOverlay) };
          if (message.type === 'SNAPDROP_EDITOR_CLOSE') { screenshotOverlay = null; return { closed: true }; }
          if (message.type === 'SNAPDROP_EDITOR_VISIBILITY') {
            assert.equal(message.claim, screenshotOverlay.claim);
            (calls.visibility ??= []).push(message.visible);
            return { visible: message.visible };
          }
          if (message.type === 'SNAPDROP_PANEL' && message.peek) return { mode: panelMode };
          if (message.type === 'SNAPDROP_EDITOR_OPEN') {
            assert.equal(documentId, 'webpage');
            assert.equal(calls.captures, 1);
            screenshotOverlay = calls.editor = message;
            return { opened: true };
          }
          assert.equal(documentId, 'webpage');
          if (panelMode) return { mode: panelMode };
          if (!message.open) return {};
          calls.panel = message;
          panelMode = message.mode;
          return { opened: true };
        },
      },
      scripting: { executeScript: async () => {
        if (options.blocksInjection) throw new Error('Cannot access contents of the page.');
        return [{ documentId: 'webpage' }];
      } },
      windows: { get: async () => ({ width: 1366, height: 768 }), create: async options => { calls.window = options; return { tabs: [{ id: 20 }] }; } },
      identity: {
        getAuthToken: (_settings, callback) => callback(token),
        removeCachedAuthToken: ({ token: expired }, callback) => {
          calls.removedTokens.push(expired);
          token = 'refreshed';
          callback();
        },
      },
      offscreen: { Reason: {}, createDocument: async () => {} },
      runtime: {
        onStartup: { addListener() {} }, getURL: path => path,
        onMessage: { addListener: (fn) => { captureMessage = fn; } },
        sendMessage: async (msg) => {
          if (msg.target === 'offscreen') return new Promise((resolve) => offscreenMessage(msg, {}, resolve));
        },
      },
      storage: {
        session: {
          get: async () => options.guest ? {} : {
            ...editorBindings, studioSession: { account: 'fixture', token: 'fixture' },
            driveSession: { account: 'fixture', token, expires: Date.now() + 3600000 },
          },
          set: async values => Object.assign(editorBindings, values),
          remove: async key => {
            if (typeof key === 'string' && key.startsWith('editor:')) delete editorBindings[key];
            else if (!Array.isArray(key)) { calls.removedTokens.push(token); token = 'refreshed'; }
          },
        },
        local: {
          get: async () => ({ ...localAccount, captures: [...history] }),
          set: async ({ captures, ...values }) => {
            if (captures) history = captures;
            Object.assign(localAccount, values);
          },
          remove: async key => { delete localAccount[key]; },
        },
        sync: { get: async (defaults) => defaults },
      },
      commands: { onCommand: { addListener: (fn) => { command = fn; } } },
      notifications: { create: (notification) => calls.notifications.push(notification) },
    },
  });
  return {
    calls,
    account: type => new Promise(resolve => captureMessage({ type }, {}, resolve)),
    editor: (claim, type = 'EDITOR_CAPTURE', frameId = 2) => new Promise(resolve => captureMessage(
      { type, claim }, { url: 'studio/editor.html?embedded=1', tab: { id: 7, windowId: 3 }, frameId }, resolve,
    )),
    history: () => history,
    shortcut: (name = 'capture') => command(name),
    record: share => new Promise(resolve => captureMessage({ type: 'SAVE_RECORDING', key: 'video', folder: 'recordings', share }, {}, resolve)),
    openPanel: (type = 'OPEN_EDITOR') => new Promise(resolve => captureMessage({ type }, {}, resolve)),
    capture: (data = {}) => new Promise(resolve => captureMessage({ type: 'SAVE_EDITED_IMAGE', key: 'edited', data }, {}, resolve)),
  };
}

test('capture is private by default, refreshes expired auth and saves a bounded thumbnail', async () => {
  const previous = { id: 'legacy', fileName: 'old.png' };
  const fixture = captureFixture({ expiredAuth: true, history: [previous] });
  const { success, capture } = await fixture.capture({ format: 'image/avif' });
  assert.equal(success, true);
  assert.equal(capture.audience, 'private');
  assert.equal(capture.format, 'image/png');
  assert.equal(capture.link, link);
  assert.equal(capture.copied, true);
  assert.deepEqual(fixture.calls.clipboard, [link]);
  assert.deepEqual(fixture.calls.removedTokens, ['first']);
  assert.deepEqual(fixture.calls.thumbnails, [{ width: 240, height: 135 }]);
  assert.match(fixture.calls.uploads[0].type, /^multipart\/related; boundary=/);
  assert.match(fixture.calls.uploads[0].body, /\.png","parents":\["folder"\]/);
  assert.equal(fixture.calls.writes.length, 0);
  assert.equal(fixture.history()[1], previous);
});

test('private uploads stop if a later permissions page is shared or access cannot be verified', async () => {
  for (const options of [{ sharedFolder: true }, { unverifiableFolder: true }]) {
    const fixture = captureFixture(options);
    const result = await fixture.capture({ format: 'image/png' });
    assert.equal(result.success, false);
    assert.match(result.error, /folder is shared|verify that this Drive folder is private/);
    assert.equal(fixture.calls.uploads.length, 0);
    assert.equal(fixture.calls.writes.length, 0);
  }
});

test('Drive link sharing is explicit and read only', async () => {
  const fixture = captureFixture();
  const { capture } = await fixture.capture({ audience: 'anyone' });
  assert.equal(capture.audience, 'anyone');
  assert.deepEqual(fixture.calls.writes, [{ role: 'reader', type: 'anyone', allowFileDiscovery: false }]);
});

test('sharing or clipboard failure leaves the uploaded screenshot recoverable from history', async () => {
  const fixture = captureFixture({ sharingDenied: true, clipboardFails: true });
  const result = await fixture.capture({ audience: 'anyone' });
  assert.equal(result.success, true);
  assert.equal(result.capture.copied, false);
  assert.match(result.capture.warning, /sharing could not be confirmed/);
  assert.equal(fixture.history()[0].link, link);
  assert.equal(fixture.calls.uploads.length, 1);
});

test('overlapping capture requests do not start a second upload', async () => {
  const fixture = captureFixture();
  const [first, second] = await Promise.all([fixture.capture(), fixture.capture()]);
  assert.equal(first.success, true);
  assert.equal(second.success, false);
  assert.match(second.error, /already in progress/);
  assert.equal(fixture.calls.captures, 0);
  assert.equal(fixture.calls.uploads.length, 1);
});

test('popup capture opens the editor without uploading or changing history', async () => {
  const fixture = captureFixture();
  assert.equal((await fixture.openPanel()).success, true);
  assert.equal(fixture.calls.window, undefined);
  assert.equal(fixture.calls.editor.type, 'SNAPDROP_EDITOR_OPEN');
  assert.equal((await fixture.editor('wrong')).image, undefined);
  assert.equal((await fixture.editor(fixture.calls.editor.claim)).image, screenshot);
  assert.equal((await fixture.editor(fixture.calls.editor.claim)).image, undefined);
  await fixture.shortcut();
  assert.equal(fixture.calls.captures, 1);
  const { claim } = fixture.calls.editor;
  assert.equal((await fixture.editor(claim, 'EDITOR_RETAKE', 3)).image, undefined);
  assert.equal((await fixture.editor(claim, 'EDITOR_RETAKE')).image, screenshot);
  assert.equal(fixture.calls.captures, 2);
  assert.deepEqual(fixture.calls.visibility, [false, true]);
  assert.equal((await fixture.editor(claim, 'EDITOR_CLOSE')).ok, true);
  assert.equal((await fixture.editor(claim, 'EDITOR_RETAKE')).image, undefined);
  assert.equal(fixture.calls.uploads.length, 0);
  assert.equal(fixture.history().length, 0);
});

test('explicit save uploads the edited pixels without recapturing the tab', async () => {
  const fixture = captureFixture();
  assert.equal((await fixture.capture({ format: 'image/png' })).success, true);
  assert.match(fixture.calls.uploads[0].body, /edited/);
  assert.equal(fixture.calls.captures, 0);
});

test('shortcut opens an editor and recorder opens without capturing a screenshot', async () => {
  const editor = captureFixture();
  await editor.shortcut();
  assert.equal(editor.calls.window, undefined);
  assert.equal(editor.calls.editor.type, 'SNAPDROP_EDITOR_OPEN');
  assert.equal(editor.calls.uploads.length, 0);

  const area = captureFixture();
  await area.shortcut('capture-area');
  assert.equal((await area.editor(area.calls.editor.claim)).area, true);
  assert.equal(area.calls.uploads.length, 0);

  const recorder = captureFixture();
  await recorder.shortcut('record');
  assert.equal(recorder.calls.panel.mode, 'recorder');
  assert.equal(recorder.calls.captures, 0);
  assert.equal((await recorder.openPanel('OPEN_EDITOR')).success, false);
  assert.equal(recorder.calls.captures, 0);
  assert.equal((await editor.openPanel('OPEN_RECORDER')).success, false);
});

test('restricted pages open a floating recorder or editor after capturing the original tab', async () => {
  for (const [request, mode] of [['OPEN_RECORDER', 'recorder'], ['OPEN_EDITOR', 'editor']]) {
    const fixture = captureFixture({ blocksInjection: true });
    assert.equal((await fixture.openPanel(request)).success, true);
    assert.equal(fixture.calls.window.type, 'popup');
    assert.equal(fixture.calls.window.url, 'studio/' + mode + '.html' + (mode === 'editor' ? '?fallback=1' : ''));
    assert.equal(fixture.calls.captures, mode === 'editor' ? 1 : 0);
    assert.equal(fixture.calls.uploads.length, 0);
  }
});

test('recordings respect destination privacy and only share after explicit consent', async () => {
  const privateFolder = captureFixture();
  assert.equal((await privateFolder.record(false)).success, true);
  assert.match(privateFolder.calls.uploads[0].body, /webm-content/);
  assert.equal(privateFolder.calls.writes.length, 0);
  const sharedFolder = captureFixture({ sharedFolder: true });
  assert.equal((await sharedFolder.record(false)).success, false);
  assert.equal(sharedFolder.calls.uploads.length, 0);
  assert.equal((await sharedFolder.record(true)).success, true);
  assert.equal(sharedFolder.calls.writes.length, 1);
});

test('guest commands and popup messages never open capture tools',async()=>{
  const f=captureFixture({guest:true});await f.shortcut();
  assert.equal((await f.openPanel('OPEN_RECORDER')).success,false);
  assert.equal(f.calls.captures,0);assert.equal(f.calls.panel,undefined);
});

test('a signed-in account survives a new browser session and is cleared on sign-out', async () => {
  const localAccount = {};
  const previous = captureFixture({ localAccount });
  assert.equal((await previous.account('CHECK_AUTH')).authenticated, true);
  assert.equal(localAccount.studioSession.account, 'fixture');

  const restarted = captureFixture({ guest: true, localAccount });
  assert.equal((await restarted.account('CHECK_AUTH')).authenticated, true);
  const offline = captureFixture({ guest: true, localAccount, offline: true });
  assert.equal((await offline.account('CHECK_AUTH')).unavailable, true);
  assert.equal(localAccount.studioSession.account, 'fixture');
  assert.equal((await restarted.account('SIGN_OUT')).success, true);
  assert.equal((await captureFixture({ guest: true, localAccount }).account('CHECK_AUTH')).authenticated, false);
});
