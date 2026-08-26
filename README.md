# 🌐 WikiHover: Universal Knowledge Preview & Reading Copilot for Web & AI

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-success?style=flat-square)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-brightgreen?style=flat-square)]()
[![Browsers: Chrome | Edge | Firefox | Brave | Arc | Opera](https://img.shields.io/badge/Browsers-Chrome%20%7C%20Edge%20%7C%20Firefox%20%7C%20Brave%20%7C%20Arc-orange?style=flat-square)]()

> **Explore concepts instantly anywhere on the web.**  
> Double-click any term, scientific concept, historical figure, or technical jargon in **news articles, research papers (ArXiv), e-books, documentation (MDN/GitHub), and AI chats (ChatGPT, Claude, Gemini, DeepSeek)** to see an instant Wikipedia preview card — without losing your reading flow or opening new tabs.

---

## 🎯 Why WikiHover?

- **The Problem:** While reading dense technical articles, news feeds, online books, or chatting with LLMs, you frequently encounter unfamiliar terms, algorithms, theorems, or historical events. Opening a new tab breaks your concentration and clutters your browser with dozens of tabs you'll never read.
- **The Solution:** **WikiHover** brings Wikipedia directly to your cursor. Simply highlight any word or hover over a term link to get a concise, beautiful, glassmorphic summary card in **< 150ms**.

```
  [ Highlight any word / term ]
               │
               ▼ (Hover on [Wiki])
 ┌─────────────────────────────────────────────────┐
 │ 🌐 [EN | RU]  Wikipedia                      ✕  │
 │ ┌────┐  Black Hole                              │
 │ │ 🌌 │  region of spacetime where gravity is so │
 │ └────┘  strong that nothing can escape it...    │
 │                                                 │
 │ A black hole is a region of spacetime where     │
 │ gravity is so strong that nothing, including    │
 │ light, can escape from inside it. The theory... │
 │                                                 │
 │                          [ Read full article ↗ ] │
 └─────────────────────────────────────────────────┘
```

---

## ✨ Features

### 🖱️ Smart Selection (Zero-Config, Works Everywhere)
Double-click any concept, term, or person on **any webpage** (news, blogs, documentation, Wikipedia, AI chats) ➔ hover over the floating **`Wiki`** badge ➔ instant preview card. **No clicks required!**

### 🌐 Instant Multi-Language Switcher (`EN ⇄ RU`)
Reading an English article and want the summary in Russian? Or vice versa?  
Click the interactive **`[EN]` / `[RU]`** switcher on any card — it automatically resolves official Wikipedia **Interlanguage Links** (`Black hole` ⇄ `Чёрная дыра`) on the fly!

### ⚡ Seamless AI Chat Integration (ChatGPT, Claude, Gemini, DeepSeek)
When used with our lightweight Custom Instructions, AI models naturally hyperlink concepts to Wikipedia. Hovering over these terms shows instant previews without interrupting conversation generation.

### 🖼️ CSP & CORS-Bypassing Image Previews
Powered by a background Manifest V3 service worker that transparently loads and converts Wikipedia thumbnails to Base64, bypassing strict Content Security Policies on platforms like ChatGPT.

### 🎨 Adaptive Glassmorphic Dark & Light Mode
Automatically detects the page background luminescence and dark-mode attributes, adapting typography and colors to match your current site or theme.

### 🧠 Zero-Lag LRU In-Memory Cache
Frequently accessed terms are cached in-memory (up to 350 entries) for instant 0ms retrieval with zero redundant network requests.

### 🛡️ Privacy & Performance First
- **100% Client-Side:** No external telemetry, no data collection, no accounts.
- **Ultra-Lightweight:** Less than 35 KB total, written in vanilla JavaScript with zero dependencies.

---

## 🚀 Works On Every Website

| Category | Supported Platforms & Sites |
| :--- | :--- |
| **AI / LLM Chats** | [ChatGPT](https://chatgpt.com), [Claude](https://claude.ai), [Google Gemini](https://gemini.google.com), [DeepSeek](https://deepseek.com), [GLM / z.ai](https://z.ai), [Perplexity](https://perplexity.ai), [Poe](https://poe.com), [Kimi](https://kimi.ai), [Mistral Le Chat](https://chat.mistral.ai), [Grok](https://x.ai), [Copilot](https://copilot.microsoft.com), Local WebUIs |
| **Research & Papers** | [ArXiv](https://arxiv.org), [Nature](https://nature.com), [PubMed](https://pubmed.ncbi.nlm.nih.gov), [ResearchGate](https://researchgate.net), [ScienceDirect](https://sciencedirect.com) |
| **Tech & Documentation** | [GitHub](https://github.com), [MDN Web Docs](https://developer.mozilla.org), [StackOverflow](https://stackoverflow.com), [DevDocs](https://devdocs.io), [Habr](https://habr.com) |
| **News & Publishing** | [Medium](https://medium.com), [Substack](https://substack.com), [BBC](https://bbc.com), [NYTimes](https://nytimes.com), [The Verge](https://theverge.com), [Wikipedia](https://wikipedia.org) |
| **E-Books & Longreads** | Online PDF readers, e-pub web readers, documentation portals, and blogs |

---

## 📦 Installation Guide

### Chrome / Brave / Edge / Opera / Arc
1. Clone or download this repository:
   ```bash
   git clone https://github.com/Cristofervaltz/WikiHover.git
   ```
2. Open your browser's extensions page:
   - **Chrome / Brave / Arc:** `chrome://extensions/`
   - **Edge:** `edge://extensions/`
   - **Opera:** `opera://extensions/`
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **"Load unpacked"** (Загрузить распакованное расширение).
5. Select the `WikiHover` folder containing `manifest.json`.
6. Done! 🎉

### Firefox
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **"Load Temporary Add-on..."**.
3. Select `manifest.json` inside the `WikiHover` directory.

---

## 🤖 AI Custom Instructions (Optional Superpower)

To make AI models automatically hyperlink key terms in their answers, add this 1-paragraph prompt to your **ChatGPT Custom Instructions**, **Claude Project Instructions**, or **System Prompt**:

### 🇬🇧 English System Prompt:
```markdown
When explaining concepts, naturally wrap 2 to 4 key scientific, technical, or historical terms in direct Wikipedia links: [Term](https://en.wikipedia.org/wiki/Exact_Title). Never link everyday common words. Ensure links flow seamlessly within the sentence.
```

### 🇷🇺 Русский системный промпт:
```markdown
При объяснении тем естественно оборачивай 2–4 ключевых научных, технических или исторических термина в прямые ссылки на Википедию: [Термин](https://ru.wikipedia.org/wiki/Точное_Название_Статьи). Не ставь ссылки на общеизвестные бытовые слова.
```

*(See [`prompts/system_prompt.md`](prompts/system_prompt.md) for full guide).*

---

## 📂 Project Structure

```
WikiHover/
├── manifest.json            # Manifest V3 configuration, permissions & worker registration
├── background.js            # Background service worker (privileged image fetching without CSP/CORS)
├── content.js               # Event interception, smart selection, multi-tier resolver & LRU cache
├── styles.css               # Hovercard typography, glassmorphic themes & animations
├── icons/                   # High-res extension icons (16px, 48px, 128px)
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── prompts/
│   └── system_prompt.md     # Custom instructions for ChatGPT, Claude, Gemini, DeepSeek
├── LICENSE                  # MIT License
└── README.md                # Documentation & installation guide
```

---

## 🛠 Tech Stack & Architecture

- **Manifest V3 Compliant:** Fully compatible with Google Chrome, Microsoft Edge, Mozilla Firefox, Brave, Opera, and Arc.
- **Privileged Background Worker (`background.js`):** Bypasses strict page CSP & CORS protections to fetch high-res Wikipedia thumbnails.
- **Multi-Tier Resolution Pipeline:**
  1. Direct canonical title lookup via Wikipedia REST API.
  2. Multi-lingual morphological lemmatization (Russian & English noun/verb inflections).
  3. CirrusSearch fulltext search with strict stem-relevance filtering.
  4. OpenSearch prefix lookup.
- **Zero-Dependency Vanilla Stack:** Pure JavaScript and CSS. No bundlers, no frameworks, zero runtime overhead.

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
Created with ❤️ by [Cristofervaltz](https://github.com/Cristofervaltz).
