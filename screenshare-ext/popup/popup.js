const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

let state = {
  authenticated: false,
  captureMode: 'tab',
  history: [],
  historyQuery: '',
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

let authRevision = 0;
async function checkAuth() {
  const revision = ++authRevision;
  const res = await chrome.runtime.sendMessage({ type: 'CHECK_AUTH' }).catch(() => ({}));
  if (revision !== authRevision) return;
  state.authenticated = res?.authenticated;
  if (res?.authenticated) {
    state.account=res.account;
    const key='ai:cloudflare:'+res.account;
    const settings=await chrome.storage.local.get(key).catch(() => ({}));
    if(revision!==authRevision)return;
    $('#ai-permission').checked=!!settings[key];
    showView('main');
    loadSettings();
    loadHistory();
  } else {
    state.account = null;
    const action = await chrome.runtime.sendMessage({ type: 'ACCOUNT_ACTION_STATUS' }).catch(() => null);
    if (revision !== authRevision) return;
    $('#btn-account-retry').hidden = !action?.pending;
    $('#btn-account-retry').textContent = action?.deleting ? 'Finish deleting account' : 'Finish signing out';
    $('#btn-connect').hidden = Boolean(action?.pending);
    const options = $('#view-onboarding .consent-options');
    options.hidden = Boolean(action?.pending);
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
  if (res.success && state.authenticated) {
    state.history = res.captures || [];
    renderHistory();
  }
}

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, (character) => entities[character]);
}

function matchingCaptures(query) {
  return state.history.filter((capture) => {
    const date = new Date(capture.timestamp);
    const isoDate = Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
    return [capture.fileName, capture.folder, date.toLocaleDateString(), isoDate]
      .some((value) => String(value ?? '').toLowerCase().includes(query));
  });
}

function renderHistory() {
  const list = $('#history-list');
  const query = state.historyQuery;
  const captures = matchingCaptures(query);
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

const signInButton = $('#btn-connect');
const signInStatus = $('#sign-in-status');
function showSignInStatus(message, error = false) {
  signInStatus.textContent = message;
  signInStatus.hidden = !message;
  signInStatus.toggleAttribute('data-error', error);
}

signInButton.addEventListener('click', async () => {
  const revision = ++authRevision;
  const spinner = signInButton.querySelector('.account-spinner');
  const mark = signInButton.querySelector('.google-mark');
  signInButton.disabled = true;
  signInButton.setAttribute('aria-busy', 'true');
  spinner.hidden = false;
  mark.style.display = 'none';
  showSignInStatus('Opening the Google account picker…');
  try {
    let ai = $('#consent-ai').checked;
    if (ai && typeof browser !== 'undefined' && browser.runtime.getBrowserInfo) {
      ai = await browser.permissions.request({ data_collection: ['websiteContent'] }).catch(() => false);
    }
    const res = await chrome.runtime.sendMessage({ type: 'STUDIO_SIGN_IN', drive: $('#consent-drive').checked, ai });
    if(revision!==authRevision)return;
    if (res?.success) {
      showSignInStatus('');
      await checkAuth();
      if (state.authenticated) showToast('Signed in to SnapDrop.');
    } else {
      if (res?.code === 'access_denied' && $('#consent-drive').checked) {
        $('#consent-drive').checked = false;
        showSignInStatus('Drive access was declined. Sign in again to capture locally.', true);
      } else showSignInStatus(res?.error || 'Sign-in was cancelled. Try again when you’re ready.', true);
    }
  } catch (err) {
    if (revision === authRevision) showSignInStatus(err.message || 'Could not sign in. Please try again.', true);
  } finally {
    if (revision !== authRevision && !signInStatus.hasAttribute('data-error')) showSignInStatus('');
    spinner.hidden = true;
    mark.style.display = '';
    signInButton.removeAttribute('aria-busy');
    signInButton.disabled = false;
  }
});

$('#ai-permission').onchange = async event => {
  if (!state.authenticated || !state.account) return;
  const toggle = event.target;
  const account = state.account;
  const revision = authRevision;
  let enabled = toggle.checked;
  toggle.disabled = true;
  try {
    if (enabled && typeof browser !== 'undefined' && browser.runtime.getBrowserInfo) {
      enabled = await browser.permissions.request({ data_collection: ['websiteContent'] }).catch(() => false);
    }
    if (revision !== authRevision) return;
    if (enabled) {
      const dialog = $('#ai-consent-dialog');
      dialog.returnValue = 'cancel';
      dialog.showModal();
      await new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
      enabled = dialog.returnValue === 'enable';
    }
    if (revision !== authRevision || account !== state.account) return;
    await chrome.storage.local.set({ ['ai:cloudflare:' + account]: enabled });
    toggle.checked = enabled;
  } catch {
    if (revision !== authRevision) return;
    toggle.checked = !toggle.checked;
    showToast('Could not save the AI setting. Try again.', 'error');
  } finally {
    toggle.disabled = false;
    if (revision === authRevision) toggle.focus();
  }
};

async function finishAccountAction(deleting = false) {
  ++authRevision;
  state.authenticated = false;
  state.history = [];
  state.historyQuery = '';
  $('#history-search').value = '';
  showView('loading');
  try {
    const result = await chrome.runtime.sendMessage({
      type: deleting ? 'DELETE_ACCOUNT' : 'SIGN_OUT',
      clearLegacy: $('#clear-legacy').checked,
    });
    if (!result.success) throw Error(result.error || 'Account action could not finish. Please retry.');
    await checkAuth();
    showToast(deleting ? 'SnapDrop account deleted' : 'Signed out');
  } catch (error) {
    await checkAuth();
    showToast(error.message, 'error');
  }
}

$('#btn-sign-out').onclick = () => finishAccountAction();
$('#btn-account-retry').onclick = () => finishAccountAction($('#btn-account-retry').textContent.includes('deleting'));
$('#btn-delete-account').onclick = () => {
  $('#clear-legacy').checked = false;
  $('#delete-confirm').value = '';
  $('#delete-submit').disabled = true;
  $('#delete-dialog').returnValue = 'cancel';
  $('#delete-dialog').showModal();
};
$('#delete-dialog').addEventListener('close', (event) => {
  if (event.target.returnValue === 'delete' && $('#delete-confirm').value === 'DELETE') void finishAccountAction(true);
});

$('#delete-confirm').oninput = (event) => {
  $('#delete-submit').disabled = event.target.value !== 'DELETE';
};

function syncFormatSegments() {
  const value = $('#setting-format').value;
  for (const button of $$('[data-format]'))
    button.setAttribute('aria-pressed', String(button.dataset.format === value));
}
$('#setting-format').addEventListener('format-loaded', syncFormatSegments);
for (const button of $$('[data-format]')) {
  button.onclick = () => {
    $('#setting-format').value = button.dataset.format;
    syncFormatSegments();
    saveSettings();
  };
}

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
const searchDialog = $('#history-dialog');
const searchField = $('#history-search');
function showSuggestions() {
  const query = searchField.value.trim().toLowerCase();
  const suggestions = matchingCaptures(query).slice(0, 5).map(capture => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = capture.fileName || capture.folder || 'Screenshot';
    button.onclick = () => applyHistorySearch(button.textContent);
    return button;
  });
  $('#history-suggestions').replaceChildren(...suggestions);
}

function applyHistorySearch(query) {
  state.historyQuery = query.trim().toLowerCase();
  searchDialog.close();
  renderHistory();
}

$('#btn-history-search').onclick = () => {
  searchField.value = state.historyQuery;
  searchDialog.showModal();
  searchField.focus();
  showSuggestions();
};
searchDialog.addEventListener('close', () => $('#btn-history-search').focus());
searchField.addEventListener('input', showSuggestions);
searchField.addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); applyHistorySearch(searchField.value); }
});
$('#setting-version').textContent = 'SnapDrop ' + (chrome.runtime.getManifest?.().version || '');
for (const button of ['#btn-report-main']) {
  $(button).addEventListener('click', () => chrome.tabs.create({ url: 'https://sdrop.org/report' }));
}

// ---- Keyboard shortcut ----
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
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
chrome.storage.onChanged.addListener((changes, area)=>{
  if (area !== 'session' || !changes.studioSession) return;
  for (const dialog of $$('dialog[open]')) dialog.close('cancel');
  state.authenticated = false;
  showView('loading');
  checkAuth();
});
checkAuth();
