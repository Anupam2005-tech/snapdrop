// Shared annotation renderer, microphone voice-note recorder, and single-file WebM muxer.

export function getActionBounds(points) {
  const a = points[0];
  const b = points.at(-1);
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  };
}

function drawShape(context, action) {
  const { x, y, w, h } = getActionBounds(action.points);
  if (!w || !h) return;
  const shape = action.shape ?? 'rectangle';
  const equalSides = shape === 'square' || shape === 'circle';
  const width = equalSides ? Math.min(w, h) : w;
  const height = equalSides ? width : h;
  const [start] = action.points;
  const left = start.x === x ? x : start.x - width;
  const top = start.y === y ? y : start.y - height;

  context.beginPath();
  if (shape === 'circle' || shape === 'ellipse') {
    context.ellipse(left + width / 2, top + height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
  } else if (shape === 'triangle') {
    context.moveTo(left + width / 2, top);
    context.lineTo(left + width, top + height);
    context.lineTo(left, top + height);
    context.closePath();
  } else {
    context.rect(left, top, width, height);
  }
  if (action.tool === 'cover') {
    context.fillStyle = '#000';
    context.fill();
  } else {
    context.stroke();
  }
}

export function drawAnnotation(context, action, time, sourceWidth = context.canvas.width) {
  if(action.start!==undefined && (time<action.start||time>=action.end))return;
  const { points, color, size, tool } = action;
  const a = points[0];
  const b = points.at(-1);
  context.save();
  context.lineWidth = size;
  context.lineCap = context.lineJoin = 'round';
  context.strokeStyle = context.fillStyle = color;

  if(action.ai && action.box){const [top,left,bottom,right]=action.box;context.lineWidth=3;context.strokeRect(left,top,right-left,bottom-top);}
  if (tool === 'cover' || tool === 'shape') {
    drawShape(context, action);
  } else if (tool === 'crop') {
    const { x, y, w, h } = getActionBounds(points);
    const dashUnit = Math.max(2, Math.min(size, 6));
    context.lineWidth = dashUnit;
    context.setLineDash([dashUnit * 2, dashUnit]);
    context.strokeRect(x, y, w, h);
  } else if (tool === 'text') {
    context.font = `700 ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    context.textBaseline = 'top';
    if(action.ai){context.fillStyle='#fff';context.fillRect(a.x-4,a.y-3,Math.min(sourceWidth-a.x,context.measureText(action.text).width+8),size+8);context.fillStyle=color;}
    context.fillText(action.text, a.x, a.y, sourceWidth - a.x);
  } else {
    context.beginPath();
    context.moveTo(a.x, a.y);
    for (const p of points) context.lineTo(p.x, p.y);
    if (tool === 'arrow') {
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const length = Math.min(Math.max(10, size * 4), Math.hypot(b.x - a.x, b.y - a.y) / 2);
      for (const side of [-0.55, 0.55]) {
        context.moveTo(b.x, b.y);
        context.lineTo(b.x - length * Math.cos(angle + side), b.y - length * Math.sin(angle + side));
      }
    }
    context.stroke();
  }
  context.restore();
}

export function pickWebmMime(withAudio = true) {
  const candidates = withAudio
    ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  return candidates.find(type => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type));
}

export function pickAudioMime() {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  return candidates.find(type => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) || '';
}

export function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Mixes multiple MediaStreams' audio tracks into a single live audio track
 * so Chrome MediaRecorder reliably records microphone + optional tab audio.
 */
export async function mixAudioTracks(...streams) {
  const audioTracks = streams.flatMap(s => (s ? s.getAudioTracks().filter(t => t.readyState === 'live') : []));
  if (!audioTracks.length) return { track: null, cleanup: async () => {} };
  if (audioTracks.length === 1) {
    return { track: audioTracks[0], cleanup: async () => {} };
  }

  const audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  const dest = audioCtx.createMediaStreamDestination();
  for (const track of audioTracks) {
    const src = audioCtx.createMediaStreamSource(new MediaStream([track]));
    src.connect(dest);
  }
  return {
    track: dest.stream.getAudioTracks()[0] || null,
    cleanup: async () => { await audioCtx.close().catch(() => {}); },
  };
}

/**
 * Manages microphone permission requests and voice note capture.
 */
export function createVoiceController({ onStateChange }) {
  let micStream = null;
  let mediaRecorder = null;
  let timer = null;
  let startedAt = 0;
  let voiceBlob = null;
  let voiceUrl = '';
  let state = 'idle'; // idle | requesting | recording | ready | error
  let errorMessage = '';

  function emit() {
    const elapsed = state === 'recording' ? Math.max(0, (Date.now() - startedAt) / 1000) : 0;
    onStateChange({ state, voiceBlob, voiceUrl, elapsed, errorMessage });
  }

  function releaseMic() {
    clearInterval(timer);
    timer = null;
    micStream?.getTracks().forEach(track => track.stop());
    micStream = null;
  }

  function clear() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
    releaseMic();
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    voiceBlob = null;
    voiceUrl = '';
    state = 'idle';
    errorMessage = '';
    emit();
  }

  async function toggle() {
    if (state === 'recording') {
      mediaRecorder?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      state = 'error';
      errorMessage = 'Microphone recording is unavailable in this browser.';
      emit();
      return;
    }

    errorMessage = '';
    state = 'requesting';
    emit();

    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const mimeType = pickAudioMime();
      mediaRecorder = mimeType ? new MediaRecorder(micStream, { mimeType }) : new MediaRecorder(micStream);
      const chunks = [];
      mediaRecorder.ondataavailable = event => {
        if (event.data.size) chunks.push(event.data);
      };
      mediaRecorder.onerror = () => {
        releaseMic();
        state = 'error';
        errorMessage = 'Voice recording failed. Check microphone permissions.';
        emit();
      };
      mediaRecorder.onstop = () => {
        releaseMic();
        if (chunks.length) {
          if (voiceUrl) URL.revokeObjectURL(voiceUrl);
          voiceBlob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' });
          voiceUrl = URL.createObjectURL(voiceBlob);
          state = 'ready';
        } else {
          state = 'idle';
        }
        mediaRecorder = null;
        emit();
      };

      startedAt = Date.now();
      state = 'recording';
      mediaRecorder.start(200);
      timer = setInterval(emit, 500);
      emit();
    } catch (err) {
      releaseMic();
      state = 'error';
      errorMessage = err.name === 'NotAllowedError'
        ? 'Microphone access was denied. Allow mic permission to add a voice note.'
        : (err.message || 'Could not access microphone.');
      emit();
    }
  }

  return {
    toggle,
    clear,
    dispose: clear,
    getBlob: () => voiceBlob,
    isRecording: () => state === 'recording',
  };
}

/**
 * Combines a static annotated image canvas and a recorded voice Blob into
 * a single playable video/webm file containing both image frames and audio.
 */
export async function embedVoiceWithCanvas(sourceCanvas, voiceBlob) {
  const mimeType = pickWebmMime(true);
  if (!mimeType) throw new Error('This browser cannot encode WebM video with audio.');

  const audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') await audioCtx.resume();

  try {
    const buffer = await audioCtx.decodeAudioData(await voiceBlob.arrayBuffer());
    const dest = audioCtx.createMediaStreamDestination();
    const audioSource = audioCtx.createBufferSource();
    audioSource.buffer = buffer;
    audioSource.connect(dest);

    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = Math.max(2, sourceCanvas.width);
    frameCanvas.height = Math.max(2, sourceCanvas.height);
    const fctx = frameCanvas.getContext('2d');
    fctx.drawImage(sourceCanvas, 0, 0);

    const videoStream = frameCanvas.captureStream(10);
    const combined = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);

    const recorder = new MediaRecorder(combined, { mimeType });
    const chunks = [];
    recorder.ondataavailable = event => {
      if (event.data.size) chunks.push(event.data);
    };

    let stopped = false;
    let pulseTimer = null;
    let safetyTimer = null;

    const finish = () => {
      if (stopped) return;
      stopped = true;
      clearInterval(pulseTimer);
      clearTimeout(safetyTimer);
      if (recorder.state !== 'inactive') {
        setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, 120);
      }
    };

    const finished = new Promise((resolve, reject) => {
      recorder.onstop = () => {
        videoStream.getTracks().forEach(t => t.stop());
        if (chunks.length) resolve(new Blob(chunks, { type: mimeType }));
        else reject(new Error('Could not package image and voice note.'));
      };
      recorder.onerror = () => reject(new Error('Failed to encode narrated screenshot.'));
    });

    pulseTimer = setInterval(() => {
      fctx.drawImage(sourceCanvas, 0, 0);
    }, 100);

    recorder.start(200);
    audioSource.start();
    audioSource.onended = finish;
    safetyTimer = setTimeout(finish, Math.ceil(buffer.duration * 1000) + 1200);

    return await finished;
  } finally {
    await audioCtx.close().catch(() => {});
  }
}

/**
 * Resolves MediaRecorder WebM Infinity duration by seeking cleanly if needed.
 */
async function ensureVideoMetadata(video) {
  await new Promise((resolve, reject) => {
    if (video.readyState >= 1) return resolve();
    video.onloadedmetadata = resolve;
    video.onerror = () => reject(new Error('Could not decode recorded video.'));
  });
  if (!Number.isFinite(video.duration)) {
    await new Promise(resolve => {
      const done = () => {
        video.removeEventListener('seeked', done);
        video.currentTime = 0;
        video.addEventListener('seeked', resolve, { once: true });
      };
      video.addEventListener('seeked', done, { once: true });
      video.currentTime = 1e6;
    });
  }
}

export function getVideoCrop(video, actions) {
  // Every selection is drawn on the full recording preview.
  const crop = actions.findLast(action => action.tool === 'crop');
  return crop ? getActionBounds(crop.points) : {
    x: 0, y: 0, w: video.videoWidth, h: video.videoHeight,
  };
}

export function paintVideoFrame(context, video, crop, annotations) {
  const { width, height } = context.canvas;
  context.drawImage(video, crop.x, crop.y, crop.w, crop.h, 0, 0, width, height);
  context.save();
  context.scale(width / crop.w, height / crop.h);
  context.translate(-crop.x, -crop.y);
  for (const action of annotations) drawAnnotation(context, action, video.currentTime, video.videoWidth);
  context.restore();
}

/**
 * Re-renders a recorded WebM clip with crop/annotations and optional voice note
 * into one single WebM file. Waits for BOTH video playback and voiceover to complete.
 */
export async function renderAnnotatedVideo(videoBlob, actions, extraVoiceBlob = null) {
  const mimeType = pickWebmMime(true);
  if (!mimeType) throw new Error('This browser cannot encode WebM video.');

  const videoUrl = URL.createObjectURL(videoBlob);
  const video = document.createElement('video');
  video.src = videoUrl;
  video.playsInline = true;
  video.preload = 'auto';
  video.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:2px;height:2px;opacity:0;pointer-events:none;';
  document.body.append(video);

  const audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') await audioCtx.resume();

  try {
    await ensureVideoMetadata(video);

    const cropRect = getVideoCrop(video, actions);
    const annotations = actions.filter(action => action.tool !== 'crop');

    const outCanvas = document.createElement('canvas');
    outCanvas.width = Math.max(2, cropRect.w);
    outCanvas.height = Math.max(2, cropRect.h);
    const outCtx = outCanvas.getContext('2d');

    const dest = audioCtx.createMediaStreamDestination();
    let hasAudio = false;

    try {
      const mediaElSource = audioCtx.createMediaElementSource(video);
      mediaElSource.connect(dest);
      hasAudio = true;
    } catch { /* Video may not carry an audio track */ }

    let voiceSource = null;
    let voiceDone = Promise.resolve();
    if (extraVoiceBlob) {
      const voiceBuffer = await audioCtx.decodeAudioData(await extraVoiceBlob.arrayBuffer());
      voiceSource = audioCtx.createBufferSource();
      voiceSource.buffer = voiceBuffer;
      voiceSource.connect(dest);
      hasAudio = true;
      voiceDone = new Promise(resolve => {
        voiceSource.onended = resolve;
        setTimeout(resolve, Math.ceil(voiceBuffer.duration * 1000) + 1200);
      });
    }

    const canvasStream = outCanvas.captureStream(24);
    const tracks = [...canvasStream.getVideoTracks()];
    if (hasAudio) tracks.push(...dest.stream.getAudioTracks());
    const combined = new MediaStream(tracks);

    const recorder = new MediaRecorder(combined, { mimeType });
    const chunks = [];
    recorder.ondataavailable = event => {
      if (event.data.size) chunks.push(event.data);
    };

    const resultPromise = new Promise((resolve, reject) => {
      recorder.onstop = () => {
        canvasStream.getTracks().forEach(t => t.stop());
        if (chunks.length) resolve(new Blob(chunks, { type: mimeType }));
        else reject(new Error('Could not export annotated recording.'));
      };
      recorder.onerror = () => reject(new Error('Annotated video export failed.'));
    });

    let exporting = true;
    let rafId = 0;
    function paintFrame() {
      if (!exporting) return;
      paintVideoFrame(outCtx, video, cropRect, annotations);
      rafId = requestAnimationFrame(paintFrame);
    }

    video.currentTime = 0;
    const videoDone = new Promise(resolve => {
      video.addEventListener('ended', resolve, { once: true });
    });

    recorder.start(200);
    await video.play();
    voiceSource?.start();
    paintFrame();

    await Promise.all([videoDone, voiceDone]);
    exporting = false;
    cancelAnimationFrame(rafId);
    paintVideoFrame(outCtx, video, cropRect, annotations);

    await new Promise(resolve => setTimeout(resolve, 120));
    if (recorder.state !== 'inactive') recorder.stop();

    return await resultPromise;
  } finally {
    video.remove();
    URL.revokeObjectURL(videoUrl);
    await audioCtx.close().catch(() => {});
  }
}
