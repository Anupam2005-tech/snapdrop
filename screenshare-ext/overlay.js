(() => {
  if (globalThis.snapDropScreenshotOverlay) return;
  globalThis.snapDropScreenshotOverlay = true;

  const extensionOrigin = chrome.runtime.getURL('').replace(/\/$/, '');
  let overlay;

  function open(claim, respond) {
    const host = document.createElement('div');
    host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;';
    const shadow = host.attachShadow({ mode: 'closed' });
    const modal = document.createElement('section');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'SnapDrop screenshot editor');
    modal.style.cssText = 'width:100%;height:100%;color-scheme:only light;background:#f7f3e8b8;backdrop-filter:blur(14px);';
    const frame = document.createElement('iframe');
    frame.title = 'Edit screenshot';
    frame.allow = 'microphone; clipboard-write';
    frame.style.cssText = 'width:100%;height:100%;border:0;display:block;';
    frame.src = chrome.runtime.getURL('studio/editor.html?embedded=1');
    modal.append(frame);
    shadow.append(modal);

    const root = document.documentElement;
    const focus = document.activeElement;
    const body = document.body;
    const wasInert = body?.inert;
    const scroll = [window.scrollX, window.scrollY];
    const locked = [root, document.body].filter(Boolean).map(node => [
      node, node.style.getPropertyValue('overflow'), node.style.getPropertyPriority('overflow'),
    ]);
    const events = new AbortController();
    let started = false;

    function dismiss() {
      clearTimeout(timeout);
      events.abort();
      host.remove();
      if (body) body.inert = wasInert;
      for (const [node, value, priority] of locked) {
        if (value) node.style.setProperty('overflow', value, priority);
        else node.style.removeProperty('overflow');
      }
      window.scrollTo(...scroll);
      focus?.focus({ preventScroll: true });
      overlay = null;
      if (!started) { started = true; respond({ blocked: true }); }
    }

    const timeout = setTimeout(dismiss, 1400);
    const post = (type) => frame.contentWindow?.postMessage({ type, claim }, extensionOrigin);
    window.addEventListener('message', (event) => {
      if (event.source !== frame.contentWindow || event.origin !== extensionOrigin) return;
      if (event.data?.type === 'SNAPDROP_EDITOR_DISMISS' && event.data.claim === claim) dismiss();
      if (event.data?.type === 'SNAPDROP_EDITOR_HELLO') post('SNAPDROP_EDITOR_CLAIM');
      if (event.data?.type === 'SNAPDROP_EDITOR_ATTACHED' && !started) {
        started = true;
        clearTimeout(timeout);
        respond({ opened: true });
      }
    }, { signal: events.signal });
    const keepFocus = (event) => {
      if (event.composedPath().includes(host) || host.style.visibility === 'hidden') return;
      frame.focus();
    };
    document.addEventListener('focusin', keepFocus, { capture: true, signal: events.signal });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      post('SNAPDROP_EDITOR_ESCAPE');
    }, { capture: true, signal: events.signal });
    for (const [node] of locked) node.style.setProperty('overflow', 'hidden', 'important');
    if (body) body.inert = true;
    root.append(host);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      modal.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
    }
    frame.focus();
    overlay = { host, claim, dismiss, focus: () => frame.focus() };
  }

  chrome.runtime.onMessage.addListener((message, _sender, respond) => {
    if (message.type === 'SNAPDROP_EDITOR_QUERY') {
      if (overlay?.host.isConnected) { overlay.focus(); respond({ opened: true }); }
      else { overlay?.dismiss(); respond({ opened: false }); }
    } else if (message.type === 'SNAPDROP_EDITOR_OPEN') {
      if (overlay?.host.isConnected) { overlay.focus(); respond({ opened: true }); }
      else { open(message.claim, respond); return true; }
    } else if (overlay?.claim === message.claim) {
      if (message.type === 'SNAPDROP_EDITOR_CLOSE') {
        overlay.dismiss();
        respond({ closed: true });
      } else if (message.type === 'SNAPDROP_EDITOR_VISIBILITY') {
        overlay.host.style.setProperty('visibility', message.visible ? 'visible' : 'hidden', 'important');
        if (message.visible) overlay.focus();
        requestAnimationFrame(() => requestAnimationFrame(() => respond({ visible: message.visible })));
        return true;
      }
    }
  });
})();
