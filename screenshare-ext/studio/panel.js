// The content script accepts messages only from its own extension frame.
export function notifyPanel(type, state = {}) {
  if (window.parent !== window) window.parent.postMessage({ type, ...state }, '*');
}

window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.defaultPrevented && window.parent !== window) {
    notifyPanel('SNAPDROP_MINIMIZE');
  }
});
