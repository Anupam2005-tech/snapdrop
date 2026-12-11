(() => {
  if (globalThis.snapDropOverlayInstalled) return;
  globalThis.snapDropOverlayInstalled = true;

  const extensionOrigin = chrome.runtime.getURL('').replace(/\/$/, '');
  let panel;

  function openPanel(mode, key) {
    const isEditor = mode === 'editor';
    const title = isEditor ? 'Edit screenshot' : 'Screen recorder';
    const host = document.createElement('div');
    host.style.cssText = 'all: initial !important; position: fixed !important; top: 12px !important; left: 50% !important; transform: translateX(-50%) !important; z-index: 2147483647 !important;';
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>
        section {
          width: min(760px, calc(100vw - 24px)); border: 2px solid #251e2d;
          border-radius: 10px; overflow: hidden; background: #faf6ea; color: #251e2d;
          box-shadow: 4px 4px 0 #251e2d, 0 12px 36px #251e2d36;
          font: 14px/1.4 system-ui, sans-serif; box-sizing: border-box;
        }
        section.recorder { width: min(560px, calc(100vw - 24px)); }
        section.recorder.has-video { width: min(780px, calc(100vw - 24px)); }
        section.minimized { width: min(290px, calc(100vw - 24px)); }
        header {
          display: flex; align-items: center; gap: 6px; padding: 6px 8px;
          background: #e5dcff;
        }
        strong { flex: 1; }
        header img { width: 24px; height: 24px; }
        button {
          font: inherit; font-weight: 650; appearance: none; cursor: pointer;
          border: 1px solid transparent; border-radius: 4px; padding: 5px 7px;
          color: inherit; background: transparent;
        }
        button:hover { border-color: #251e2d; background: #faf6ea; }
        button:focus-visible { outline: 2px solid #6533db; }
        iframe {
          border: 0; border-top: 1px solid #251e2d; display: block; width: 100%;
          height: min(620px, calc(100dvh - 72px));
        }
        .recorder iframe { height: min(195px, calc(100dvh - 72px)); }
        .recorder.has-video iframe { height: min(620px, calc(100dvh - 72px)); }
        [hidden] { display: none; }
        p { margin: 0; padding: 8px; background: #faf6ea; }
        .confirm button { border-color: #251e2d; margin: 4px; }
      </style>
      <section role="region" aria-label="SnapDrop ${title}">
        <header>
          <img alt=""><strong>${title}</strong>
          <button type="button" aria-expanded="true" aria-label="Minimize" title="Minimize">−</button>
          <button type="button" class="close" aria-label="Close ${title}" title="Close">×</button>
        </header>
        <p class="confirm" role="alert" hidden>
          <span></span><br><button type="button" class="discard">Discard and close</button>
          <button type="button" class="keep">Keep working</button>
        </p>
        <p class="error" role="status" hidden>This page blocked the SnapDrop panel. Try another webpage.</p>
      </section>`;
    const region = shadow.querySelector('section');
    region.classList.toggle('recorder', !isEditor);
    shadow.querySelector('img').src = chrome.runtime.getURL('icons/icon32.png');
    const toggle = shadow.querySelector('[aria-expanded]');
    const close = shadow.querySelector('.close');
    const confirm = shadow.querySelector('.confirm');
    const error = shadow.querySelector('.error');
    const heading = shadow.querySelector('strong');
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.allow = isEditor ? "microphone 'src'" : "display-capture 'src'; microphone 'src'";
    frame.src = chrome.runtime.getURL('studio/' + mode + '.html' + (key ? '#' + key : ''));
    region.append(frame);
    let dirty = false;
    let recording = false;
    let ready = false;

    function setMinimized(minimized) {
      region.classList.toggle('minimized', minimized);
      frame.hidden = minimized || !ready;
      toggle.title = minimized ? 'Restore' : 'Minimize';
      toggle.setAttribute('aria-label', toggle.title);
      toggle.textContent = minimized ? '□' : '−';
      toggle.setAttribute('aria-expanded', String(!minimized));
      heading.textContent = minimized && recording ? 'Recording' : title;
      toggle.focus();
    }

    const previousFocus = document.activeElement;
    frame.hidden = true;
    const loadTimer = setTimeout(() => { error.hidden = false; }, 7000);
    const events = new AbortController();
    window.addEventListener('message', event => {
      if (event.origin !== extensionOrigin || event.source !== frame.contentWindow) return;
      switch (event.data?.type) {
        case 'SNAPDROP_READY':
          ready = true;
          clearTimeout(loadTimer);
          error.hidden = true;
          frame.hidden = region.classList.contains('minimized');
          break;
        case 'SNAPDROP_MINIMIZE':
          setMinimized(true);
          break;
        case 'SNAPDROP_STATE':
          dirty = event.data.dirty === true;
          recording = event.data.recording === true;
          region.classList.toggle('has-video', event.data.hasVideo === true);
          if (region.classList.contains('minimized')) heading.textContent = recording ? 'Recording' : title;
          break;
      }
    }, { signal: events.signal });

    function dismiss() {
      clearTimeout(loadTimer);
      events.abort();
      host.remove();
      panel = null;
      previousFocus?.focus();
    }

    toggle.onclick = () => {
      confirm.hidden = true;
      setMinimized(!region.classList.contains('minimized'));
    };
    close.onclick = () => {
      if (!dirty) return dismiss();
      confirm.querySelector('span').textContent = isEditor ? 'Discard your screenshot edits?' : 'Discard this recording?';
      confirm.hidden = false;
      confirm.querySelector('.keep').focus();
    };
    confirm.querySelector('.discard').onclick = dismiss;
    confirm.querySelector('.keep').onclick = () => { confirm.hidden = true; close.focus(); };
    shadow.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (!confirm.hidden) { confirm.hidden = true; close.focus(); return; }
      setMinimized(true);
    });
    document.documentElement.append(host);
    toggle.focus();
    return { mode, host, restore: () => { confirm.hidden = true; setMinimized(false); } };
  }

  chrome.runtime.onMessage.addListener((message, _sender, respond) => {
    if (message.type !== 'SNAPDROP_PANEL') return;
    if (panel?.host.isConnected) {
      if (!message.peek) panel.restore();
      respond({ mode: panel.mode });
    } else if (message.open) {
      panel = openPanel(message.mode, message.key);
      respond({ opened: true });
    } else {
      respond({});
    }
  });
})();
