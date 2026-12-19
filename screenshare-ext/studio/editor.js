import { mountVision, suggestionControls } from './vision.js';
import { mountInkPalette, showSaveState } from './controls.js';
import { stageImage } from './transfers.js';
import {
  copyLinkSilently,
  createZoomController,
  mountEditorShell,
  populateFolderSuggestions,
  setUploadBusy,
} from './editor-shell.js';
import { showToast } from './toast.js';
import {
  createVoiceController,
  drawAnnotation,
  embedVoiceWithCanvas,
  formatDuration,
  getActionBounds,
} from './media-embed.js';

mountEditorShell(document.querySelector('main.editor-shell'), { mode: 'image' });

const mode = new URLSearchParams(location.search);
const embedded = mode.has('embedded') && window.top !== window;
const fallback = mode.has('fallback') && window.top === window;
let claim;
let selectingArea = false;

function editorMessage(type) {
  return chrome.runtime.sendMessage({ type, claim });
}

function receiveClaim() {
  return new Promise((resolve, reject) => {
    const stop = new AbortController();
    const timeout = setTimeout(() => {
      stop.abort();
      reject(Error('Could not attach the screenshot editor.'));
    }, 2500);
    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.data?.type !== 'SNAPDROP_EDITOR_CLAIM' ||
          !/^[a-f0-9-]{36}$/.test(event.data.claim)) return;
      claim = event.data.claim;
      clearTimeout(timeout);
      stop.abort();
      resolve();
    }, { signal: stop.signal });
    window.parent.postMessage({ type: 'SNAPDROP_EDITOR_HELLO' }, '*');
  });
}

async function loadCapture() {
  if (!embedded && !fallback) throw Error('Open SnapDrop and take a screenshot first.');
  if (embedded && !claim) await receiveClaim();
  for (let attempt = 0; attempt < (fallback ? 15 : 1); attempt++) {
    const response = await editorMessage('EDITOR_CAPTURE');
    if (response?.image) {
      selectingArea = response.area === true;
      return imageFromDataUrl(response.image);
    }
    if (fallback) await new Promise(resolve => setTimeout(resolve, 40));
  }
  throw Error('This image is no longer available. Capture the tab again.');
}

async function imageFromDataUrl(image) {
  return createImageBitmap(await (await fetch(image)).blob());
}

const $ = id => document.getElementById(id);
const canvas = $('image');
const ctx = canvas.getContext('2d');
const base = document.createElement('canvas');
const paint = base.getContext('2d');
const display = document.createElement('canvas');
const displayPaint = display.getContext('2d');
const actions = [];
const future = [];
const past = [];
let original;
let tool = 'cursor';
let gesture;
let cropSelection;
let resizing;
let textDrag;
let textEditing;
let aiResize;
let selectedSuggestion;
let cursor;
let pointer;
let savedActions = [];
let voiceDirty = false;

const hints = {
  cursor: 'Select mode. Pick a tool above to crop or annotate.',
  crop: 'Drag across the area you want to keep.',
  pen: 'Drag to draw on the image. Adjust Size above to change brush thickness.',
  arrow: 'Drag from the tail to the tip of the arrow.',
  text: 'Enter an annotation below, adjust Text size, then click where it should appear.',
  shape: 'Drag to draw the selected outline shape.',
  cover: 'Drag to cover part of the image with an opaque black box.',
};

const voice = createVoiceController({
  onStateChange: ({ state, voiceUrl, elapsed, errorMessage }) => {
    const btn = $('mic-btn');
    const label = $('mic-label');
    btn.dataset.recording = String(state === 'recording');
    $('mic-wave').hidden = state !== 'recording';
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
    }
    btn.setAttribute('aria-label', label.textContent);
    btn.title = label.textContent;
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
$('stroke-dec').onclick = () => { clampSize($('stroke-size'), -1); $('stroke-size').dispatchEvent(new Event('input')); };
$('stroke-inc').onclick = () => { clampSize($('stroke-size'), 1); $('stroke-size').dispatchEvent(new Event('input')); };
$('text-size-dec').onclick = () => { clampSize($('text-size'), -1); syncSizeReadouts(); };
$('text-size-inc').onclick = () => { clampSize($('text-size'), 1); syncSizeReadouts(); };

let vision;
let syncSuggestions = () => {};
let closing = false;
let cropToUndo;

function showStatus(text) { $('status').textContent = text; }

for (const id of ['status', 'ai-status']) {
  const status = $(id);
  let timer;
  new MutationObserver(() => {
    clearTimeout(timer);
    status.hidden = !status.textContent;
    if (id === 'status') $('status-undo').hidden = status.textContent !== 'Crop applied.' || !cropToUndo;
    const thinking = /Analyz|Recording|Saving|Embedding|Loading/.test(status.textContent);
    status.dataset.thinking = String(thinking);
    if (!thinking) timer = setTimeout(() => {
      status.hidden = true;
      if (id === 'status') $('status-undo').hidden = true;
    }, 4500);
  }).observe(status, { childList: true, characterData: true, subtree: true });
}

async function dismissEditor() {
  if (closing) return;
  closing = true;
  document.documentElement.dataset.closing = '';
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    await new Promise(resolve => setTimeout(resolve, 120));
  if (embedded) {
    try { await editorMessage('EDITOR_CLOSE'); } catch { /* The worker may have restarted. */ }
    window.parent.postMessage({ type: 'SNAPDROP_EDITOR_DISMISS', claim }, '*');
  } else window.close();
}
function closeEditor() {
  if (hasUnsavedChanges()) {
    showStatus('Save or download your edits before closing.');
    return;
  }
  void dismissEditor();
}

const zoom = createZoomController({
  zoomEl: $('stage-zoom'),
  zoomInBtn: $('zoom-in'),
  zoomOutBtn: $('zoom-out'),
  onChange: () => requestAnimationFrame(positionSuggestion),
});

function remember() {
  past.push([...actions]);
  future.length = 0;
}
function stepHistory(from, to) {
  if (!from.length) return;
  to.push([...actions]);
  actions.splice(0, actions.length, ...from.pop());
  changeCrop(null);
  rebuild();
}
function changeCrop(value) {
  cropSelection = value;
  $('crop-actions').hidden = !value;
  if (value) {
    const { w, h } = getActionBounds(value.points);
    $('crop-size').value = `${w} × ${h}`;
  }
}

function suggestionOffset(action) {
  let x = 0, y = 0;
  for (let index = actions.indexOf(action) + 1; index < actions.length; index++) {
    if (actions[index].tool !== 'crop') continue;
    const crop = getActionBounds(actions[index].points);
    x += crop.x;
    y += crop.y;
  }
  return [y, x, y, x];
}

function visibleSuggestionBox() {
  const box = selectedSuggestion?.box;
  if (!box) return;
  const offset = suggestionOffset(selectedSuggestion);
  return box.map((value, index) => value - offset[index]);
}

function positionSuggestion() {
  const menu = $('canvas-ai');
  if (menu.hidden) return;
  const frame = $('canvas-space').getBoundingClientRect();
  const bounds = canvas.getBoundingClientRect();
  const box = visibleSuggestionBox();
  const x = box ? bounds.left - frame.left + box[1] * bounds.width / canvas.width : 8;
  const below = box ? bounds.top - frame.top + box[2] * bounds.height / canvas.height + 8 : 8;
  const above = box ? bounds.top - frame.top + box[0] * bounds.height / canvas.height - menu.offsetHeight - 8 : 8;
  const flip = below + menu.offsetHeight > frame.height - 4 && above >= 4;
  const y = flip ? above : below;
  menu.dataset.placement = flip || frame.height - (y + menu.offsetHeight) < 140 ? 'above' : 'below';
  menu.style.left = Math.max(4, Math.min(x, frame.width - menu.offsetWidth - 4)) + 'px';
  menu.style.top = Math.max(4, Math.min(y, frame.height - menu.offsetHeight - 4)) + 'px';
}
const suggestionLayout = new ResizeObserver(positionSuggestion);
suggestionLayout.observe($('canvas-space'));
suggestionLayout.observe($('canvas-ai'));

window.addEventListener('message', event => {
  if (embedded && event.source === window.parent && event.data?.claim === claim &&
      event.data.type === 'SNAPDROP_EDITOR_ESCAPE') closeEditor();
});

const keyboardTools = { v: 'cursor', c: 'crop', d: 'pen', a: 'arrow', t: 'text', x: 'cover', s: 'shape' };
document.addEventListener('keydown', event => {
  if (event.defaultPrevented) return;
  const dialog = document.querySelector('dialog[open]');
  if (event.key === 'Tab' && embedded && !dialog) {
    const controls = [...document.querySelectorAll('button, input, select, summary, a[href], textarea')]
      .filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length && !el.closest('[inert]'));
    const boundary = event.shiftKey ? controls[0] : controls.at(-1);
    if (boundary && (document.activeElement === boundary || !controls.includes(document.activeElement))) {
      event.preventDefault();
      (event.shiftKey ? controls.at(-1) : controls[0]).focus();
    }
    return;
  }
  if (dialog) return;
  if (selectingArea && event.key === 'Escape') {
    event.preventDefault();
    event.stopImmediatePropagation();
    void dismissEditor();
    return;
  }
  if (selectingArea && event.target === canvas && event.key.startsWith('Arrow')) {
    event.preventDefault();
    nudgeArea(event.key, event.shiftKey);
    return;
  }
  if (selectingArea && event.key !== 'Tab') {
    if (event.key === 'Enter' && event.target === canvas && cropSelection) {
      event.preventDefault();
      $('crop-apply').click();
    }
    return;
  }
  const input = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
  if (event.key === 'Escape') {
    if (input && (input.closest('.ai-edit-form') || textEditing)) return;
    const open = [...document.querySelectorAll('details[open]')].at(-1);
    if (open) { open.open = false; open.querySelector('summary').focus(); }
    else if (cropSelection || gesture) { changeCrop(null); gesture = null; preview(); }
    else closeEditor();
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  if (input) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && key === 's') {
    event.preventDefault();
    $('drive').open = true;
    $('folder').focus();
  } else if ((event.key === '=' || event.key === '+') && !event.altKey) {
    event.preventDefault();
    zoom.zoomIn();
  } else if (event.key === '-' && !event.altKey) {
    event.preventDefault();
    zoom.zoomOut();
  } else if ((event.ctrlKey || event.metaKey) && event.key === '0') {
    event.preventDefault();
    zoom.reset();
  } else if (key === 'z' && !event.altKey) {
    event.preventDefault();
    $(event.shiftKey ? 'redo' : 'undo').click();
  } else if (!event.ctrlKey && !event.metaKey && !event.altKey && keyboardTools[key]) {
    document.querySelector(`[data-tool="${keyboardTools[key]}"]`)?.click();
  } else if (event.key === 'Enter' && cropSelection && [document.body, canvas].includes(event.target)) {
    event.preventDefault();
    $('crop-apply').click();
  }
}, true);

function handles({ x, y, w, h }) {
  return [
    [x, y, -1, -1], [x+w/2, y, 0, -1], [x+w, y, 1, -1],
    [x, y+h/2, -1, 0], [x+w, y+h/2, 1, 0],
    [x, y+h, -1, 1], [x+w/2, y+h, 0, 1], [x+w, y+h, 1, 1],
  ];
}

function canvasUnit() {
  return canvas.width / (canvas.getBoundingClientRect().width || canvas.width || 1);
}

function paintHandles(rect) {
  const radius = 4 * canvasUnit();
  ctx.save();
  ctx.lineWidth = 1.4 * canvasUnit();
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#6c47ff';
  for (const [x, y] of handles(rect)) {
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function paintCrop(action) {
  const { x, y, w, h } = getActionBounds(action.points);
  if (!w || !h) return;
  const unit = canvasUnit();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, canvas.width, canvas.height);
  ctx.rect(x, y, w, h);
  ctx.fillStyle = 'rgba(14,14,18,.45)';
  ctx.fill('evenodd');
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = unit;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  for (const fraction of [1/3, 2/3]) {
    ctx.moveTo(x + w * fraction, y); ctx.lineTo(x + w * fraction, y + h);
    ctx.moveTo(x, y + h * fraction); ctx.lineTo(x + w, y + h * fraction);
  }
  ctx.stroke();
  ctx.font = `600 ${12 * unit}px ui-monospace, monospace`;
  ctx.textBaseline = 'top';
  const label = `${w} × ${h}`;
  const textWidth = ctx.measureText(label).width;
  const left = Math.max(0, Math.min(x, canvas.width - textWidth - 12 * unit));
  const top = Math.max(0, y - 25 * unit);
  ctx.fillStyle = '#17131f';
  ctx.beginPath();
  ctx.roundRect(left, top, textWidth + 12 * unit, 22 * unit, 5 * unit);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(label, left + 6 * unit, top + 4 * unit);
  ctx.restore();
  paintHandles({ x, y, w, h });
}

function resizingRect(point, rect, dir) {
  const [dx, dy] = dir;
  const left = dx === -1 ? Math.min(point.x, rect.x + rect.w - 1) : rect.x;
  const top = dy === -1 ? Math.min(point.y, rect.y + rect.h - 1) : rect.y;
  const right = dx === 1 ? Math.max(point.x, rect.x + 1) : rect.x + rect.w;
  const bottom = dy === 1 ? Math.max(point.y, rect.y + 1) : rect.y + rect.h;
  return [{ x: left, y: top }, { x: right, y: bottom }];
}

function nearestHandle(point, rect) {
  return handles(rect).find(([x, y]) => Math.hypot(x - point.x, y - point.y) <= 11 * canvasUnit());
}

function findText(point) {
  let x = point.x, y = point.y;
  for (let index = actions.length - 1; index >= 0; index--) {
    const action = actions[index];
    if (action.tool === 'crop') {
      const offset = getActionBounds(action.points);
      x += offset.x;
      y += offset.y;
    }
    if (action.tool !== 'text' || action.ai) continue;
    const at = action.points[0];
    ctx.font = `700 ${action.size}px system-ui, sans-serif`;
    if (x >= at.x && x <= at.x + ctx.measureText(action.text).width && y >= at.y && y <= at.y + action.size + 4) {
      return { action, index };
    }
  }
  return null;
}

function preview() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(display, 0, 0);
  if (gesture?.tool === 'crop') paintCrop(gesture);
  else if (cropSelection) paintCrop(cropSelection);
  else if (gesture) drawAnnotation(ctx, gesture);
  else if (tool === 'text' && cursor && $('note').value.trim()) {
    ctx.save();
    ctx.globalAlpha = .5;
    drawAnnotation(ctx, {
      tool: 'text', text: $('note').value.trim(), size: Number($('text-size').value),
      color: $('ink').value, points: [cursor],
    });
    ctx.restore();
  }
  const box = aiResize?.box || visibleSuggestionBox();
  if (box && tool !== 'crop' && !gesture && !$('canvas-ai').hidden) {
    const [top, left, bottom, right] = box;
    paintHandles({ x: left, y: top, w: right - left, h: bottom - top });
  }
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
  context.fillStyle = 'rgba(108,71,255,.08)';
  context.fillRect(left, top, width, height);
  context.lineWidth = 1.5;
  context.strokeStyle = '#6c47ff';
  if (!action.accepted) context.setLineDash([6, 4]);
  context.strokeRect(left, top, width, height);
  context.setLineDash([]);
  context.font = `600 ${font}px system-ui, sans-serif`;
  context.textBaseline = 'top';
  const pillWidth = Math.min(context.canvas.width, context.measureText(action.text).width + 2 * pad);
  const x = Math.max(0, Math.min(left, context.canvas.width - pillWidth));
  const y = Math.max(0, Math.min(top >= pillHeight + 2 ? top - pillHeight - 2 : top + 2, context.canvas.height - pillHeight));
  context.fillStyle = '#5a38ea';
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
  if (actions.at(-1) !== cropToUndo) {
    cropToUndo = null;
    $('status-undo').hidden = true;
  }
  canvas.width = base.width;
  canvas.height = base.height;
  canvas.style.setProperty('--capture-width', `${base.width}px`);
  canvas.style.setProperty('--capture-ratio', base.width / base.height);
  syncSuggestions();
  preview();
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
}

function hasUnsavedChanges() {
  return voiceDirty || actions.length !== savedActions.length || actions.some((action, index) => action !== savedActions[index]);
}
if (window.top === window) window.addEventListener('beforeunload', (event) => {
  if (!closing && hasUnsavedChanges()) event.preventDefault();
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
    if (tool !== 'crop') changeCrop(null);
    preview();
    document.querySelector('[aria-pressed=true][data-tool]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    canvas.dataset.tool = tool;
    $('hint').textContent = hints[tool];
    $('shape-options').hidden = tool !== 'shape' && tool !== 'cover';
    $('cover-shape').hidden = tool !== 'cover';
    $('markup-shape').hidden = tool !== 'shape';
    const isText = tool === 'text';
    $('text-bar').hidden = !isText;
    $('text-label').hidden = !isText;
    if (isText) $('note').focus();
  };
}

$('cover-shape').onchange = () => document.querySelector('[data-tool="cover"]').click();
$('markup-shape').onchange = () => document.querySelector('[data-tool="shape"]').click();

canvas.onpointerdown = event => {
  if (gesture || textDrag || aiResize || event.button !== 0) return;
  const point = position(event);
  pointer = event.pointerId;
  const box = visibleSuggestionBox();
  if (box && tool !== 'crop' && !$('canvas-ai').hidden) {
    const [top, left, bottom, right] = box;
    const rect = { x: left, y: top, w: right-left, h: bottom-top };
    const handle = nearestHandle(point, rect);
    if (handle) {
      aiResize = { action: selectedSuggestion, rect, direction: handle.slice(2), box };
      canvas.setPointerCapture(pointer);
      return;
    }
  }
  if (tool === 'cursor') return;
  const text = $('note').value.trim();
  if (tool === 'text') {
    const item = findText(point);
    if (item) {
      textDrag = { ...item, start: point, point };
      canvas.setPointerCapture(pointer);
      return;
    }
    if (!text) { $('note').focus(); return; }
  }
  canvas.setPointerCapture(pointer);
  const size = tool === 'text' ? Number($('text-size').value) : Number($('stroke-size').value);
  resizing = null;
  if (tool === 'crop' && cropSelection) {
    const rect = getActionBounds(cropSelection.points);
    const handle = nearestHandle(point, rect);
    if (handle) resizing = { rect, direction: handle.slice(2) };
  }
  const shape = tool === 'cover' ? $('cover-shape').value : tool === 'shape' ? $('markup-shape').value : undefined;
  gesture = { tool, text, shape, color: $('ink').value, size, points: resizing ? cropSelection.points : [point] };
  if (!resizing) changeCrop(null);
  preview();
};

function extend(point) {
  if (resizing) gesture.points = resizingRect(point, resizing.rect, resizing.direction);
  else if (tool === 'pen') gesture.points.push(point);
  else gesture.points[1] = point;
}

canvas.onpointermove = event => {
  const point = position(event);
  if (event.pointerId === pointer && aiResize) {
    const [a,b] = resizingRect(point, aiResize.rect, aiResize.direction);
    aiResize.box = [a.y,a.x,b.y,b.x];
    preview();
  } else if (event.pointerId === pointer && textDrag) {
    textDrag.point = point;
    preview();
    drawAnnotation(ctx, movedText(textDrag));
  } else if (event.pointerId === pointer && gesture) {
    extend(point);
    preview();
  } else if (tool === 'text') {
    cursor = point;
    preview();
  }
};

function movedText({ action, point, start }) {
  const x = action.points[0].x + point.x - start.x;
  const y = action.points[0].y + point.y - start.y;
  return { ...action, points: [{ x, y }] };
}

canvas.onpointerup = event => {
  if (event.pointerId !== pointer) return;
  if (aiResize) {
    const index = actions.indexOf(aiResize.action);
    if (index >= 0) {
      remember();
      const offset = suggestionOffset(aiResize.action);
      actions[index] = { ...aiResize.action, box: aiResize.box.map((value, index) => value + offset[index]) };
    }
    aiResize = null;
    rebuild();
    return;
  }
  if (textDrag) {
    if (Math.hypot(textDrag.point.x - textDrag.start.x, textDrag.point.y - textDrag.start.y) > 1) {
      remember();
      actions[textDrag.index] = movedText(textDrag);
    }
    textDrag = null;
    rebuild();
    return;
  }
  if (!gesture) return;
  extend(position(event));
  const action = gesture;
  gesture = null;
  resizing = null;
  const { w, h } = getActionBounds(action.points);
  if (action.tool === 'crop') {
    changeCrop(w && h ? action : null);
    if (cropSelection) $('crop-apply').focus({ preventScroll: true });
    preview();
    return;
  }
  if ((action.tool === 'cover' || action.tool === 'shape') && (!w || !h)) { preview(); return; }
  remember();
  actions.push(action);
  apply(action);
  refresh();
};

canvas.ondblclick = event => {
  if (tool !== 'text') return;
  const item = findText(position(event));
  if (!item) return;
  $('note').value = item.action.text;
  $('note').focus();
  $('note').select();
  textEditing = item;
};

$('note').addEventListener('keydown', event => {
  if (!textEditing || !['Enter', 'Escape'].includes(event.key)) return;
  if (event.key === 'Escape') $('note').value = textEditing.action.text;
  else commitTextEdit();
  textEditing = null;
  event.preventDefault();
  $('image').focus();
});
$('note').addEventListener('blur', commitTextEdit);

function commitTextEdit() {
  if (!textEditing) return;
  const { action } = textEditing;
  textEditing = null;
  const text = $('note').value.trim();
  const index = actions.indexOf(action);
  if (index < 0 || !text || text === action.text) return;
  remember();
  actions[index] = { ...action, text };
  rebuild();
}

canvas.onpointerleave = () => { cursor = null; if (!gesture && original) preview(); };
canvas.onlostpointercapture = event => {
  if (event.pointerId !== pointer) return;
  pointer = undefined;
  gesture = resizing = aiResize = textDrag = null;
  preview();
};
function nudgeArea(key, resize) {
  const { x, y, w, h } = cropSelection ? getActionBounds(cropSelection.points) : {
    x: Math.floor(canvas.width / 4), y: Math.floor(canvas.height / 4),
    w: Math.ceil(canvas.width / 2), h: Math.ceil(canvas.height / 2),
  };
  const dx = key === 'ArrowLeft' ? -8 : key === 'ArrowRight' ? 8 : 0;
  const dy = key === 'ArrowUp' ? -8 : key === 'ArrowDown' ? 8 : 0;
  const left = resize ? x : Math.max(0, Math.min(canvas.width - w, x + dx));
  const top = resize ? y : Math.max(0, Math.min(canvas.height - h, y + dy));
  const width = resize ? Math.max(1, Math.min(canvas.width - x, w + dx)) : w;
  const height = resize ? Math.max(1, Math.min(canvas.height - y, h + dy)) : h;
  changeCrop({ tool: 'crop', color: '#fff', size: 2, points: [
    { x: left, y: top }, { x: left + width, y: top + height },
  ] });
  preview();
}

async function captureArea() {
  const { x, y, w, h } = getActionBounds(cropSelection.points);
  const image = original;
  const selected = await createImageBitmap(image, x, y, w, h);
  image.close();
  original = selected;
  selectingArea = false;
  changeCrop(null);
  rebuild();
  $('tools').disabled = $('export').disabled = false;
  document.querySelector('[data-tool="cursor"]').click();
  canvas.focus({ preventScroll: true });
  showStatus('Selected area captured.');
  analyzeImage();
}

function applyCrop() {
  if (!cropSelection || selectingArea) return;
  remember();
  actions.push(cropSelection);
  cropToUndo = cropSelection;
  apply(cropSelection);
  changeCrop(null);
  refresh();
  showStatus('Crop applied.');
}
$('crop-apply').onclick = async () => {
  if (selectingArea) {
    if (!cropSelection || $('crop-apply').disabled) return;
    $('crop-apply').disabled = true;
    try { await captureArea(); }
    catch (error) { showStatus(error.message); }
    finally { $('crop-apply').disabled = false; }
    return;
  }
  applyCrop();
  canvas.focus({ preventScroll: true });
};
$('status-undo').onclick = () => {
  if (cropToUndo && actions.at(-1) === cropToUndo) {
    stepHistory(past, future);
    showStatus('Crop undone.');
    canvas.focus({ preventScroll: true });
  }
};
$('crop-cancel').onclick = () => {
  if (selectingArea) { void dismissEditor(); return; }
  changeCrop(null);
  preview();
  canvas.focus({ preventScroll: true });
};
$('undo').onclick = () => stepHistory(past, future);
$('redo').onclick = () => stepHistory(future, past);

const formatSelect = $('format');
const formatList = $('editor-format-options');
const formatButtons = [...formatList.querySelectorAll('button')];
function syncFormat() {
  const selected = formatButtons.findIndex(button => button.value === formatSelect.value);
  formatList.style.setProperty('--selected-format', String(selected));
  for (const [index, button] of formatButtons.entries())
    button.setAttribute('aria-pressed', String(index === selected));
}
for (const button of formatButtons) button.onclick = () => {
  formatSelect.value = button.value;
  formatSelect.dispatchEvent(new Event('change'));
};
mountInkPalette();
formatSelect.addEventListener('change', syncFormat);
formatSelect.addEventListener('format-loaded', syncFormat);
syncFormat();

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
    applyCrop();
    const exportedActions = [...actions];
    const { blob, ext } = await prepareExportBlob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'SnapDrop-' + Date.now() + '.' + (ext || blob.type.split('/')[1]);
    link.click();
    savedActions = exportedActions;
    voiceDirty = false;
    $('status').textContent = ext ? 'Narrated screenshot downloaded as a single WebM file.' : 'Image downloaded.';
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  } catch (error) { $('status').textContent = error.message; }
};

let suggestTimer;
$('drive').addEventListener('toggle', () => {
  if ($('drive').open) {
    void populateFolderSuggestions($('folders'), m => chrome.runtime.sendMessage(m));
  }
});

$('folder').oninput = () => {
  clearTimeout(suggestTimer);
  const path = $('folder').value;
  const query = path.split('/').at(-1).trim();
  if (query.length < 2) {
    void populateFolderSuggestions($('folders'), m => chrome.runtime.sendMessage(m));
    return;
  }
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
  applyCrop();
  $('export').disabled = true;
  setUploadBusy($('upload'), true, 'Save to Drive');
  showSaveState($('upload'), 'saving');
  $('tools').disabled = true;
  canvas.inert = true;
  $('status').textContent = voice.getBlob() ? 'Embedding voice note & saving single file to Drive…' : 'Saving edited image to Drive…';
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
    if (!result?.success) throw new Error(result?.error || 'Could not upload to Google Drive.');
    $('share').checked = false;
    savedActions = [...actions];
    voiceDirty = false;
    const { capture } = result;
    if (capture?.link) await copyLinkSilently(capture.link);
    $('drive').open = false;
    showSaveState($('upload'), 'saved');
    showToast({ kind: 'success', message: 'Uploaded to Google Drive. Link copied to clipboard.' });
    $('status').textContent = capture?.warning || '';
  } catch (error) {
    showSaveState($('upload'), 'error');
    const errMsg = error?.message || 'Could not upload to Google Drive.';
    $('status').textContent = errMsg;
    showToast({ kind: 'error', message: errMsg });
  } finally {
    setUploadBusy($('upload'), false, 'Save to Drive');
    $('export').disabled = false;
    $('tools').disabled = false;
    canvas.inert = false;
  }
};

function analyzeImage() {
  if (!original || selectingArea) return;
  const snapshot = [...actions];
  void vision.analyze(base, () => actions.length === snapshot.length && actions.every((action,i) => action === snapshot[i]), action => {
    remember();
    actions.push(action);
    rebuild();
  });
}

async function initialize() {
  const loading = $('editor-loading');
  try {
    if (embedded) {
      document.documentElement.dataset.embedded = '';
      await receiveClaim();
      window.parent.postMessage({ type: 'SNAPDROP_EDITOR_ATTACHED' }, '*');
    }
    original = await loadCapture();
    vision = await mountVision(() => { syncSuggestions(); analyzeImage(); });
  } catch (error) {
    loading.textContent = error.message;
    const close = document.createElement('button');
    close.textContent = 'Close screenshot editor';
    close.onclick = () => dismissEditor();
    loading.append(close);
    return;
  }
  loading.remove();
  document.querySelector('main').hidden = false;
  canvas.dataset.tool = tool;
  $('canvas-ai').append($('editor-ai-bar'));
  syncSuggestions = suggestionControls(actions, rebuild, {
    beforeChange: remember,
    selected: (item) => {
      selectedSuggestion = item;
      $('canvas-ai').hidden = !item || !$('ai-enabled').checked;
      requestAnimationFrame(positionSuggestion);
    },
  });
  try {
    syncSizeReadouts();
    const { settings } = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
    if (settings) {
      $('folder').value = settings.defaultFolder || 'snapdrop/photos';
      const format = settings.defaultFormat === 'image/jpg' ? 'image/jpeg' : settings.defaultFormat;
      if (Array.from($('format').options).some(option => option.value === format)) $('format').value = format;
    }
    $('format').dispatchEvent(new Event('format-loaded'));
    void populateFolderSuggestions($('folders'), m => chrome.runtime.sendMessage(m));
    rebuild();
    canvas.hidden = false;
    if (selectingArea) {
      $('tools').disabled = false;
      document.querySelector('[data-tool="crop"]').click();
      $('tools').disabled = true;
      showStatus('Drag to select an area, or use arrow keys to move and Shift + arrows to resize. Enter captures and Esc cancels.');
      canvas.focus({ preventScroll: true });
      return;
    }
    $('export').disabled = $('tools').disabled = false;
    document.querySelector('[data-tool="cursor"]')?.focus();
    showStatus(fallback ? 'This page blocks the overlay. SnapDrop opened in a small window.' : 'Your screenshot is ready to edit.');
    analyzeImage();
  } catch (error) { showStatus(error.message); }
}
void initialize();
