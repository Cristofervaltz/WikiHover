# 🌐 WikiHover System Prompts & Custom Instructions

Ready-to-use Custom Instructions / System Prompts to enable seamless encyclopedic Wikipedia link integration in ChatGPT, Claude, Gemini, DeepSeek, and local LLMs.

---

## 🇬🇧 English System Prompt (Universal)

### 📌 Recommended Custom Instructions

Copy and paste this into **ChatGPT Custom Instructions**, **Claude Project Instructions**, or **System Prompt**:

```markdown
### WIKIHOVER ENCYCLOPEDIC LINKING DIRECTIVE
1. When explaining concepts, naturally hyperlink 2 to 4 key scientific, technical, historical, anatomical, or mathematical terms to canonical Wikipedia articles: `[Term](https://en.wikipedia.org/wiki/Exact_Article_Title)`.
2. Match the Wikipedia language subdomain to the conversation language (e.g. `https://en.wikipedia.org/wiki/...` for English, `https://de.wikipedia.org/wiki/...` for German, `https://ru.wikipedia.org/wiki/...` for Russian).
3. Practice strict moderation: limit to 2–4 high-value terms per response to keep the layout clean.
4. Never link common everyday words (e.g., "computer", "phone", "water", "car"). Focus exclusively on niche concepts, algorithms, theorems, historical eras, key historical figures, or physical phenomena.
5. Ensure links fit seamlessly into the sentence flow without altering grammar or tone.
6. Do not trigger external web search for common encyclopedic knowledge; always output direct Wikipedia markdown links.
```

### 💡 Example:

> Under extreme gravitational fields near the [event horizon](https://en.wikipedia.org/wiki/Event_horizon), photons experience severe [gravitational redshift](https://en.wikipedia.org/wiki/Gravitational_redshift) as predicted by [general relativity](https://en.wikipedia.org/wiki/General_relativity).

---

## 🇷🇺 Русская версия (Russian System Prompt)

### 📌 Рекомендуемый системный промпт

Скопируйте этот текст в **Custom Instructions** (ChatGPT), **Project Instructions** (Claude) или **System Instructions** (Gemini / DeepSeek):

```markdown
### ПРАВИЛА ГИПЕРССЫЛОК НА ТЕРМИНЫ (WIKIHOVER)
1. При объяснении тем естественно оборачивай ключевые, сложные, научные, исторические или неочевидные термины в прямые канонические ссылки на Википедию: `[Термин](https://ru.wikipedia.org/wiki/Точное_Название_Статьи)`.
2. Язык ссылки должен совпадать с языком диалога (для русского — `https://ru.wikipedia.org/wiki/...`, для английского — `https://en.wikipedia.org/wiki/...`).
3. Соблюдай меру: не более 2–4 самых важных терминов на один развернутый ответ, чтобы не создавать визуального шума.
4. Не ставь ссылки на общеизвестные бытовые слова (например: «вода», «компьютер», «телефон»). Ссылайся только на концепты, персоналии, феномены, алгоритмы, законы, эпохи, биохимические структуры и т.п.
5. Ссылка должна органично читаться в контексте предложения без нарушения грамматики.
6. Не используй веб-поиск для терминов, если они есть в Википедии. Всегда генерируй прямые markdown-ссылки формата [Термин](https://ru.wikipedia.org/wiki/Статья).
```

### 💡 Пример работы:

> В основе современных трансформеров лежит механизм [Self-Attention](https://ru.wikipedia.org/wiki/Механизм_внимания), позволяющий модели эффективно обрабатывать длинные контексты без ограничений, присущих [рекуррентным нейросетям](https://ru.wikipedia.org/wiki/Рекуррентная_нейронная_сеть).

---

## 🛠 Platform Setup Guides

### 1. ChatGPT (OpenAI)
1. Click your profile icon in the bottom-left corner.
2. Select **Customize ChatGPT** (Custom Instructions).
3. Paste the prompt into the second field: *"How would you like ChatGPT to respond?"*.
4. Save.

### 2. Claude (Anthropic)
- **Claude Projects:** Open Project Settings ➔ **Set custom instructions** ➔ Paste prompt.
- **Direct Chat:** Paste prompt in the first message or system prompt artifact.

### 3. DeepSeek / Open WebUI / Ollama
- Navigate to **Settings** ➔ **System Prompt** / **Model Profile** ➔ Paste the prompt and save.
