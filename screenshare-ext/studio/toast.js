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
  iconWrap.innerHTML = kind === 'error'
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><circle cx="12" cy="16" r=".8" fill="currentColor"/></svg>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.8-4.8"/></svg>';

  const text = document.createElement('span');
  text.className = 'snap-toast__message';
  text.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'snap-toast__close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.title = 'Dismiss';
  closeBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';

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

