import { stageImage, takeImage } from './transfers.js';
import { notifyPanel } from './panel.js';

notifyPanel('SNAPDROP_READY');

const $ = id => document.getElementById(id);
const canvas = $('image');
const ctx = canvas.getContext('2d');
const base = document.createElement('canvas');
const paint = base.getContext('2d');
const actions = [];
const future = [];
let original;
let tool = 'crop';
let gesture;
let pointer;
let savedActions = [];
const hints = {
  crop: 'Drag across the area you want to keep.',
  pen: 'Drag to draw on the image.',
  arrow: 'Drag from the tail to the tip of the arrow.',
  text: 'Enter an annotation, then click where the text should appear.',
  cover: 'Drag to cover part of the image with an opaque black box.',
};

function bounds(points) {
  const a = points[0], b = points.at(-1);
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

function draw(context, action) {
  const { points, color, size, tool } = action;
  const a = points[0], b = points.at(-1);
  context.save();
  context.lineWidth = size;
  context.lineCap = context.lineJoin = 'round';
  context.strokeStyle = context.fillStyle = color;
  if (tool === 'cover' || tool === 'crop') {
    const { x, y, w, h } = bounds(points);
    if (tool === 'cover') {
      context.fillStyle = '#000';
      context.fillRect(x, y, w, h);
    } else {
      context.setLineDash([size * 2, size]);
      context.strokeRect(x, y, w, h);
    }
  } else if (tool === 'text') {
    context.font = 'bold ' + size * 7 + 'px sans-serif';
    context.textBaseline = 'top';
    context.fillText(action.text, a.x, a.y);
  } else {
    context.beginPath();
    context.moveTo(a.x, a.y);
    for (const p of points) context.lineTo(p.x, p.y);
    if (tool === 'arrow') {
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const length = Math.min(size * 5, Math.hypot(b.x - a.x, b.y - a.y) / 2);
      for (const side of [-0.55, 0.55]) {
        context.moveTo(b.x, b.y);
        context.lineTo(b.x - length * Math.cos(angle + side), b.y - length * Math.sin(angle + side));
      }
    }
    context.stroke();
  }
  context.restore();
}

function preview() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(base, 0, 0);
  if (gesture) draw(ctx, gesture);
}

function apply(action) {
  if (action.tool === 'crop') {
    const { x, y, w, h } = bounds(action.points);
    const cropped = document.createElement('canvas');
    cropped.width = w;
    cropped.height = h;
    cropped.getContext('2d').drawImage(base, x, y, w, h, 0, 0, w, h);
    base.width = w;
    base.height = h;
    paint.drawImage(cropped, 0, 0);
  } else {
    draw(paint, action);
  }
}

function refresh() {
  canvas.width = base.width;
  canvas.height = base.height;
  preview();
  $('undo').disabled = !actions.length;
  $('redo').disabled = !future.length;
  updateDirty();
}

function updateDirty() {
  const dirty = actions.length !== savedActions.length || actions.some((action, index) => action !== savedActions[index]);
  notifyPanel('SNAPDROP_STATE', { dirty });
}

function rebuild() {
  base.width = original.width;
  base.height = original.height;
  paint.drawImage(original, 0, 0);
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
    document.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    $('hint').textContent = hints[tool];
    $('text-label').hidden = tool !== 'text';
    if (tool === 'text') $('note').focus();
  };
}

canvas.onpointerdown = event => {
  if (gesture || event.button !== 0) return;
  const text = $('note').value.trim();
  if (tool === 'text' && !text) { $('note').focus(); return; }
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  gesture = { tool, text, color: $('ink').value, size: Math.max(2, Math.round(canvas.width / 480)), points: [position(event)] };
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
  const { w, h } = bounds(action.points);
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

$('download').onclick = async () => {
  try {
    const exportedActions = [...actions];
    const blob = await encodedImage();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'SnapDrop-' + Date.now() + '.' + blob.type.split('/')[1];
    link.click();
    savedActions = exportedActions;
    updateDirty();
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
  $('status').textContent = 'Saving edited image to Drive…';
  $('link').hidden = true;
  const data = { folder: $('folder').value.trim() || 'snapdrop/photos', format: $('format').value,
    audience: $('share').checked ? 'anyone' : 'private' };
  try {
    const key = await stageImage(await encodedImage());
    const result = await chrome.runtime.sendMessage({ type: 'SAVE_EDITED_IMAGE', key, data });
    if (!result.success) throw new Error(result.error);
    $('share').checked = false;
    savedActions = [...actions];
    updateDirty();
    const { capture } = result;
    $('link').href = capture.link;
    $('link').hidden = false;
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

try {
  original = await createImageBitmap(await takeImage(location.hash.slice(1)));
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
} catch (error) { $('status').textContent = error.message; }
