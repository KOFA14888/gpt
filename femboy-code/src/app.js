/**
 * FEMBOY CODE — renderer app logic
 * Minimal black & white AI coding assistant.
 */
(() => {
  'use strict';

  // --------------------------------------------------
  // PROVIDERS
  // --------------------------------------------------
  const PROVIDERS = [
    {
      id: 'openai',
      name: 'OpenAI',
      type: 'openai-compatible',
      baseUrl: 'https://api.openai.com/v1',
      defaultModel: 'gpt-4o-mini',
      models: [
        'gpt-4.1', 'gpt-4.1-mini', 'gpt-4.1-nano',
        'gpt-4o', 'gpt-4o-mini',
        'gpt-4-turbo', 'gpt-4',
        'o1', 'o1-mini', 'o1-pro',
        'o3', 'o3-mini', 'o4-mini',
        'gpt-3.5-turbo'
      ],
      placeholder: 'sk-...',
      note: 'Официальный OpenAI API. Можно загрузить актуальный список моделей кнопкой ниже.'
    },
    {
      id: 'openrouter',
      name: 'OpenRouter',
      type: 'openai-compatible',
      baseUrl: 'https://openrouter.ai/api/v1',
      defaultModel: 'openai/gpt-4o-mini',
      models: [
        'openai/gpt-4o-mini', 'openai/gpt-4o', 'openai/gpt-4.1', 'openai/gpt-4.1-mini',
        'anthropic/claude-3.5-sonnet', 'anthropic/claude-3.7-sonnet', 'anthropic/claude-sonnet-4', 'anthropic/claude-opus-4',
        'google/gemini-2.0-flash-001', 'google/gemini-2.5-pro-preview', 'google/gemini-2.5-flash-preview',
        'deepseek/deepseek-chat', 'deepseek/deepseek-r1',
        'meta-llama/llama-3.3-70b-instruct', 'meta-llama/llama-3.1-405b-instruct',
        'mistralai/mistral-large', 'mistralai/codestral-2501',
        'qwen/qwen-2.5-coder-32b-instruct', 'qwen/qwen-2.5-72b-instruct',
        'x-ai/grok-3-beta', 'x-ai/grok-3-mini-beta',
        'cohere/command-r-plus', 'perplexity/sonar-pro'
      ],
      placeholder: 'sk-or-...',
      note: 'OpenRouter: много провайдеров и моделей через один ключ. Нажми «Загрузить модели» для полного списка.'
    },
    {
      id: 'anthropic',
      name: 'Anthropic (Claude)',
      type: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      defaultModel: 'claude-sonnet-4-20250514',
      models: [
        'claude-sonnet-4-20250514',
        'claude-opus-4-20250514',
        'claude-3-7-sonnet-latest',
        'claude-3-7-sonnet-20250219',
        'claude-3-5-sonnet-latest',
        'claude-3-5-sonnet-20241022',
        'claude-3-5-haiku-latest',
        'claude-3-5-haiku-20241022',
        'claude-3-opus-latest',
        'claude-3-opus-20240229',
        'claude-3-sonnet-20240229',
        'claude-3-haiku-20240307'
      ],
      placeholder: 'sk-ant-...',
      note: 'Нативный Anthropic Messages API. Кнопка «Загрузить модели» подтянет доступные модели.'
    },
    {
      id: 'gemini',
      name: 'Google Gemini',
      type: 'openai-compatible',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      defaultModel: 'gemini-2.0-flash',
      models: [
        'gemini-2.5-pro-preview-06-05',
        'gemini-2.5-flash-preview-05-20',
        'gemini-2.0-flash',
        'gemini-2.0-flash-lite',
        'gemini-1.5-pro',
        'gemini-1.5-pro-latest',
        'gemini-1.5-flash',
        'gemini-1.5-flash-latest',
        'gemini-1.5-flash-8b',
        'gemma-3-27b-it',
        'gemma-3-12b-it',
        'gemma-3-4b-it'
      ],
      placeholder: 'AIza...',
      note: 'Gemini через OpenAI-compatible endpoint. Можно загрузить полный список моделей.'
    },
    {
      id: 'deepseek',
      name: 'DeepSeek',
      type: 'openai-compatible',
      baseUrl: 'https://api.deepseek.com/v1',
      defaultModel: 'deepseek-chat',
      models: [
        'deepseek-chat',
        'deepseek-reasoner',
        'deepseek-coder'
      ],
      placeholder: 'sk-...',
      note: 'DeepSeek API. Кнопка «Загрузить модели» подтянет актуальный список.'
    },
    {
      id: 'groq',
      name: 'Groq',
      type: 'openai-compatible',
      baseUrl: 'https://api.groq.com/openai/v1',
      defaultModel: 'llama-3.3-70b-versatile',
      models: [
        'llama-3.3-70b-versatile',
        'llama-3.1-8b-instant',
        'llama-3.1-70b-versatile',
        'llama3-70b-8192',
        'llama3-8b-8192',
        'mixtral-8x7b-32768',
        'gemma2-9b-it',
        'deepseek-r1-distill-llama-70b',
        'deepseek-r1-distill-qwen-32b',
        'qwen-qwq-32b'
      ],
      placeholder: 'gsk_...',
      note: 'Groq (быстрый inference). Можно загрузить полный список моделей.'
    },
    {
      id: 'mistral',
      name: 'Mistral',
      type: 'openai-compatible',
      baseUrl: 'https://api.mistral.ai/v1',
      defaultModel: 'mistral-large-latest',
      models: [
        'mistral-large-latest',
        'mistral-medium-latest',
        'mistral-small-latest',
        'codestral-latest',
        'pixtral-large-latest',
        'ministral-8b-latest',
        'ministral-3b-latest',
        'open-mistral-nemo',
        'open-codestral-mamba',
        'mistral-saba-latest'
      ],
      placeholder: '...',
      note: 'Mistral AI. Можно загрузить полный список моделей.'
    },
    {
      id: 'xai',
      name: 'xAI (Grok)',
      type: 'openai-compatible',
      baseUrl: 'https://api.x.ai/v1',
      defaultModel: 'grok-2-latest',
      models: [
        'grok-3-beta',
        'grok-3-fast-beta',
        'grok-3-mini-beta',
        'grok-3-mini-fast-beta',
        'grok-2-latest',
        'grok-2-1212',
        'grok-2-vision-1212',
        'grok-beta',
        'grok-vision-beta'
      ],
      placeholder: 'xai-...',
      note: 'xAI Grok. Можно загрузить полный список моделей.'
    },
    {
      id: 'together',
      name: 'Together AI',
      type: 'openai-compatible',
      baseUrl: 'https://api.together.xyz/v1',
      defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
      models: [
        'meta-llama/Llama-3.3-70B-Instruct-Turbo',
        'meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo',
        'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo',
        'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo',
        'deepseek-ai/DeepSeek-V3',
        'deepseek-ai/DeepSeek-R1',
        'Qwen/Qwen2.5-Coder-32B-Instruct',
        'Qwen/Qwen2.5-72B-Instruct-Turbo',
        'mistralai/Mixtral-8x7B-Instruct-v0.1',
        'google/gemma-2-27b-it'
      ],
      placeholder: '...',
      note: 'Together AI. Нажми «Загрузить модели» для полного списка.'
    },
    {
      id: 'fireworks',
      name: 'Fireworks',
      type: 'openai-compatible',
      baseUrl: 'https://api.fireworks.ai/inference/v1',
      defaultModel: 'accounts/fireworks/models/llama-v3p3-70b-instruct',
      models: [
        'accounts/fireworks/models/llama-v3p3-70b-instruct',
        'accounts/fireworks/models/llama-v3p1-405b-instruct',
        'accounts/fireworks/models/llama-v3p1-70b-instruct',
        'accounts/fireworks/models/llama-v3p1-8b-instruct',
        'accounts/fireworks/models/deepseek-v3',
        'accounts/fireworks/models/deepseek-r1',
        'accounts/fireworks/models/qwen2p5-coder-32b-instruct',
        'accounts/fireworks/models/mixtral-8x22b-instruct'
      ],
      placeholder: '...',
      note: 'Fireworks AI. Можно загрузить полный список моделей.'
    },
    {
      id: 'perplexity',
      name: 'Perplexity',
      type: 'openai-compatible',
      baseUrl: 'https://api.perplexity.ai',
      defaultModel: 'sonar',
      models: [
        'sonar',
        'sonar-pro',
        'sonar-reasoning',
        'sonar-reasoning-pro',
        'sonar-deep-research'
      ],
      placeholder: 'pplx-...',
      note: 'Perplexity API (online-модели).'
    },
    {
      id: 'cohere',
      name: 'Cohere',
      type: 'openai-compatible',
      baseUrl: 'https://api.cohere.ai/compatibility/v1',
      defaultModel: 'command-r-plus',
      models: [
        'command-a-03-2025',
        'command-r-plus',
        'command-r-plus-08-2024',
        'command-r',
        'command-r-08-2024',
        'command-r7b-12-2024',
        'command-light'
      ],
      placeholder: '...',
      note: 'Cohere compatibility endpoint. Можно загрузить полный список моделей.'
    },
    {
      id: 'ollama',
      name: 'Ollama (локально)',
      type: 'openai-compatible',
      baseUrl: 'http://localhost:11434/v1',
      defaultModel: 'llama3.1',
      models: [
        'llama3.1', 'llama3.2', 'llama3.3',
        'qwen2.5-coder', 'qwen2.5', 'qwen3',
        'deepseek-r1', 'deepseek-coder-v2',
        'mistral', 'mixtral', 'phi4', 'gemma2', 'codellama'
      ],
      placeholder: '(не нужен)',
      note: 'Локальный Ollama. Нажми «Загрузить модели», чтобы увидеть установленные локально.'
    },
    {
      id: 'lmstudio',
      name: 'LM Studio (локально)',
      type: 'openai-compatible',
      baseUrl: 'http://localhost:1234/v1',
      defaultModel: 'local-model',
      models: ['local-model'],
      placeholder: '(не нужен)',
      note: 'Локальный LM Studio server. Нажми «Загрузить модели» после запуска сервера.'
    },
    {
      id: 'custom',
      name: 'Custom (OpenAI-compatible)',
      type: 'openai-compatible',
      baseUrl: '',
      defaultModel: '',
      models: [],
      placeholder: 'sk-...',
      note: 'Любой OpenAI-compatible endpoint. Укажи Base URL и нажми «Загрузить модели».'
    }
  ];

  function getProviderById(id) {
    return PROVIDERS.find(p => p.id === id) || PROVIDERS.find(p => p.id === 'custom') || PROVIDERS[0];
  }

  function detectProviderFromSettings(settings) {
    if (settings && settings.provider) {
      const p = PROVIDERS.find(x => x.id === settings.provider);
      if (p) return p.id;
    }
    const base = String(settings?.baseUrl || '').toLowerCase();
    if (base.includes('openrouter.ai')) return 'openrouter';
    if (base.includes('api.anthropic.com')) return 'anthropic';
    if (base.includes('generativelanguage.googleapis.com')) return 'gemini';
    if (base.includes('api.deepseek.com')) return 'deepseek';
    if (base.includes('api.groq.com')) return 'groq';
    if (base.includes('api.mistral.ai')) return 'mistral';
    if (base.includes('api.x.ai')) return 'xai';
    if (base.includes('api.together.xyz')) return 'together';
    if (base.includes('api.fireworks.ai')) return 'fireworks';
    if (base.includes('api.perplexity.ai')) return 'perplexity';
    if (base.includes('cohere.ai')) return 'cohere';
    if (base.includes('localhost:11434')) return 'ollama';
    if (base.includes('localhost:1234')) return 'lmstudio';
    if (base.includes('api.openai.com')) return 'openai';
    if (base) return 'custom';
    return 'openai';
  }

  // --------------------------------------------------
  // CONSTANTS & DEFAULTS
  // --------------------------------------------------
  const STORAGE_KEY = 'femboy_code_v1';

  const DEFAULT_SETTINGS = {
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    temperature: 0.7,
    systemPrompt:
`Ты — Femboy Code, минималистичный и полезный AI-ассистент для программирования.
Отвечай ясно, по делу и дружелюбно. Давай рабочие решения, примеры кода и объяснения.
Если задача неоднозначная — сначала уточни детали.
Форматируй ответы Markdown.`
  };

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------
  const state = {
    settings: { ...DEFAULT_SETTINGS },
    chats: [],
    activeChatId: null,
    mode: 'build', // 'build' | 'plan'
    isGenerating: false,
    activeRequestId: null,
    abortRequested: false,
    backgrounds: [],
    activeBgIndex: 0,
    bgLayerA: true,
    sidebarCollapsed: false,
    chatSearch: ''
  };

  // --------------------------------------------------
  // DOM
  // --------------------------------------------------
  const $ = (id) => document.getElementById(id);

  const dom = {
    // window controls
    btnMinimize: $('btnMinimize'),
    btnMaximize: $('btnMaximize'),
    btnClose: $('btnClose'),

    // sidebar
    btnNewChat: $('btnNewChat'),
    chatList: $('chatList'),
    chatCount: $('chatCount'),
    btnOpenSettings: $('btnOpenSettings'),
    btnCycleBg: $('btnCycleBg'),

    // main top
    btnToggleSidebar: $('btnToggleSidebar'),
    btnHideSidebar: $('btnHideSidebar'),
    sidebar: $('sidebar'),
    chatTitle: $('chatTitle'),
    chatSubtitle: $('chatSubtitle'),
    modeBuild: $('modeBuild'),
    modePlan: $('modePlan'),
    modelPill: $('modelPill'),
    modelPillDot: $('modelPillDot'),
    modelPillText: $('modelPillText'),

    // messages
    messages: $('messages'),
    welcomeScreen: $('welcomeScreen'),
    welcomeNote: $('welcomeNote'),
    messageList: $('messageList'),

    // composer
    promptInput: $('promptInput'),
    btnSend: $('btnSend'),
    sendIcon: $('sendIcon'),
    stopIcon: $('stopIcon'),
    charCount: $('charCount'),
    statusText: $('statusText'),
    composerModeText: $('composerModeText'),

    // settings modal
    settingsModal: $('settingsModal'),
    btnCloseSettings: $('btnCloseSettings'),
    btnCancelSettings: $('btnCancelSettings'),
    btnSaveSettings: $('btnSaveSettings'),
    btnResetSettings: $('btnResetSettings'),
    welcomeOpenSettings: $('welcomeOpenSettings'),
    welcomeOpenSettingsLink: $('welcomeOpenSettingsLink'),
    settingProvider: $('settingProvider'),
    providerStrip: $('providerStrip'),
    providerHint: $('providerHint'),
    settingBaseUrl: $('settingBaseUrl'),
    settingApiKey: $('settingApiKey'),
    settingModel: $('settingModel'),
    settingModelSelect: $('settingModelSelect'),
    btnLoadModels: $('btnLoadModels'),
    modelHint: $('modelHint'),
    settingTemp: $('settingTemp'),
    settingSystem: $('settingSystem'),
    tempValue: $('tempValue'),
    btnToggleKey: $('btnToggleKey'),

    // sidebar extras
    chatSearch: $('chatSearch'),

    // misc
    toast: $('toast'),
    bgImageA: $('bgImageA'),
    bgImageB: $('bgImageB')
  };

  // --------------------------------------------------
  // UTILITIES
  // --------------------------------------------------
  function uid() {
    return 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function formatTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function truncate(str, n) {
    const s = String(str || '').trim().replace(/\s+/g, ' ');
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  function debounce(fn, ms) {
    let t = null;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  function showToast(message, duration = 2200) {
    dom.toast.textContent = message;
    dom.toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => dom.toast.classList.remove('show'), duration);
  }

  function scrollMessagesToBottom(smooth = false) {
    requestAnimationFrame(() => {
      dom.messages.scrollTo({
        top: dom.messages.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto'
      });
    });
  }

  function isNearBottom(el, threshold = 140) {
    return el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
  }

  function getActiveChat() {
    return state.chats.find(c => c.id === state.activeChatId) || null;
  }

  function setStatus(text) {
    dom.statusText.textContent = text;
  }

  function updateCharCount() {
    dom.charCount.textContent = String(dom.promptInput.value.length);
  }

  function autoResizeTextarea() {
    const el = dom.promptInput;
    el.style.height = 'auto';
    const next = Math.min(el.scrollHeight, 220);
    el.style.height = next + 'px';
  }

  function isConfigured() {
    const s = state.settings;
    return Boolean(String(s.baseUrl || '').trim()) && Boolean(String(s.model || '').trim()) && Boolean(String(s.apiKey || '').trim() || s.provider === 'ollama' || s.provider === 'lmstudio');
  }

  // --------------------------------------------------
  // PERSISTENCE
  // --------------------------------------------------
  function normalizeSettings(raw) {
    const merged = { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
    merged.provider = detectProviderFromSettings(merged);
    const provider = getProviderById(merged.provider);
    if (!merged.baseUrl) merged.baseUrl = provider.baseUrl || DEFAULT_SETTINGS.baseUrl;
    if (!merged.model) merged.model = provider.defaultModel || DEFAULT_SETTINGS.model;
    merged.temperature = Math.min(2, Math.max(0, Number(merged.temperature)));
    if (!Number.isFinite(merged.temperature)) merged.temperature = DEFAULT_SETTINGS.temperature;
    return merged;
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.settings && typeof parsed.settings === 'object') {
          state.settings = normalizeSettings(parsed.settings);
        }
        if (Array.isArray(parsed.chats)) {
          state.chats = parsed.chats.filter(c => c && typeof c === 'object' && c.id);
        }
        if (typeof parsed.activeChatId === 'string') {
          state.activeChatId = parsed.activeChatId;
        }
        if (parsed.mode === 'plan' || parsed.mode === 'build') {
          state.mode = parsed.mode;
        }
        if (typeof parsed.activeBgIndex === 'number') {
          state.activeBgIndex = parsed.activeBgIndex;
        }
        if (typeof parsed.sidebarCollapsed === 'boolean') {
          state.sidebarCollapsed = parsed.sidebarCollapsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load store:', e);
    }
  }

  function saveStore() {
    try {
      const payload = {
        settings: state.settings,
        chats: state.chats,
        activeChatId: state.activeChatId,
        mode: state.mode,
        activeBgIndex: state.activeBgIndex,
        sidebarCollapsed: state.sidebarCollapsed
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('Failed to save store:', e);
    }
  }

  const saveStoreDebounced = debounce(saveStore, 250);
  // MARKDOWN RENDERER (lightweight)
  // --------------------------------------------------
  function renderMarkdown(text) {
    let src = String(text || '').replace(/\r\n/g, '\n');

    // Handle unclosed fenced code block during streaming
    const fenceMatches = src.match(/```/g);
    if (fenceMatches && fenceMatches.length % 2 === 1) {
      src += '\n```';
    }

    // Extract fenced code blocks first
    const codeBlocks = [];
    let placeholdered = src.replace(/```([a-zA-Z0-9_\-+#.]*)\n?([\s\S]*?)```/g, (_m, lang, code) => {
      const index = codeBlocks.length;
      codeBlocks.push({
        lang: (lang || '').trim(),
        code: code.replace(/\n$/, '')
      });
      return `\n\n@@CODEBLOCK_${index}@@\n\n`;
    });

    // Escape HTML
    let html = escapeHtml(placeholdered);

    // Inline code (before other inline transforms)
    const inlineCodes = [];
    html = html.replace(/`([^`\n]+?)`/g, (_m, code) => {
      const idx = inlineCodes.length;
      inlineCodes.push(code);
      return `@@INLINECODE_${idx}@@`;
    });

    // Headings
    html = html.replace(/^######\s+(.+)$/gm, '<h6>$1</h6>');
    html = html.replace(/^#####\s+(.+)$/gm, '<h5>$1</h5>');
    html = html.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>');
    html = html.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');

    // Horizontal rule
    html = html.replace(/^(?:---|\*\*\*|___)\s*$/gm, '<hr />');

    // Blockquotes
    html = html.replace(/(^&gt;\s?.+(?:\n&gt;\s?.+)*)/gm, (block) => {
      const inner = block
        .split('\n')
        .map(line => line.replace(/^&gt;\s?/, ''))
        .join('\n');
      return `<blockquote>${inner}</blockquote>`;
    });

    // Bold and italic (basic)
    html = html.replace(/\*\*\*([^\n*]+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/___([^\n_]+?)___/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\*\*([^\n*]+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__([^\n_]+?)__/g, '<strong>$1</strong>');
    html = html.replace(/(^|[^\*])\*([^\n*]+?)\*(?!\*)/g, '$1<em>$2</em>');
    html = html.replace(/(^|[^_])_([^\n_]+?)_(?!_)/g, '$1<em>$2</em>');

    // Links [text](url)
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, label, url) => {
      const safeUrl = url.replace(/"/g, '&quot;');
      return `<a href="${safeUrl}" data-external-link="true">${label}</a>`;
    });

    // Lists (unordered/ordered) - simple block handling
    html = html.replace(/((?:^(?:\s*[-*+]\s+.+)\n?)+)/gm, (block) => {
      const items = block
        .trim()
        .split('\n')
        .map(line => line.replace(/^\s*[-*+]\s+/, '').trim())
        .filter(Boolean)
        .map(item => `<li>${item}</li>`)
        .join('');
      return `<ul>${items}</ul>`;
    });

    html = html.replace(/((?:^(?:\s*\d+\.\s+.+)\n?)+)/gm, (block) => {
      const items = block
        .trim()
        .split('\n')
        .map(line => line.replace(/^\s*\d+\.\s+/, '').trim())
        .filter(Boolean)
        .map(item => `<li>${item}</li>`)
        .join('');
      return `<ol>${items}</ol>`;
    });

    // Paragraphs / line breaks
    // Split by double newlines into blocks, but keep block elements intact
    const blocks = html.split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
    html = blocks.map(block => {
      if (/^@@CODEBLOCK_\d+@@$/.test(block)) return block;
      if (/^<(h\d|ul|ol|li|blockquote|hr|pre|table|div)/i.test(block)) return block;
      // Single line breaks inside paragraph
      const withBreaks = block.replace(/\n/g, '<br />');
      return `<p>${withBreaks}</p>`;
    }).join('\n');

    // Restore inline code
    html = html.replace(/@@INLINECODE_(\d+)@@/g, (_m, idx) => {
      const code = inlineCodes[Number(idx)] ?? '';
      return `<code>${code}</code>`;
    });

    // Restore code blocks
    html = html.replace(/@@CODEBLOCK_(\d+)@@/g, (_m, idx) => {
      const block = codeBlocks[Number(idx)];
      if (!block) return '';
      const rawLang = String(block.lang || '').trim();
      // Support "lang:filename" or "filename.ext"
      let langLabel = rawLang || 'code';
      let fileName = '';
      if (rawLang.includes(':')) {
        const parts = rawLang.split(':');
        langLabel = parts[0] || 'code';
        fileName = parts.slice(1).join(':');
      } else if (rawLang.includes('/') || rawLang.includes('\\') || /\.[a-z0-9]+$/i.test(rawLang)) {
        // looks like a filename
        fileName = rawLang;
        const ext = rawLang.split('.').pop().toLowerCase();
        langLabel = ext || rawLang;
      }

      const safeLang = escapeHtml(langLabel);
      const safeFile = escapeHtml(fileName);
      const codeHtml = escapeHtml(block.code);
      const isDiff = langLabel.toLowerCase() === 'diff';

      // Render diff lines with classes
      let innerCode = codeHtml;
      if (isDiff) {
        innerCode = codeHtml.split('\n').map(line => {
          if (line.startsWith('+') && !line.startsWith('+++')) return `<span class="diff-line diff-add">${line}</span>`;
          if (line.startsWith('-') && !line.startsWith('---')) return `<span class="diff-line diff-del">${line}</span>`;
          if (line.startsWith('@@')) return `<span class="diff-line diff-hunk">${line}</span>`;
          return `<span class="diff-line">${line}</span>`;
        }).join('\n');
      }

      return (
        `<div class="code-block${isDiff ? ' is-diff' : ''}" data-lang="${escapeHtml(rawLang || '')}">` +
          `<div class="code-block-header">` +
            `<span class="code-lang">${safeFile ? `${safeFile}` : safeLang}</span>` +
            `<button class="code-copy" type="button" data-copy-code="true">` +
              `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="vertical-align:-2px"><rect x="9" y="9" width="10" height="10" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M7 15H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1" stroke="currentColor" stroke-width="1.6"/></svg>` +
              `<span>Копировать</span>` +
            `</button>` +
          `</div>` +
          `<pre><code>${innerCode}</code></pre>` +
        `</div>`
      );
    });

    return html;
  }

  // --------------------------------------------------
  // RENDERING
  // --------------------------------------------------
  function renderChatList() {
    dom.chatList.innerHTML = '';

    if (state.chats.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'chat-list-empty';
      empty.textContent = 'Пока пусто. Создай новый чат.';
      dom.chatList.appendChild(empty);
      dom.chatCount.textContent = '0';
      return;
    }

    const q = String(state.chatSearch || '').trim().toLowerCase();
    const sorted = [...state.chats].sort((a, b) => {
      const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return tb - ta;
    });

    const filtered = q
      ? sorted.filter(c => String(c.title || '').toLowerCase().includes(q))
      : sorted;

    dom.chatCount.textContent = String(sorted.length);

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'chat-list-empty';
      empty.textContent = 'Ничего не найдено.';
      dom.chatList.appendChild(empty);
      return;
    }

    for (const chat of filtered) {
      const item = document.createElement('div');
      item.className = 'chat-item' + (chat.id === state.activeChatId ? ' active' : '');
      item.dataset.chatId = chat.id;
      item.tabIndex = 0;
      item.setAttribute('role', 'button');
      item.setAttribute('aria-label', `Открыть чат: ${chat.title || 'Новый чат'}`);

      item.innerHTML = `
        <span class="chat-item-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M6 8h12M6 12h8M6 16h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-4.2 3.15A.75.75 0 0 1 3.5 19.5V17A2 2 0 0 1 3 15V6a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
          </svg>
        </span>
        <span class="chat-item-title"></span>
        <button class="chat-item-delete" type="button" title="Удалить чат" aria-label="Удалить чат" data-delete-chat="${escapeHtml(chat.id)}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
        </button>
      `;

      item.querySelector('.chat-item-title').textContent = chat.title || 'Новый чат';

      item.addEventListener('click', (e) => {
        const del = e.target.closest('[data-delete-chat]');
        if (del) return;
        openChat(chat.id);
      });

      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openChat(chat.id);
        }
      });

      const delBtn = item.querySelector('[data-delete-chat]');
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteChat(chat.id);
      });

      dom.chatList.appendChild(item);
    }
  }

  function renderActiveChat() {
    const chat = getActiveChat();
    updateWelcomeNote();

    if (!chat) {
      dom.chatTitle.textContent = 'Новый чат';
      dom.chatSubtitle.textContent = 'Готов к работе';
      dom.welcomeScreen.classList.remove('hidden');
      dom.messageList.classList.remove('visible');
      dom.messageList.innerHTML = '';
      return;
    }

    dom.chatTitle.textContent = chat.title || 'Новый чат';
    dom.chatSubtitle.textContent = state.mode === 'plan'
      ? 'Plan mode'
      : 'Build mode';

    if (chat.messages.length === 0) {
      dom.welcomeScreen.classList.remove('hidden');
      dom.messageList.classList.remove('visible');
      dom.messageList.innerHTML = '';
    } else {
      dom.welcomeScreen.classList.add('hidden');
      dom.messageList.classList.add('visible');
      renderMessages(chat);
    }
  }

  function renderMessages(chat) {
    dom.messageList.innerHTML = '';
    for (const msg of chat.messages) {
      dom.messageList.appendChild(createMessageElement(msg));
    }
    scrollMessagesToBottom(false);
  }

  function extractThinkTags(text) {
    const src = String(text || '');
    let reasoning = '';
    let visible = src;
    // Closed <think>...</think>
    const closed = src.match(/<think>([\s\S]*?)<\/think>/i);
    if (closed) {
      reasoning = closed[1].trim();
      visible = src.replace(/<think>[\s\S]*?<\/think>/ig, '').trim();
      return { reasoning, visible };
    }
    // Unclosed <think>... (streaming)
    const openIdx = src.toLowerCase().indexOf('<think>');
    if (openIdx !== -1) {
      reasoning = src.slice(openIdx + 7).trim();
      visible = src.slice(0, openIdx).trim();
      return { reasoning, visible };
    }
    return { reasoning: '', visible: src };
  }

  function renderReasoningBlock(reasoning, isStreaming) {
    const text = String(reasoning || '').trim();
    if (!text) return '';
    const openAttr = isStreaming ? ' open' : '';
    return `
      <details class="reasoning-block"${openAttr}>
        <summary class="reasoning-summary">
          <span class="reasoning-summary-icon">◇</span>
          <span>${isStreaming ? 'Размышление...' : 'Размышление'}</span>
        </summary>
        <div class="reasoning-content">${escapeHtml(text).replace(/\n/g, '<br />')}</div>
      </details>
    `;
  }

  function createMessageElement(msg) {
    const el = document.createElement('div');
    el.className = `message ${msg.role === 'user' ? 'user' : 'assistant'}${msg.error ? ' error' : ''}`;
    el.dataset.messageId = msg.id;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = msg.role === 'user' ? 'Ты' : 'FC';

    const body = document.createElement('div');
    body.className = 'message-body';

    const meta = document.createElement('div');
    meta.className = 'message-meta';

    const author = document.createElement('span');
    author.className = 'message-author';
    author.textContent = msg.role === 'user' ? 'Ты' : 'Femboy Code';

    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = formatTime(msg.createdAt);

    meta.appendChild(author);
    meta.appendChild(time);

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';

    if (msg.pending && !msg.content && !msg.reasoning) {
      bubble.innerHTML = `
        <div class="typing-indicator" aria-label="Печатает">
          <span></span><span></span><span></span>
        </div>
      `;
    } else if (msg.role === 'user') {
      bubble.innerHTML = `<div class="markdown-body">${escapeHtml(msg.content || '').replace(/\n/g, '<br />')}</div>`;
    } else {
      let reasoning = msg.reasoning || '';
      let visible = msg.content || '';
      if (!reasoning) {
        const extracted = extractThinkTags(visible);
        if (extracted.reasoning) {
          reasoning = extracted.reasoning;
          visible = extracted.visible;
        }
      } else {
        // content may still contain think tags
        const extracted = extractThinkTags(visible);
        if (extracted.reasoning && !reasoning) reasoning = extracted.reasoning;
        visible = extracted.visible;
      }
      const isStreamingThinking = !!msg.pending && !!reasoning && !visible;
      const reasoningHtml = renderReasoningBlock(reasoning, isStreamingThinking);
      const contentHtml = visible
        ? `<div class="markdown-body">${renderMarkdown(visible)}</div>`
        : (msg.pending ? `<div class="typing-indicator" aria-label="Печатает"><span></span><span></span><span></span></div>` : '');
      bubble.innerHTML = `${reasoningHtml}${contentHtml}`;
    }

    body.appendChild(meta);
    body.appendChild(bubble);
    el.appendChild(avatar);
    el.appendChild(body);
    return el;
  }

  function updateMessageElement(messageId, content, { pending = false, error = false, reasoning = '' } = {}) {
    const el = dom.messageList.querySelector(`[data-message-id="${CSS.escape(messageId)}"]`);
    if (!el) return;

    if (error) el.classList.add('error');
    else el.classList.remove('error');

    const bubble = el.querySelector('.message-bubble');
    if (!bubble) return;

    let visible = content || '';
    let reason = reasoning || '';
    if (!reason) {
      const extracted = extractThinkTags(visible);
      if (extracted.reasoning) {
        reason = extracted.reasoning;
        visible = extracted.visible;
      }
    } else {
      const extracted = extractThinkTags(visible);
      visible = extracted.visible;
    }

    if (pending && !visible && !reason) {
      bubble.innerHTML = `
        <div class="typing-indicator" aria-label="Печатает">
          <span></span><span></span><span></span>
        </div>
      `;
      return;
    }

    const reasoningHtml = renderReasoningBlock(reason, !!pending && !!reason && !visible);
    const contentHtml = visible
      ? `<div class="markdown-body">${renderMarkdown(visible)}</div>`
      : (reason ? `<div class="typing-indicator" aria-label="Печатает"><span></span><span></span><span></span></div>` : '');

    bubble.innerHTML = `${reasoningHtml}${contentHtml}`;
  }

  // --------------------------------------------------
  // CHAT MANAGEMENT
  // --------------------------------------------------
  function createChat({ activate = true } = {}) {
    const chat = {
      id: uid(),
      title: 'Новый чат',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      messages: []
    };
    state.chats.unshift(chat);
    if (activate) {
      state.activeChatId = chat.id;
    }
    saveStore();
    renderChatList();
    renderActiveChat();
    return chat;
  }

  function ensureActiveChat() {
    let chat = getActiveChat();
    if (!chat) {
      chat = createChat({ activate: true });
    }
    return chat;
  }

  function openChat(chatId) {
    const chat = state.chats.find(c => c.id === chatId);
    if (!chat) return;
    state.activeChatId = chatId;
    saveStore();
    renderChatList();
    renderActiveChat();
    closeSidebarOnMobile();
    scrollMessagesToBottom(false);
  }

  function deleteChat(chatId) {
    const idx = state.chats.findIndex(c => c.id === chatId);
    if (idx === -1) return;

    const wasActive = state.activeChatId === chatId;
    state.chats.splice(idx, 1);

    if (wasActive) {
      const next = state.chats[0] || null;
      state.activeChatId = next ? next.id : null;
    }

    saveStore();
    renderChatList();
    renderActiveChat();
    showToast('Чат удалён');
  }

  function clearActiveChat() {
    const chat = getActiveChat();
    if (!chat) {
      showToast('Нет активного чата');
      return;
    }
    if (state.isGenerating) {
      showToast('Сначала останови генерацию');
      return;
    }
    chat.messages = [];
    chat.updatedAt = nowISO();
    chat.title = 'Новый чат';
    saveStore();
    renderChatList();
    renderActiveChat();
    showToast('Чат очищен');
  }

  function updateChatTitleFromFirstMessage(chat) {
    if (!chat) return;
    if (chat.title && chat.title !== 'Новый чат') return;
    const firstUser = chat.messages.find(m => m.role === 'user' && m.content);
    if (firstUser) {
      chat.title = truncate(firstUser.content, 42) || 'Новый чат';
    }
  }

  // --------------------------------------------------

  // --------------------------------------------------
  // SETTINGS / PROVIDERS
  // --------------------------------------------------
  function updateWelcomeNote() {
    if (!dom.welcomeNote) return;
    dom.welcomeNote.classList.toggle('hidden', isConfigured());
  }

  function populateProviderSelect() {
    dom.settingProvider.innerHTML = '';
    for (const p of PROVIDERS) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      dom.settingProvider.appendChild(opt);
    }
  }

  function populateProviderStrip(activeId) {
    dom.providerStrip.innerHTML = '';
    for (const p of PROVIDERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'provider-chip' + (p.id === activeId ? ' active' : '');
      btn.dataset.providerId = p.id;
      btn.textContent = p.name;
      btn.addEventListener('click', () => {
        selectProvider(p.id, { applyPreset: true });
      });
      dom.providerStrip.appendChild(btn);
    }
  }

  function setModelSuggestions(providerId, extraModels = []) {
    const provider = getProviderById(providerId);
    const models = [...new Set([...(provider.models || []), ...(extraModels || [])])].filter(Boolean);
    dom.settingModelSelect.innerHTML = '';

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = models.length ? '— Выбрать модель —' : '— Нет списка (впиши вручную) —';
    dom.settingModelSelect.appendChild(placeholder);

    for (const m of models) {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      dom.settingModelSelect.appendChild(opt);
    }

    // Also update datalist-like hint
    dom.modelHint.textContent = models.length
      ? `Доступно в списке: ${models.length}. Можно выбрать или вписать вручную.`
      : 'Список моделей пуст — впиши модель вручную или нажми «Загрузить модели».';
  }

  function updateProviderHint(providerId) {
    const p = getProviderById(providerId);
    dom.providerHint.textContent = p.note || '';
    dom.settingBaseUrl.placeholder = p.baseUrl || 'https://...';
    dom.settingApiKey.placeholder = p.placeholder || 'API key';
  }

  function selectProvider(providerId, { applyPreset = false, keepModel = false } = {}) {
    const provider = getProviderById(providerId);
    dom.settingProvider.value = provider.id;

    dom.providerStrip.querySelectorAll('.provider-chip').forEach(chip => {
      chip.classList.toggle('active', chip.dataset.providerId === provider.id);
    });

    setModelSuggestions(provider.id);
    updateProviderHint(provider.id);

    if (applyPreset) {
      if (provider.baseUrl) dom.settingBaseUrl.value = provider.baseUrl;
      else if (provider.id === 'custom') dom.settingBaseUrl.value = '';

      if (!keepModel) {
        if (provider.defaultModel) {
          dom.settingModel.value = provider.defaultModel;
        } else if (provider.id === 'custom' && !dom.settingModel.value.trim()) {
          dom.settingModel.value = '';
        }
      }

      // For local providers, API key isn't required
      if ((provider.id === 'ollama' || provider.id === 'lmstudio') && !dom.settingApiKey.value.trim()) {
        dom.settingApiKey.placeholder = '(не нужен)';
      }
    }

    // Sync select to current model value
    syncModelSelectToInput();
  }

  function syncModelSelectToInput() {
    const val = dom.settingModel.value.trim();
    if (!val) {
      dom.settingModelSelect.value = '';
      return;
    }
    const has = Array.from(dom.settingModelSelect.options).some(o => o.value === val);
    if (!has && val) {
      // Add current value as a temporary option so it shows up
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = `${val} (текущая)`;
      dom.settingModelSelect.appendChild(opt);
    }
    dom.settingModelSelect.value = val;
  }

  function openSettings() {
    populateProviderSelect();
    const providerId = state.settings.provider || detectProviderFromSettings(state.settings);
    populateProviderStrip(providerId);

    dom.settingProvider.value = providerId;
    dom.settingBaseUrl.value = state.settings.baseUrl || '';
    dom.settingApiKey.value = state.settings.apiKey || '';
    dom.settingModel.value = state.settings.model || '';
    dom.settingTemp.value = String(state.settings.temperature ?? 0.7);
    dom.settingSystem.value = state.settings.systemPrompt || '';
    syncTempLabel();
    selectProvider(providerId, { applyPreset: false });

    // Restore actual values after selectProvider (which may adjust hints/placeholders)
    dom.settingBaseUrl.value = state.settings.baseUrl || getProviderById(providerId).baseUrl || '';
    dom.settingModel.value = state.settings.model || getProviderById(providerId).defaultModel || '';
    dom.settingApiKey.value = state.settings.apiKey || '';
    syncModelSelectToInput();

    dom.settingsModal.classList.add('open');
  }

  function closeSettings() {
    dom.settingsModal.classList.remove('open');
  }

  function syncTempLabel() {
    const n = Number(dom.settingTemp.value);
    dom.tempValue.textContent = (Math.round(n * 100) / 100).toString();
  }

  function saveSettingsFromForm() {
    const providerId = dom.settingProvider.value || 'custom';
    const provider = getProviderById(providerId);
    const baseUrl = dom.settingBaseUrl.value.trim().replace(/\/+$/, '');
    const apiKey = dom.settingApiKey.value.trim();
    const model = dom.settingModel.value.trim() || provider.defaultModel || DEFAULT_SETTINGS.model;
    const temperature = Math.min(2, Math.max(0, parseFloat(dom.settingTemp.value)));
    const systemPrompt = dom.settingSystem.value.trim() || DEFAULT_SETTINGS.systemPrompt;

    state.settings = {
      ...state.settings,
      provider: provider.id,
      baseUrl: baseUrl || provider.baseUrl || '',
      apiKey,
      model,
      temperature: Number.isFinite(temperature) ? temperature : DEFAULT_SETTINGS.temperature,
      systemPrompt
    };

    saveStore();
    applySettingsToUI();
    closeSettings();
    showToast('Настройки сохранены');
  }

  function resetSettings() {
    if (!confirm('Сбросить настройки к значениям по умолчанию?')) return;
    state.settings = { ...DEFAULT_SETTINGS };
    saveStore();
    applySettingsToUI();
    openSettings();
    showToast('Настройки сброшены');
  }

  function applySettingsToUI() {
    const s = state.settings;
    const provider = getProviderById(s.provider || detectProviderFromSettings(s));
    const model = s.model || provider.defaultModel || 'модель не выбрана';
    dom.modelPillText.textContent = model;
    dom.modelPillDot.classList.toggle('ready', isConfigured());
    updateWelcomeNote();
  }

  async function loadModelsFromProvider() {
    const providerId = dom.settingProvider.value || 'custom';
    const provider = getProviderById(providerId);
    const baseUrl = dom.settingBaseUrl.value.trim().replace(/\/+$/, '') || provider.baseUrl;
    const apiKey = dom.settingApiKey.value.trim();

    if (!baseUrl) {
      showToast('Сначала укажи Base URL');
      return;
    }

    const btn = dom.btnLoadModels;
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Загружаю...';
    dom.modelHint.textContent = 'Загружаю список моделей...';

    try {
      if (!window.femboy || !window.femboy.models || typeof window.femboy.models.list !== 'function') {
        throw new Error('Загрузка моделей доступна только в десктопном приложении.');
      }

      const result = await window.femboy.models.list({
        provider: provider.type === 'anthropic' ? 'anthropic' : 'openai-compatible',
        baseUrl,
        apiKey
      });

      const models = Array.isArray(result?.models) ? result.models : [];
      if (models.length === 0) {
        showToast('Модели не найдены');
        dom.modelHint.textContent = 'Провайдер не вернул список моделей. Можно вписать модель вручную.';
        return;
      }

      // Merge with known models and repopulate
      const merged = [...new Set([...(provider.models || []), ...models])];
      // Rebuild select with merged list
      dom.settingModelSelect.innerHTML = '';
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = `— Выбрать модель (${merged.length}) —`;
      dom.settingModelSelect.appendChild(placeholder);
      for (const m of merged) {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        dom.settingModelSelect.appendChild(opt);
      }
      syncModelSelectToInput();
      dom.modelHint.textContent = `Загружено моделей: ${models.length}. Всего в списке: ${merged.length}.`;
      showToast(`Загружено моделей: ${models.length}`);
    } catch (err) {
      console.error('Failed to load models:', err);
      const msg = (err && err.message) ? err.message : String(err);
      dom.modelHint.textContent = `Не удалось загрузить модели: ${msg}`;
      showToast('Не удалось загрузить модели');
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
  }

  // --------------------------------------------------
  // MESSAGING / API
  // --------------------------------------------------
  function buildMessagesForAPI(chat) {
    const msgs = [];

    const systemPrompt = (state.settings.systemPrompt || '').trim();
    const modeNote = state.mode === 'plan'
      ? 'Режим: PLAN. Сначала анализируй, уточняй детали, предлагай план. Не вноси большие изменения в код без запроса — сначала план.'
      : 'Режим: BUILD. Давай конкретные решения, рабочий код и понятные шаги.';

    const finalSystem = [systemPrompt, modeNote].filter(Boolean).join('\n\n');
    if (finalSystem) {
      msgs.push({ role: 'system', content: finalSystem });
    }

    for (const m of chat.messages) {
      if (m.role !== 'user' && m.role !== 'assistant') continue;
      if (m.role === 'assistant' && m.pending && !m.content) continue;
      msgs.push({ role: m.role, content: m.content || '' });
    }

    return msgs;
  }

  async function sendCurrentMessage() {
    if (state.isGenerating) {
      // Soft stop
      state.abortRequested = true;
      const chat = getActiveChat();
      const msg = state._streamingMsg;
      if (chat && msg) {
        msg.pending = false;
        if (!msg.content) {
          msg.content = '_Генерация остановлена._';
        } else if (!msg.content.endsWith('_[Остановлено пользователем]_')) {
          msg.content += '\n\n_[Остановлено пользователем]_';
        }
        chat.updatedAt = nowISO();
        saveStore();
        renderChatList();
        renderActiveChat();
        scrollMessagesToBottom(false);
      }
      state.isGenerating = false;
      state._streamingMsg = null;
      state._streamingChat = null;
      syncGeneratingUI();
      setStatus('Готово');
      return;
    }

    const text = dom.promptInput.value.trim();
    if (!text) return;

    const chat = ensureActiveChat();

    const userMsg = {
      id: uid(),
      role: 'user',
      content: text,
      createdAt: nowISO()
    };
    chat.messages.push(userMsg);
    chat.updatedAt = nowISO();
    updateChatTitleFromFirstMessage(chat);

    dom.promptInput.value = '';
    updateCharCount();
    autoResizeTextarea();

    const assistantMsg = {
      id: uid(),
      role: 'assistant',
      content: '',
      createdAt: nowISO(),
      pending: true,
      error: false
    };
    chat.messages.push(assistantMsg);
    chat.updatedAt = nowISO();

    saveStore();
    renderChatList();
    renderActiveChat();
    scrollMessagesToBottom(true);

    const provider = getProviderById(state.settings.provider || detectProviderFromSettings(state.settings));
    const hasBaseUrl = Boolean(String(state.settings.baseUrl || '').trim() || provider.baseUrl);
    const needsKey = !(provider.id === 'ollama' || provider.id === 'lmstudio');
    const hasApiKey = Boolean(String(state.settings.apiKey || '').trim());

    if (!hasBaseUrl || (needsKey && !hasApiKey)) {
      assistantMsg.pending = false;
      assistantMsg.content =
        "API ещё не подключён.\n\n" +
        "Открой **Настройки** и выбери провайдера (OpenAI, OpenRouter, Anthropic, Gemini, DeepSeek, Groq, Mistral, xAI, Ollama и др.), затем укажи ключ и модель.";
      chat.updatedAt = nowISO();
      saveStore();
      renderActiveChat();
      scrollMessagesToBottom(true);
      return;
    }

    state.isGenerating = true;
    state.abortRequested = false;
    state.activeRequestId = null;
    state._streamingMsg = assistantMsg;
    state._streamingChat = chat;
    syncGeneratingUI();

    const payload = {
      provider: provider.type === 'anthropic' ? 'anthropic' : 'openai-compatible',
      baseUrl: state.settings.baseUrl || provider.baseUrl,
      apiKey: state.settings.apiKey,
      body: {
        model: state.settings.model || provider.defaultModel,
        messages: buildMessagesForAPI(chat),
        temperature: Number.isFinite(Number(state.settings.temperature)) ? Number(state.settings.temperature) : 0.7,
        stream: true
      }
    };

    let receivedAny = false;

    const onChunk = (data) => {
      if (!state.isGenerating) return;
      if (state.abortRequested) return;
      if (state._streamingMsg !== assistantMsg) return;
      if (!data) return;
      if (state.activeRequestId && data.requestId && data.requestId !== state.activeRequestId) return;
      if (!state.activeRequestId && data.requestId) state.activeRequestId = data.requestId;
      if (data.done) return;

      const delta = typeof data.delta === 'string' ? data.delta : '';
      const reasoning = typeof data.reasoning === 'string' ? data.reasoning : '';
      if (!delta && !reasoning) return;

      receivedAny = true;
      if (reasoning) {
        assistantMsg.reasoning = (assistantMsg.reasoning || '') + reasoning;
      }
      if (delta) {
        assistantMsg.content += delta;
      }
      assistantMsg.pending = false;
      chat.updatedAt = nowISO();
      const shouldStick = isNearBottom(dom.messages);
      updateMessageElement(assistantMsg.id, assistantMsg.content, { pending: false, error: false, reasoning: assistantMsg.reasoning || '' });
      if (shouldStick) scrollMessagesToBottom(false);
    };

    let unsubscribe = null;
    try {
      if (!window.femboy || !window.femboy.chat || typeof window.femboy.chat.request !== 'function') {
        throw new Error('Electron API недоступен. Запусти приложение через Femboy Code (Electron).');
      }

      if (typeof window.femboy.chat.onChunk === 'function') {
        unsubscribe = window.femboy.chat.onChunk(onChunk);
      }

      setStatus('Думаю...');
      const result = await window.femboy.chat.request(payload);

      if (state.abortRequested) {
        assistantMsg.pending = false;
        if (!assistantMsg.content) {
          assistantMsg.content = '_Генерация остановлена._';
        } else {
          assistantMsg.content += '\n\n_[Остановлено пользователем]_';
        }
      } else {
        assistantMsg.pending = false;
        if (!receivedAny && result && typeof result.text === 'string' && result.text.trim()) {
          assistantMsg.content = result.text;
        }
        if (!assistantMsg.content) {
          assistantMsg.content = '_Пустой ответ от модели. Проверь модель и настройки API._';
        }
      }

    } catch (err) {
      assistantMsg.pending = false;
      assistantMsg.error = true;
      const msg = (err && err.message) ? err.message : String(err);
      assistantMsg.content =
        `**Ошибка API**\n\n\`${msg}\`\n\n` +
        `Проверь провайдера, ключ, модель и Base URL.`;
      console.error('Chat request failed:', err);
    } finally {
      if (typeof unsubscribe === 'function') unsubscribe();
      if (state._streamingMsg !== assistantMsg) {
        return;
      }
      const stick = isNearBottom(dom.messages, 160);
      state.isGenerating = false;
      state.abortRequested = false;
      state.activeRequestId = null;
      state._streamingMsg = null;
      state._streamingChat = null;
      syncGeneratingUI();
      chat.updatedAt = nowISO();
      saveStore();
      renderChatList();
      renderActiveChat();
      if (stick) scrollMessagesToBottom(false);
    }
  }

  function syncGeneratingUI() {
    const generating = state.isGenerating;
    dom.sendIcon.style.display = generating ? 'none' : '';
    dom.stopIcon.style.display = generating ? '' : 'none';
    dom.btnSend.classList.toggle('stop-mode', generating);
    dom.btnSend.title = generating ? 'Остановить' : 'Отправить';
    dom.promptInput.disabled = generating;
    setStatus(generating ? 'Генерирую...' : 'Готово');
  }
  // BACKGROUNDS
  // --------------------------------------------------
  function filePathToFileUrl(filePath) {
    // Convert a local file path to file:// URL
    const normalized = String(filePath).replace(/\\/g, '/');
    if (normalized.startsWith('file://')) return normalized;
    // Windows paths like C:/...
    if (/^[a-zA-Z]:\//.test(normalized)) {
      return 'file:///' + encodeURI(normalized);
    }
    return 'file://' + encodeURI(normalized);
  }

  function applyBackground(url, immediate = false) {
    const layerA = dom.bgImageA;
    const layerB = dom.bgImageB;
    const showA = state.bgLayerA;

    const incoming = showA ? layerB : layerA;
    const outgoing = showA ? layerA : layerB;

    incoming.style.backgroundImage = `url("${url}")`;

    if (immediate) {
      incoming.style.opacity = '1';
      outgoing.style.opacity = '0';
      incoming.classList.add('visible');
      outgoing.classList.remove('visible');
    } else {
      // crossfade
      incoming.classList.add('visible');
      outgoing.classList.remove('visible');
      incoming.style.opacity = '1';
      outgoing.style.opacity = '0';
    }

    state.bgLayerA = !state.bgLayerA;

    // subtle zoom toggle
    incoming.classList.add('zoomed');
    outgoing.classList.remove('zoomed');
  }

  function setBackgroundByIndex(index, immediate = false) {
    if (!state.backgrounds.length) return;
    const total = state.backgrounds.length;
    const safeIndex = ((index % total) + total) % total;
    state.activeBgIndex = safeIndex;
    const url = state.backgrounds[safeIndex];
    applyBackground(url, immediate);
    saveStore();
  }

  function cycleBackground() {
    if (!state.backgrounds.length) {
      showToast('Фоны не найдены');
      return;
    }
    setBackgroundByIndex(state.activeBgIndex + 1, false);
    showToast(`Фон ${state.activeBgIndex + 1} / ${state.backgrounds.length}`);
  }

  async function loadBackgrounds() {
    const candidates = [];

    // 1) Try to get from Electron main process (local assets folder)
    try {
      if (window.femboy && window.femboy.backgrounds && typeof window.femboy.backgrounds.list === 'function') {
        const list = await window.femboy.backgrounds.list();
        if (Array.isArray(list) && list.length > 0) {
          for (const p of list) {
            candidates.push(filePathToFileUrl(p));
          }
        }
      }
    } catch (e) {
      console.warn('Failed to list backgrounds via IPC:', e);
    }

    // 2) Fallback: try relative assets (works when opened as file/web)
    if (candidates.length === 0) {
      const fallback = [
        '../assets/backgrounds/bg-1.jpg',
        '../assets/backgrounds/bg-2.jpg',
        '../assets/backgrounds/bg-3.jpg',
        '../assets/backgrounds/bg-1.png',
        '../assets/backgrounds/bg-2.png',
        '../assets/backgrounds/bg-3.png'
      ];
      // We can't check existence easily from browser; just add them as potential
      // The first one that loads will be used. We'll attempt to preload.
      for (const rel of fallback) {
        candidates.push(rel);
      }
    }

    // Deduplicate
    const uniq = [...new Set(candidates)];
    state.backgrounds = uniq;

    if (state.backgrounds.length === 0) {
      // Use a built-in gradient fallback (no image)
      dom.bgImageA.style.backgroundImage = 'none';
      dom.bgImageA.style.background = 'linear-gradient(135deg, #1a1a1a 0%, #050505 100%)';
      return;
    }

    // Preload the chosen one first, then set it
    const startIndex = Number.isFinite(state.activeBgIndex) ? state.activeBgIndex : 0;
    const safeIndex = ((startIndex % state.backgrounds.length) + state.backgrounds.length) % state.backgrounds.length;

    // Try to preload images in order, starting from chosen index
    const tryLoad = (url) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    });

    // Find first loadable background starting from safeIndex
    let chosen = safeIndex;
    let found = false;
    for (let i = 0; i < state.backgrounds.length; i++) {
      const idx = (safeIndex + i) % state.backgrounds.length;
      // eslint-disable-next-line no-await-in-loop
      const ok = await tryLoad(state.backgrounds[idx]);
      if (ok) {
        chosen = idx;
        found = true;
        break;
      }
    }

    if (!found) {
      // none loaded; keep gradient fallback
      dom.bgImageA.style.backgroundImage = 'radial-gradient(ellipse at 30% 20%, #2a2a2a 0%, #0a0a0a 60%)';
      dom.bgImageA.style.opacity = '1';
      return;
    }

    // Set initial background without crossfade
    state.activeBgIndex = chosen;
    dom.bgImageA.style.backgroundImage = `url("${state.backgrounds[chosen]}")`;
    dom.bgImageA.style.opacity = '1';
    dom.bgImageA.classList.add('zoomed');
    state.bgLayerA = false; // next apply will use B
    dom.bgImageB.style.opacity = '0';

    // Preload the rest quietly
    for (let i = 0; i < state.backgrounds.length; i++) {
      if (i === chosen) continue;
      const img = new Image();
      img.src = state.backgrounds[i];
    }
  }

  // --------------------------------------------------
  // UI ACTIONS
  // --------------------------------------------------
  function isMobileLayout() {
    return window.innerWidth <= 860;
  }

  function closeSidebarOnMobile() {
    dom.sidebar.classList.remove('open');
  }

  function toggleSidebar() {
    if (isMobileLayout()) {
      dom.sidebar.classList.toggle('open');
      return;
    }
    state.sidebarCollapsed = !state.sidebarCollapsed;
    dom.sidebar.classList.toggle('collapsed', state.sidebarCollapsed);
    saveStore();
  }

  function hideSidebar() {
    if (isMobileLayout()) {
      dom.sidebar.classList.remove('open');
      return;
    }
    state.sidebarCollapsed = true;
    dom.sidebar.classList.add('collapsed');
    saveStore();
  }

  function setMode(mode) {
    state.mode = mode === 'plan' ? 'plan' : 'build';
    dom.modeBuild.classList.toggle('active', state.mode === 'build');
    dom.modePlan.classList.toggle('active', state.mode === 'plan');

    dom.composerModeText.textContent = state.mode === 'plan' ? 'Plan' : 'Build';

    const chat = getActiveChat();
    if (chat) {
      dom.chatSubtitle.textContent = state.mode === 'plan' ? 'Plan mode' : 'Build mode';
    }

    saveStore();
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        return true;
      } catch {
        return false;
      }
    }
  }

  function handleComposerKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!state.isGenerating) {
        sendCurrentMessage();
      }
    }
  }

  function handleGlobalClick(e) {
    // Copy code button
    const copyBtn = e.target.closest('[data-copy-code]');
    if (copyBtn) {
      const block = copyBtn.closest('.code-block');
      const codeEl = block ? block.querySelector('pre code') : null;
      const code = codeEl ? codeEl.textContent : '';
      copyToClipboard(code).then((ok) => {
        if (ok) {
          copyBtn.classList.add('copied');
          const label = copyBtn.querySelector('span');
          if (label) label.textContent = 'Скопировано';
          setTimeout(() => {
            copyBtn.classList.remove('copied');
            if (label) label.textContent = 'Копировать';
          }, 1400);
        } else {
          showToast('Не удалось скопировать');
        }
      });
      return;
    }

    // External links
    const link = e.target.closest('a[data-external-link="true"]');
    if (link) {
      e.preventDefault();
      const url = link.getAttribute('href');
      if (url) {
        if (window.femboy && window.femboy.shell && typeof window.femboy.shell.openExternal === 'function') {
          window.femboy.shell.openExternal(url);
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
      return;
    }

    // Quick prompt pills
    const pill = e.target.closest('.pill-action[data-prompt]');
    if (pill) {
      const prompt = pill.getAttribute('data-prompt') || '';
      dom.promptInput.value = prompt;
      updateCharCount();
      autoResizeTextarea();
      dom.promptInput.focus();
      // Place cursor at end
      dom.promptInput.selectionStart = dom.promptInput.selectionEnd = dom.promptInput.value.length;
      return;
    }

    // Close sidebar when clicking outside on mobile
    if (window.innerWidth <= 860 && dom.sidebar.classList.contains('open')) {
      const insideSidebar = e.target.closest('#sidebar');
      const toggleBtn = e.target.closest('#btnToggleSidebar');
      if (!insideSidebar && !toggleBtn) {
        closeSidebarOnMobile();
      }
    }
  }

  // --------------------------------------------------
  // EVENT BINDING & INIT
  // --------------------------------------------------
  function bindEvents() {
    // Window controls
    dom.btnMinimize.addEventListener('click', () => window.femboy?.window?.minimize());
    dom.btnMaximize.addEventListener('click', () => window.femboy?.window?.maximize());
    dom.btnClose.addEventListener('click', () => window.femboy?.window?.close());

    // Double-click titlebar to maximize/restore
    const titlebarDrag = document.querySelector('.titlebar-drag');
    if (titlebarDrag) {
      titlebarDrag.addEventListener('dblclick', () => window.femboy?.window?.maximize());
    }

    // Sidebar
    dom.btnNewChat.addEventListener('click', () => {
      const active = getActiveChat();
      if (active && active.messages.length === 0 && (!active.title || active.title === 'Новый чат')) {
        // Already on an empty new chat
        closeSidebarOnMobile();
        dom.promptInput.focus();
        showToast('Уже открыт новый чат');
        return;
      }
      createChat({ activate: true });
      closeSidebarOnMobile();
      dom.promptInput.focus();
    });
    dom.btnToggleSidebar.addEventListener('click', toggleSidebar);
    if (dom.btnHideSidebar) dom.btnHideSidebar.addEventListener('click', hideSidebar);

    // Settings
    dom.btnOpenSettings.addEventListener('click', openSettings);
    if (dom.modelPill) dom.modelPill.addEventListener('click', openSettings);
    if (dom.welcomeOpenSettings) dom.welcomeOpenSettings.addEventListener('click', (e) => { e.preventDefault(); openSettings(); });
    if (dom.welcomeOpenSettingsLink) dom.welcomeOpenSettingsLink.addEventListener('click', (e) => { e.preventDefault(); openSettings(); });
    dom.btnCloseSettings.addEventListener('click', closeSettings);
    dom.btnCancelSettings.addEventListener('click', closeSettings);
    dom.btnSaveSettings.addEventListener('click', saveSettingsFromForm);
    dom.btnResetSettings.addEventListener('click', resetSettings);

    // Close modal on overlay click
    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) closeSettings();
    });

    // Escape closes modal / sidebar
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.settingsModal.classList.contains('open')) {
          closeSettings();
          return;
        }
        if (dom.sidebar.classList.contains('open')) {
          closeSidebarOnMobile();
        }
      }
    });

    // Temp slider
    dom.settingTemp.addEventListener('input', syncTempLabel);

    // Provider select
    dom.settingProvider.addEventListener('change', () => {
      selectProvider(dom.settingProvider.value, { applyPreset: true });
    });

    // Model select -> input
    dom.settingModelSelect.addEventListener('change', () => {
      const val = dom.settingModelSelect.value;
      if (val) dom.settingModel.value = val;
    });

    // Load models
    dom.btnLoadModels.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      loadModelsFromProvider();
    });

    // Toggle API key visibility
    dom.btnToggleKey.addEventListener('click', () => {
      const isPass = dom.settingApiKey.type === 'password';
      dom.settingApiKey.type = isPass ? 'text' : 'password';
      dom.btnToggleKey.title = isPass ? 'Скрыть' : 'Показать';
    });

    // Composer
    dom.btnSend.addEventListener('click', sendCurrentMessage);
    dom.promptInput.addEventListener('keydown', handleComposerKeydown);
    dom.promptInput.addEventListener('input', () => {
      updateCharCount();
      autoResizeTextarea();
    });

    // Chat search
    if (dom.chatSearch) {
      dom.chatSearch.addEventListener('input', () => {
        state.chatSearch = dom.chatSearch.value || '';
        renderChatList();
      });
    }

    // Mode toggle
    dom.modeBuild.addEventListener('click', () => setMode('build'));
    dom.modePlan.addEventListener('click', () => setMode('plan'));
    if (dom.composerModeText) {
      dom.composerModeText.style.cursor = 'pointer';
      dom.composerModeText.title = 'Переключить режим';
      dom.composerModeText.addEventListener('click', () => {
        setMode(state.mode === 'build' ? 'plan' : 'build');
      });
    }

    // Background
    dom.btnCycleBg.addEventListener('click', cycleBackground);

    // Global click delegation
    document.addEventListener('click', handleGlobalClick);

    // Prevent drag/drop from navigating away
    document.addEventListener('dragover', (e) => { e.preventDefault(); });
    document.addEventListener('drop', (e) => { e.preventDefault(); });
  }

  async function init() {
    loadStore();
    bindEvents();
    applySettingsToUI();
    setMode(state.mode || 'build');

    if (state.sidebarCollapsed) {
      dom.sidebar.classList.add('collapsed');
    }

    // Ensure there's at least one chat
    if (state.chats.length === 0) {
      createChat({ activate: true });
    } else {
      // Validate activeChatId
      if (!state.activeChatId || !state.chats.find(c => c.id === state.activeChatId)) {
        state.activeChatId = state.chats[0].id;
      }
      renderChatList();
      renderActiveChat();
    }

    updateCharCount();
    autoResizeTextarea();
    syncGeneratingUI();

    // Load backgrounds (async)
    loadBackgrounds().catch((e) => console.warn('Background load failed:', e));

    // Focus input
    setTimeout(() => {
      dom.promptInput.focus();
    }, 300);

    // Subtle: show version in console
    console.log('%cFemboy Code%c v1.0.0 — cute code, serious power ♡', 'font-weight:bold;color:#fff;background:#111;padding:4px 8px;border-radius:6px', 'color:#aaa');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
