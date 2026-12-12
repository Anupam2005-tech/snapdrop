const inkColors = [
  ['Violet', '#6c47ff'], ['Red', '#e5484d'], ['Orange', '#ff7a00'], ['Yellow', '#ffc700'],
  ['Green', '#0acf83'], ['Blue', '#1abcfe'], ['Ink', '#0e0e12'], ['White', '#ffffff'],
];

export function mountInkPalette() {
  const holder = document.querySelector('.ink-swatches');
  const input = document.querySelector('#ink');
  const menu = holder.parentElement;
  const strokeSize = document.querySelector('#stroke-size');
  const dot = document.createElement('span');
  dot.className = 'stroke-dot';
  dot.setAttribute('aria-hidden', 'true');
  document.querySelector('#stroke-value').before(dot);
  const syncDot = () => {
    dot.style.setProperty('--dot-size', strokeSize.value + 'px');
    dot.style.setProperty('--dot-ink', input.value);
  };
  const swatches = inkColors.map(([name, color]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = name;
    button.setAttribute('aria-label', name);
    button.style.setProperty('--swatch', color);
    button.onclick = () => {
      input.value = color;
      input.dispatchEvent(new Event('input'));
      menu.open = false;
      menu.querySelector('summary').focus();
    };
    return button;
  });
  const sync = () => {
    syncDot();
    for (const [index, button] of swatches.entries())
      button.setAttribute('aria-pressed', String(input.value.toLowerCase() === inkColors[index][1]));
  };
  holder.replaceChildren(...swatches);
  input.addEventListener('input', sync);
  strokeSize.addEventListener('input', syncDot);
  sync();
}

const saveLabels = { saving: 'Saving…', saved: 'Saved ✓', error: 'Retry' };
export function showSaveState(button, state) {
  const label = button.querySelector('span');
  button.dataset.idleLabel ??= label.textContent;
  button.dataset.saveState = state;
  label.textContent = saveLabels[state] ?? button.dataset.idleLabel;
  button.setAttribute('aria-busy', String(state === 'saving'));
}
