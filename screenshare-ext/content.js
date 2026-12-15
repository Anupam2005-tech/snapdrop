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
    const style = document.createElement('style');
    style.textContent = `
        section {
          width: min(760px, calc(100vw - 24px)); border: 1px solid #0e0e1224;
          border-radius: 10px; overflow: hidden; background: #fff; color: #0e0e12;
          box-shadow: 0 16px 40px -8px #1e145029, 0 4px 12px #0e0e120d;
          font: 14px/1.4 system-ui, sans-serif; box-sizing: border-box;
        }
        section.recorder { width: min(560px, calc(100vw - 24px)); }
        section.recorder.has-video {
          width: 100vw; height: 100dvh; max-width: none; border: 0; border-radius: 0;
          background: #f6f6f9ea; backdrop-filter: blur(14px);
          display: flex; flex-direction: column;
        }
        section.minimized { width: min(290px, calc(100vw - 24px)); }
        header {
          display: flex; align-items: center; gap: 6px; padding: 6px 8px;
          background: #f1edff;
        }
        strong { flex: 1; }
        header img { width: 24px; height: 24px; }
        button {
          font: inherit; font-weight: 650; appearance: none; cursor: pointer;
          border: 1px solid transparent; border-radius: 4px; padding: 5px 7px;
          color: inherit; background: transparent;
        }
        button:hover { border-color: #0e0e1224; background: #fff; }
        button:focus-visible { outline: 2px solid #6c47ff; }
        iframe {
          border: 0; border-top: 1px solid #0e0e1224; display: block; width: 100%;
          height: min(620px, calc(100dvh - 72px));
        }
        .recorder iframe { height: min(195px, calc(100dvh - 72px)); }
        .recorder.has-video iframe { flex: 1 1 auto; height: auto; border-top: 1px solid #0e0e1214; }
        [hidden] { display: none; }
        p { margin: 0; padding: 8px; background: #fff; }
        .confirm button { border-color: #0e0e1224; margin: 4px; }
    `;
    const region = document.createElement('section');
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', 'SnapDrop ' + title);
    region.classList.toggle('recorder', !isEditor);

    const header = document.createElement('header');
    const icon = document.createElement('img');
    icon.alt = '';
    icon.src = chrome.runtime.getURL('icons/icon32.png');
    const heading = document.createElement('strong');
    heading.textContent = title;

    function panelButton(label, className = '') {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      button.textContent = label;
      return button;
    }

    const toggle = panelButton('−');
    toggle.title = 'Minimize';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-expanded', 'true');
    const close = panelButton('×', 'close');
    close.title = 'Close';
    close.setAttribute('aria-label', 'Close ' + title);
    header.append(icon, heading, toggle, close);

    const confirm = document.createElement('p');
    confirm.className = 'confirm';
    confirm.setAttribute('role', 'alert');
    confirm.hidden = true;
    const discardMessage = document.createElement('span');
    const discard = panelButton('Discard and close', 'discard');
    const keep = panelButton('Keep working', 'keep');
    confirm.append(discardMessage, document.createElement('br'), discard, keep);

    const error = document.createElement('p');
    error.className = 'error';
    error.setAttribute('role', 'status');
    error.textContent = 'This page blocked the SnapDrop panel. Try another webpage.';
    error.hidden = true;
    region.append(header, confirm, error);
    shadow.append(style, region);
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
          const hasVideo = event.data.hasVideo === true;
          region.classList.toggle('has-video', hasVideo);
          if (hasVideo) {
            host.style.cssText = 'all: initial !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important;';
          } else {
            host.style.cssText = 'all: initial !important; position: fixed !important; top: 12px !important; left: 50% !important; transform: translateX(-50%) !important; z-index: 2147483647 !important;';
          }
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
      discardMessage.textContent = isEditor ? 'Discard your screenshot edits?' : 'Discard this recording?';
      confirm.hidden = false;
      keep.focus();
    };
    discard.onclick = dismiss;
    keep.onclick = () => { confirm.hidden = true; close.focus(); };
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
