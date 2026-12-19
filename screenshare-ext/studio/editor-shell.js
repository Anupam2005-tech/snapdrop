// Bundled markup shared by the screenshot editor and recorder.
const shellMarkup = `<body>
    <template data-only="video"><div class="recorder-ai"><label><input id="ai-enabled" type="checkbox"> AI Agent</label> <span id="ai-status" role="status"></span> <button type="button" id="ai-edit">Edit suggestion</button> <button type="button" id="ai-share">Share correction</button></div></template>
    <template data-only="image"><input id="ai-enabled" type="checkbox" hidden></template>

    <header class="editor-topbar">
      <template data-only="video">
        <fieldset id="capture-controls" class="recorder-controls" aria-label="Recording controls">
          <button type="button" id="start" class="saas-btn saas-btn-primary primary">
            <svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="5"/></svg>
            <span>Start recording</span>
          </button>
          <button type="button" id="pause" class="saas-btn" disabled>
            <svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M6 4v10m6-10v10"/></svg>
            <span>Pause</span>
          </button>
          <button type="button" id="stop" class="saas-btn" disabled>
            <svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="10" height="10" rx="2"/></svg>
            <span>Stop recording</span>
          </button>
          <span class="toolbar-divider" aria-hidden="true"></span>
          <button type="button" id="live-mic" class="tool-btn mic-btn" aria-pressed="false" title="Include live microphone voice while recording">
            <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <rect x="6.5" y="2" width="5" height="9" rx="2.5" stroke="currentColor" stroke-width="1.6"/>
              <path d="M4 8.5a5 5 0 0010 0M9 13.5V16M6.5 16h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
            <span id="live-mic-label">Mic off</span>
          </button>
        </fieldset>
      </template>

      <fieldset id="tools" class="toolbar" aria-label="Annotation tools" disabled>
        <div class="tool-group" role="group" aria-label="Drawing tools">
          <button type="button" class="tool-btn" data-tool="cursor" title="Cursor (V)" aria-label="Cursor" aria-pressed="true">
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.5l9.5 6.2-4.3 1.2-2.2 4.3L4 2.5z"/></svg>
            <span>Cursor</span>
          </button>
          <button type="button" class="tool-btn" data-tool="crop" title="Crop (C)" aria-label="Crop" aria-pressed="false">
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2v12h12M2 6h12v12M6 6l8 8"/></svg>
            <span>Crop</span>
          </button>
          <button type="button" class="tool-btn" data-tool="pen" title="Draw (D)" aria-label="Draw" aria-pressed="false">
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12c2-3 5-6 7-7 3-2 3 1 1 4-2 4-3 6-1 6 1 0 3-3 4-4 2-2 4-1 3 1l-1 2 2-1"/></svg>
            <span>Draw</span>
          </button>
          <button type="button" class="tool-btn" data-tool="arrow" title="Arrow (A)" aria-label="Arrow" aria-pressed="false">
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 15 15 3M8 3h7v7"/></svg>
            <span>Arrow</span>
          </button>
          <button type="button" class="tool-btn" data-tool="text" title="Text (T)" aria-label="Text" aria-pressed="false">
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5V3h12v2M9 3v12m-3 0h6"/></svg>
            <span>Text</span>
          </button>
          <button type="button" class="tool-btn" data-tool="cover" title="Cover (X)" aria-label="Cover" aria-pressed="false">
            <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="9" height="9" rx="2"/><path d="M11 4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2"/></svg>
            <span>Cover</span>
          </button>
          <button type="button" class="tool-btn" data-tool="shape" title="Shape (S)" aria-pressed="false">Shape</button>
        </div>

        <span class="toolbar-divider" aria-hidden="true"></span>

        <div class="style-group">
          <label class="ink-control" for="ink">
            <input type="color" id="ink" value="#6c47ff" aria-label="Ink color" title="Ink color">
          </label>
          <details class="ink-palette"><summary aria-label="Ink color presets" title="Ink color presets">Colors</summary><div class="ink-swatches" role="group" aria-label="Ink colors"></div></details>

          <div class="size-stepper" id="stroke-control" aria-label="Brush and stroke size">
            <span class="control-caption">Size</span>
            <button type="button" class="step-btn" id="stroke-dec" aria-label="Decrease stroke size">−</button>
            <input type="range" id="stroke-size" min="1" max="28" value="4" aria-label="Stroke width in pixels">
            <span class="size-readout" id="stroke-value">4px</span>
            <button type="button" class="step-btn" id="stroke-inc" aria-label="Increase stroke size">+</button>
          </div>
        </div>

        <span class="toolbar-divider" aria-hidden="true"></span>

        <button type="button" class="tool-btn mic-btn" id="mic-btn" aria-label="Voice note" title="Record voice note to embed with screenshot">
          <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <rect x="6.5" y="2" width="5" height="9" rx="2.5" stroke="currentColor" stroke-width="1.6"/>
            <path d="M4 8.5a5 5 0 0010 0M9 13.5V16M6.5 16h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
          <span id="mic-label">Voice note</span>
          <i id="mic-wave" class="mic-wave" hidden aria-hidden="true"><i></i><i></i><i></i><i></i></i>
        </button>

        <span class="toolbar-divider" aria-hidden="true"></span>

        <div class="history-group">
          <button type="button" class="tool-btn" id="undo" aria-label="Undo" title="Undo (Ctrl+Z)" disabled>
            <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M4.5 7.5H11a4 4 0 110 8H8M4.5 7.5L7.5 4.5M4.5 7.5l3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>Undo</span>
          </button>
          <button type="button" class="tool-btn" id="redo" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled>
            <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M13.5 7.5H7a4 4 0 100 8h3M13.5 7.5l-3-3M13.5 7.5l-3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>Redo</span>
          </button>
        </div>

        <span class="toolbar-divider" aria-hidden="true"></span>

        <div class="zoom-group" role="group" aria-label="Zoom controls">
          <button type="button" class="tool-btn icon-only" id="zoom-out" aria-label="Zoom out" title="Zoom out (-)" data-tooltip="Zoom out">
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="8" cy="8" r="5"/>
              <path d="M12 12l3.8 3.8M5.8 8h4.4"/>
            </svg>
          </button>
          <button type="button" class="tool-btn icon-only" id="zoom-in" aria-label="Zoom in" title="Zoom in (+)" data-tooltip="Zoom in">
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="8" cy="8" r="5"/>
              <path d="M12 12l3.8 3.8M5.8 8h4.4M8 5.8v4.4"/>
            </svg>
          </button>
        </div>
      </fieldset>

      <div id="text-bar" class="annotation-bar" hidden>
        <div id="text-label" class="floating-field" hidden>
          <label for="note" class="floating-label">
            <span>Annotation text</span>
          </label>
          <input id="note" class="shadcn-input" type="text" maxlength="200" placeholder=" " autocomplete="off">
        </div>
        <div class="size-stepper" aria-label="Annotation text size">
          <span class="control-caption">Text size</span>
          <button type="button" class="step-btn" id="text-size-dec" aria-label="Decrease annotation text size">−</button>
          <input type="range" id="text-size" min="12" max="72" step="2" value="24" aria-label="Annotation font size in pixels">
          <span class="size-readout" id="text-size-value">24px</span>
          <button type="button" class="step-btn" id="text-size-inc" aria-label="Increase annotation text size">+</button>
        </div>
      </div>

      <div id="voice-bar" class="voice-pill" hidden>
        <span class="annotation-badge">Voice embedded</span>
        <audio id="voice-preview" controls></audio>
        <span class="voice-hint">Uploads &amp; downloads as one single WebM file.</span>
        <button type="button" id="voice-clear" class="tool-btn">Remove</button>
      </div>

      <div class="shape-options" id="shape-options" hidden>
          <select id="cover-shape" aria-label="Cover shape" title="Cover shape" hidden><option value="rectangle">Rectangle</option><option value="square">Square</option><option value="circle">Circle</option><option value="ellipse">Ellipse</option><option value="triangle">Triangle</option></select>
          <select id="markup-shape" aria-label="Outline shape" title="Outline shape" hidden><option value="rectangle">Rectangle</option><option value="square">Square</option><option value="circle">Circle</option><option value="ellipse">Ellipse</option><option value="triangle">Triangle</option></select>
      </div>

      <p id="hint" class="editor-hint sr-only">Select a tool to crop or annotate your screenshot.</p>

      <div id="crop-actions" class="crop-actions" hidden>
        <output id="crop-size" aria-label="Crop dimensions"></output>
        <button type="button" id="crop-apply" aria-label="Apply crop" title="Apply crop (Enter)">
          <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="m4 9 3 3 7-7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Apply</span>
        </button>
        <button type="button" id="crop-cancel" aria-label="Cancel crop" title="Cancel crop (Esc)">
          <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="m5 5 8 8m0-8-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          <span>Cancel</span>
        </button>
      </div>
    </header>

    <template data-only="image">
      <div class="editor-ai-wrap">
        <div id="editor-ai-bar" class="editor-ai-bar" hidden>
          <details id="ai-picker" class="ai-popover">
            <summary id="ai-selection" aria-label="Choose an AI suggestion">AI Agent</summary>
            <div id="ai-options" class="ai-options"></div>
          </details>
          <button type="button" id="ai-edit" aria-label="Edit suggestion">Edit</button>
          <details class="ai-popover">
            <summary aria-label="More suggestion actions">⋯</summary>
            <button type="button" id="ai-share">Share correction</button>
          </details>
        </div>
      </div>
    </template>

    <div id="stage-wrap" class="sheet">
      <div id="canvas-space" class="canvas-space">
        <div id="stage-zoom" class="stage-zoom">
          <template data-only="video">
            <div id="video-stage" class="video-stage">
              <video id="preview" controls playsinline hidden></video>
              <canvas id="overlay" class="video-overlay" aria-label="Video annotation surface" hidden></canvas>
              <div id="video-crop-frame" class="video-crop-mask" aria-hidden="true" hidden></div>
            </div>
          </template>
          <template data-only="image">
            <canvas id="image" tabindex="0" aria-label="Screenshot editing surface" hidden></canvas>
            <div id="canvas-ai" class="canvas-ai" hidden></div>
          </template>
        </div>
      </div>
    </div>

    <footer id="editor-footer" class="editor-footer">
      <fieldset id="export" class="export-bar" aria-label="Save screenshot" disabled>
        <template data-only="video">
          <div class="editor-formats--locked" aria-label="Export format">
            <span class="format-badge" aria-pressed="true">WebM</span>
          </div>
        </template>
        <template data-only="image">
          <label class="format-field" for="format">
            <span class="control-caption">Format</span>
            <select id="format" class="saas-select" hidden>
              <option value="image/webp">WebP</option>
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPEG</option>
            </select>
          </label>
          <div id="editor-format-options" class="editor-formats" role="group" aria-label="Export format">
            <button type="button" value="image/webp" aria-pressed="true">WebP</button>
            <button type="button" value="image/png" aria-pressed="false">PNG</button>
            <button type="button" value="image/jpeg" aria-pressed="false">JPG</button>
          </div>
        </template>

        <template data-only="video">
          <a class="saas-btn saas-btn-secondary" id="download" aria-label="Download recording" title="Download recording" hidden>
            <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M9 2.5v9m0 0l-3.5-3.5M9 11.5l3.5-3.5M3 13.5v1a1 1 0 001 1h10a1 1 0 001-1v-1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>Download recording</span>
          </a>
        </template>
        <template data-only="image">
          <button type="button" id="download" class="saas-btn saas-btn-secondary" aria-label="Download image" title="Download image">
            <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M9 2.5v9m0 0l-3.5-3.5M9 11.5l3.5-3.5M3 13.5v1a1 1 0 001 1h10a1 1 0 001-1v-1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>Download</span>
          </button>
        </template>

        <details id="drive" class="drive-drawer">
          <summary class="saas-btn saas-btn-primary saas-btn-drive">
            <svg width="15" height="15" viewBox="0 0 87.3 78" aria-hidden="true">
              <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
              <path d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5A9.06 9.06 0 000 53h27.5z" fill="#00ac47"/>
              <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.4z" fill="#ea4335"/>
              <path d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>
              <path d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/>
              <path d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>
            </svg>
            <span>Save to Drive ▾</span>
          </summary>
          <div class="drive-options">
            <label class="folder-field">
              <span class="control-caption">Drive folder</span>
              <input id="folder" class="shadcn-input" value="snapdrop/photos" list="folders" autocomplete="off">
            </label>
            <datalist id="folders"></datalist>
            <label class="share-toggle">
              <input type="checkbox" id="share">
              <span>Let anyone with the link view this screenshot</span>
            </label>
            <button type="button" id="upload" class="saas-btn saas-btn-primary primary upload-submit">
              <span class="upload-submit__icon"><svg width="15" height="15" viewBox="0 0 87.3 78" aria-hidden="true">
                <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
                <path d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5A9.06 9.06 0 000 53h27.5z" fill="#00ac47"/>
                <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.4z" fill="#ea4335"/>
                <path d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>
                <path d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/>
                <path d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>
              </svg></span>
              <span class="upload-submit__spinner" aria-hidden="true"></span>
              <span class="upload-submit__label">Save to Drive</span>
            </button>
          </div>
        </details>
      </fieldset>

      <div class="status-row">
        <p role="status" id="status">Loading screenshot…</p>
        <template data-only="image"><p role="status" id="ai-status" class="editor-ai-status"></p></template>
        <button type="button" id="status-undo" hidden>Undo crop</button>
      </div>
    </footer>
</body>`;

/**
 * Render the unified zero-build editor shell for screenshot ('image') or recording ('video') review.
 * Keeps DOM IDs and layout identical across both modes.
 */
export function mountEditorShell(main, { mode = 'image' } = {}) {
  const isVideo = mode === 'video';

  main.dataset.mode = mode;
  main.dataset.stage = isVideo ? 'capture' : 'review';

  const shell = new DOMParser().parseFromString(shellMarkup, 'text/html').body;
  const activeMode = isVideo ? 'video' : 'image';
  for (const template of shell.querySelectorAll('template[data-only]')) {
    if (template.dataset.only === activeMode) {
      template.replaceWith(template.content);
    } else {
      template.remove();
    }
  }
  if (isVideo) {
    const tools = shell.querySelector('#tools');
    tools.hidden = true;
    tools.disabled = false;
    shell.querySelector('#stage-wrap').hidden = true;
    shell.querySelector('#editor-footer').hidden = true;
    shell.querySelector('#drive').hidden = true;
    const exports = shell.querySelector('#export');
    exports.disabled = false;
    exports.setAttribute('aria-label', 'Save recording');
    shell.querySelector('#folder').defaultValue = 'snapdrop/recordings';
    shell.querySelector('#share + span').textContent = 'Let anyone with the link view this recording';
    shell.querySelector('#mic-btn').title = 'Record voice note to embed with recording';
    shell.querySelector('#hint').textContent = 'Click a tool to annotate or crop your recording.';
    shell.querySelector('#status').textContent = 'Start recording to choose a tab, window or screen.';
  }
  main.replaceChildren(...shell.childNodes);
}

/**
 * Shared stage zoom controller (0.5x to 2.5x) for both image canvas and video stage.
 */
export function createZoomController({ zoomEl, zoomInBtn, zoomOutBtn, onChange } = {}) {
  const MIN = 0.5;
  const MAX = 2.5;
  const STEP = 0.25;
  let scale = 1;

  const sync = () => {
    if (zoomEl) {
      zoomEl.style.setProperty('--stage-zoom', String(scale));
      zoomEl.dataset.zoomed = scale> 1 ? 'true' : 'false';
    }
    if (zoomOutBtn) zoomOutBtn.disabled = scale <= MIN;
    if (zoomInBtn) zoomInBtn.disabled = scale>= MAX;
    onChange?.(scale);
  };

  const set = (next) => {
    const clamped = Math.round(Math.min(MAX, Math.max(MIN, next)) * 100) / 100;
    if (clamped === scale) return scale;
    scale = clamped;
    sync();
    return scale;
  };

  zoomInBtn?.addEventListener('click', () => set(scale + STEP));
  zoomOutBtn?.addEventListener('click', () => set(scale - STEP));

  sync();
  return {
    get: () => scale,
    set,
    zoomIn: () => set(scale + STEP),
    zoomOut: () => set(scale - STEP),
    reset: () => set(1),
  };
}

/**
 * Populate Drive folder suggestions from background LIST_FOLDERS (deduping predefined + custom).
 */
export async function populateFolderSuggestions(datalistEl, sendMessage) {
  if (!datalistEl || typeof sendMessage !== 'function') return;
  try {
    const res = await sendMessage({ type: 'LIST_FOLDERS' });
    const folders = Array.isArray(res?.folders) ? res.folders : [];
    const seen = new Set();
    datalistEl.replaceChildren();
    for (const folder of folders) {
      const name = String(folder?.name || '').trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const opt = document.createElement('option');
      opt.value = name;
      datalistEl.appendChild(opt);
    }
  } catch {
    // Offline or unauthenticated previews simply show typed folder entry.
  }
}

/**
 * Copy a Drive link to the clipboard cleanly, returning true if written.
 */
export async function copyLinkSilently(link) {
  if (!link) return false;
  try {
    await navigator.clipboard.writeText(link);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = link;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand('copy');
      area.remove();
      return copied;
    } catch {
      return false;
    }
  }
}

/**
 * Toggle upload button busy/loading state without altering button dimensions.
 */
export function setUploadBusy(buttonEl, busy, labelText = 'Save to Drive') {
  if (!buttonEl) return;
  buttonEl.disabled = Boolean(busy);
  buttonEl.classList.toggle('is-uploading', Boolean(busy));
  const label = buttonEl.querySelector('.upload-submit__label');
  if (label) label.textContent = busy ? 'Saving…' : labelText;
}

