const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

let state = {
  authenticated: false,
  captureMode: 'tab',
  history: [],
  historyQuery: '',
  historyFilter: 'all',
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
  const icon = type === 'success' ? '#toast-success-icon' : '#toast-error-icon';
  toast.append($(icon).content.cloneNode(true));
  const label = document.createElement('span');
  label.textContent = message;
  toast.append(label);
  container.appendChild(toast);
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  const start = () => setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 180);
  }, 4000);
  let timer = start();
  toast.onpointerenter = () => clearTimeout(timer);
  toast.onpointerleave = () => { timer = start(); };
}

let authRevision = 0;
async function checkAuth() {
  const revision = ++authRevision;
  const res = await chrome.runtime.sendMessage({ type: 'CHECK_AUTH' }).catch(() => ({ unavailable: true }));
  if (revision !== authRevision) return;
  state.authenticated = res?.authenticated;
  if (res?.unavailable) {
    showView('reconnect');
  } else if (res?.authenticated) {
    state.account=res.account;
    const key='ai:cloudflare:'+res.account;
    const settings=await chrome.storage.local.get(key).catch(() => ({}));
    if(revision!==authRevision)return;
    $('#ai-permission').checked=!!settings[key];
    showView('main');
    loadSettings();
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
  updateFolderPath();
  $('#setting-format').dispatchEvent(new Event('format-loaded'));
}

async function loadHistory() {
  const list = $('#history-list');
  const revision = authRevision;
  list.setAttribute('aria-busy', 'true');
  const skeleton = document.createElement('div');
  skeleton.className = 'history-skeleton';
  skeleton.setAttribute('role', 'status');
  skeleton.setAttribute('aria-label', 'Loading captures');
  list.replaceChildren(skeleton);
  try {
    const res = await chrome.runtime.sendMessage({ type: 'GET_HISTORY' });
    if (revision !== authRevision || !state.authenticated) return;
    if (!res?.success) throw Error('Could not load captures.');
    state.history = res.captures || [];
    renderHistory();
  } catch {
    if (revision !== authRevision) return;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'settings-ghost';
    retry.textContent = 'Could not load captures. Retry';
    retry.onclick = loadHistory;
    list.replaceChildren(retry);
  } finally {
    if (revision === authRevision) list.removeAttribute('aria-busy');
  }
}

function dateGroup(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const week = new Date(today);
  week.setDate(today.getDate() - (today.getDay() + 6) % 7);
  if (date >= today) return 'Today';
  if (date >= yesterday) return 'Yesterday';
  if (date >= week) return 'This week';
  return 'Earlier';
}

function isVideo(capture) {
  return String(capture.format).startsWith('video/') || /\.webm$/i.test(capture.fileName ?? '');
}

function matchingCaptures(query, filter = state.historyFilter) {
  return state.history.filter(capture => {
    const date = new Date(capture.timestamp);
    const isoDate = Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
    if (filter === 'images' && isVideo(capture) || filter === 'videos' && !isVideo(capture)) return false;
    if (filter === 'today' && dateGroup(date) !== 'Today') return false;
    if (filter === 'week') {
      const monday = new Date();
      monday.setHours(0, 0, 0, 0);
      monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
      if (!(date >= monday)) return false;
    }
    return [capture.fileName, capture.folder, date.toLocaleDateString(), isoDate]
      .some(value => String(value ?? '').toLowerCase().includes(query));
  });
}

function renderHistory() {
  const list = $('#history-list');
  const query = state.historyQuery;
  const captures = matchingCaptures(query);
  if (!captures.length) {
    const empty = $('#history-empty-template').content.cloneNode(true);
    empty.querySelector('span').textContent = query || state.historyFilter !== 'all' ? 'No matching captures' : 'No captures yet';
    if (!query && state.historyFilter === 'all') {
      const capture = document.createElement('button');
      capture.className = 'settings-ghost';
      capture.textContent = 'Capture screenshot';
      capture.onclick = startCapture;
      empty.firstElementChild.append(capture);
    }
    list.replaceChildren(empty);
    return;
  }

  const template = $('#history-item-template');
  const grouped = new Map();
  const formats = { 'image/webp': 'WebP', 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/jpg': 'JPG' };
  for (const capture of captures) {
    const row = template.content.cloneNode(true);
    const date = new Date(capture.timestamp);
    const group = dateGroup(date);
    if (!grouped.has(group)) grouped.set(group, []);
    const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (/^data:image\//i.test(capture.thumbDataUrl ?? '')) row.querySelector('.history-thumb').src = capture.thumbDataUrl;
    const filename = row.querySelector('.history-filename');
    const name = capture.fileName || 'Screenshot';
    const tail = Math.min(16, Math.ceil(name.length / 2));
    const lead = document.createElement('span');
    lead.textContent = name.slice(0, -tail);
    const suffix = document.createElement('span');
    suffix.textContent = name.slice(-tail);
    filename.append(lead, suffix);
    filename.title = name;
    filename.setAttribute('aria-label', name);
    const day = group === 'Today' || group === 'Yesterday' ? group : date.toLocaleDateString([], { day: 'numeric', month: 'short' });
    row.querySelector('.history-meta span').textContent = day + ', ' + time;
    const badge = row.querySelector('.history-badge');
    const video = isVideo(capture);
    badge.textContent = video ? 'WebM · Video' : formats[capture.format?.split(';')[0]] || 'Image';
    if (video) {
      badge.classList.add('history-video');
      row.querySelector('.history-type').textContent = '▶';
    }
    const copy = row.querySelector('.copy-history');
    const link = row.querySelector('.open-history');
    if (!capture.link) copy.hidden = true;
    try {
      if (new URL(capture.link).origin === 'https://drive.google.com') {
        link.href = capture.link;
        link.hidden = false;
      }
    } catch { /* Only expose recognised Drive links as navigation. */ }
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(capture.link);
        copy.dataset.copied = 'true';
        setTimeout(() => delete copy.dataset.copied, 900);
        showToast('Link copied to clipboard');
      } catch {
        showToast('Failed to copy link', 'error');
      }
    };
    grouped.get(group).push(row);
  }
  const sections = ['Today', 'Yesterday', 'This week', 'Earlier'].filter(group => grouped.has(group)).map(group => {
    const section = document.createElement('section');
    const heading = document.createElement('h2');
    heading.className = 'history-day';
    heading.textContent = group;
    section.append(heading, ...grouped.get(group));
    return section;
  });
  list.replaceChildren(...sections);
}



async function startCapture(event) {
  const buttons = $$('[data-capture]');
  if (buttons[0].disabled) return;
  buttons.forEach(button => { button.disabled = true; });
  try {
    const result = await chrome.runtime.sendMessage({ type: event.currentTarget.dataset.capture === 'area' ? 'OPEN_AREA' : 'OPEN_EDITOR' });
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
  state.historyFilter = 'all';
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
  $('#format-help').textContent = { 'image/webp': 'Efficient file size', 'image/png': 'Lossless', 'image/jpeg': 'Widely compatible' }[value] || '';
  $('#format-segments').style.setProperty('--selected-format', String(['image/webp', 'image/png', 'image/jpeg'].indexOf(value)));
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
function updateFolderPath() {
  const segments = ($('#setting-folder').value.trim() || 'snapdrop/photos').split('/').filter(Boolean);
  $('#folder-path').textContent = ['My Drive', ...segments].join(' › ');
}
let settingsNotice;
let settingsRevision = 0;
async function saveSettings() {
  const revision = ++settingsRevision;
  const settings = {
    defaultFolder: $('#setting-folder').value.trim() || 'snapdrop/photos',
    defaultFormat: $('#setting-format').value,
  };
  try {
    const result = await chrome.runtime.sendMessage({ type: 'SAVE_SETTINGS', settings });
    if (!result?.success) throw Error('Could not save settings.');
    if (revision !== settingsRevision) return;
    state.settings = settings;
    $('#settings-saved').textContent = 'Saved ✓';
    clearTimeout(settingsNotice);
    settingsNotice = setTimeout(() => { $('#settings-saved').textContent = ''; }, 1800);
  } catch {
    if (revision === settingsRevision) showToast('Could not save settings. Try again.', 'error');
  }
}

$('#setting-folder').addEventListener('input', updateFolderPath);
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
let paletteFilter = 'all';
let paletteIndex = -1;
function showSuggestions() {
  paletteIndex = -1;
  const query = searchField.value.trim().toLowerCase();
  const suggestions = matchingCaptures(query, paletteFilter).slice(0, 8).map(capture => {
    const button = document.createElement('button');
    button.type = 'button';
    const name = capture.fileName || capture.folder || 'Screenshot';
    const thumbnail = document.createElement('img');
    thumbnail.alt = '';
    if (/^data:image\//i.test(capture.thumbDataUrl ?? '')) thumbnail.src = capture.thumbDataUrl;
    const details = document.createElement('span');
    const label = document.createElement('strong');
    const start = query ? name.toLowerCase().indexOf(query) : -1;
    if (start !== -1) {
      const match = document.createElement('mark');
      match.textContent = name.slice(start, start + query.length);
      label.append(name.slice(0, start), match, name.slice(start + query.length));
    } else label.textContent = name;
    const meta = document.createElement('small');
    meta.textContent = [capture.folder, new Date(capture.timestamp).toLocaleDateString()].filter(Boolean).join(' · ');
    details.append(label, meta);
    button.append(thumbnail, details);
    button.onclick = () => applyHistorySearch(name);
    return button;
  });
  const results = $('#history-suggestions');
  results.replaceChildren(...suggestions);
  if (!suggestions.length) results.textContent = 'No matching captures. Try a different name, folder, or date.';
}

function applyHistorySearch(query) {
  state.historyQuery = query.trim().toLowerCase();
  state.historyFilter = paletteFilter;
  searchDialog.close();
  renderHistory();
}

function updatePaletteFilter(value) {
  paletteFilter = value;
  for (const chip of $$('[data-filter]')) chip.setAttribute('aria-pressed', String(chip.dataset.filter === value));
  showSuggestions();
}

for (const chip of $$('[data-filter]')) chip.onclick = () => {
  updatePaletteFilter(chip.dataset.filter);
  searchField.focus();
};
$('#btn-history-search').onclick = () => {
  searchField.value = state.historyQuery;
  searchDialog.showModal();
  searchField.focus();
  updatePaletteFilter(state.historyFilter);
};
searchDialog.addEventListener('close', () => $('#btn-history-search').focus());
searchField.addEventListener('input', showSuggestions);
searchField.addEventListener('keydown', event => {
  const items = [...$$('#history-suggestions button')];
  if (event.key === 'Enter') {
    event.preventDefault();
    if (paletteIndex >= 0) items[paletteIndex]?.click();
    else applyHistorySearch(searchField.value);
  }
  if (!items.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  const direction = event.key === 'ArrowDown' ? 1 : -1;
  paletteIndex = paletteIndex < 0 && direction < 0 ? items.length - 1 : (paletteIndex + direction + items.length) % items.length;
  for (const [index, item] of items.entries()) item.toggleAttribute('data-active', index === paletteIndex);
  items[paletteIndex].scrollIntoView({ block: 'nearest' });
  items[paletteIndex].focus();
});
$('#history-suggestions').addEventListener('keydown', event => {
  if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  const items = [...$$('#history-suggestions button')];
  if (!items.includes(document.activeElement)) return;
  event.preventDefault();
  const direction = event.key === 'ArrowDown' ? 1 : -1;
  paletteIndex = (items.indexOf(document.activeElement) + direction + items.length) % items.length;
  for (const [index, item] of items.entries()) item.toggleAttribute('data-active', index === paletteIndex);
  items[paletteIndex].focus();
});
const version = chrome.runtime.getManifest?.().version;
$('#setting-version').textContent = version ? 'v' + version : 'SnapDrop';
$('#btn-reconnect').onclick = () => { showView('loading'); void checkAuth(); };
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
  if (area !== 'local' || !changes.studioSession) return;
  for (const dialog of $$('dialog[open]')) dialog.close('cancel');
  state.authenticated = false;
  showView('loading');
  checkAuth();
});
checkAuth();
