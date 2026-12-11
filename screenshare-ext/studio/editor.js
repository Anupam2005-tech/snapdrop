import {mountVision,suggestionControls} from './vision.js';
import { stageImage, takeImage } from './transfers.js';
import { notifyPanel } from './panel.js';
import {
  createVoiceController,
  drawAnnotation,
  embedVoiceWithCanvas,
  formatDuration,
  getActionBounds,
} from './media-embed.js';

notifyPanel('SNAPDROP_READY');

const $ = id => document.getElementById(id);
const canvas = $('image');
const ctx = canvas.getContext('2d');
const base = document.createElement('canvas');
const paint = base.getContext('2d');
const display = document.createElement('canvas');
const displayPaint = display.getContext('2d');
const actions = [];
const future = [];
let original;
let tool = 'crop';
let gesture;
let pointer;
let savedActions = [];
let voiceDirty = false;

const hints = {
  crop: 'Drag across the area you want to keep.',
  pen: 'Drag to draw on the image. Adjust Size above to change brush thickness.',
  arrow: 'Drag from the tail to the tip of the arrow.',
  text: 'Enter an annotation below, adjust Text size, then click where it should appear.',
  cover: 'Drag to cover part of the image with an opaque black box.',
};

const voice = createVoiceController({
  onStateChange: ({ state, voiceUrl, elapsed, errorMessage }) => {
    const btn = $('mic-btn');
    const label = $('mic-label');
    btn.dataset.recording = String(state === 'recording');
    btn.setAttribute('aria-pressed', String(state === 'recording' || state === 'ready'));
    btn.disabled = state === 'requesting';

    if (state === 'requesting') {
      label.textContent = 'Allow mic…';
    } else if (state === 'recording') {
      label.textContent = `Stop (${formatDuration(elapsed)})`;
      $('status').textContent = 'Recording voice note… Speak to explain what happened.';
    } else if (state === 'ready') {
      label.textContent = 'Re-record';
      $('voice-preview').src = voiceUrl;
      $('voice-bar').hidden = false;
      voiceDirty = true;
      updateDirty();
      $('status').textContent = 'Voice note ready. It will be embedded into a single file on download or upload.';
    } else if (state === 'error') {
      label.textContent = 'Voice note';
      $('voice-bar').hidden = true;
      $('status').textContent = errorMessage;
    } else {
      label.textContent = 'Voice note';
      $('voice-preview').removeAttribute('src');
      $('voice-bar').hidden = true;
      voiceDirty = false;
      updateDirty();
    }
  },
});

$('mic-btn').onclick = () => voice.toggle();
$('voice-clear').onclick = () => {
  voice.clear();
  $('status').textContent = 'Voice note removed.';
};
window.addEventListener('pagehide', () => voice.dispose());

function clampSize(input, delta = 0) {
  const min = Number(input.min);
  const max = Number(input.max);
  const step = Number(input.step) || 1;
  const next = Math.min(max, Math.max(min, Number(input.value) + delta * step));
  input.value = String(next);
  return next;
}

function syncSizeReadouts() {
  $('stroke-value').textContent = `${$('stroke-size').value}px`;
  $('text-size-value').textContent = `${$('text-size').value}px`;
}

$('stroke-size').oninput = syncSizeReadouts;
$('text-size').oninput = syncSizeReadouts;
$('stroke-dec').onclick = () => { clampSize($('stroke-size'), -1); syncSizeReadouts(); };
$('stroke-inc').onclick = () => { clampSize($('stroke-size'), 1); syncSizeReadouts(); };
$('text-size-dec').onclick = () => { clampSize($('text-size'), -1); syncSizeReadouts(); };
$('text-size-inc').onclick = () => { clampSize($('text-size'), 1); syncSizeReadouts(); };

function preview() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(display, 0, 0);
  if (gesture) drawAnnotation(ctx, gesture);
}

function drawSuggestion(context, action) {
  if (!action.box) return;
  const [top, left, bottom, right] = action.box;
  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);
  const font = Math.max(12, Math.round(context.canvas.width / 95));
  const pad = Math.ceil(font / 3);
  const pillHeight = font + 2 * pad;
  context.save();
  context.fillStyle = '#6533db22';
  context.fillRect(left, top, width, height);
  context.lineWidth = 2;
  context.strokeStyle = '#6533db';
  context.strokeRect(left, top, width, height);
  context.font = `600 ${font}px system-ui, sans-serif`;
  context.textBaseline = 'top';
  const pillWidth = Math.min(context.canvas.width, context.measureText(action.text).width + 2 * pad);
  const x = Math.max(0, Math.min(left, context.canvas.width - pillWidth));
  const y = Math.max(0, Math.min(top >= pillHeight + 2 ? top - pillHeight - 2 : top + 2, context.canvas.height - pillHeight));
  context.fillStyle = '#6533db';
  context.beginPath();
  context.roundRect(x, y, pillWidth, pillHeight, 4);
  context.fill();
  context.fillStyle = '#fff';
  context.fillText(action.text, x + pad, y + pad, Math.max(1, pillWidth - 2 * pad));
  context.restore();
}

function apply(action) {
  if (action.tool === 'crop') {
    const { x, y, w, h } = getActionBounds(action.points);
    const cropped = document.createElement('canvas');
    cropped.width = w;
    cropped.height = h;
    const cropPaint = cropped.getContext('2d');
    for (const destination of [paint, displayPaint]) {
      const source = destination.canvas;
      cropPaint.clearRect(0, 0, w, h);
      cropPaint.drawImage(source, x, y, w, h, 0, 0, w, h);
      source.width = w;
      source.height = h;
      destination.drawImage(cropped, 0, 0);
    }
    return;
  }
  drawAnnotation(paint, action);
  if (action.ai) drawSuggestion(displayPaint, action);
  else drawAnnotation(displayPaint, action);
}

function refresh() {
  syncSuggestions();
  canvas.width = base.width;
  canvas.height = base.height;
  preview();
  $('undo').disabled = !actions.length;
  $('redo').disabled = !future.length;
  updateDirty();
}

function hasUnsavedChanges() {
  return voiceDirty || actions.length !== savedActions.length || actions.some((action, index) => action !== savedActions[index]);
}
function updateDirty() {
  notifyPanel('SNAPDROP_STATE', { dirty: hasUnsavedChanges() });
}
if (window.top === window) window.addEventListener('beforeunload', (event) => {
  if (hasUnsavedChanges()) event.preventDefault();
});

function rebuild() {
  base.width = original.width;
  base.height = original.height;
  paint.drawImage(original, 0, 0);
  display.width = base.width;
  display.height = base.height;
  displayPaint.drawImage(original, 0, 0);
  actions.forEach(apply);
  refresh();
}

function position(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(canvas.width, Math.round((event.clientX - rect.left) * canvas.width / rect.width))),
    y: Math.max(0, Math.min(canvas.height, Math.round((event.clientY - rect.top) * canvas.height / rect.height))),
  };
}

for (const button of document.querySelectorAll('[data-tool]')) {
  button.onclick = () => {
    tool = button.dataset.tool;
    document.querySelector('[aria-pressed=true][data-tool]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    $('hint').textContent = hints[tool];
    const isText = tool === 'text';
    $('text-bar').hidden = !isText;
    $('text-label').hidden = !isText;
    if (isText) $('note').focus();
  };
}

canvas.onpointerdown = event => {
  if (gesture || event.button !== 0) return;
  const text = $('note').value.trim();
  if (tool === 'text' && !text) { $('note').focus(); return; }
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  const size = tool === 'text' ? Number($('text-size').value) : Number($('stroke-size').value);
  gesture = { tool, text, color: $('ink').value, size, points: [position(event)] };
  preview();
};

function extend(event) {
  if (tool === 'pen') gesture.points.push(position(event));
  else gesture.points[1] = position(event);
}

canvas.onpointermove = event => {
  if (!gesture || event.pointerId !== pointer) return;
  extend(event);
  preview();
};

canvas.onpointerup = event => {
  if (!gesture || event.pointerId !== pointer) return;
  extend(event);
  const action = gesture;
  gesture = null;
  const { w, h } = getActionBounds(action.points);
  if ((tool === 'crop' || tool === 'cover') && (!w || !h)) { preview(); return; }
  actions.push(action);
  future.length = 0;
  apply(action);
  refresh();
};

canvas.onlostpointercapture = () => { gesture = null; preview(); };
$('undo').onclick = () => { future.push(actions.pop()); rebuild(); };
$('redo').onclick = () => { const action = future.pop(); actions.push(action); apply(action); refresh(); };

function encodedImage() {
  return new Promise((resolve, reject) => base.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('Chrome could not encode this image.'));
  }, $('format').value, 0.92));
}

function buildThumbnailDataUrl() {
  const scale = Math.min(1, 240 / Math.max(base.width, base.height));
  const thumb = document.createElement('canvas');
  thumb.width = Math.max(1, Math.round(base.width * scale));
  thumb.height = Math.max(1, Math.round(base.height * scale));
  thumb.getContext('2d').drawImage(base, 0, 0, thumb.width, thumb.height);
  return thumb.toDataURL('image/jpeg', 0.65);
}

async function prepareExportBlob() {
  const voiceBlob = voice.getBlob();
  if (!voiceBlob) return { blob: await encodedImage(), ext: null, thumbDataUrl: '' };
  $('status').textContent = 'Embedding voice note with screenshot…';
  const blob = await embedVoiceWithCanvas(base, voiceBlob);
  return { blob, ext: 'webm', thumbDataUrl: buildThumbnailDataUrl() };
}

$('download').onclick = async () => {
  try {
    const exportedActions = [...actions];
    const { blob, ext } = await prepareExportBlob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'SnapDrop-' + Date.now() + '.' + (ext || blob.type.split('/')[1]);
    link.click();
    savedActions = exportedActions;
    voiceDirty = false;
    updateDirty();
    $('status').textContent = ext ? 'Narrated screenshot downloaded as a single WebM file.' : 'Image downloaded.';
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  } catch (error) { $('status').textContent = error.message; }
};

let suggestTimer;
$('folder').oninput = () => {
  clearTimeout(suggestTimer);
  const path = $('folder').value;
  const query = path.split('/').at(-1).trim();
  $('folders').replaceChildren();
  if (query.length < 2) return;
  suggestTimer = setTimeout(async () => {
    try {
      const result = await chrome.runtime.sendMessage({ type: 'LIST_FOLDERS', query });
      if (result.success && $('folder').value === path) {
        const prefix = path.slice(0, path.lastIndexOf('/') + 1);
        $('folders').replaceChildren(...result.folders.map(folder => new Option(prefix + folder.name)));
      }
    } catch { /* Manual folder entry also works offline. */ }
  }, 200);
};

$('upload').onclick = async () => {
  $('export').disabled = true;
  $('tools').disabled = true;
  canvas.inert = true;
  $('status').textContent = voice.getBlob() ? 'Embedding voice note & saving single file to Drive…' : 'Saving edited image to Drive…';
  $('link').removeAttribute('href');
  $('saved-banner').hidden = true;
  try {
    const { blob, thumbDataUrl } = await prepareExportBlob();
    const data = {
      folder: $('folder').value.trim() || 'snapdrop/photos',
      format: blob.type.startsWith('video/webm') ? 'video/webm' : $('format').value,
      audience: $('share').checked ? 'anyone' : 'private',
      thumbDataUrl,
    };
    const key = await stageImage(blob);
    const result = await chrome.runtime.sendMessage({ type: 'SAVE_EDITED_IMAGE', key, data });
    if (!result.success) throw new Error(result.error);
    $('share').checked = false;
    savedActions = [...actions];
    voiceDirty = false;
    updateDirty();
    const { capture } = result;
    $('link').href = capture.link;
    $('saved-access-badge').textContent = capture.audience === 'anyone'
      ? '✓ Saved · Anyone with link'
      : '✓ Saved privately to Drive';
    $('saved-meta').textContent = `${capture.fileName || 'Screenshot'} · ${data.folder}`;
    $('saved-banner').hidden = false;
    const access = capture.audience === 'anyone' ? 'Anyone with the link can view.' : 'Saved privately.';
    $('status').textContent = capture.warning || (access + (capture.copied ? ' Drive link copied.' : ''));
  } catch (error) {
    $('status').textContent = error.message;
  } finally {
    $('export').disabled = false;
    $('tools').disabled = false;
    canvas.inert = false;
  }
};

$('copy-drive-link').onclick = async () => {
  const href = $('link').href;
  if (!href) return;
  try {
    await navigator.clipboard.writeText(href);
    $('copy-drive-link').textContent = 'Copied!';
    setTimeout(() => { $('copy-drive-link').textContent = 'Copy link'; }, 1800);
  } catch { /* fallback if clipboard blocked */ }
};

const vision=await mountVision(() => { syncSuggestions(); analyzeImage(); });
function analyzeImage(){
  if(!original)return;
  const snapshot=[...actions];
  void vision.analyze(base,()=>actions.length===snapshot.length && actions.every((a,i)=>a===snapshot[i]), action=>{
    actions.push(action);future.length=0;rebuild();
  });
}
const syncSuggestions=suggestionControls(actions,rebuild);
try {
  syncSizeReadouts();
  original = await createImageBitmap(await takeImage(location.hash.slice(1),vision.account));
  const { settings } = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
  if (settings) {
    $('folder').value = settings.defaultFolder || 'snapdrop/photos';
    const format = settings.defaultFormat === 'image/jpg' ? 'image/jpeg' : settings.defaultFormat;
    if (Array.from($('format').options).some(option => option.value === format)) $('format').value = format;
  }
  $('format').dispatchEvent(new Event('format-loaded'));
  rebuild();
  canvas.hidden = false;
  $('export').disabled = $('tools').disabled = false;
  $('status').textContent = 'Your screenshot is ready to edit.';
  analyzeImage();
} catch (error) { $('status').textContent = error.message; }
