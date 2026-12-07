import { clearExpired, stageImage, takeImage } from './studio/transfers.js';


const DRIVE_API = 'https://www.googleapis.com/drive/v3';

// ── Offscreen document manager ────────────────────────────────────────────────
// Chrome allows only ONE offscreen doc at a time. We create it once with all
// required reasons and reuse it. Only close it when explicitly needed.
let _offscreenReady = false;
const DEFAULT_FOLDER = 'snapdrop/photos';
const DEFAULT_FORMAT = 'image/webp';
const SUPPORTED_FORMATS = ['image/png', 'image/jpeg', 'image/webp'];
let captureInProgress = false;

async function ensureOffscreen() {
  if (_offscreenReady) return;
  try {
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: [
        chrome.offscreen.Reason.BLOBS,
        chrome.offscreen.Reason.DISPLAY_MEDIA,
        chrome.offscreen.Reason.CLIPBOARD,
      ],
      justification: 'Image cropping, screen capture, and clipboard operations.',
    });
    _offscreenReady = true;
  } catch (e) {
    // "Only a single offscreen document may be created" — already exists, that's fine
    if (e.message && e.message.includes('single')) {
      _offscreenReady = true;
    } else {
      throw e;
    }
  }
}

// ── Auth ──────────────────────────────────────────────────────────────────────
// The package builder fills this public Google Web client ID when supplied.
const WEB_OAUTH_CLIENT_ID = '';
const DRIVE_SCOPES = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.metadata.readonly';

async function getAuthToken(interactive = true) {
  if (!WEB_OAUTH_CLIENT_ID && chrome.identity?.getAuthToken) {
    return new Promise((resolve, reject) => {
      chrome.identity.getAuthToken({ interactive }, token => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if (token) resolve(token);
        else reject(new Error('Sign in to Google Drive to upload.'));
      });
    });
  }
  if (!WEB_OAUTH_CLIENT_ID) throw new Error('This build needs a Google web OAuth client for Drive on this browser. You can download locally.');
  const { driveSession } = await chrome.storage.session.get('driveSession');
  if (driveSession?.expires > Date.now() + 30000) return driveSession.token;
  if (!interactive) throw new Error('Connect Google Drive to upload.');
  const state = crypto.randomUUID();
  const redirect = chrome.identity.getRedirectURL();
  const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  auth.search = new URLSearchParams({ client_id: WEB_OAUTH_CLIENT_ID, response_type: 'token',
    scope: DRIVE_SCOPES, redirect_uri: redirect, state }).toString();
  const result = new URL(await chrome.identity.launchWebAuthFlow({ url: auth.href, interactive: true }));
  const params = new URLSearchParams(result.hash.slice(1));
  const token = params.get('access_token');
  result.hash = '';
  if (result.href !== redirect || params.get('state') !== state || !token) throw new Error('Google sign-in did not complete.');
  await chrome.storage.session.set({ driveSession: { token, expires: Date.now() + Number(params.get('expires_in')) * 1000 } });
  return token;
}

async function forgetToken(token) {
  if (WEB_OAUTH_CLIENT_ID) await chrome.storage.session.remove('driveSession');
  else await new Promise(resolve => chrome.identity.removeCachedAuthToken({ token }, resolve));
}

// ── Drive API ─────────────────────────────────────────────────────────────────
async function driveFetch(path, options = {}, base = DRIVE_API) {
  let token = await getAuthToken(false);
  const url = `${base}${path}`;
  const headers = { 'Authorization': `Bearer ${token}`, ...options.headers };
  let response = await fetch(url, { ...options, headers });
  
  if (response.status === 401) {
    await forgetToken(token);
    token = await getAuthToken(false);
    headers['Authorization'] = `Bearer ${token}`;
    response = await fetch(url, { ...options, headers });
  }
  
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Drive API error: ${response.status}`);
  }
  return response.json();
}

function escapeDriveQuery(value) {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function findFolderByName(name, parentId = null) {
  let query = `mimeType='application/vnd.google-apps.folder' and name='${escapeDriveQuery(name)}' and trashed=false`;
  if (parentId) query += ` and '${parentId}' in parents`;
  const data = await driveFetch(`/files?q=${encodeURIComponent(query)}&fields=files(id,name)`, { method: 'GET' });
  return data.files?.[0] || null;
}

async function findOrCreateFolderPath(folderPath) {
  const parts = folderPath.split('/').filter(Boolean);
  let parentId = 'root';
  for (const part of parts) {
    const existing = await findFolderByName(part, parentId);
    if (existing) {
      parentId = existing.id;
    } else {
      const folder = await driveFetch('/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: part,
          mimeType: 'application/vnd.google-apps.folder',
          parents: [parentId],
        }),
      });
      parentId = folder.id;
    }
  }
  return parentId;
}

async function listFolders(query = '') {
  let q = `mimeType='application/vnd.google-apps.folder' and trashed=false`;
  if (query) q += ` and name contains '${escapeDriveQuery(query)}'`;
  const data = await driveFetch(`/files?q=${encodeURIComponent(q)}&fields=files(id,name,parents)&pageSize=20&orderBy=name`, { method: 'GET' });
  return data.files || [];
}

async function requirePrivateFolder(folderId) {
  let pageToken;
  let hasOwner = false;
  do {
    const params = new URLSearchParams({ fields: 'nextPageToken,permissions(role)', pageSize: '100' });
    if (pageToken) params.set('pageToken', pageToken);
    const page = await driveFetch(`/files/${encodeURIComponent(folderId)}/permissions?${params}`);
    for (const permission of page.permissions || []) {
      if (permission.role !== 'owner') {
        throw new Error('This Drive folder is shared. Choose a private folder or explicitly enable link sharing.');
      }
      hasOwner = true;
    }
    pageToken = page.nextPageToken;
  } while (pageToken);
  if (!hasOwner) throw new Error('Could not verify that this Drive folder is private.');
}

async function uploadFile(blob, fileName, folderId) {
  const metadata = { name: fileName, parents: [folderId] };
  const boundary = crypto.randomUUID();
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
    JSON.stringify(metadata),
    `\r\n--${boundary}\r\nContent-Type: ${blob.type}\r\n\r\n`,
    blob,
    `\r\n--${boundary}--\r\n`,
  ]);
  return driveFetch('/files?uploadType=multipart&fields=id,name,webViewLink', {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  }, 'https://www.googleapis.com/upload/drive/v3');
}

async function makePublic(fileId) {
  return driveFetch(`/files/${fileId}/permissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'reader', type: 'anyone', allowFileDiscovery: false }),
  });
}

async function saveRecording({ key, folder, share }) {
  const blob = await takeImage(key);
  if (!blob.type.startsWith('video/webm')) throw new Error('A WebM recording is required.');
  await getAuthToken(true);
  const folderId = await findOrCreateFolderPath(folder);
  if (share !== true) await requirePrivateFolder(folderId);
  const file = await uploadFile(blob, 'SnapDrop-' + Date.now() + '.webm', folderId);
  let status = 'Recording saved privately.';
  if (share === true) {
    try {
      await makePublic(file.id);
      status = 'Recording saved. Anyone with the link can view.';
    } catch {
      status = 'Recording saved. Check sharing permissions in Drive.';
    }
  }
  return { success: true, link: file.webViewLink || 'https://drive.google.com/open?id=' + encodeURIComponent(file.id), status };
}

function getDefaultFileName(format) {
  const now = new Date();
  const ts = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    'T',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');
  return `SnapDrop_${ts}.${format.replace('image/', '')}`;
}

async function convertFormat(blob, format, quality = 0.92, maxEdge = Infinity) {
  if (blob.type === format && maxEdge === Infinity) return blob;
  const bitmap = await createImageBitmap(blob);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = new OffscreenCanvas(
      Math.max(1, Math.round(bitmap.width * scale)),
      Math.max(1, Math.round(bitmap.height * scale)),
    );
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await canvas.convertToBlob({ type: format, quality });
  } finally {
    bitmap.close();
  }
}

async function captureVisibleTab(windowId) {
  const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
  const res = await fetch(dataUrl);
  return res.blob();
}

async function blobToDataUrl(blob) {
  // Thumbnails are bounded before encoding. FileReader is unavailable in a service worker.
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:${blob.type};base64,${btoa(binary)}`;
}

// ── Offscreen operations (all share the single document) ──────────────────────


async function copyToClipboard(text) {
  if (!chrome.offscreen) return navigator.clipboard.writeText(text);
  await ensureOffscreen();
  const response = await chrome.runtime.sendMessage({ target: 'offscreen', action: 'COPY_TEXT', text });
  if (!response?.success) throw new Error(response?.error || 'Clipboard copy failed.');
}

// ── Capture pipeline ──────────────────────────────────────────────────────────
async function saveCaptureToHistory(capture) {
  const { captures = [] } = await chrome.storage.local.get('captures');
  captures.unshift({
    id: capture.id,
    thumbDataUrl: capture.thumbDataUrl,
    link: capture.link,
    format: capture.format,
    timestamp: Date.now(),
    folder: capture.folder,
    fileName: capture.fileName,
    audience: capture.audience,
  });
  if (captures.length > 10) captures.length = 10;
  await chrome.storage.local.set({ captures });
}

const openingPanels = new Set();

async function openPanel(mode, tab) {
  tab ??= (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (!tab?.id) throw new Error('Open a regular webpage to use SnapDrop.');
  if (openingPanels.has(tab.id)) return;
  openingPanels.add(tab.id);
  let key;
  try {
    let send;
    let check;
    try {
      const [target] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js'],
      });
      const destination = target.documentId ? { documentId: target.documentId } : { frameId: 0 };
      send = data => chrome.tabs.sendMessage(tab.id, { type: 'SNAPDROP_PANEL', ...data }, destination);
      check = await send({});
    } catch {
      // Chrome can allow visible-tab capture while forbidding scripts on the page.
      send = null;
    }
    if (check?.mode === mode) return;
    if (check?.mode) throw new Error('Close the open SnapDrop panel before switching tools.');
    if (mode === 'editor') {
      const image = await captureVisibleTab(tab.windowId);
      const [active] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
      if (active?.id !== tab.id) throw new Error('The active tab changed. Capture it again.');
      key = await stageImage(image);
    }
    const result = send && await send({ open: true, mode, key }).catch(() => null);
    if (!result?.opened) {
      const url = chrome.runtime.getURL('studio/' + mode + '.html' + (key ? '#' + key : ''));
      await chrome.windows.create({
        type: 'popup', url, focused: true,
        width: 780,
        height: 670,
      });
    }
    key = undefined;
  } finally {
    openingPanels.delete(tab.id);
    if (key) await takeImage(key).catch(() => {});
  }
}

async function saveEditedImage(screenshot, { format, folder = DEFAULT_FOLDER, audience = 'private', thumbDataUrl: providedThumb = '' }) {
  if (captureInProgress) throw new Error('A capture is already in progress.');
  captureInProgress = true;
  const emit = (step) => chrome.runtime.sendMessage({ type: 'CAPTURE_PROGRESS', step }).catch(() => {});
  try {
    emit('converting');
    const isNarratedWebm = screenshot.type?.startsWith('video/webm');
    const requestedFormat = format === 'image/jpg' ? 'image/jpeg' : format;
    const blob = isNarratedWebm
      ? screenshot
      : await convertFormat(screenshot, SUPPORTED_FORMATS.includes(requestedFormat) ? requestedFormat : 'image/png');
    const thumbDataUrl = isNarratedWebm
      ? providedThumb
      : await blobToDataUrl(await convertFormat(blob, 'image/jpeg', 0.65, 240));
    const folderId = await findOrCreateFolderPath(folder);
    const wantsLinkSharing = audience === 'anyone';
    if (!wantsLinkSharing) await requirePrivateFolder(folderId);

    emit('uploading');
    const fileName = isNarratedWebm
      ? getDefaultFileName('video/webm').replace('video/', '')
      : getDefaultFileName(blob.type);
    const file = await uploadFile(blob, fileName, folderId);
    const capture = {
      id: file.id,
      thumbDataUrl,
      link: file.webViewLink || `https://drive.google.com/open?id=${encodeURIComponent(file.id)}`,
      format: blob.type,
      folder,
      fileName: file.name,
      audience: wantsLinkSharing ? 'folder' : 'private',
    };
    const warnings = [];
    if (wantsLinkSharing) {
      emit('sharing');
      try {
        await makePublic(file.id);
        capture.audience = 'anyone';
      } catch {
        warnings.push('Uploaded. Link sharing could not be confirmed. Check access on the existing file in Drive.');
      }
    }
    try {
      await saveCaptureToHistory(capture);
    } catch {
      warnings.push('Uploaded. Local history could not be saved.');
    }
    let copied = false;
    try {
      await copyToClipboard(capture.link);
      copied = true;
    } catch {}
    return { ...capture, copied, warning: warnings.join(' ') };
  } finally {
    captureInProgress = false;
  }
}


// ── Message handler ───────────────────────────────────────────────────────────
function handleMessage(message, sender, sendResponse) {
  switch (message.type) {
    case 'GET_AUTH_TOKEN':
      getAuthToken()
        .then((token) => sendResponse({ success: true, token }))
        .catch((error) => sendResponse({ success: false, error: error.message }));
      return true;

    case 'CONNECT_DRIVE':
      (async () => {
        try {
          const token = await getAuthToken(true);
          sendResponse({ success: true, token });
        } catch (error) {
          sendResponse({ success: false, error: error.message });
        }
      })();
      return true;

    case 'CHECK_AUTH':
      (async () => {
        try {
          const token = await getAuthToken(false);
          sendResponse({ authenticated: !!token });
        } catch (e) {
          sendResponse({ authenticated: false });
        }
      })();
      return true;

    case 'SIGN_OUT':
      (async () => {
        try {
          const token = await getAuthToken(false);
          if (token) {
            await forgetToken(token);
            await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token }) });
          }
        } catch (e) {}
        sendResponse({ success: true });
      })();
      return true;

    case 'OPEN_EDITOR':
    case 'OPEN_RECORDER':
      openPanel(message.type === 'OPEN_EDITOR' ? 'editor' : 'recorder')
        .then(() => sendResponse({ success: true }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;

    case 'SAVE_RECORDING':
      saveRecording(message).then(sendResponse)
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;

    case 'SAVE_EDITED_IMAGE':
      takeImage(message.key).then(async blob => {
        await getAuthToken(true);
        return saveEditedImage(blob, message.data);
      })
        .then((capture) => sendResponse({ success: true, capture }))
        .catch((error) => sendResponse({ success: false, error: error.message }));
      return true;



    case 'LIST_FOLDERS':
      listFolders(message.query)
        .then((folders) => sendResponse({ success: true, folders }))
        .catch((error) => sendResponse({ success: false, error: error.message }));
      return true;

    case 'GET_HISTORY':
      chrome.storage.local.get('captures').then(({ captures = [] }) => {
        sendResponse({ success: true, captures });
      });
      return true;

    case 'GET_SETTINGS':
      chrome.storage.sync.get({
        defaultFolder: 'snapdrop/photos',
        defaultFormat: 'image/webp',
      }).then((settings) => sendResponse({ success: true, settings }));
      return true;

    case 'SAVE_SETTINGS':
      chrome.storage.sync.set(message.settings).then(() => sendResponse({ success: true }));
      return true;
  }
}

chrome.runtime.onMessage.addListener(handleMessage);
chrome.runtime.onStartup.addListener(() => clearExpired().catch(() => {}));

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'capture') return;
  try {
    await openPanel('editor', tab);
  } catch (error) {
    chrome.notifications.create({
      type: 'basic', iconUrl: 'icons/icon48.png',
      title: 'SnapDrop', message: error.message,
    });
  }
});
