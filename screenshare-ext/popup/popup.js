const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

let state = {
  authenticated: false,
  captureMode: 'tab',
  history: [],
  settings: {},
};

function showView(id) {
  $$('.view').forEach((v) => v.classList.add('hidden'));
  $(`#view-${id}`).classList.remove('hidden');
}

function showToast(message, type = 'success') {
  const container = $('#toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icon = type === 'success'
    ? '<svg class="toast-icon" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 8l3 3 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<svg class="toast-icon" width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path d="M8 5v3M8 10.5v.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  toast.innerHTML = icon;
  const label = document.createElement('span');
  label.textContent = message;
  toast.append(label);
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 250);
  }, 3000);
}

async function checkAuth() {
  const res = await chrome.runtime.sendMessage({ type: 'CHECK_AUTH' });
  state.authenticated = res.authenticated;
  if (res.authenticated) {
    showView('main');
    loadSettings();
    loadHistory();
  } else {
    showView('onboarding');
  }
}

async function getSettings() {
  const res = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
  if (res.success) {
    state.settings = res.settings;
    return res.settings;
  }
  return {
    defaultFolder: 'snapdrop/photos',
    defaultFormat: 'image/webp',
    linkFormat: 'direct',
    captureMode: 'tab',
  };
}

async function loadSettings() {
  const settings = await getSettings();
  const format = settings.defaultFormat === 'image/jpg' ? 'image/jpeg' : settings.defaultFormat;
  const supportedFormat = ['image/png', 'image/jpeg', 'image/webp'].includes(format) ? format : 'image/png';
  $('#setting-folder') && ($('#setting-folder').value = settings.defaultFolder);
  $('#setting-format').value = supportedFormat;
  $('#setting-format').dispatchEvent(new Event('format-loaded'));
}

async function loadHistory() {
  const res = await chrome.runtime.sendMessage({ type: 'GET_HISTORY' });
  if (res.success) {
    state.history = res.captures || [];
    renderHistory();
  }
}

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, (character) => entities[character]);
}

function renderHistory() {
  const list = $('#history-list');
  const query = $('#history-search').value.trim().toLowerCase();
  const captures = state.history.filter((capture) => {
    const date = new Date(capture.timestamp);
    const isoDate = Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
    return [capture.fileName, capture.folder, date.toLocaleDateString(), isoDate]
      .some((value) => String(value ?? '').toLowerCase().includes(query));
  });
  if (!captures.length) {
    list.innerHTML = `
      <div class="history-empty">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="12" stroke="#d1d5db" stroke-width="2"/><path d="M16 10v6l4 2" stroke="#d1d5db" stroke-width="2" stroke-linecap="round"/></svg>
        <span>${query ? 'No matching captures' : 'No captures yet'}</span>
      </div>`;
    return;
  }
  list.innerHTML = captures.map((c) => {
    const date = new Date(c.timestamp);
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const fmt = (c.format || '').replace('image/', '').toUpperCase();
    return `
      <div class="history-item">
        <img class="history-thumb" src="${escapeHtml(c.thumbDataUrl)}" alt="" loading="lazy">
        <div class="history-info">
          <div class="history-filename">${escapeHtml(c.fileName || 'Screenshot')}</div>
          <div class="history-meta">
            <span>${escapeHtml(date.toLocaleDateString())} ${escapeHtml(timeStr)}</span>
            <span class="history-badge">${escapeHtml(fmt)}</span>
          </div>
        </div>
        <div class="history-actions">
          <button class="btn-ghost-sm copy-history" data-link="${escapeHtml(c.link)}" title="Copy link">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2" y="4" width="8" height="9" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M4 4V2a1 1 0 011-1h6a1 1 0 011 1v7" stroke="currentColor" stroke-width="1.2"/></svg>
          </button>
        </div>
      </div>`;
  }).join('');

  list.querySelectorAll('.copy-history').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const link = btn.dataset.link;
      try {
        await navigator.clipboard.writeText(link);
        showToast('Link copied to clipboard');
      } catch {
        showToast('Failed to copy link', 'error');
      }
    });
  });
}



async function startCapture() {
  const buttons = $$('[data-capture]');
  if (buttons[0].disabled) return;
  buttons.forEach(button => { button.disabled = true; });
  try {
    const result = await chrome.runtime.sendMessage({ type: 'OPEN_EDITOR' });
    if (!result.success) throw new Error(result.error || 'Capture failed. Try a regular browser tab.');
    window.close();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    buttons.forEach(button => { button.disabled = false; });
  }
}

$$('[data-capture]').forEach(button => button.addEventListener('click', startCapture));
$$('[data-record]').forEach(button => button.addEventListener('click', async () => {
  try {
    const result = await chrome.runtime.sendMessage({ type: 'OPEN_RECORDER' });
    if (!result.success) throw new Error(result.error);
    window.close();
  } catch (error) {
    showToast(error.message, 'error');
  }
}));

// ---- Connect button (shows Google account picker) ----
$('#btn-connect').addEventListener('click', async () => {
  try {
    showToast('Opening Google account picker...', 'success');
    const res = await chrome.runtime.sendMessage({ type: 'CONNECT_DRIVE' });
    if (res.success) {
      state.authenticated = true;
      showView('main');
      loadSettings();
      loadHistory();
      showToast('Google Drive connected!');
    } else {
      showToast(res.error || 'Connection cancelled', 'error');
    }
  } catch (err) {
    showToast(err.message || 'Connection failed', 'error');
  }
});

// ---- Sign out ----
$('#btn-sign-out').addEventListener('click', async () => {
  const res = await chrome.runtime.sendMessage({ type: 'SIGN_OUT' });
  if (res.success) {
    state.authenticated = false;
    showView('onboarding');
    showToast('Disconnected from Google Drive');
  } else {
    showToast(res.error || 'Sign out failed', 'error');
  }
});

// ---- Settings save ----
function saveSettings() {
  const settings = {
    defaultFolder: $('#setting-folder').value.trim() || 'snapdrop/photos',
    defaultFormat: $('#setting-format').value,
  };
  chrome.runtime.sendMessage({ type: 'SAVE_SETTINGS', settings });
  state.settings = settings;
}

$('#setting-folder').addEventListener('change', saveSettings);
$('#setting-format').addEventListener('change', saveSettings);

// ---- Navigation ----
$('#btn-history').addEventListener('click', () => {
  loadHistory();
  showView('history');
});

$('#btn-settings').addEventListener('click', () => {
  loadSettings();
  showView('settings');
});

$('#btn-back-main').addEventListener('click', () => showView('main'));
$('#btn-back-main2').addEventListener('click', () => showView('main'));
$('#history-search').addEventListener('input', renderHistory);
for (const button of ['#btn-report-main', '#btn-report-onboarding']) {
  $(button).addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL('report/index.html') }));
}

// ---- Keyboard shortcut ----
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const main = $('#view-main');
    if (main.classList.contains('hidden')) {
      showView(state.authenticated ? 'main' : 'onboarding');
    }
  }
  if (e.key === 'Enter' && !$('#view-main').classList.contains('hidden')) {
    const active = document.activeElement;
    if (active !== document.body) return;
    startCapture();
  }
});

// ---- Init ----
checkAuth();
