// Keep the original accessible names and event targets when displaying icons.
const glyphs = {
  'Capture Screenshot':'▣', 'Record Screen':'⏺', 'Start recording':'●', Pause:'Ⅱ', Resume:'▶',
  'Stop recording':'■', Crop:'⌗', Draw:'✎', Arrow:'↗', Text:'T', Cover:'▰', Undo:'↶', Redo:'↷',
  'Download image':'↓', 'Download recording':'↓', 'Save to Drive':'↑', 'Google Drive':'△',
  'Connect Google Drive':'⊕', 'Disconnect Google Drive':'⊖', 'Write a bug report ↗':'✎',
};
for (const button of document.querySelectorAll('button,summary,a.action')) {
  function update() {
    const label = button.textContent.trim();
    if (!glyphs[label]) return;
    button.dataset.glyph = glyphs[label];
    button.dataset.tip = label;
    button.title = label;
    button.setAttribute('aria-label', label);
  }
  update();
  if (button.id === 'pause') new MutationObserver(update).observe(button, { childList:true });
}

for (const select of document.querySelectorAll('select')) {
  const picker = document.createElement('details');
  picker.className = 'format-picker';
  const summary = document.createElement('summary');
  const menu = document.createElement('div');
  const sync = () => {
    summary.textContent = select.selectedOptions[0]?.text || 'Format';
    summary.setAttribute('aria-label', 'Image format, ' + summary.textContent);
    for (const option of menu.children) option.setAttribute('aria-pressed', String(option.value === select.value));
  };
  for (const option of select.options) {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.value = option.value;
    choice.textContent = option.text;
    choice.onclick = () => {
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles:true }));
      picker.open = false;
      summary.focus();
    };
    menu.append(choice);
  }
  select.hidden = true;
  if (select.parentElement.tagName === 'LABEL') select.parentElement.after(picker);
  else select.after(picker);
  picker.append(summary, menu);
  picker.addEventListener('toggle', () => {
    picker.classList.toggle('opens-up', window.innerHeight - summary.getBoundingClientRect().bottom < 125 && summary.getBoundingClientRect().top > 125);
  });
  select.addEventListener('change', sync);
  select.addEventListener('format-loaded', sync);
  sync();
  document.addEventListener('click', e => { if (!picker.contains(e.target)) picker.open = false; });
  picker.addEventListener('keydown', e => {
    if (e.key === 'Escape' && picker.open) {
      e.stopPropagation();
      picker.open = false;
      summary.focus();
    }
  });
}
