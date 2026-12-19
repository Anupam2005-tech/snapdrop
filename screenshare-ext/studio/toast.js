let toastHost = null;

function ensureToastHost() {
  if (toastHost && toastHost.isConnected) return toastHost;
  toastHost = document.createElement('div');
  toastHost.className = 'snap-toast-host';
  toastHost.setAttribute('aria-live', 'polite');
  toastHost.setAttribute('aria-relevant', 'additions text');
  document.body.appendChild(toastHost);
  return toastHost;
}

function createIcon(size, strokeWidth, shapes) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  for (const [name, value] of Object.entries({
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', 'stroke-width': strokeWidth,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  })) svg.setAttribute(name, value);

  for (const [tag, attributes] of shapes) {
    const shape = document.createElementNS(namespace, tag);
    for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
    svg.append(shape);
  }
  return svg;
}

/**
 * Show a top-right cream-white toast notification with auto-dismiss (paused on hover/focus).
 * @param {{ kind?: 'success' | 'error', message: string, duration?: number }} options
 */
export function showToast({ kind = 'success', message, duration = 5000 } = {}) {
  if (!message) return () => {};
  const host = ensureToastHost();

  const toast = document.createElement('div');
  toast.className = `snap-toast snap-toast--${kind === 'error' ? 'error' : 'success'}`;
  toast.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  toast.setAttribute('aria-live', kind === 'error' ? 'assertive' : 'polite');

  const iconWrap = document.createElement('span');
  iconWrap.className = 'snap-toast__icon';
  iconWrap.setAttribute('aria-hidden', 'true');
  const error = kind === 'error';
  iconWrap.append(createIcon(16, error ? '2' : '2.2', [
    ['circle', { cx: '12', cy: '12', r: '9' }],
    ...(error
      ? [['path', { d: 'M12 8v4' }], ['circle', { cx: '12', cy: '16', r: '.8', fill: 'currentColor' }]]
      : [['path', { d: 'M8.5 12.2l2.4 2.4 4.8-4.8' }]]),
  ]));

  const text = document.createElement('span');
  text.className = 'snap-toast__message';
  text.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'snap-toast__close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.title = 'Dismiss';
  closeBtn.append(createIcon(13, '2.2', [['path', { d: 'M6 6l12 12m0-12L6 18' }]]));

  toast.append(iconWrap, text, closeBtn);
  host.appendChild(toast);

  let remaining = duration;
  let startedAt = 0;
  let timerId = 0;
  let closed = false;

  const dismiss = () => {
    if (closed) return;
    closed = true;
    clearTimeout(timerId);
    toast.classList.remove('is-visible');
    toast.classList.add('is-leaving');
    setTimeout(() => {
      toast.remove();
      if (toastHost && !toastHost.children.length) {
        toastHost.remove();
        toastHost = null;
      }
    }, 200);
  };

  const pauseTimer = () => {
    if (closed || !timerId) return;
    clearTimeout(timerId);
    timerId = 0;
    remaining = Math.max(0, remaining - (Date.now() - startedAt));
  };

  const resumeTimer = () => {
    if (closed || timerId || remaining <= 0) return;
    startedAt = Date.now();
    timerId = window.setTimeout(dismiss, remaining);
  };

  closeBtn.addEventListener('click', dismiss);
  toast.addEventListener('mouseenter', pauseTimer);
  toast.addEventListener('mouseleave', resumeTimer);
  toast.addEventListener('focusin', pauseTimer);
  toast.addEventListener('focusout', resumeTimer);

  requestAnimationFrame(() => {
    toast.classList.add('is-visible');
  });

  if (remaining > 0) {
    resumeTimer();
  }

  return dismiss;
}

