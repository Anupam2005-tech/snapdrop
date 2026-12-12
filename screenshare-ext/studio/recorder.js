import {ask,mountVision,suggestionControls} from './vision.js';
import { mountInkPalette, showSaveState } from './controls.js';
import { stageImage } from './transfers.js';
import { notifyPanel } from './panel.js';
import {
  createVoiceController,
  drawAnnotation,
  formatDuration,
  getActionBounds,
  getVideoCrop,
  mixAudioTracks,
  paintVideoFrame,
  pickWebmMime,
  renderAnnotatedVideo,
} from './media-embed.js';

notifyPanel('SNAPDROP_READY');

const $ = id => document.getElementById(id);
const previewEl = $('preview');
const overlay = $('overlay');
const octx = overlay.getContext('2d');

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
let tool = 'crop';
let gesture = null;
let pointer = null;

let sampleTimer, elapsedBeforePause=0, segmentStart=0;
let liveNotes=[];
const vision=await mountVision(null,()=>{stopRecording();releaseLiveStreams();});
const syncSuggestions=suggestionControls(actions,()=>{bakedBlob=null;renderOverlay();});
async function startSampling(stream){
  const session=recorder;
  const source=document.createElement('video');source.muted=true;
  source.srcObject=new MediaStream(stream.getVideoTracks());
  const surface=stream.getVideoTracks()[0].getSettings().displaySurface;
  if(surface!=='browser' && (!vision.enabled()||!await ask('Allow AI to analyze frames from this window or screen for this recording?')))return;
  let sent=0;
  if(session!==recorder || session.state==='inactive')return;
  const sample=async()=>{
    if(session!==recorder||session.state!=='recording')return;
    const t=(elapsedBeforePause+performance.now()-segmentStart)/1000;
    if(t>=120||sent>=12){clearInterval(sampleTimer);$('ai-status').textContent='Live analysis limit reached';return;}
    if(await vision.analyze(source,()=>session===recorder && session.state==='recording',item=>{
      liveNotes.push({...item,start:t,end:t+5});
    }))sent++;
  };
  source.play().then(()=>{if(session===recorder && session.state!=='inactive'){sample();sampleTimer=setInterval(sample,5000);}}).catch(()=>{});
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
  clearInterval(sampleTimer);vision.reset();
  displayStream?.getTracks().forEach(track => track.stop());
  displayStream = null;
  liveMicStream?.getTracks().forEach(track => track.stop());
  liveMicStream = null;
  audioMixerCleanup().catch(() => {});
  audioMixerCleanup = async () => {};
}

// ── Live Mic toggle (before / during screen recording) ──────────────────────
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

for (const button of document.querySelectorAll('[data-tool]')) {
  button.onclick = () => {
    tool = button.dataset.tool;
    document.querySelector('[aria-pressed=true][data-tool]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    const isText = tool === 'text';
    $('text-bar').hidden = !isText;
    $('text-label').hidden = !isText;
    if (isText) $('note').focus();
  };
}

previewEl.addEventListener('timeupdate',()=>renderOverlay());
function renderOverlay() {
  syncSuggestions();
  octx.clearRect(0, 0, overlay.width, overlay.height);
  const crop = gesture?.tool === 'crop' ? gesture : actions.findLast(action => action.tool === 'crop');
  for (const action of actions) {
    if (action.tool !== 'crop' || action === crop) drawAnnotation(octx, action, previewEl.currentTime);
  }
  if (gesture) drawAnnotation(octx, gesture);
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
  if (gesture || event.button !== 0) return;
  const text = $('note').value.trim();
  if (tool === 'text' && !text) { $('note').focus(); return; }
  pointer = event.pointerId;
  overlay.setPointerCapture(pointer);
  const size = tool === 'text' ? Number($('text-size').value) : Number($('stroke-size').value);
  gesture = { tool, text, color: $('ink').value, size, points: [position(event)] };
  renderOverlay();
};

function extend(event) {
  if (tool === 'pen') gesture.points.push(position(event));
  else gesture.points[1] = position(event);
}

overlay.onpointermove = event => {
  if (!gesture || event.pointerId !== pointer) return;
  extend(event);
  renderOverlay();
};

overlay.onpointerup = event => {
  if (!gesture || event.pointerId !== pointer) return;
  extend(event);
  const action = gesture;
  gesture = null;
  const { w, h } = getActionBounds(action.points);
  if ((tool === 'crop' || tool === 'cover') && (!w || !h)) { renderOverlay(); return; }
  actions.push(action);
  future.length = 0;
  bakedBlob = null;
  unsavedClip = true;
  updatePanel();
  renderOverlay();
};

overlay.onlostpointercapture = () => { gesture = null; renderOverlay(); };
$('undo').onclick = () => { future.push(actions.pop()); bakedBlob = null; renderOverlay(); };
$('redo').onclick = () => { actions.push(future.pop()); bakedBlob = null; renderOverlay(); };

previewEl.addEventListener('loadedmetadata', () => {
  overlay.width = previewEl.videoWidth || 1280;
  overlay.height = previewEl.videoHeight || 720;
  overlay.hidden = false;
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
    if(!await vision.verify())throw Error('Sign in to SnapDrop.');
    if(!navigator.userActivation.isActive)throw Error('Session verified. Click Start recording again.');
    displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    if(!vision.active()){releaseLiveStreams();throw Error('Session changed.');}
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
        actions.length = 0;actions.push(...liveNotes);
        future.length = 0;
        postVoice.clear();
        unsavedClip = true;
        clipUrl = URL.createObjectURL(rawClipBlob);
        previewEl.src = $('download').href = clipUrl;
        $('download').download = 'SnapDrop-' + Date.now() + '.webm';
        $('stage-wrap').hidden = false;
        previewEl.hidden = false;
        $('tools').hidden = false;
        $('download').hidden = false;
        $('snapshot').hidden = false;
        $('drive').hidden = false;
        $('saved-banner').hidden = true;
        $('drive-link').removeAttribute('href');
        $('share').checked = false;
        $('status').textContent = 'Recording ready. Annotate, add a voice note, or download your WebM.';
      } else if (!failed) {
        $('status').textContent = 'No video was recorded. Try again.';
      }
      recorder = null;
      updatePanel();
    };

    displayStream.getVideoTracks()[0].addEventListener('ended', stopRecording, { once: true });
    liveNotes=[];elapsedBeforePause=0;segmentStart=performance.now();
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
    elapsedBeforePause+=performance.now()-segmentStart;vision.reset();
    recorder.pause();
    $('pause').querySelector('span').textContent = 'Resume';
    $('status').textContent = 'Recording paused.';
  } else if (recorder.state === 'paused') {
    segmentStart=performance.now();recorder.resume();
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

$('snapshot').onclick = () => {
  if (!previewEl.videoWidth) return;
  const crop = getVideoCrop(previewEl, actions);
  const snap = document.createElement('canvas');
  snap.width = crop.w;
  snap.height = crop.h;
  paintVideoFrame(snap.getContext('2d'), previewEl, crop, actions.filter(action => action.tool !== 'crop'));
  snap.toBlob(blob => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'SnapDrop-frame-' + Date.now() + '.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
    $('status').textContent = 'Annotated video frame saved as PNG.';
  }, 'image/png');
};

$('copy-drive-link').onclick = async () => {
  const href = $('drive-link').href;
  if (!href) return;
  try {
    await navigator.clipboard.writeText(href);
    $('copy-drive-link').textContent = 'Copied!';
    setTimeout(() => { $('copy-drive-link').textContent = 'Copy link'; }, 1800);
  } catch { /* fallback if clipboard blocked */ }
};

$('upload').onclick = async () => {
  const url = clipUrl;
  const folder = $('folder').value.trim() || 'snapdrop/recordings';
  const share = $('share').checked;
  $('upload').disabled = true;
  showSaveState($('upload'), 'saving');
  $('saved-banner').hidden = true;
  $('status').textContent = 'Saving recording to Drive…';
  try {
    const finalBlob = await resolveFinalRecordingBlob();
    const key = await stageImage(finalBlob);
    const result = await chrome.runtime.sendMessage({ type: 'SAVE_RECORDING', key, folder, share });
    if (!result.success) throw new Error(result.error);
    if (url !== clipUrl) { showSaveState($('upload'), 'idle'); return; }
    $('drive-link').href = result.link;
    $('saved-access-badge').textContent = share
      ? '✓ Saved · Anyone with link'
      : '✓ Saved privately to Drive';
    $('saved-meta').textContent = `WebM recording · ${folder}`;
    $('saved-banner').hidden = false;
    showSaveState($('upload'), 'saved');
    $('share').checked = false;
    unsavedClip = false;
    updatePanel();
    $('status').textContent = result.status;
  } catch (error) {
    showSaveState($('upload'), 'error');
    if (url === clipUrl) $('status').textContent = error.message;
  } finally {
    $('upload').disabled = false;
  }
};

window.addEventListener('pagehide', () => {
  releaseLiveStreams();
  postVoice.dispose();
});

if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
  $('start').disabled = true;
  $('status').textContent = 'Screen recording is unavailable in this browser.';
}
