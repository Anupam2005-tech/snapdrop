import { stageImage } from './transfers.js';
import { notifyPanel } from './panel.js';

notifyPanel('SNAPDROP_READY');

const $ = id => document.getElementById(id);
let stream;
let recorder;
let clipUrl;
let pending = false;
let unsavedClip = false;

function updatePanel() {
  const recording = !!recorder && recorder.state !== 'inactive';
  notifyPanel('SNAPDROP_STATE', { recording, dirty: pending || recording || unsavedClip, hasVideo: !!clipUrl });
}

function releaseStream() {
  stream?.getTracks().forEach(track => track.stop());
  stream = null;
}

function stopRecording() {
  if (!recorder || recorder.state === 'inactive') return;
  $('pause').disabled = $('stop').disabled = true;
  recorder.stop();
  releaseStream();
}

$('start').onclick = async () => {
  $('start').disabled = true;
  pending = true;
  updatePanel();
  $('status').textContent = 'Choose what to record in the browser picker.';
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error('This browser cannot record WebM video.');
    recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];
    let failed = false;
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => {
      failed = true;
      $('status').textContent = 'Recording interrupted. Try recording again.';
      releaseStream();
    };
    recorder.onstop = () => {
      releaseStream();
      $('start').disabled = false;
      $('pause').disabled = $('stop').disabled = true;
      if (!failed && chunks.length) {
        if (clipUrl) URL.revokeObjectURL(clipUrl);
        unsavedClip = true;
        $('drive').hidden = false;
        $('drive-link').hidden = true;
        $('share').checked = false;
        clipUrl = URL.createObjectURL(new Blob(chunks, { type: mimeType }));
        $('preview').src = $('download').href = clipUrl;
        $('download').download = 'SnapDrop-' + Date.now() + '.webm';
        $('preview').hidden = $('download').hidden = false;
        $('status').textContent = 'Recording ready. Preview or download your WebM.';
      } else if (!failed) {
        $('status').textContent = 'No video was recorded. Try again.';
      }
      recorder = null;
      updatePanel();
    };
    stream.getVideoTracks()[0].addEventListener('ended', stopRecording, { once: true });
    recorder.start(1000);
    $('pause').disabled = $('stop').disabled = false;
    $('pause').textContent = 'Pause';
    $('status').textContent = 'Recording video.';
  } catch (error) {
    releaseStream();
    $('start').disabled = false;
    $('status').textContent = error.name === 'NotAllowedError' ? 'Screen selection cancelled or permission denied.' : error.message;
  } finally {
    pending = false;
    updatePanel();
  }
};
$('download').addEventListener('click', () => {
  unsavedClip = false;
  updatePanel();
});
$('stop').onclick = stopRecording;
$('pause').onclick = () => {
  if (recorder.state === 'recording') {
    recorder.pause();
    $('pause').textContent = 'Resume';
    $('status').textContent = 'Recording paused.';
  } else if (recorder.state === 'paused') {
    recorder.resume();
    $('pause').textContent = 'Pause';
    $('status').textContent = 'Recording video.';
  }
};
window.addEventListener('pagehide', releaseStream);
if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
  $('start').disabled = true;
  $('status').textContent = 'Screen recording is unavailable in this browser.';
}

$('upload').onclick = async () => {
  const url = clipUrl;
  const folder = $('folder').value.trim() || 'snapdrop/recordings';
  const share = $('share').checked;
  $('upload').disabled = true;
  $('status').textContent = 'Saving recording to Drive…';
  try {
    const key = await stageImage(await (await fetch(url)).blob());
    const result = await chrome.runtime.sendMessage({ type: 'SAVE_RECORDING', key, folder, share });
    if (!result.success) throw new Error(result.error);
    if (url !== clipUrl) return;
    $('drive-link').href = result.link;
    $('drive-link').hidden = false;
    $('share').checked = false;
    unsavedClip = false;
    updatePanel();
    $('status').textContent = result.status;
  } catch (error) {
    if (url === clipUrl) $('status').textContent = error.message;
  } finally { $('upload').disabled = false; }
};
