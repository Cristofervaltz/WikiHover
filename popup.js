/**
 * WikiHover: Settings Popup Controller
 * upravlyaem nastroykami cherez chrome.storage.sync
 */

// default nastroyki esli nichego net
const DEFAULT_SETTINGS = {
  triggerMode: 'hover_btn', // 'hover_btn' | 'instant_card' | 'shift_hover' | 'links_only'
  defaultLang: 'auto',       // 'auto' | 'en' | 'ru'
  theme: 'auto',             // 'auto' | 'dark' | 'light'
  blacklistedDomains: []     // saity gde nado vykluchit
};

let currentTabHostname = '';
let currentSettings = { ...DEFAULT_SETTINGS };
let saveTimeout = null;

// startuem kogda dom gotov
document.addEventListener('DOMContentLoaded', async () => {
  await loadCurrentTab();
  await loadSettings();
  attachEventListeners();
});

// uznaem gde sidit yuzer
async function loadCurrentTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      try {
        const url = new URL(tab.url);
        currentTabHostname = url.hostname.toLowerCase();
        document.getElementById('site-hostname').textContent = currentTabHostname;
      } catch {
        // poch ne rabotaet - potomu chto sluzhebnaya vkladka
        currentTabHostname = '';
        document.getElementById('site-hostname').textContent = 'Служебная страница';
        document.getElementById('site-toggle-btn').style.display = 'none';
      }
    }
  } catch {
    currentTabHostname = '';
  }
}

// gruzim nastroiki iz oblaka
async function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
      currentSettings = { ...DEFAULT_SETTINGS, ...stored };
      applySettingsToUI();
      resolve();
    });
  });
}

// raskidyvaem znacheniya po knopkam i radio
function applySettingsToUI() {
  // 1. radio mode
  const radio = document.querySelector(`input[name="triggerMode"][value="${currentSettings.triggerMode}"]`);
  if (radio) radio.checked = true;

  // 2. selecty
  document.getElementById('default-lang-select').value = currentSettings.defaultLang || 'auto';
  document.getElementById('theme-select').value = currentSettings.theme || 'auto';

  // 3. status tekushego saita
  updateSiteToggleUI();

  // 4. renderim spisok blacklist
  renderBlacklist();
}

// obnovlyaem knopku vkl/vykl dlya saita
function updateSiteToggleUI() {
  const btn = document.getElementById('site-toggle-btn');
  const text = document.getElementById('site-toggle-text');
  if (!currentTabHostname) return;

  const isBlocked = currentSettings.blacklistedDomains.includes(currentTabHostname);
  if (isBlocked) {
    btn.classList.add('is-disabled');
    text.textContent = 'Disabled';
  } else {
    btn.classList.remove('is-disabled');
    text.textContent = 'Active';
  }
}

// risuem blacklist domeny
function renderBlacklist() {
  const list = document.getElementById('domain-list');
  const count = document.getElementById('blacklist-count');
  list.innerHTML = '';

  const domains = currentSettings.blacklistedDomains || [];
  count.textContent = domains.length;

  domains.forEach((dom) => {
    const li = document.createElement('li');
    li.className = 'domain-item';
    li.innerHTML = `
      <span>${escapeHtml(dom)}</span>
      <button type="button" class="domain-remove-btn" data-domain="${escapeHtml(dom)}" title="Udalit">&times;</button>
    `;
    list.appendChild(li);
  });
}

// naveshivaem clicki i changi
function attachEventListeners() {
  // pereklyuchenie rezhima triggera
  document.getElementById('trigger-mode-group').addEventListener('change', (e) => {
    if (e.target.name === 'triggerMode') {
      currentSettings.triggerMode = e.target.value;
      saveSettings();
    }
  });

  // vibor yazyka
  document.getElementById('default-lang-select').addEventListener('change', (e) => {
    currentSettings.defaultLang = e.target.value;
    saveSettings();
  });

  // vibor temy
  document.getElementById('theme-select').addEventListener('change', (e) => {
    currentSettings.theme = e.target.value;
    saveSettings();
  });

  // toggle tekushego domena v blacklist
  document.getElementById('site-toggle-btn').addEventListener('click', () => {
    if (!currentTabHostname) return;
    const idx = currentSettings.blacklistedDomains.indexOf(currentTabHostname);
    if (idx > -1) {
      currentSettings.blacklistedDomains.splice(idx, 1);
    } else {
      currentSettings.blacklistedDomains.push(currentTabHostname);
    }
    updateSiteToggleUI();
    renderBlacklist();
    saveSettings();
  });

  // ruchnoe dobavlenie domena
  const addBtn = document.getElementById('add-domain-btn');
  const input = document.getElementById('add-domain-input');

  const handleAddDomain = () => {
    let val = input.value.trim().toLowerCase();
    val = val.replace(/^https?:\/\//, '').split('/')[0].split(':')[0];
    if (val && !currentSettings.blacklistedDomains.includes(val)) {
      currentSettings.blacklistedDomains.push(val);
      input.value = '';
      updateSiteToggleUI();
      renderBlacklist();
      saveSettings();
    }
  };

  addBtn.addEventListener('click', handleAddDomain);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAddDomain();
  });

  // udalenie iz spiska
  document.getElementById('domain-list').addEventListener('click', (e) => {
    const removeBtn = e.target.closest('.domain-remove-btn');
    if (removeBtn) {
      const dom = removeBtn.getAttribute('data-domain');
      currentSettings.blacklistedDomains = currentSettings.blacklistedDomains.filter(d => d !== dom);
      updateSiteToggleUI();
      renderBlacklist();
      saveSettings();
    }
  });
}

// sohranyaem v storage sync
function saveSettings() {
  chrome.storage.sync.set(currentSettings, () => {
    showSaveIndicator();
  });
}

// pokazat plashku Saved
function showSaveIndicator() {
  const el = document.getElementById('save-status');
  el.classList.add('show');
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    el.classList.remove('show');
  }, 1200);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
