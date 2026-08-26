/**
 * WikiHover: Wikipedia Hovercards & Knowledge Copilot
 * kontent script dlya veba i ai chatov (MV3)
 */

(() => {
  'use strict';

  // default nastroiki usera
  const DEFAULT_SETTINGS = {
    triggerMode: 'hover_btn', // 'hover_btn' | 'instant_card' | 'shift_hover' | 'links_only'
    activeLanguages: ['en', 'ru'], // spisok vybrannyh yazykov
    theme: 'auto',             // 'auto' | 'dark' | 'light'
    blacklistedDomains: []     // spisok zapreshennyh saitov
  };

  let userSettings = { ...DEFAULT_SETTINGS };
  const currentHostname = window.location.hostname.toLowerCase();

  // taimingi i lru kesh chtoby ne dudosyt api wiki
  const HOVER_DELAY = 120; // bistro otkryvaem po hoveru
  const HIDE_DELAY = 450;  // dlya zaderzhki pered zakrytiem
  const CACHE_MAX_SIZE = 350; // max 350 statei v ram
  const summaryCache = new Map();

  // stop-slova chtoby ne triggernut na musor i soyuzy
  const STOPWORDS = new Set([
    // ru stop slova
    'наиболее', 'однако', 'который', 'которая', 'которое', 'которые', 'является', 'являются',
    'поэтому', 'также', 'тоже', 'очень', 'кроме', 'между', 'через', 'после', 'перед', 'только',
    'почти', 'если', 'чтобы', 'когда', 'где', 'куда', 'почему', 'зачем', 'сколько', 'этот',
    'эта', 'это', 'эти', 'тот', 'та', 'то', 'те', 'такой', 'такая', 'такое', 'такие',
    'каждый', 'всякий', 'весь', 'вся', 'все', 'сам', 'свой', 'наш', 'ваш', 'его', 'её',
    'их', 'более', 'менее', 'самый', 'самая', 'самое', 'самые', 'даже', 'ведь', 'вот',
    'уже', 'ещё', 'лишь', 'чуть', 'разве', 'неужели', 'как', 'так', 'туда', 'сюда', 'здесь',
    'тут', 'там', 'везде', 'нигде', 'никогда', 'всегда', 'иногда', 'часто', 'редко', 'сейчас',
    'теперь', 'тогда', 'потом', 'затем', 'точка', 'точки', 'пример', 'примеры', 'шаг', 'шаги',
    // eng stop slova
    'the', 'a', 'an', 'and', 'or', 'but', 'nor', 'so', 'yet', 'for', 'at', 'by', 'from',
    'in', 'into', 'of', 'off', 'on', 'onto', 'out', 'over', 'to', 'up', 'with', 'about',
    'above', 'across', 'after', 'against', 'along', 'among', 'around', 'before', 'behind',
    'below', 'beneath', 'beside', 'between', 'beyond', 'during', 'except', 'inside', 'near',
    'outside', 'past', 'since', 'through', 'throughout', 'toward', 'towards', 'under',
    'underneath', 'until', 'upon', 'within', 'without', 'is', 'are', 'was', 'were', 'be',
    'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'would',
    'should', 'could', 'shall', 'will', 'can', 'may', 'might', 'must', 'that', 'which',
    'who', 'whom', 'whose', 'this', 'these', 'those', 'what', 'whatever', 'whichever',
    'whoever', 'whomever', 'each', 'every', 'either', 'neither', 'all', 'both', 'few',
    'many', 'several', 'some', 'any', 'none', 'one', 'two', 'more', 'most', 'other',
    'another', 'such', 'much', 'own', 'same', 'very', 'too', 'also', 'just', 'only',
    'quite', 'almost', 'rather', 'really', 'already', 'always', 'never', 'sometimes',
    'often', 'usually', 'seldom', 'rarely', 'once', 'twice', 'here', 'there', 'now',
    'then', 'soon', 'later', 'today', 'tomorrow', 'yesterday', 'ago', 'still', 'why',
    'how', 'when', 'where', 'because', 'although', 'unless', 'while', 'whereas', 'though',
    'even', 'despite', 'point', 'points', 'word', 'words', 'example', 'examples', 'note', 'step'
  ]);

  let activeAnchor = null;
  let hoverTimeout = null;
  let hideTimeout = null;
  let selectionHoverTimeout = null;
  let shiftHoverTimeout = null;
  let cardElement = null;
  let selectionBtnElement = null;
  let currentAbortController = null;
  let isMouseOverCard = false;
  let isMouseOverSelectionBtn = false;
  let isCardSticky = false;
  let currentSelectionText = '';
  let currentSelectionRect = null;

  // podtyagivaem nastroiki iz storage
  initSettings();

  function initSettings() {
    try {
      chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
        userSettings = { ...DEFAULT_SETTINGS, ...stored };
      });

      // slushaem esli yuzer pomenyal nastroiki v popape
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'sync') {
          for (const key in changes) {
            userSettings[key] = changes[key].newValue;
          }
          // esli sait zablokirovali pryachem kartochku nafig
          if (isSiteBlocked()) {
            hideCard(true);
            hideSelectionBtn();
          }
        }
      });
    } catch {
      // poch ne rabotaet - storage nedostupen
    }
  }

  // chekaem blacklist shtoby ne meshat
  function isSiteBlocked() {
    if (!userSettings.blacklistedDomains || userSettings.blacklistedDomains.length === 0) return false;
    return userSettings.blacklistedDomains.some(dom => {
      const d = dom.toLowerCase().trim();
      return currentHostname === d || currentHostname.endsWith('.' + d);
    });
  }

  // bezopasno dekodim uri
  function safeDecode(str) {
    if (!str) return '';
    try {
      return decodeURIComponent(str);
    } catch {
      try {
        return decodeURI(str);
      } catch {
        return str;
      }
    }
  }

  // pervoi bukve delaem caps
  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // avto-opredelenie yazyka teksta
  function detectTextLanguage(text) {
    if (!text) return 'en';
    const active = userSettings.activeLanguages || ['en', 'ru'];

    // kirillica
    if (/[\u0400-\u04FF]/i.test(text)) {
      if (/[єіїґ]/i.test(text) && active.includes('uk')) return 'uk';
      if (active.includes('ru')) return 'ru';
      if (active.includes('uk')) return 'uk';
      return 'ru';
    }
    // kitaiskiy
    if (/[\u4E00-\u9FFF]/i.test(text)) return active.includes('zh') ? 'zh' : 'en';
    // yaponskiy
    if (/[\u3040-\u30FF]/i.test(text)) return active.includes('ja') ? 'ja' : 'en';
    // koreyskiy
    if (/[\uAC00-\uD7AF]/i.test(text)) return active.includes('ko') ? 'ko' : 'en';
    
    // evropeiskie diakritiki
    if (/[äöüß]/i.test(text) && active.includes('de')) return 'de';
    if (/[éàèùâêîôûëïüç]/i.test(text) && active.includes('fr')) return 'fr';
    if (/[áéíóúüñ¿¡]/i.test(text) && active.includes('es')) return 'es';
    if (/[ąćęłńóśźż]/i.test(text) && active.includes('pl')) return 'pl';
    if (/[àèéìíîòóùú]/i.test(text) && active.includes('it')) return 'it';
    if (/[çğışöü]/i.test(text) && active.includes('tr')) return 'tr';
    if (/[ãõáéíóúâêôç]/i.test(text) && active.includes('pt')) return 'pt';

    // po defoltu latinica idet v en
    return 'en';
  }

  // generim spisok knopok yazykov (STROGO to chto vybral yuzer v nastroykah)
  function renderLanguageSwitcherHtml(currentLang, title) {
    let list = userSettings.activeLanguages;
    if (!Array.isArray(list) || list.length === 0) {
      list = ['en', 'ru'];
    }
    // en vsegda pervyi
    const langs = ['en', ...list.filter(l => l.toLowerCase() !== 'en')];
    const cur = (currentLang || 'en').toLowerCase();

    return `
      <div class="wikihover-lang-switcher" data-current-lang="${cur}" data-current-title="${escapeHtml(title)}">
        ${langs.map(l => `
          <button type="button" class="wikihover-lang-btn ${cur === l ? 'active' : ''}" data-target-lang="${l}">
            ${l.toUpperCase()}
          </button>
        `).join('')}
      </div>
    `;
  }

  // tashem mezh-yazykovuyu ssylku iz wiki api
  async function fetchInterlanguageArticle(fromLang, title, targetLang) {
    try {
      const url = `https://${fromLang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title.replace(/ /g, '_'))}&prop=langlinks&lllang=${targetLang}&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      const pages = data.query?.pages;
      if (!pages) return null;
      const pageId = Object.keys(pages)[0];
      return pages[pageId]?.langlinks?.[0]?.['*'] || null;
    } catch {
      // poch ne rabotaet - setevoy sboy
      return null;
    }
  }

  // kachaem kartinku cherez background worker bez cors/csp
  async function fetchImageViaBackground(imageUrl) {
    if (!imageUrl) return null;
    try {
      return new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: 'FETCH_IMAGE', url: imageUrl }, (response) => {
          if (chrome.runtime.lastError || !response || !response.success) {
            resolve(null);
          } else {
            resolve(response.dataUrl);
          }
        });
      });
    } catch {
      return null;
    }
  }

  // proverka relevantnosti shtoby ne podsunut kitaiskie familii
  function isRelevantSearchResult(query, hitTitle) {
    const q = query.toLowerCase().trim();
    const h = hitTitle.toLowerCase().trim();

    if (h === q) return true;

    // dropaem spiski
    if (h.startsWith('список') || h.startsWith('list of') || h.includes('фамилии')) {
      return false;
    }

    const qWords = q.split(/\s+/);
    const hWords = h.split(/[\s—\-]+/);

    // dlya 1 slova ne berem dlinnye medicinskie nazvaniya
    if (qWords.length === 1 && hWords.length > 2) {
      return false;
    }

    // koren dolzhen sovpadat hotya by na 3 bukvy
    const minStemLen = Math.min(3, q.length);
    const qStem = q.slice(0, minStemLen);
    
    return hWords.some(w => {
      const wClean = w.replace(/^[«"']+|[»"']+$/g, '');
      return wClean.startsWith(qStem) || q.startsWith(wClean.slice(0, minStemLen));
    });
  }

  // lemmatiaciya i normalizaciya okonchaniy
  function generateMorphologyCandidates(term, lang) {
    const candidates = [];
    const t = term.trim();
    if (!t) return candidates;

    if (lang === 'ru') {
      const words = t.split(/\s+/);
      
      if (words.length === 1) {
        const w = t.toLowerCase();
        const endings = [
          // glagoly i prichastiya
          'ируется', 'ируются', 'ирует', 'ируют', 'яется', 'ается', 'ются', 'утся', 'ятся', 'атся',
          'яет', 'ает', 'ует', 'ет', 'ит', 'ут', 'ют', 'ат', 'ят', 'али', 'или', 'ала', 'ила', 'ать', 'ить', 'еть',
          // sushestvitelnye i prilagatelnye
          'ами', 'ями', 'ому', 'ему', 'ого', 'его', 'ыми', 'ими', 'остью', 'ости',
          'ей', 'ов', 'ев', 'ом', 'ем', 'ам', 'ям', 'ах', 'ях', 'ой', 'ей', 'ую', 'юю', 'ым', 'им',
          'ы', 'и', 'а', 'я', 'у', 'ю', 'е', 'о'
        ];

        for (const end of endings) {
          if (w.endsWith(end) && w.length > end.length + 1) {
            const stem = w.slice(0, -end.length);
            candidates.push(capitalize(stem));
            candidates.push(capitalize(stem + 'ение'));
            candidates.push(capitalize(stem + 'ание'));
            candidates.push(capitalize(stem + 'ация'));
            candidates.push(capitalize(stem + 'ь'));
            candidates.push(capitalize(stem + 'ть'));
            candidates.push(capitalize(stem + 'а'));
            candidates.push(capitalize(stem + 'я'));
            candidates.push(capitalize(stem + 'о'));
            candidates.push(capitalize(stem + 'е'));
            candidates.push(capitalize(stem + 'й'));
            candidates.push(capitalize(stem + 'ый'));
            candidates.push(capitalize(stem + 'ий'));
            candidates.push(capitalize(stem + 'ость'));
            break;
          }
        }
      }
    } else if (lang === 'en') {
      const w = t.toLowerCase();
      // mnozhestvennoe chislo
      if (w.endsWith('ies') && w.length > 4) candidates.push(capitalize(w.slice(0, -3) + 'y'));
      if (w.endsWith('es') && w.length > 3) {
        candidates.push(capitalize(w.slice(0, -2)));
        candidates.push(capitalize(w.slice(0, -1)));
      }
      if (w.endsWith('s') && w.length > 2 && !w.endsWith('ss')) {
        candidates.push(capitalize(w.slice(0, -1)));
      }
      // glagoly i gerundii
      if (w.endsWith('ing') && w.length > 4) {
        const stem = w.slice(0, -3);
        candidates.push(capitalize(stem));
        candidates.push(capitalize(stem + 'e'));
        candidates.push(capitalize(stem + 'tion'));
        candidates.push(capitalize(stem + 'ment'));
      }
      if (w.endsWith('ed') && w.length > 3) {
        const stem = w.slice(0, -2);
        candidates.push(capitalize(stem));
        candidates.push(capitalize(stem + 'e'));
        candidates.push(capitalize(stem + 'ation'));
      }
      // narechiya i prilagatelnye
      if (w.endsWith('ally') && w.length > 5) candidates.push(capitalize(w.slice(0, -4)));
      if (w.endsWith('ly') && w.length > 4) candidates.push(capitalize(w.slice(0, -2)));
      if (w.endsWith('ical') && w.length > 5) {
        candidates.push(capitalize(w.slice(0, -4) + 'y'));
        candidates.push(capitalize(w.slice(0, -4) + 'ics'));
      }
    }

    return candidates;
  }

  // chistim tochki i skobki na koncah
  function cleanWikipediaTitle(rawTitle) {
    let title = safeDecode(rawTitle).trim();

    title = title.split('#')[0].split('?')[0];
    title = title.replace(/^[«"'\(\[\{]+|[»"'\)\]\}]+$/g, '').trim();
    title = title.replace(/[^\p{L}\p{N}\s_]+$/gu, '').trim();
    title = title.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();

    if (title.length > 0) {
      title = capitalize(title);
    }

    return title;
  }

  // razbiraem url statyi v wiki
  function parseWikipediaUrl(urlStr) {
    if (!urlStr) return null;

    try {
      let url;
      if (urlStr.startsWith('//')) {
        url = new URL('https:' + urlStr);
      } else if (urlStr.startsWith('/wiki/')) {
        url = new URL('https://en.wikipedia.org' + urlStr);
      } else {
        url = new URL(urlStr);
      }

      if (!url.hostname.includes('wikipedia.org')) {
        for (const paramName of ['url', 'target', 'q', 'u', 'link']) {
          const nestedUrl = url.searchParams.get(paramName);
          if (nestedUrl && nestedUrl.includes('wikipedia.org')) {
            return parseWikipediaUrl(nestedUrl);
          }
        }
        return null;
      }

      const hostMatch = url.hostname.match(/^([a-z0-9-]+)(?:\.m)?\.wikipedia\.org$/i);
      if (!hostMatch) return null;

      const lang = hostMatch[1].toLowerCase();
      let rawTitle = '';

      if (url.pathname.startsWith('/wiki/')) {
        rawTitle = url.pathname.slice(6);
      } else if (url.searchParams.has('title')) {
        rawTitle = url.searchParams.get('title');
      }

      if (!rawTitle) return null;

      const cleanedTitle = cleanWikipediaTitle(rawTitle);
      if (!cleanedTitle) return null;

      return {
        lang,
        rawTitle,
        title: cleanedTitle,
        canonicalUrl: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(cleanedTitle.replace(/ /g, '_'))}`
      };
    } catch {
      return null;
    }
  }

  // proverka yavlyaetsya li element ssylkoi na wiki
  function getWikipediaAnchor(target) {
    if (!target || !(target instanceof Element)) return null;

    if (target.closest('#wikihover-card') || target.closest('#wikihover-selection-btn')) return null;

    const element = target.closest('a[href*="wikipedia.org"], [data-url*="wikipedia.org"], [data-href*="wikipedia.org"], a[href*="url="], a[href*="target="]');
    if (!element) return null;

    const urlCandidate = element.getAttribute('href') || 
                         element.getAttribute('data-url') || 
                         element.getAttribute('data-href') || 
                         element.href;

    if (!urlCandidate) return null;

    const parsed = parseWikipediaUrl(urlCandidate);
    if (!parsed) return null;

    return { anchor: element, parsed };
  }

  // sozdaem dom element kartochki
  function getOrCreateCard() {
    if (cardElement) return cardElement;

    cardElement = document.createElement('div');
    cardElement.id = 'wikihover-card';
    cardElement.className = 'wikihover-card';
    cardElement.setAttribute('role', 'dialog');
    cardElement.setAttribute('aria-label', 'Wikipedia Preview');

    cardElement.addEventListener('mouseenter', () => {
      isMouseOverCard = true;
      clearTimeout(hideTimeout);
    });

    cardElement.addEventListener('mouseleave', () => {
      isMouseOverCard = false;
      if (!isCardSticky) {
        scheduleHide();
      }
    });

    // krestik i pereklyuchalka yazykov
    cardElement.addEventListener('click', async (e) => {
      if (e.target.closest('.wikihover-close-btn')) {
        e.preventDefault();
        e.stopPropagation();
        hideCard(true); // zakryvaem nasovsem
        return;
      }

      const langBtn = e.target.closest('.wikihover-lang-btn');
      if (langBtn) {
        e.preventDefault();
        e.stopPropagation();
        const targetLang = langBtn.getAttribute('data-target-lang');
        const switcher = langBtn.closest('.wikihover-lang-switcher');
        const currentLang = switcher?.getAttribute('data-current-lang') || 'en';
        const currentTitle = switcher?.getAttribute('data-current-title') || currentSelectionText;

        if (targetLang === currentLang) return;

        renderSkeleton({ lang: targetLang, title: currentTitle });

        try {
          // 1. pryamaya interwiki ssylka iz tekushey statyi
          let targetTitle = await fetchInterlanguageArticle(currentLang, currentTitle, targetLang);
          
          // 2. esli mezhdu yazykami net pryamoi svyazi - perevodim cherez EN kak hub
          if (!targetTitle && currentLang !== 'en') {
            const enTitle = await fetchInterlanguageArticle(currentLang, currentTitle, 'en');
            if (enTitle) {
              if (targetLang === 'en') {
                targetTitle = enTitle;
              } else {
                targetTitle = await fetchInterlanguageArticle('en', enTitle, targetLang);
              }
            }
          }

          // 3. fallback na ishodnyi vydelennyi tekst
          if (!targetTitle) {
            targetTitle = currentSelectionText || currentTitle;
          }

          const summary = await fetchSummary(targetLang, targetTitle);
          if (summary) {
            renderCard(summary);
          }
        } catch (err) {
          renderError({ lang: targetLang, title: currentTitle, canonicalUrl: `https://${targetLang}.wikipedia.org/wiki/${encodeURIComponent(currentTitle)}` }, err.message);
        }
      }
    });

    document.body.appendChild(cardElement);
    return cardElement;
  }

  // zapuskaem poisk po vybrannomu slovu
  async function triggerSelectionLookup(customText, customRect) {
    const textToSearch = customText || currentSelectionText;
    if (!textToSearch) return;

    const lang = detectTextLanguage(textToSearch);
    const cleanTitle = cleanWikipediaTitle(textToSearch);
    if (!cleanTitle) return;

    const parsed = {
      lang,
      rawTitle: cleanTitle,
      title: cleanTitle,
      canonicalUrl: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(cleanTitle.replace(/ /g, '_'))}`
    };

    isCardSticky = true;

    const rect = customRect || currentSelectionRect || {
      top: 100, bottom: 120, left: 100, right: 200, width: 100, height: 20
    };

    const virtualTarget = {
      getBoundingClientRect: () => rect
    };

    activeAnchor = virtualTarget;
    hideSelectionBtn();
    renderSkeleton(parsed);

    try {
      const summary = await fetchSummary(parsed.lang, parsed.title);
      if (summary && activeAnchor === virtualTarget) {
        renderCard(summary);
      }
    } catch (err) {
      if (activeAnchor === virtualTarget) {
        renderError(parsed, err.message);
      }
    }
  }

  // mini knopka [Wiki] nad slovom
  function getOrCreateSelectionBtn() {
    if (selectionBtnElement) return selectionBtnElement;

    selectionBtnElement = document.createElement('button');
    selectionBtnElement.id = 'wikihover-selection-btn';
    selectionBtnElement.className = 'wikihover-selection-btn';
    selectionBtnElement.setAttribute('type', 'button');
    selectionBtnElement.setAttribute('aria-label', 'Search term in Wikipedia');
    selectionBtnElement.innerHTML = `
      <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
        <path d="M12.09 13.064l2.092-6.52h1.864l-3.076 9.072h-1.804l-2.072-6.284-2.072 6.284H5.218L2.142 6.544h1.864l2.092 6.52 1.988-6.52h1.916l2.088 6.52zm8.014 3.492h-1.864l-2.092-6.52-1.988 6.52H12.24l3.076-9.072h1.804l2.072 6.284 2.072-6.284h1.804l-3.076 9.072z" />
      </svg>
      <span>Wiki</span>
    `;

    // otkryvaem po navedeniu myshki
    selectionBtnElement.addEventListener('mouseenter', () => {
      isMouseOverSelectionBtn = true;
      clearTimeout(hideTimeout);
      clearTimeout(selectionHoverTimeout);

      selectionHoverTimeout = setTimeout(() => {
        if (isMouseOverSelectionBtn) {
          triggerSelectionLookup();
        }
      }, 70);
    });

    selectionBtnElement.addEventListener('mouseleave', () => {
      isMouseOverSelectionBtn = false;
      clearTimeout(selectionHoverTimeout);
    });

    // otkryvaem po kliku
    selectionBtnElement.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      clearTimeout(selectionHoverTimeout);
      triggerSelectionLookup();
    });

    document.body.appendChild(selectionBtnElement);
    return selectionBtnElement;
  }

  function showSelectionBtn(rect, text) {
    currentSelectionText = text;
    currentSelectionRect = rect;

    const btn = getOrCreateSelectionBtn();
    btn.classList.toggle('wikihover-dark', isDarkMode());

    const btnWidth = 68;
    const btnHeight = 28;
    let top = rect.top + window.scrollY - btnHeight - 6;
    let left = rect.left + window.scrollX + (rect.width / 2) - (btnWidth / 2);

    if (rect.top < 45) {
      top = rect.bottom + window.scrollY + 6;
    }

    const minLeft = window.scrollX + 12;
    const maxLeft = window.scrollX + document.documentElement.clientWidth - btnWidth - 12;
    left = Math.max(minLeft, Math.min(left, maxLeft));

    btn.style.top = `${Math.round(top)}px`;
    btn.style.left = `${Math.round(left)}px`;
    btn.classList.add('wikihover-btn-visible');
  }

  function hideSelectionBtn() {
    clearTimeout(selectionHoverTimeout);
    if (selectionBtnElement) {
      selectionBtnElement.classList.remove('wikihover-btn-visible');
    }
  }

  // chekaem temnuyu temu (uchityvaem nastroyki usera)
  function isDarkMode() {
    if (userSettings.theme === 'dark') return true;
    if (userSettings.theme === 'light') return false;

    const root = document.documentElement;
    const body = document.body;

    if (
      root.classList.contains('dark') ||
      body.classList.contains('dark') ||
      root.classList.contains('theme-dark') ||
      body.classList.contains('theme-dark') ||
      root.getAttribute('data-theme') === 'dark' ||
      body.getAttribute('data-theme') === 'dark' ||
      root.getAttribute('data-color-mode') === 'dark' ||
      document.querySelector('.dark') !== null
    ) {
      return true;
    }

    const bodyBg = window.getComputedStyle(body).backgroundColor;
    if (bodyBg && bodyBg !== 'transparent' && bodyBg !== 'rgba(0, 0, 0, 0)') {
      const rgb = bodyBg.match(/\d+/g);
      if (rgb && rgb.length >= 3) {
        const lum = 0.299 * Number(rgb[0]) + 0.587 * Number(rgb[1]) + 0.114 * Number(rgb[2]);
        return lum < 128;
      }
    }

    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  // zapros v REST api wiki
  async function fetchSummaryDirect(lang, title, signal) {
    if (!title) return null;
    const endpoint = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`;
    
    const response = await fetch(endpoint, {
      signal,
      headers: {
        'Accept': 'application/json',
        'Api-User-Agent': 'WikiHoverCards/2.0 (Knowledge Copilot; https://github.com/Cristofervaltz/WikiHover)'
      }
    });

    if (!response.ok) return null;
    const data = await response.json();

    // kachaem picchu v base64 cherez background worker
    let base64Thumb = null;
    if (data.thumbnail?.source) {
      base64Thumb = await fetchImageViaBackground(data.thumbnail.source);
    }

    return {
      title: data.titles?.normalized || data.title || title,
      description: data.description || '',
      extract: data.extract || data.description || 'No extract available.',
      thumbnail: base64Thumb,
      lang: lang.toUpperCase(),
      pageUrl: data.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`
    };
  }

  // mnogourovnevyi poisk
  async function fetchSummary(lang, title) {
    const cacheKey = `${lang}:${title.toLowerCase()}`;
    if (summaryCache.has(cacheKey)) {
      return summaryCache.get(cacheKey);
    }

    if (currentAbortController) {
      currentAbortController.abort();
    }
    currentAbortController = new AbortController();
    const signal = currentAbortController.signal;

    try {
      // 1. pryamoi poisk
      let result = await fetchSummaryDirect(lang, title, signal);
      if (result) {
        cacheResult(cacheKey, result);
        return result;
      }

      // 2. poisk po kornyam (morfologiya)
      const morphCandidates = generateMorphologyCandidates(title, lang);
      for (const candidate of morphCandidates) {
        result = await fetchSummaryDirect(lang, candidate, signal);
        if (result) {
          cacheResult(cacheKey, result);
          return result;
        }
      }

      // 3. cirrus search
      try {
        const srUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(title)}&format=json&origin=*&srlimit=3`;
        const srRes = await fetch(srUrl, { signal });
        if (srRes.ok) {
          const srData = await srRes.json();
          const hits = srData.query?.search;
          if (hits && hits.length > 0) {
            for (const hit of hits) {
              if (isRelevantSearchResult(title, hit.title)) {
                result = await fetchSummaryDirect(lang, hit.title, signal);
                if (result) {
                  cacheResult(cacheKey, result);
                  return result;
                }
              }
            }
          }
        }
      } catch {}

      // 4. opensearch
      try {
        const osUrl = `https://${lang}.wikipedia.org/w/api.php?action=opensearch&format=json&origin=*&search=${encodeURIComponent(title)}&limit=3`;
        const osRes = await fetch(osUrl, { signal });
        if (osRes.ok) {
          const osData = await osRes.json();
          if (osData[1] && osData[1].length > 0) {
            for (const matchedTitle of osData[1]) {
              if (isRelevantSearchResult(title, matchedTitle)) {
                result = await fetchSummaryDirect(lang, matchedTitle, signal);
                if (result) {
                  cacheResult(cacheKey, result);
                  return result;
                }
              }
            }
          }
        }
      } catch {}

      // poch ne rabotaet - statya ne naidena
      const notFoundMsg = (lang.toLowerCase() === 'ru') 
        ? `«${title}» — энциклопедическая статья не найдена` 
        : `"${title}" — No encyclopedia article found`;
      throw new Error(notFoundMsg);
    } catch (err) {
      if (err.name === 'AbortError') return null;
      throw err;
    }
  }

  function cacheResult(key, result) {
    if (summaryCache.size >= CACHE_MAX_SIZE) {
      const firstKey = summaryCache.keys().next().value;
      summaryCache.delete(firstKey);
    }
    summaryCache.set(key, result);
  }

  // stavim kartochku kursoru
  function positionCard(target) {
    if (!cardElement || !target) return;

    const rect = (typeof target.getBoundingClientRect === 'function') 
      ? target.getBoundingClientRect() 
      : target;

    const cardWidth = 340;
    const margin = 12;

    let top = rect.bottom + window.scrollY + 8;
    let left = rect.left + window.scrollX + (rect.width / 2) - (cardWidth / 2);

    const minLeft = window.scrollX + margin;
    const maxLeft = window.scrollX + document.documentElement.clientWidth - cardWidth - margin;
    left = Math.max(minLeft, Math.min(left, maxLeft));

    const cardHeight = cardElement.offsetHeight || 220;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    if (spaceBelow < cardHeight + 20 && spaceAbove > spaceBelow) {
      top = rect.top + window.scrollY - cardHeight - 8;
      cardElement.classList.add('wikihover-placement-top');
      cardElement.classList.remove('wikihover-placement-bottom');
    } else {
      cardElement.classList.add('wikihover-placement-bottom');
      cardElement.classList.remove('wikihover-placement-top');
    }

    cardElement.style.top = `${Math.round(top)}px`;
    cardElement.style.left = `${Math.round(left)}px`;
  }

  // risuem skeleton zagruzki
  function renderSkeleton(parsed) {
    const card = getOrCreateCard();
    card.classList.toggle('wikihover-dark', isDarkMode());
    card.innerHTML = `
      <div class="wikihover-inner">
        <button class="wikihover-close-btn" type="button" aria-label="Close">
          <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
            <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
        <div class="wikihover-header">
          <div class="wikihover-badge">${escapeHtml(parsed.lang.toUpperCase())}</div>
          <div class="wikihover-skeleton wikihover-skeleton-title"></div>
        </div>
        <div class="wikihover-skeleton wikihover-skeleton-desc"></div>
        <div class="wikihover-skeleton wikihover-skeleton-text"></div>
        <div class="wikihover-skeleton wikihover-skeleton-text" style="width: 85%;"></div>
      </div>
    `;
    card.classList.add('wikihover-visible');
    positionCard(activeAnchor);
  }

  // risuem gotovuyu kartochku
  function renderCard(data) {
    const card = getOrCreateCard();
    card.classList.toggle('wikihover-dark', isDarkMode());

    const hasThumb = Boolean(data.thumbnail);
    const currentCardLang = (data.lang || 'en').toLowerCase();

    card.innerHTML = `
      <div class="wikihover-inner">
        <button class="wikihover-close-btn" type="button" aria-label="Close">
          <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
            <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
        <div class="wikihover-header-row ${hasThumb ? 'has-thumbnail' : ''}">
          ${hasThumb ? `
            <div class="wikihover-thumb-wrapper">
              <img src="${data.thumbnail}" alt="" class="wikihover-thumb" />
            </div>
          ` : ''}
          <div class="wikihover-title-block">
            <div class="wikihover-top-meta">
              ${renderLanguageSwitcherHtml(currentCardLang, data.title)}
              <span class="wikihover-source">Wikipedia</span>
            </div>
            <h4 class="wikihover-title">${escapeHtml(data.title)}</h4>
            ${data.description ? `<div class="wikihover-subtitle">${escapeHtml(data.description)}</div>` : ''}
          </div>
        </div>

        <div class="wikihover-body">
          <p class="wikihover-extract">${escapeHtml(data.extract)}</p>
        </div>

        <div class="wikihover-footer">
          <a href="${escapeHtml(data.pageUrl)}" target="_blank" rel="noopener noreferrer" class="wikihover-btn">
            <span>Read full article</span>
            <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
              <path fill-rule="evenodd" d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z" clip-rule="evenodd" />
            </svg>
          </a>
        </div>
      </div>
    `;

    card.classList.add('wikihover-visible');
    positionCard(activeAnchor);
  }

  // oshibka esli statya ne naidena
  function renderError(parsed, message) {
    const card = getOrCreateCard();
    card.classList.toggle('wikihover-dark', isDarkMode());

    const currentCardLang = (parsed.lang || 'en').toLowerCase();
    const isRu = currentCardLang === 'ru';
    const defaultMsg = isRu ? 'Энциклопедическая статья не найдена.' : 'No encyclopedia article found.';
    const buttonText = isRu ? 'Открыть Википедию' : 'Open Wikipedia';

    card.innerHTML = `
      <div class="wikihover-inner wikihover-error-state">
        <button class="wikihover-close-btn" type="button" aria-label="Close">
          <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
            <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
        <div class="wikihover-top-meta">
          ${renderLanguageSwitcherHtml(currentCardLang, parsed.title)}
          <span class="wikihover-source">Wikipedia</span>
        </div>
        <h4 class="wikihover-title">${escapeHtml(parsed.title)}</h4>
        <p class="wikihover-extract wikihover-error-text">${escapeHtml(message || defaultMsg)}</p>
        <div class="wikihover-footer">
          <a href="${escapeHtml(parsed.canonicalUrl)}" target="_blank" rel="noopener noreferrer" class="wikihover-btn">
            <span>${escapeHtml(buttonText)}</span>
            <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
              <path fill-rule="evenodd" d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z" clip-rule="evenodd" />
            </svg>
          </a>
        </div>
      </div>
    `;

    card.classList.add('wikihover-visible');
    positionCard(activeAnchor);
  }

  // pryachem kartochku (force = true esli klinknuli na krestik)
  function hideCard(force = false) {
    if (!force && (isMouseOverCard || isMouseOverSelectionBtn || isCardSticky)) return;

    isCardSticky = false;
    isMouseOverCard = false;
    isMouseOverSelectionBtn = false;

    if (cardElement) {
      cardElement.classList.remove('wikihover-visible');
    }
    activeAnchor = null;
    if (currentAbortController) {
      currentAbortController.abort();
      currentAbortController = null;
    }
  }

  function scheduleHide() {
    if (isCardSticky) return;
    clearTimeout(hoverTimeout);
    clearTimeout(hideTimeout);
    hideTimeout = setTimeout(() => {
      hideCard();
    }, HIDE_DELAY);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // podvechivaem wiki ssylki v tekste punktirchikom
  function enhanceWikiAnchors(root = document) {
    if (isSiteBlocked()) return;
    const anchors = root.querySelectorAll('a[href*="wikipedia.org"]:not(.wikihover-enhanced), [data-url*="wikipedia.org"]:not(.wikihover-enhanced)');
    anchors.forEach(a => {
      if (a.closest('#wikihover-card') || a.closest('#wikihover-selection-btn')) return;
      a.classList.add('wikihover-enhanced');
      if (!a.title) {
        a.title = 'Wikipedia preview on hover';
      }
    });
  }

  // navedenie myshki na ssylku
  document.addEventListener('mouseover', (event) => {
    if (isSiteBlocked()) return;

    const result = getWikipediaAnchor(event.target);
    if (!result) return;

    const { anchor, parsed } = result;

    if (activeAnchor === anchor) {
      clearTimeout(hideTimeout);
      return;
    }

    isCardSticky = false;

    clearTimeout(hideTimeout);
    clearTimeout(hoverTimeout);
    activeAnchor = anchor;
    hideSelectionBtn();

    hoverTimeout = setTimeout(async () => {
      if (activeAnchor !== anchor) return;

      renderSkeleton(parsed);

      try {
        const summary = await fetchSummary(parsed.lang, parsed.title);
        if (summary && activeAnchor === anchor) {
          renderCard(summary);
        }
      } catch (err) {
        if (activeAnchor === anchor) {
          renderError(parsed, err.message);
        }
      }
    }, HOVER_DELAY);
  }, { passive: true });

  document.addEventListener('mouseout', (event) => {
    const result = getWikipediaAnchor(event.target);
    if (!result) return;

    if (event.relatedTarget && result.anchor.contains(event.relatedTarget)) {
      return;
    }

    scheduleHide();
  }, { passive: true });

  // dablklik ili vydelenie teksta
  document.addEventListener('mouseup', (event) => {
    if (isSiteBlocked()) return;
    if (userSettings.triggerMode === 'links_only') return; // esli stoit rezhim tolko ssylki

    if (event.target.closest('#wikihover-card') || event.target.closest('#wikihover-selection-btn')) {
      return;
    }

    setTimeout(() => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) {
        hideSelectionBtn();
        return;
      }

      const text = selection.toString().trim();
      const lower = text.toLowerCase();

      // dlinna ot 2 do 60 simvolov
      if (text.length >= 2 && text.length <= 60 && !/[\n\r]/.test(text)) {
        // poch ne rabotaet - potomu chto stop slovo
        if (!text.includes(' ') && STOPWORDS.has(lower)) {
          hideSelectionBtn();
          return;
        }

        const anchorNode = selection.anchorNode;
        const parentElem = anchorNode && (anchorNode.nodeType === 1 ? anchorNode : anchorNode.parentElement);
        if (parentElem && (parentElem.tagName === 'INPUT' || parentElem.tagName === 'TEXTAREA' || parentElem.isContentEditable)) {
          hideSelectionBtn();
          return;
        }

        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (rect && rect.width > 0) {
          if (userSettings.triggerMode === 'instant_card') {
            // mgnovennoe otkrytie bez knopki
            currentSelectionText = text;
            currentSelectionRect = rect;
            triggerSelectionLookup(text, rect);
          } else {
            // default rezhim pokazat mini knopku [Wiki]
            showSelectionBtn(rect, text);
          }
        }
      } else {
        hideSelectionBtn();
      }
    }, 20);
  });

  // esli zazhali shift i vedut myshkoy
  document.addEventListener('mousemove', (event) => {
    if (isSiteBlocked() || userSettings.triggerMode !== 'shift_hover') return;
    if (!event.shiftKey) return;
    if (event.target.closest('#wikihover-card') || event.target.closest('#wikihover-selection-btn')) return;

    clearTimeout(shiftHoverTimeout);
    shiftHoverTimeout = setTimeout(() => {
      let word = '';
      let rect = null;

      if (document.caretRangeFromPoint) {
        const range = document.caretRangeFromPoint(event.clientX, event.clientY);
        if (range && range.startContainer && range.startContainer.nodeType === 3) {
          const text = range.startContainer.nodeValue;
          const offset = range.startOffset;
          const match = text.slice(0, offset).match(/[\p{L}\p{N}_\-]+$/u);
          const afterMatch = text.slice(offset).match(/^[\p{L}\p{N}_\-]+/u);
          if (match || afterMatch) {
            const start = match ? offset - match[0].length : offset;
            const end = afterMatch ? offset + afterMatch[0].length : offset;
            word = text.slice(start, end).trim();
            const wordRange = document.createRange();
            wordRange.setStart(range.startContainer, start);
            wordRange.setEnd(range.startContainer, end);
            rect = wordRange.getBoundingClientRect();
          }
        }
      }

      if (word && word.length >= 3 && !STOPWORDS.has(word.toLowerCase()) && rect) {
        triggerSelectionLookup(word, rect);
      }
    }, 80);
  }, { passive: true });

  // klik v storonu - pryachem vse
  document.addEventListener('mousedown', (event) => {
    if (!event.target.closest('#wikihover-selection-btn') && !event.target.closest('#wikihover-card')) {
      hideSelectionBtn();
      if (isCardSticky) {
        isCardSticky = false;
        hideCard();
      }
    }
  });

  // zakrytie po escape
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      isCardSticky = false;
      isMouseOverCard = false;
      isMouseOverSelectionBtn = false;
      hideCard(true);
      hideSelectionBtn();
    }
  });

  window.addEventListener('resize', () => {
    if (activeAnchor) positionCard(activeAnchor);
    hideSelectionBtn();
  }, { passive: true });

  // mutation observer dlya novyh soobsheniy v chatikah
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        enhanceWikiAnchors(document);
        break;
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  enhanceWikiAnchors(document);
})();
