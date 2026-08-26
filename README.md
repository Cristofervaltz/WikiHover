# 🌐 WikiHover: Wikipedia Hovercards for AI / LLM Chats

> **Instant Wikipedia summaries right inside your AI chats.** Hover over terms in ChatGPT, Claude, Gemini, DeepSeek, and more to explore concepts without leaving your conversation or opening new tabs.

---

## 🎯 The Problem & The Solution

- **The Problem:** When discussing complex or unfamiliar topics with LLMs, answers often mention niche concepts, algorithms, historical events, or scientific terms. Switching tabs to look them up breaks your train of thought.
- **The Solution:** With a lightweight System Prompt, the LLM hyperlinks key terms to canonical Wikipedia articles. **WikiHover** catches these links and presents an elegant, interactive preview card directly inside the chat interface.

---

## ✨ Features

- 🎯 **Smart Selection (Double-Click):** Highlight any word or phrase in the chat, click the floating `[W]` badge, and instantly see its Wikipedia summary. **No system prompts or text-polluting links required!**
- ⚡ **Zero Friction:** Instant hover preview on Wikipedia links powered by the official Wikipedia REST API (`/api/rest_v1/page/summary/{title}`).
- 🖼️ **Rich Hovercards:** Shows article title, description, high-quality thumbnail image, concise summary, and a direct link.
- 🎨 **Adaptive Dark & Light Mode:** Automatically detects your LLM's color theme and matches it seamlessly.
- 🧠 **Smart In-Memory LRU Cache:** 100% caching of fetched summaries — zero duplicate network requests.
- 🛡️ **Privacy & Performance First:** 100% client-side, zero tracking, zero external dependencies, lightweight (< 25 KB).
- 🖱️ **Non-Intrusive Design:** Subtle dotted underline styling for terms instead of intrusive bright blue links.

---

## 🚀 Supported AI Platforms

| Platform | URL Pattern | Status |
| :--- | :--- | :--- |
| **ChatGPT** | `chatgpt.com` | ✅ Supported |
| **Claude** | `claude.ai` | ✅ Supported |
| **Google Gemini** | `gemini.google.com` | ✅ Supported |
| **DeepSeek** | `deepseek.com` | ✅ Supported |
| **GLM (Zhipu AI)** | `z.ai`, `chatglm.cn` | ✅ Supported |
| **Perplexity AI** | `perplexity.ai` | ✅ Supported |
| **Poe** | `poe.com` | ✅ Supported |
| **Kimi / Moonshot** | `kimi.ai` | ✅ Supported |
| **Mistral Le Chat** | `chat.mistral.ai` | ✅ Supported |
| **Grok / xAI** | `grok.com`, `x.ai` | ✅ Supported |
| **Microsoft Copilot** | `copilot.microsoft.com` | ✅ Supported |
| **Local Web UIs & Arena** | `localhost`, `127.0.0.1`, `lmarena.ai` | ✅ Supported |

---

## 📦 Installation Guide (Developer Mode)

### Chrome / Brave / Edge / Opera
1. Download or clone this repository to your computer:
   ```bash
   git clone https://github.com/Cristofervaltz/WikiHover.git
   ```
2. Open your browser's extension manager:
   - **Chrome / Brave:** Navigate to `chrome://extensions/`
   - **Edge:** Navigate to `edge://extensions/`
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **"Load unpacked"** (Загрузить распакованное расширение).
5. Select the `WikiHover` folder containing `manifest.json`.
6. Done! 🎉

### Firefox
1. Navigate to `about:debugging#/runtime/this-firefox`.
2. Click **"Load Temporary Add-on..."** (Загрузить временное дополнение...).
3. Select the `manifest.json` file inside the `WikiHover` folder.

---

## 🤖 System Prompt Setup (Step 2)

To get the LLM to format terms with Wikipedia links, add the prompt below to your LLM's **Custom Instructions** or **System Prompt**.

### 🇷🇺 Русский системный промпт:
```markdown
### ПРАВИЛА ГИПЕРССЫЛОК НА ТЕРМИНЫ (WIKIHOVER)
1. При объяснении тем естественно оборачивай ключевые, сложные, научные, исторические или неочевидные термины в прямые канонические ссылки на Википедию: `[Термин](https://ru.wikipedia.org/wiki/Точное_Название_Статьи)`.
2. Язык ссылки должен совпадать с языком диалога (для русского — `https://ru.wikipedia.org/wiki/...`, для английского — `https://en.wikipedia.org/wiki/...`).
3. Соблюдай меру: не более 2–4 самых важных терминов на один развернутый ответ, чтобы не создавать визуального шума.
4. Не ставь ссылки на общеизвестные бытовые слова. Ссылайся только на концепты, персоналии, феномены, алгоритмы, законы, эпохи, биохимические структуры и т.п.
```

### 🇬🇧 English System Prompt:
```markdown
### WIKIHOVER ENCYCLOPEDIC LINKING INSTRUCTIONS
1. When explaining topics, naturally wrap rare, technical, historical, scientific, or complex terms in direct canonical Wikipedia links: `[Term](https://en.wikipedia.org/wiki/Exact_Article_Title)`.
2. Match the Wikipedia language subdomain to the user's language (e.g., `https://en.wikipedia.org/wiki/...` for English).
3. Moderation is key: include no more than 2–4 high-value links per response to avoid clutter.
4. Avoid linking common everyday words. Focus on specific phenomena, theorems, key figures, algorithms, or technical concepts.
```

*(More examples and tips available in [`prompts/system_prompt.md`](file:///c:/Users/Klim/OneDrive/Desktop/WikiHover/prompts/system_prompt.md))*

---

## 📂 Project Structure

```
WikiHover/
├── manifest.json            # Manifest V3 configuration, permissions & worker registration
├── background.js            # Background service worker (cross-origin image fetching without CSP/CORS)
├── content.js               # Event interception, smart selection, LRU caching & DOM rendering
├── styles.css               # Hovercard typography, glassmorphic themes & animations
├── icons/                   # Extension icons (16px, 48px, 128px)
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── prompts/
│   └── system_prompt.md     # Custom instructions for ChatGPT, Claude, Gemini, DeepSeek
└── README.md                # Documentation & installation guide
```

---

## 🛠 Tech Stack & Architecture

- **Manifest V3 Architecture:** Fully compliant with modern Chrome & Edge extension security standards.
- **Background Service Worker:** Transparently fetches and converts Wikipedia images to Base64 to bypass strict Content Security Policies (`CSP`) on AI platforms like ChatGPT and Claude.
- **Multi-Tier Resolving Engine:** Direct Wikipedia REST Summary ➔ Morphological Stemming ➔ CirrusSearch Fulltext ➔ OpenSearch.
- **Vanilla JavaScript & CSS:** Zero external UI libraries, no bundlers, zero bloat, instant execution (< 30 KB total).

---

## 📄 License

MIT License © 2026 WikiHover Contributors.
