import { clearExpired, stageImage, takeImage } from './studio/transfers.js';
import { copyToClipboard } from './clipboard.js';


const DRIVE_API = 'https://www.googleapis.com/drive/v3';

const DEFAULT_FOLDER = 'snapdrop/photos';
const DEFAULT_FORMAT = 'image/webp';
const SUPPORTED_FORMATS = ['image/png', 'image/jpeg', 'image/webp'];
let captureInProgress = false;

// ── Auth ──────────────────────────────────────────────────────────────────────
let drivePending;
async function getAuthToken(interactive=true){
  const [{ studioSession }, { driveSession }] = await Promise.all([
    accountStorage(), chrome.storage.session.get('driveSession'),
  ]);
  if(!studioSession)throw Error('Sign in to SnapDrop.');
  if(driveSession?.account===studioSession.account && driveSession.expires>Date.now()+30000)return driveSession.token;
  if(drivePending) return drivePending;
  const epoch=sessionEpoch;
  drivePending=(async()=>{
    let result;
    try {
      result=await studioPost('drive-token',{},studioSession.token);
    } catch(error) {
      if(error.status!==409 || !interactive) throw error;
      result=await authorize('drive',studioSession.token);
    }
    if(result.account!==studioSession.account||epoch!==sessionEpoch)throw Error('Account changed.');
    await chrome.storage.session.set({driveSession:result});
    return result.token;
  })();
  try{return await drivePending;}finally{drivePending=null;}
}
async function forgetToken(){await chrome.storage.session.remove('driveSession');}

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
  if(folderPath.startsWith('drive-folder:')){
    const id=folderPath.slice(13);
    if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Invalid Drive folder.');
    const folder=await driveFetch('/files/'+id+'?fields=id,mimeType,trashed');
    if(folder.trashed||folder.mimeType!=='application/vnd.google-apps.folder')throw Error('Choose a Drive folder.');
    return folder.id;
  }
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
  const link = file.webViewLink || 'https://drive.google.com/open?id=' + encodeURIComponent(file.id);
  let status = 'Recording saved privately.';
  if (share === true) {
    try {
      await makePublic(file.id);
      status = 'Recording saved. Anyone with the link can view.';
    } catch {
      status = 'Recording saved. Check sharing permissions in Drive.';
    }
  }
  let copied = false;
  try {
    await copyToClipboard(link);
    copied = true;
  } catch {}
  return { success: true, link, copied, status };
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
    owner: capture.owner,
  });
  if (captures.length > 10) captures.length = 10;
  await chrome.storage.local.set({ captures });
}

const openingPanels = new Set();

const studioSite = 'https://sdrop.org';
let sessionEpoch = 0, pendingSignIn, pendingCheck;
let migration;
async function accountStorage() {
  if (!migration) {
    migration = (async () => {
      const keys = ['studioSession', 'closingSession'];
      const current = await chrome.storage.local.get(keys);
      if (current.studioSession || current.closingSession) return;
      const legacy = await chrome.storage.session.get(keys);
      if (legacy.closingSession) await chrome.storage.local.set({ closingSession: legacy.closingSession });
      else if (legacy.studioSession) await chrome.storage.local.set({ studioSession: legacy.studioSession });
      if (legacy.studioSession || legacy.closingSession) await chrome.storage.session.remove(keys);
    })().catch(error => { migration = null; throw error; });
  }
  await migration;
  return chrome.storage.local.get(['studioSession', 'closingSession']);
}

async function studioPost(operation, data, token) {
  const r = await fetch(studioSite+'/api/studio/'+operation, {method:'POST', headers:{'Content-Type':'application/json', ...(token ? {Authorization:'Bearer '+token} : {})},body:JSON.stringify(data),signal:AbortSignal.timeout(25000)});
  const body = await r.json();
  if (!r.ok) {
    const error = new Error(body.error || 'Sign in to SnapDrop.');
    error.status = r.status;
    throw error;
  }
  return body;
}
async function requireSession() {
  if (pendingCheck) return pendingCheck;
  const epoch=sessionEpoch;
  const job=(async()=>{
    const { studioSession, closingSession } = await accountStorage();
    if (!studioSession?.token || closingSession) throw Error('Sign in to SnapDrop.');
    try {
      await studioPost('session', {}, studioSession.token);
    } catch (error) {
      if (epoch !== sessionEpoch) throw Error('Session changed.');
      if (error.status === 401) {
        await chrome.storage.local.remove('studioSession');
        await chrome.storage.session.remove('driveSession');
        throw error;
      }
      error.sessionUnavailable = true;
      throw error;
    }
    if(epoch!==sessionEpoch) throw Error('Session changed.');
    return studioSession;
  })();
  pendingCheck=job;
  try{return await job;}finally{if(pendingCheck===job)pendingCheck=null;}
}
async function authorize(purpose,token){
    const verifier=crypto.randomUUID()+crypto.randomUUID();
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
    const challenge=btoa(String.fromCharCode(...new Uint8Array(digest))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    const redirect=chrome.identity.getRedirectURL();
    const url=studioSite+'/api/studio/login?'+new URLSearchParams({redirect,challenge,purpose});
    const raw=await chrome.identity.launchWebAuthFlow({url,interactive:true});
    const result=new URL(raw);
    const values=new URLSearchParams(result.hash.slice(1));
    const code=values.get('code');
    result.hash='';
    if (result.href === redirect && values.get('error')) {
      const error=new Error('Google access was declined or cancelled.');
      error.code=values.get('error');
      throw error;
    }
    if(purpose==='picker' && result.href===redirect){const folder=new URLSearchParams(new URL(raw).hash.slice(1)).get('folder');if(!folder || !/^[a-zA-Z0-9_-]+$/.test(folder))throw Error('No folder selected.');return {folder};}
    if(result.href!==redirect||!code)throw Error('Sign-in cancelled.');
    return studioPost('exchange',{code,verifier},token);
}
async function signInStudio({ drive = false, ai = false } = {}) {
  if(pendingSignIn)return pendingSignIn;
  const epoch=++sessionEpoch;
  const job=(async()=>{
    const {drive: driveSession, ...session}=await authorize(drive ? 'login-drive' : 'login');
    if(epoch!==sessionEpoch)throw Error('Session changed.');
    if (ai) await chrome.storage.local.set({['ai:cloudflare:'+session.account]:true});
    if(epoch!==sessionEpoch)throw Error('Session changed.');
    await chrome.storage.local.set({ studioSession: session });
    if (epoch === sessionEpoch && driveSession) await chrome.storage.session.set({ driveSession });
    return {success:true};
  })();
  pendingSignIn=job;
  try{return await job;}finally{if(pendingSignIn===job)pendingSignIn=null;}
}
const editorCaptures = new Map();
const retakes = new Set();
const editorPath = chrome.runtime.getURL('studio/editor.html');
const editorSessionKey = tabId => 'editor:' + tabId;
function forgetEditor(tabId) {
  editorCaptures.delete(tabId);
  return chrome.storage.session.remove(editorSessionKey(tabId));
}
chrome.tabs.onRemoved?.addListener(tabId => { void forgetEditor(tabId).catch(() => {}); });
chrome.tabs.onUpdated?.addListener((tabId, change) => {
  if (change.status === 'loading' && !editorCaptures.get(tabId)?.image) void forgetEditor(tabId).catch(() => {});
});

async function captureForEditor(tab) {
  const image = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  const [active] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
  if (!image || active?.id !== tab.id) throw Error('The active tab changed. Capture it again.');
  return image;
}

async function openEditor(tab, owner, epoch, area) {
  const existing = await chrome.tabs.sendMessage(tab.id, { type: 'SNAPDROP_EDITOR_QUERY' }, { frameId: 0 }).catch(() => null);
  if (existing?.opened) return;
  const recorder = await chrome.tabs.sendMessage(tab.id, { type: 'SNAPDROP_PANEL', peek: true }, { frameId: 0 }).catch(() => null);
  if (recorder?.mode) throw Error('Close the SnapDrop recorder before taking a screenshot.');
  const image = await captureForEditor(tab);
  if (epoch !== sessionEpoch) throw Error('Session changed.');
  const claim = crypto.randomUUID();
  const draft = { image, claim, owner, epoch, area, mode: 'embedded', expires: Date.now() + 30000 };
  editorCaptures.set(tab.id, draft);
  setTimeout(() => {
    if (editorCaptures.get(tab.id) === draft && draft.image) editorCaptures.delete(tab.id);
  }, 30000);
  let opened = false;
  try {
    const [target] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['overlay.js'] });
    const receiver = target.documentId ? { documentId: target.documentId } : { frameId: 0 };
    const reply = await chrome.tabs.sendMessage(tab.id, { type: 'SNAPDROP_EDITOR_OPEN', claim }, receiver);
    opened = reply?.opened === true;
  } catch {
    // Restricted pages can still allow a screenshot even when they block injection.
  }
  if (opened) return;
  editorCaptures.delete(tab.id);
  if (epoch !== sessionEpoch) throw Error('Session changed.');
  const created = await chrome.windows.create({
    type: 'popup', focused: true, url: editorPath + '?fallback=1', width: 960, height: 700,
  });
  const fallbackTab = created.tabs?.[0] || (await chrome.tabs.query({ windowId: created.id }))[0];
  if (!fallbackTab?.id) throw Error('The screenshot editor could not open.');
  const fallbackDraft = { ...draft, mode: 'fallback', expires: Date.now() + 30000 };
  editorCaptures.set(fallbackTab.id, fallbackDraft);
  setTimeout(() => {
    if (editorCaptures.get(fallbackTab.id) === fallbackDraft && fallbackDraft.image)
      editorCaptures.delete(fallbackTab.id);
  }, 30000);
}

async function editorRequest(message, sender) {
  const tabId = sender.tab?.id;
  if (tabId === undefined) return {};
  const embedded = sender.url === editorPath + '?embedded=1';
  if (!embedded && (sender.url !== editorPath + '?fallback=1' || sender.frameId !== 0)) return {};
  const key = editorSessionKey(tabId);
  const epoch = sessionEpoch;
  const [{ [key]: binding }, { studioSession, closingSession }] = await Promise.all([
    chrome.storage.session.get(key), accountStorage(),
  ]);
  if (closingSession) return {};
  const draft = editorCaptures.get(tabId) || binding;
  if (!draft || draft.mode !== (embedded ? 'embedded' : 'fallback')) return {};
  if (embedded && draft.claim !== message.claim) return {};
  if (draft.frame !== undefined && (draft.frame !== sender.frameId || draft.document !== sender.documentId)) return {};
  if (message.type === 'EDITOR_CLOSE' && embedded) {
    await forgetEditor(tabId);
    await chrome.tabs.sendMessage(tabId, { type: 'SNAPDROP_EDITOR_CLOSE', claim: draft.claim }, { frameId: 0 });
    return { ok: true };
  }
  if (studioSession?.account !== draft.owner || epoch !== sessionEpoch ||
      (draft.epoch !== undefined && draft.epoch !== epoch) ||
      (binding && binding.session !== studioSession.token)) return {};
  if (message.type === 'EDITOR_CAPTURE') {
    if (Date.now() > draft.expires || !draft.image) return {};
    draft.frame = sender.frameId;
    draft.document = sender.documentId;
    const image = draft.image;
    delete draft.image;
    if (embedded) {
      await chrome.storage.session.set({ [key]: {
        mode: draft.mode, claim: draft.claim, owner: draft.owner, document: draft.document,
        frame: draft.frame, session: studioSession.token,
      } });
    }
    return { image, area: draft.area };
  }
  if (draft.area || draft.frame === undefined || !embedded) return {};
  const visibility = visible => chrome.tabs.sendMessage(tabId, {
    type: 'SNAPDROP_EDITOR_VISIBILITY', claim: draft.claim, visible,
  }, { frameId: 0 });
  if (retakes.has(tabId)) return {};
  retakes.add(tabId);
  try {
    const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (active?.id !== tabId) throw Error('Return to the source tab before retaking.');
    if ((await visibility(false))?.visible !== false) throw Error('Could not hide the editor.');
    const image = await captureForEditor(sender.tab);
    if (epoch !== sessionEpoch) return {};
    return { image };
  } finally {
    retakes.delete(tabId);
    await visibility(true).catch(() => {});
  }
}

async function openPanel(mode, tab, area = false) {
  const epoch=sessionEpoch;
  const owner=(await requireSession()).account;
  tab ??= (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (!tab?.id) throw new Error('Open a regular webpage to use SnapDrop.');
  if (openingPanels.has(tab.id)) return;
  openingPanels.add(tab.id);
  if (mode === 'editor') {
    try { return await openEditor(tab, owner, epoch, area); }
    finally { openingPanels.delete(tab.id); }
  }
  try {
    const editor = await chrome.tabs.sendMessage(tab.id, { type: 'SNAPDROP_EDITOR_QUERY' }, { frameId: 0 }).catch(() => null);
    if (editor?.opened) throw Error('Close the SnapDrop screenshot editor before recording.');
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
    if(epoch!==sessionEpoch) throw Error('Session changed.');
    const result = send && await send({ open: true, mode }).catch(() => null);
    if (!result?.opened) {
      const url = chrome.runtime.getURL('studio/' + mode + '.html');
      await chrome.windows.create({
        type: 'popup', url, focused: true,
        width: 960,
        height: 700,
      });
    }
  } finally {
    openingPanels.delete(tab.id);
  }
}

async function saveEditedImage(screenshot, { format, folder = DEFAULT_FOLDER, audience = 'private', thumbDataUrl: providedThumb = '' }, session) {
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
      if ((await requireSession()).token !== session.token) throw Error('Session changed.');
      await saveCaptureToHistory({ ...capture, owner: session.account });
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


async function pickDriveFolder() {
  const session = await requireSession();
  await getAuthToken();
  const redirect = chrome.identity.getRedirectURL();
  const { ticket } = await studioPost('picker-ticket', { redirect }, session.token);
  const raw = await chrome.identity.launchWebAuthFlow({
    url: studioSite + '/api/studio/picker?' + new URLSearchParams({ ticket }), interactive: true,
  });
  const url = new URL(raw);
  const result = new URLSearchParams(url.hash.slice(1));
  url.hash = '';
  if (url.href !== redirect) throw Error('No folder selected.');
  const folder = result.get('folder');
  if (result.get('error') === 'drive_required') {
    // Older sessions have no server-side refresh credential yet.
    const previous = await authorize('picker');
    if ((await requireSession()).token !== session.token) throw Error('Session changed.');
    return previous;
  }
  if (!folder || !/^[a-zA-Z0-9_-]+$/.test(folder)) throw Error('No folder selected.');
  if ((await requireSession()).token !== session.token) throw Error('Session changed.');
  return { folder };
}

let closingSession;
async function closeAccount(deleteData, clearLegacy) {
  if (closingSession) return closingSession;
  const job = (async () => {
    ++sessionEpoch;
    pendingCheck = null;
    const stored = await accountStorage();
    const session = stored.closingSession?.session || stored.studioSession;
    if (!session) return { success: true };
    const action = stored.closingSession || { session, deleteData, clearLegacy };
    await chrome.storage.local.set({ closingSession: action });
    await chrome.storage.local.remove('studioSession');
    await chrome.storage.session.remove('driveSession');
    if (action.deleteData) {
      for (let attempt = 0; ; attempt++) {
        if (attempt === 20) throw Error('Account deletion is still running. Click Finish deleting account to continue.');
        const result = await studioPost('delete', { confirm: 'delete' }, session.token);
        if (result.ok) break;
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      const { captures = [] } = await chrome.storage.local.get('captures');
      await chrome.storage.local.set({ captures: captures.filter(entry =>
        entry.owner ? entry.owner !== session.account : !action.clearLegacy
      ) });
      await chrome.storage.local.remove(['ai:cloudflare:' + session.account, 'correction-receipts:' + session.account]);
    } else {
      try { await studioPost('logout', {}, session.token); }
      catch (error) { if (error.status !== 401) throw error; }
    }
    await chrome.storage.local.remove('closingSession');
    return { success: true };
  })();
  closingSession = job;
  try { return await job; } finally { if (closingSession === job) closingSession = null; }
}

// ── Message handler ───────────────────────────────────────────────────────────
function handleMessage(message, sender, sendResponse) {
  switch (message.type) {
    case 'EDITOR_CAPTURE':
    case 'EDITOR_CLOSE':
    case 'EDITOR_RETAKE':
      editorRequest(message, sender).then(sendResponse).catch(error => sendResponse({ error: error.message }));
      return true;
    case 'PICK_FOLDER':
      pickDriveFolder().then(sendResponse).catch(error=>sendResponse({error:error.message}));
      return true;
    case 'STUDIO_SIGN_IN':
      accountStorage().then(({ closingSession }) => {
        if (closingSession) throw Error('Finish signing out or deleting your account first.');
        return signInStudio(message);
      }).then(sendResponse).catch(error=>sendResponse({error:error.message, code:error.code}));
      return true;
    case 'STUDIO_REQUEST': {
      const url = sender.url;
      if (![editorPath + '?embedded=1', editorPath + '?fallback=1', chrome.runtime.getURL('studio/recorder.html')].includes(url)) return false;
      const op=message.operation;
      if(!['analyze','feedback','withdraw'].includes(op))return false;
      requireSession().then(async session=>{
        if(session.account!==message.account)throw Error('Account changed.');
        if(typeof browser!=='undefined' && browser.runtime.getBrowserInfo && op!=='withdraw' && !await browser.permissions.contains({data_collection:[op==='analyze'?'websiteContent':'personalCommunications']}))throw Error('Consent required.');
        if(op==='analyze' && !(await chrome.storage.local.get('ai:cloudflare:'+session.account))['ai:cloudflare:'+session.account]) throw Error('AI paused.');
        return studioPost(op,message.data,session.token);
      }).then(sendResponse).catch(error=>sendResponse({error:error.message}));
      return true;
    }
    case 'CHECK_AUTH':
      (async () => {
        try {
          const session = await requireSession();
          sendResponse({ authenticated: true, account:session.account });
        } catch (e) {
          sendResponse({ authenticated: false, unavailable: e.sessionUnavailable === true });
        }
      })();
      return true;

    case 'ACCOUNT_ACTION_STATUS':
      accountStorage().then(({ closingSession }) =>
        sendResponse({ pending: Boolean(closingSession), deleting: Boolean(closingSession?.deleteData) }));
      return true;
    case 'DELETE_ACCOUNT':
    case 'SIGN_OUT':
      closeAccount(message.type === 'DELETE_ACCOUNT', message.clearLegacy === true)
        .then(sendResponse).catch(error => sendResponse({ error: error.message }));
      return true;

    case 'OPEN_AREA':
    case 'OPEN_EDITOR':
    case 'OPEN_RECORDER':
      openPanel(message.type === 'OPEN_RECORDER' ? 'recorder' : 'editor', undefined, message.type === 'OPEN_AREA')
        .then(() => sendResponse({ success: true }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;

    case 'SAVE_RECORDING':
      requireSession().then(()=>saveRecording(message)).then(sendResponse)
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;

    case 'SAVE_EDITED_IMAGE':
      requireSession().then(async session => {
        const blob = await takeImage(message.key);
        await getAuthToken(true);
        if ((await requireSession()).token !== session.token) throw Error('Session changed.');
        return saveEditedImage(blob, message.data, session);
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
      requireSession().then(async ({ account }) => {
        const { captures = [] } = await chrome.storage.local.get('captures');
        sendResponse({ success: true, captures: captures.filter(entry => !entry.owner || entry.owner === account) });
      }).catch(error => sendResponse({ success: false, error: error.message }));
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
  if (!['capture', 'capture-area', 'record'].includes(command)) return;
  try {
    await openPanel(command === 'record' ? 'recorder' : 'editor', tab, command === 'capture-area');
  } catch (error) {
    chrome.notifications.create({
      type: 'basic', iconUrl: 'icons/icon48.png',
      title: 'SnapDrop', message: error.message,
    });
  }
});
