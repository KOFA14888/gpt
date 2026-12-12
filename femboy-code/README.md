# Femboy Code (v1.2.0)

Минималистичное десктопное приложение (Electron) в чёрно-белом стиле — **Femboy Code**.  
Фон: бойкиссер-картинки (можно менять кнопкой «Сменить фон»).

## Что нового в v1.2.0

- Ещё более минималистичный интерфейс
- Больше моделей у провайдеров + кнопка **«Загрузить модели»** (подтягивает список с API)
- Поиск чатов и скрываемая панель чатов
- Ответы ИИ визуально отделены от сообщений пользователя
- Поддержка reasoning/think блоков и улучшенное отображение code/diff блоков
- Убрана кнопка «Очистить чат» из верхней панели
- Закруглённая иконка
- Кастомный NSIS-установщик (брендированный под Femboy Code)

## Поддерживаемые провайдеры

- **OpenAI** (GPT-4o, GPT-4.1, o4-mini и др.)
- **OpenRouter** (много моделей через один ключ)
- **Anthropic (Claude)** (нативный Messages API)
- **Google Gemini** (OpenAI-compatible endpoint)
- **DeepSeek**
- **Groq**
- **Mistral**
- **xAI (Grok)**
- **Together AI**
- **Fireworks**
- **Perplexity**
- **Cohere**
- **Ollama** (локально)
- **LM Studio** (локально)
- **Custom** (любой OpenAI-compatible endpoint)

## Запуск на ПК (Windows / macOS / Linux)

### 1) Установи Node.js
Node.js LTS (18+): https://nodejs.org/

### 2) Установи зависимости

```bash
cd femboy-code
npm install
```

### 3) Запусти

```bash
npm start
```

## Настройка API

1. Открой **Настройки** (кнопка в сайдбаре или клик по названию модели сверху)
2. Выбери провайдера
3. Вставь **API Key**
4. При необходимости измени **Model** и **Base URL**
5. Нажми **Сохранить**

### Примеры

**OpenAI**
- Provider: OpenAI
- Base URL: `https://api.openai.com/v1`
- Model: `gpt-4o-mini`

**OpenRouter**
- Provider: OpenRouter
- Base URL: `https://openrouter.ai/api/v1`
- Model: `openai/gpt-4o-mini` (или любая доступная модель)

**Anthropic (Claude)**
- Provider: Anthropic (Claude)
- Base URL: `https://api.anthropic.com/v1`
- Model: `claude-sonnet-4-20250514`

**Gemini**
- Provider: Google Gemini
- Base URL: `https://generativelanguage.googleapis.com/v1beta/openai`
- Model: `gemini-2.0-flash`

**Ollama (локально)**
- Provider: Ollama
- Base URL: `http://localhost:11434/v1`
- API key: можно оставить пустым
- Model: `llama3.1` (или любая локальная модель)

## Сборка Windows (.exe)

```bash
npm run build:win
```

Готовые файлы появятся в `dist/`.

## Фоны

Картинки лежат в:

```text
assets/backgrounds/
```

Можно добавлять свои `.png` / `.jpg` / `.webp` файлы.

## Структура

```text
femboy-code/
  assets/
    backgrounds/
    icon.ico
    icon.png
  src/
    main.js
    preload.js
    index.html
    styles.css
    app.js
  package.json
```
