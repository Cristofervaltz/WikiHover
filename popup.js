/**
 * WikiHover: Settings Popup Controller
 * upravlyaem nastroykami cherez chrome.storage.sync
 */

const AVAILABLE_LANGS = [
  { code: 'en', label: 'EN', name: 'English', locked: true },
  { code: 'ru', label: 'RU', name: 'Russian' },
  { code: 'de', label: 'DE', name: 'German' },
  { code: 'fr', label: 'FR', name: 'French' },
  { code: 'es', label: 'ES', name: 'Spanish' },
  { code: 'zh', label: 'ZH', name: 'Chinese' },
  { code: 'ja', label: 'JA', name: 'Japanese' },
  { code: 'uk', label: 'UK', name: 'Ukrainian' },
  { code: 'it', label: 'IT', name: 'Italian' },
  { code: 'pt', label: 'PT', name: 'Portuguese' },
  { code: 'pl', label: 'PL', name: 'Polish' },
  { code: 'tr', label: 'TR', name: 'Turkish' }
];

const DEFAULT_SETTINGS = {
  triggerMode: 'hover_btn', // 'hover_btn' | 'instant_card' | 'shift_hover' | 'links_only'
  activeLanguages: ['en', 'ru'], // spisok aktivnyh yazykov
  theme: 'auto',             // 'auto' | 'dark' | 'light'
  blacklistedDomains: []     // saity gde nado vykluchit
};

let currentSettings = { ...DEFAULT_SETTINGS };
let saveTimeout = null;

// startuem kogda dom gotov
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  attachEventListeners();
});

// gruzim nastroiki iz oblaka
async function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
      currentSettings = { ...DEFAULT_SETTINGS, ...stored };
      if (!Array.isArray(currentSettings.activeLanguages) || currentSettings.activeLanguages.length === 0) {
        currentSettings.activeLanguages = ['en', 'ru'];
      }
      if (!currentSettings.activeLanguages.includes('en')) {
        currentSettings.activeLanguages.unshift('en');
      }
      applySettingsToUI();
      resolve();
    });
  });
}

// raskidyvaem znacheniya po knopkam i chips
function applySettingsToUI() {
  // 1. radio mode
  const radio = document.querySelector(`input[name="triggerMode"][value="${currentSettings.triggerMode}"]`);
  if (radio) radio.checked = true;

  // 2. renderim setku yazykov
  renderLanguageChips();

  // 3. tema
  document.getElementById('theme-select').value = currentSettings.theme || 'auto';

  // 4. renderim spisok blacklist
  renderBlacklist();
}

// renderim chips dlya vybora yazykov
function renderLanguageChips() {
  const container = document.getElementById('lang-chips-grid');
  container.innerHTML = '';

  const activeSet = new Set(currentSettings.activeLanguages || ['en', 'ru']);
  activeSet.add('en'); // en vsegda aktivny

  AVAILABLE_LANGS.forEach(lang => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = activeSet.has(lang.code);
    btn.className = `lang-chip ${isActive ? 'active' : ''} ${lang.locked ? 'locked' : ''}`;
    btn.setAttribute('data-lang', lang.code);
    btn.title = lang.name;

    btn.innerHTML = `
      <span class="lang-chip-check">${isActive ? '✓' : '+'}</span>
      <span>${lang.label}</span>
    `;

    if (!lang.locked) {
      btn.addEventListener('click', () => {
        if (activeSet.has(lang.code)) {
          activeSet.delete(lang.code);
        } else {
          activeSet.add(lang.code);
        }
        currentSettings.activeLanguages = Array.from(activeSet);
        if (!currentSettings.activeLanguages.includes('en')) {
          currentSettings.activeLanguages.unshift('en');
        }
        renderLanguageChips();
        saveSettings();
      });
    }

    container.appendChild(btn);
  });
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

  // vibor temy
  document.getElementById('theme-select').addEventListener('change', (e) => {
    currentSettings.theme = e.target.value;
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
  }, 1000);
}

function escapeHtml(str) {
  if (!str) return '';
  // teper sovpadaet s content.js — ekraniruem i odinarnuyu kavychku tozhe
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
