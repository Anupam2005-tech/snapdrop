import { ask, mountVision, suggestionControls } from './vision.js';
import { mountInkPalette, showSaveState } from './controls.js';
import { stageImage } from './transfers.js';
import { notifyPanel } from './panel.js';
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
  formatDuration,
  getActionBounds,
  mixAudioTracks,
  pickWebmMime,
  renderAnnotatedVideo,
} from './media-embed.js';

const mainEl = document.querySelector('main.editor-shell');
mountEditorShell(mainEl, { mode: 'video' });
notifyPanel('SNAPDROP_READY');

const $ = id => document.getElementById(id);
const previewEl = $('preview');
const overlay = $('overlay');
const octx = overlay.getContext('2d');

{
  const status = $('status');
  let statusTimer;
  new MutationObserver(() => {
    clearTimeout(statusTimer);
    status.hidden = !status.textContent;
    const busy = /Analyz|Recording|Saving|Rendering|Embedding|Choose what/.test(status.textContent);
    status.dataset.thinking = String(busy);
    if (!busy && status.textContent && mainEl.dataset.stage === 'review') {
      statusTimer = setTimeout(() => {
        status.hidden = true;
      }, 4500);
    }
  }).observe(status, { childList: true, characterData: true, subtree: true });
}

let displayStream = null;
let liveMicStream = null;
let audioMixerCleanup = async () => {};
let recorder = null;
let clipUrl = '';
let rawClipBlob = null;
let bakedBlob = null;
let pending = false;
let unsavedClip = false;
let liveMicEnabled = false;

const actions = [];
const future = [];
let tool = 'cursor';
let gesture = null;
let cropSelection = null;
let cursor = null;
let pointer = null;

const hints = {
  cursor: 'Select mode. Pick a tool above to crop or annotate your recording.',
  crop: 'Drag across the recording frame to set a whole-clip crop.',
  pen: 'Drag to draw annotations across the recording.',
  arrow: 'Drag from tail to tip to add an arrow across the recording.',
  text: 'Enter annotation text below, then click on the recording.',
  shape: 'Drag to draw the selected outline shape.',
  cover: 'Drag to cover sensitive areas across the whole recording.',
};

let sampleTimer;
let elapsedBeforePause = 0;
let segmentStart = 0;
let liveNotes = [];
const vision = await mountVision(null, () => {
  stopRecording();
  releaseLiveStreams();
});
const syncSuggestions = suggestionControls(actions, () => {
  bakedBlob = null;
  renderOverlay();
});

const zoom = createZoomController({
  zoomEl: $('stage-zoom'),
  zoomInBtn: $('zoom-in'),
  zoomOutBtn: $('zoom-out'),
});

async function startSampling(stream) {
  const session = recorder;
  const source = document.createElement('video');
  source.muted = true;
  source.srcObject = new MediaStream(stream.getVideoTracks());
  const surface = stream.getVideoTracks()[0].getSettings().displaySurface;
  if (surface !== 'browser' && (!vision.enabled() || !await ask('Allow AI to analyze frames from this window or screen for this recording?'))) return;
  let sent = 0;
  if (session !== recorder || session.state === 'inactive') return;
  const sample = async () => {
    if (session !== recorder || session.state !== 'recording') return;
    const t = (elapsedBeforePause + performance.now() - segmentStart) / 1000;
    if (t >= 120 || sent >= 12) {
      clearInterval(sampleTimer);
      $('ai-status').textContent = 'Live analysis limit reached';
      return;
    }
    if (await vision.analyze(source, () => session === recorder && session.state === 'recording', item => {
      liveNotes.push({ ...item, start: t, end: t + 5 });
    })) sent++;
  };
  source.play().then(() => {
    if (session === recorder && session.state !== 'inactive') {
      sample();
      sampleTimer = setInterval(sample, 5000);
    }
  }).catch(() => {});
}

function updatePanel() {
  const recording = !!recorder && recorder.state !== 'inactive';
  notifyPanel('SNAPDROP_STATE', {
    recording,
    dirty: pending || recording || unsavedClip,
    hasVideo: !!clipUrl,
  });
}

function releaseLiveStreams() {
  clearInterval(sampleTimer);
  vision.reset();
  displayStream?.getTracks().forEach(track => track.stop());
  displayStream = null;
  liveMicStream?.getTracks().forEach(track => track.stop());
  liveMicStream = null;
  audioMixerCleanup().catch(() => {});
  audioMixerCleanup = async () => {};
}

// ── Live Mic toggle (before / during screen recording ONLY) ─────────────────
$('live-mic').onclick = async () => {
  if (liveMicEnabled) {
    liveMicStream?.getTracks().forEach(t => t.stop());
    liveMicStream = null;
    liveMicEnabled = false;
    $('live-mic').setAttribute('aria-pressed', 'false');
    $('live-mic-label').textContent = 'Mic off';
    $('status').textContent = 'Live mic muted.';
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    $('status').textContent = 'Microphone access is unavailable in this browser.';
    return;
  }
  try {
    liveMicStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    liveMicEnabled = true;
    $('live-mic').setAttribute('aria-pressed', 'true');
    $('live-mic-label').textContent = 'Mic on';
    $('status').textContent = 'Microphone ready. Your voice will be embedded into the recording.';
  } catch (err) {
    liveMicEnabled = false;
    $('live-mic').setAttribute('aria-pressed', 'false');
    $('live-mic-label').textContent = 'Mic off';
    $('status').textContent = err.name === 'NotAllowedError'
      ? 'Microphone permission denied. Allow mic access to record voice.'
      : err.message;
  }
};

// ── Post-recording voice note controller ────────────────────────────────────
const postVoice = createVoiceController({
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
      bakedBlob = null;
      unsavedClip = true;
      updatePanel();
      $('status').textContent = 'Voice note ready. It will embed into your single WebM on download or upload.';
    } else if (state === 'error') {
      label.textContent = 'Voice note';
      $('voice-bar').hidden = true;
      $('status').textContent = errorMessage;
    } else {
      label.textContent = 'Voice note';
      $('voice-preview').removeAttribute('src');
      $('voice-bar').hidden = true;
      bakedBlob = null;
    }
    btn.setAttribute('aria-label', label.textContent);
    btn.title = label.textContent;
  },
});

$('mic-btn').onclick = () => postVoice.toggle();
$('voice-clear').onclick = () => {
  postVoice.clear();
  $('status').textContent = 'Voice note removed.';
};

// ── Size & Annotation Toolbar Controls ──────────────────────────────────────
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
syncSizeReadouts();

function changeCrop(value) {
  cropSelection = value;
  $('crop-actions').hidden = !value;
  if (value) {
    const { w, h } = getActionBounds(value.points);
    $('crop-size').value = `${w} × ${h}`;
  }
}

function selectTool(name) {
  tool = name;
  if (tool !== 'crop') changeCrop(null);
  document.querySelector('[aria-pressed="true"][data-tool]')?.setAttribute('aria-pressed', 'false');
  document.querySelector(`[data-tool="${tool}"]`)?.setAttribute('aria-pressed', 'true');
  overlay.dataset.tool = tool;
  overlay.classList.toggle('passthrough', tool === 'cursor');
  $('hint').textContent = hints[tool] || hints.cursor;
  $('shape-options').hidden = tool !== 'shape' && tool !== 'cover';
  $('cover-shape').hidden = tool !== 'cover';
  $('markup-shape').hidden = tool !== 'shape';
  const isText = tool === 'text';
  $('text-bar').hidden = !isText;
  $('text-label').hidden = !isText;
  if (isText) $('note').focus();
  renderOverlay();
}

for (const button of document.querySelectorAll('[data-tool]')) {
  button.onclick = () => selectTool(button.dataset.tool);
}

$('cover-shape').onchange = () => document.querySelector('[data-tool="cover"]').click();
$('markup-shape').onchange = () => document.querySelector('[data-tool="shape"]').click();

const keyboardTools = { v: 'cursor', c: 'crop', d: 'pen', a: 'arrow', t: 'text', x: 'cover', s: 'shape' };
document.addEventListener('keydown', event => {
  if (mainEl.dataset.stage !== 'review' || event.defaultPrevented) return;
  const input = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
  if (event.key === 'Escape') {
    const open = [...document.querySelectorAll('details[open]')].at(-1);
    if (open) { open.open = false; open.querySelector('summary')?.focus(); }
    else if (cropSelection || gesture) { changeCrop(null); gesture = null; renderOverlay(); }
    event.preventDefault();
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
    selectTool(keyboardTools[key]);
  } else if (event.key === 'Enter' && cropSelection) {
    event.preventDefault();
    $('crop-apply').click();
  }
});

previewEl.addEventListener('timeupdate', () => renderOverlay());

function paintCropPreview(cropAction) {
  const { x, y, w, h } = getActionBounds(cropAction.points);
  if (!w || !h) return;
  octx.save();
  octx.fillStyle = 'rgba(14, 14, 18, 0.42)';
  octx.beginPath();
  octx.rect(0, 0, overlay.width, overlay.height);
  octx.rect(x, y, w, h);
  octx.fill('evenodd');
  octx.strokeStyle = '#6c47ff';
  octx.lineWidth = 2.5;
  octx.setLineDash([8, 6]);
  octx.strokeRect(x, y, w, h);
  octx.restore();
}

function renderOverlay() {
  syncSuggestions();
  octx.clearRect(0, 0, overlay.width, overlay.height);
  const committedCrop = actions.findLast(action => action.tool === 'crop');
  const activeCrop = cropSelection || (gesture?.tool === 'crop' ? gesture : committedCrop);
  for (const action of actions) {
    if (action.tool !== 'crop') drawAnnotation(octx, action, previewEl.currentTime);
  }
  if (activeCrop) paintCropPreview(activeCrop);
  if (gesture && gesture.tool !== 'crop') drawAnnotation(octx, gesture);
  if (!gesture && tool === 'text' && cursor && $('note').value.trim()) {
    drawAnnotation(octx, {
      tool: 'text',
      text: $('note').value.trim(),
      color: $('ink').value,
      size: Number($('text-size').value),
      points: [cursor],
    });
  }
  $('undo').disabled = !actions.length;
  $('redo').disabled = !future.length;
}

function position(event) {
  const rect = overlay.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(overlay.width, Math.round((event.clientX - rect.left) * overlay.width / rect.width))),
    y: Math.max(0, Math.min(overlay.height, Math.round((event.clientY - rect.top) * overlay.height / rect.height))),
  };
}

overlay.onpointerdown = event => {
  if (gesture || event.button !== 0 || tool === 'cursor') return;
  const text = $('note').value.trim();
  if (tool === 'text' && !text) { $('note').focus(); return; }
  pointer = event.pointerId;
  overlay.setPointerCapture(pointer);
  const size = tool === 'text' ? Number($('text-size').value) : Number($('stroke-size').value);
  const shape = tool === 'cover' ? $('cover-shape').value : tool === 'shape' ? $('markup-shape').value : undefined;
  gesture = { tool, text, shape, color: $('ink').value, size, points: [position(event)] };
  if (tool === 'crop') changeCrop(null);
  renderOverlay();
};

function extend(event) {
  if (tool === 'pen') gesture.points.push(position(event));
  else gesture.points[1] = position(event);
}

overlay.onpointermove = event => {
  const point = position(event);
  if (gesture && event.pointerId === pointer) {
    extend(event);
    renderOverlay();
  } else if (tool === 'text') {
    cursor = point;
    renderOverlay();
  }
};

overlay.onpointerup = event => {
  if (!gesture || event.pointerId !== pointer) return;
  extend(event);
  const action = gesture;
  gesture = null;
  const { w, h } = getActionBounds(action.points);
  if (tool === 'crop') {
    if (w > 4 && h > 4) changeCrop(action);
    else changeCrop(null);
    renderOverlay();
    return;
  }
  if ((tool === 'cover' || tool === 'shape') && (!w || !h)) { renderOverlay(); return; }
  actions.push(action);
  future.length = 0;
  bakedBlob = null;
  unsavedClip = true;
  updatePanel();
  renderOverlay();
};

overlay.onpointerleave = () => {
  cursor = null;
  if (!gesture) renderOverlay();
};
overlay.onlostpointercapture = () => {
  gesture = null;
  renderOverlay();
};

$('crop-apply').onclick = () => {
  if (!cropSelection) return;
  actions.push(cropSelection);
  future.length = 0;
  bakedBlob = null;
  unsavedClip = true;
  changeCrop(null);
  updatePanel();
  renderOverlay();
  $('status').textContent = 'Whole-clip crop queued. It will apply when exported.';
};

$('crop-cancel').onclick = () => {
  changeCrop(null);
  renderOverlay();
};

$('undo').onclick = () => {
  if (!actions.length) return;
  future.push(actions.pop());
  bakedBlob = null;
  renderOverlay();
};
$('redo').onclick = () => {
  if (!future.length) return;
  actions.push(future.pop());
  bakedBlob = null;
  renderOverlay();
};

previewEl.addEventListener('loadedmetadata', () => {
  const w = previewEl.videoWidth || 1280;
  const h = previewEl.videoHeight || 720;
  overlay.width = w;
  overlay.height = h;
  overlay.hidden = false;
  document.documentElement.style.setProperty('--capture-width', `${w}px`);
  document.documentElement.style.setProperty('--capture-ratio', String(w / h));
  renderOverlay();
});

// ── Screen Recording Flow ───────────────────────────────────────────────────
function stopRecording() {
  if (!recorder || recorder.state === 'inactive') return;
  $('pause').disabled = $('stop').disabled = true;
  recorder.stop();
  releaseLiveStreams();
}

$('start').onclick = async () => {
  $('start').disabled = true;
  pending = true;
  updatePanel();
  $('status').textContent = 'Choose what to record in the browser picker.';

  try {
    if (!await vision.verify()) throw Error('Sign in to SnapDrop.');
    if (!navigator.userActivation.isActive) throw Error('Session verified. Click Start recording again.');
    displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    if (!vision.active()) { releaseLiveStreams(); throw Error('Session changed.'); }
    if (liveMicEnabled && (!liveMicStream || liveMicStream.getAudioTracks().every(t => t.readyState === 'ended'))) {
      liveMicStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    }
    const { track: mixedAudioTrack, cleanup } = await mixAudioTracks(
      displayStream,
      liveMicEnabled ? liveMicStream : null,
    );
    audioMixerCleanup = cleanup;
    const tracks = [...displayStream.getVideoTracks()];
    if (mixedAudioTrack) tracks.push(mixedAudioTrack);
    const combinedStream = new MediaStream(tracks);
    const mimeType = pickWebmMime(!!mixedAudioTrack);
    if (!mimeType) throw new Error('This browser cannot record WebM video.');

    recorder = new MediaRecorder(combinedStream, { mimeType });
    const chunks = [];
    let failed = false;

    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => {
      failed = true;
      $('status').textContent = 'Recording interrupted. Try recording again.';
      releaseLiveStreams();
    };
    recorder.onstop = () => {
      releaseLiveStreams();
      $('start').disabled = false;
      $('pause').disabled = $('stop').disabled = true;
      if (!failed && chunks.length) {
        if (clipUrl) URL.revokeObjectURL(clipUrl);
        rawClipBlob = new Blob(chunks, { type: mimeType });
        bakedBlob = null;
        actions.length = 0;
        actions.push(...liveNotes);
        future.length = 0;
        changeCrop(null);
        postVoice.clear();
        zoom.reset();
        selectTool('cursor');
        unsavedClip = true;
        clipUrl = URL.createObjectURL(rawClipBlob);
        previewEl.src = $('download').href = clipUrl;
        $('download').download = 'SnapDrop-' + Date.now() + '.webm';
        mainEl.dataset.stage = 'review';
        $('stage-wrap').hidden = false;
        previewEl.hidden = false;
        $('tools').hidden = false;
        $('tools').disabled = false;
        $('editor-footer').hidden = false;
        $('download').hidden = false;
        $('drive').hidden = false;
        $('share').checked = false;
        $('status').textContent = 'Recording ready. Annotate, add a voice note, or download your WebM.';
        void populateFolderSuggestions($('folders'), m => chrome.runtime.sendMessage(m));
      } else if (!failed) {
        $('status').textContent = 'No video was recorded. Try again.';
      }
      recorder = null;
      updatePanel();
    };

    displayStream.getVideoTracks()[0].addEventListener('ended', stopRecording, { once: true });
    liveNotes = [];
    elapsedBeforePause = 0;
    segmentStart = performance.now();
    recorder.start(1000);
    startSampling(displayStream);
    $('pause').disabled = $('stop').disabled = false;
    $('pause').querySelector('span').textContent = 'Pause';
    $('status').textContent = liveMicEnabled ? 'Recording video + microphone audio…' : 'Recording video.';
  } catch (error) {
    releaseLiveStreams();
    $('start').disabled = false;
    $('status').textContent = error.name === 'NotAllowedError'
      ? 'Screen selection cancelled or permission denied.'
      : error.message;
  } finally {
    pending = false;
    updatePanel();
  }
};

mountInkPalette();
$('stop').onclick = stopRecording;
$('pause').onclick = () => {
  if (recorder.state === 'recording') {
    elapsedBeforePause += performance.now() - segmentStart;
    vision.reset();
    recorder.pause();
    $('pause').querySelector('span').textContent = 'Resume';
    $('status').textContent = 'Recording paused.';
  } else if (recorder.state === 'paused') {
    segmentStart = performance.now();
    recorder.resume();
    $('pause').querySelector('span').textContent = 'Pause';
    $('status').textContent = liveMicEnabled ? 'Recording video + microphone audio…' : 'Recording video.';
  }
};

async function resolveFinalRecordingBlob() {
  const voiceBlob = postVoice.getBlob();
  if (!actions.length && !voiceBlob) return rawClipBlob;
  if (bakedBlob) return bakedBlob;
  $('status').textContent = 'Rendering annotations & voice note into a single WebM…';
  bakedBlob = await renderAnnotatedVideo(rawClipBlob, actions, voiceBlob);
  return bakedBlob;
}

$('download').addEventListener('click', async event => {
  const needsBake = actions.length > 0 || !!postVoice.getBlob();
  if (!needsBake) {
    unsavedClip = false;
    updatePanel();
    return;
  }
  event.preventDefault();
  try {
    const finalBlob = await resolveFinalRecordingBlob();
    const url = URL.createObjectURL(finalBlob);
    $('download').href = url;
    const temp = document.createElement('a');
    temp.href = url;
    temp.download = 'SnapDrop-' + Date.now() + '.webm';
    temp.click();
    unsavedClip = false;
    updatePanel();
    $('status').textContent = 'Annotated recording downloaded as a single WebM file.';
  } catch (err) {
    $('status').textContent = err.message;
  }
});

$('drive').addEventListener('toggle', () => {
  if ($('drive').open) {
    void populateFolderSuggestions($('folders'), m => chrome.runtime.sendMessage(m));
  }
});

let suggestTimer;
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
    } catch { /* Manual folder entry works offline. */ }
  }, 200);
};

$('upload').onclick = async () => {
  const url = clipUrl;
  const folder = $('folder').value.trim() || 'snapdrop/recordings';
  const share = $('share').checked;
  setUploadBusy($('upload'), true, 'Save to Drive');
  showSaveState($('upload'), 'saving');
  $('status').textContent = 'Saving recording to Drive…';
  try {
    const finalBlob = await resolveFinalRecordingBlob();
    const key = await stageImage(finalBlob);
    const result = await chrome.runtime.sendMessage({ type: 'SAVE_RECORDING', key, folder, share });
    if (!result?.success) throw new Error(result?.error || 'Could not upload to Google Drive.');
    if (url !== clipUrl) {
      showSaveState($('upload'), 'idle');
      return;
    }
    if (result.link) await copyLinkSilently(result.link);
    $('drive').open = false;
    showSaveState($('upload'), 'saved');
    showToast({ kind: 'success', message: 'Uploaded to Google Drive. Link copied to clipboard.' });
    $('share').checked = false;
    unsavedClip = false;
    updatePanel();
    $('status').textContent = '';
  } catch (error) {
    showSaveState($('upload'), 'error');
    const errMsg = error?.message || 'Could not upload to Google Drive.';
    if (url === clipUrl) $('status').textContent = errMsg;
    showToast({ kind: 'error', message: errMsg });
  } finally {
    setUploadBusy($('upload'), false, 'Save to Drive');
  }
};

window.addEventListener('pagehide', () => {
  releaseLiveStreams();
  postVoice.dispose();
});

if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
  $('start').disabled = true;
  $('status').textContent = 'Screen recording is unavailable in this browser.';
} else {
  $('start').focus({ preventScroll: true });
}
