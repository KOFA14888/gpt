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
    projects: [],
    activeProjectId: '',
    activeChatId: null,
    mode: 'build', // 'build' | 'plan'
    isGenerating: false,
    activeRequestId: null,
    abortRequested: false,
    backgrounds: [],
    activeBgIndex: 0,
    bgLayerA: true,
    sidebarCollapsed: false,
    chatSearch: '',
    attachments: [],
    availableModels: []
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
    sidebar: $('sidebar'),
    chatTitle: $('chatTitle'),
    chatSubtitle: $('chatSubtitle'),
    modeBuild: $('modeBuild'),
    modePlan: $('modePlan'),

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
    statusText: $('statusText'),
    composerModelSelect: $('composerModelSelect'),
    btnAttach: $('btnAttach'),
    fileInput: $('fileInput'),
    attachmentsRow: $('attachmentsRow'),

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

    // search popup
    btnChatSearch: $('btnChatSearch'),
    searchPopup: $('searchPopup'),
    searchPopupInput: $('searchPopupInput'),
    searchPopupResults: $('searchPopupResults'),
    btnCloseSearch: $('btnCloseSearch'),

    // projects
    projectSelect: $('projectSelect'),
    btnAddProject: $('btnAddProject'),
    btnEditProject: $('btnEditProject'),
    projectModal: $('projectModal'),
    projectModalTitle: $('projectModalTitle'),
    btnCloseProjectModal: $('btnCloseProjectModal'),
    projectName: $('projectName'),
    projectPath: $('projectPath'),
    projectNotes: $('projectNotes'),
    btnDeleteProject: $('btnDeleteProject'),
    btnCancelProject: $('btnCancelProject'),
    btnSaveProject: $('btnSaveProject'),
    btnPickProjectFolder: $('btnPickProjectFolder'),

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
    // reserved (composer meta removed by design)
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
        if (Array.isArray(parsed.projects)) {
          state.projects = parsed.projects.filter(p => p && typeof p === 'object' && p.id).map(p => ({
            id: String(p.id),
            name: String(p.name || 'Проект'),
            path: String(p.path || ''),
            notes: String(p.notes || ''),
            createdAt: p.createdAt || nowISO(),
            updatedAt: p.updatedAt || p.createdAt || nowISO()
          }));
        }
        if (typeof parsed.activeProjectId === 'string') {
          state.activeProjectId = parsed.activeProjectId;
        }
        if (Array.isArray(parsed.chats)) {
          state.chats = parsed.chats.filter(c => c && typeof c === 'object' && c.id).map(c => ({
            ...c,
            projectId: typeof c.projectId === 'string' ? c.projectId : ''
          }));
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
        projects: state.projects,
        activeProjectId: state.activeProjectId,
        activeChatId: state.activeChatId,
        mode: state.mode,
        activeBgIndex: state.activeBgIndex,
        sidebarCollapsed: state.sidebarCollapsed
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('Failed to save store:', e);
      // If quota exceeded because of image attachments, retry without image data urls
      try {
        const safeChats = (state.chats || []).map(c => ({
          ...c,
          messages: (c.messages || []).map(m => ({
            ...m,
            attachments: Array.isArray(m.attachments) ? m.attachments.map(a => ({ kind: a.kind, name: a.name })) : m.attachments
          }))
        }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          settings: state.settings,
          chats: safeChats,
          projects: state.projects,
          activeProjectId: state.activeProjectId,
          activeChatId: state.activeChatId,
          mode: state.mode,
          activeBgIndex: state.activeBgIndex,
          sidebarCollapsed: state.sidebarCollapsed
        }));
      } catch (e2) {
        console.warn('Failed to save store (fallback):', e2);
      }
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

    const projectFiltered = state.activeProjectId
      ? sorted.filter(c => (c.projectId || '') === state.activeProjectId)
      : sorted;

    const filtered = q
      ? projectFiltered.filter(c => String(c.title || '').toLowerCase().includes(q))
      : projectFiltered;

    dom.chatCount.textContent = String(projectFiltered.length);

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
    const project = getActiveProject();
    const modeLabel = state.mode === 'plan' ? 'Plan mode' : 'Build mode';
    dom.chatSubtitle.textContent = project ? `${modeLabel} · ${project.name}` : modeLabel;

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
        <div class="typing-indicator" data-fun="1" aria-label="Печатает">
          <div class="typing-ascii">(づ｡◕‿‿◕｡)づ</div>
          <div class="typing-phrase">kissing boys...</div>
        </div>
      `;
    } else if (msg.role === 'user') {
      const text = typeof msg.displayContent === 'string' ? msg.displayContent : (typeof msg.content === 'string' ? msg.content : '[сообщение]');
      let html = `<div class="markdown-body">${escapeHtml(text).replace(/\n/g, '<br />')}</div>`;
      const atts = Array.isArray(msg.attachments) ? msg.attachments : [];
      const imgs = atts.filter(a => a && a.kind === 'image' && a.dataUrl);
      if (imgs.length > 0) {
        html += '<div class="msg-attachments">' + imgs.map(a => `<img class="msg-attachment-image" src="${a.dataUrl}" alt="${escapeHtml(a.name || 'image')}" />`).join('') + '</div>';
      }
      const files = atts.filter(a => a && a.kind === 'text');
      if (files.length > 0) {
        html += '<div class="msg-file-badges">' + files.map(a => `<span class="msg-file-badge">📎 ${escapeHtml(a.name || 'file')}</span>`).join('') + '</div>';
      }
      bubble.innerHTML = html;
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
        <div class="typing-indicator" data-fun="1" aria-label="Печатает">
          <div class="typing-ascii">(づ｡◕‿‿◕｡)づ</div>
          <div class="typing-phrase">kissing boys...</div>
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
      projectId: state.activeProjectId || '',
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
    const firstUser = chat.messages.find(m => m.role === 'user' && (m.content || m.displayContent));
    if (firstUser) {
      const basis = typeof firstUser.displayContent === 'string' && firstUser.displayContent.trim()
        ? firstUser.displayContent
        : (typeof firstUser.content === 'string' ? firstUser.content : 'Изображение');
      chat.title = truncate(basis, 42) || 'Новый чат';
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

    // Keep composer model list in sync (presets/fallback)
    if (models.length > 0) {
      state.availableModels = [...new Set([...(state.availableModels || []), ...models])].sort((a,b)=>a.localeCompare(b));
      syncComposerModelSelect();
    }
  }

  function updateProviderHint(providerId) {
    const p = getProviderById(providerId);
    dom.providerHint.textContent = p.note || '';
    dom.settingBaseUrl.placeholder = p.baseUrl || 'https://...';
    dom.settingApiKey.placeholder = p.placeholder || 'API key';
  }

  function setModelFieldMode(providerId) {
    const isCustom = providerId === 'custom';
    const modelField = document.getElementById('modelField');
    if (modelField) modelField.classList.toggle('custom-provider', isCustom);
    dom.settingModel.style.display = isCustom ? '' : 'none';
    dom.settingModelSelect.style.display = isCustom ? 'none' : '';
    dom.btnLoadModels.style.display = '';
    if (isCustom) {
      dom.modelHint.textContent = 'Для кастомного провайдера укажи модель вручную.';
      dom.settingModel.placeholder = 'model-name';
    } else {
      dom.modelHint.textContent = 'Модели загружаются через API провайдера...';
      // show loading placeholder while fetch happens
      if (dom.settingModelSelect.options.length <= 1) {
        dom.settingModelSelect.innerHTML = '<option value="">— Загрузка моделей... —</option>';
      }
    }
  }

  function selectProvider(providerId, { applyPreset = false, keepModel = false } = {}) {
    const provider = getProviderById(providerId);
    dom.settingProvider.value = provider.id;

    dom.providerStrip.querySelectorAll('.provider-chip').forEach(chip => {
      chip.classList.toggle('active', chip.dataset.providerId === provider.id);
    });

    if (applyPreset) {
      state.availableModels = [...(provider.models || [])];
    }
    setModelSuggestions(provider.id);
    updateProviderHint(provider.id);
    setModelFieldMode(provider.id);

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

    // Auto-load models for non-custom providers (from API)
    if (provider.id !== 'custom' && applyPreset) {
      dom.settingModelSelect.innerHTML = '<option value="">— Загрузка моделей из API... —</option>';
      loadModelsFromProvider({ silent: true, fallbackToPresets: true });
    } else if (provider.id !== 'custom') {
      // even when not applying preset (e.g. opening settings), try API
      // but keep existing options visible until loaded
    }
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

    // Auto-load models for non-custom providers when opening settings
    if (providerId !== 'custom') {
      loadModelsFromProvider({ silent: true });
    }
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
    state.availableModels = [...(provider.models || [])];
    applySettingsToUI();
    closeSettings();
    showToast('Настройки сохранены');
    refreshModelsForCurrentProvider({ silent: true }).catch(() => {});
  }

  function resetSettings() {
    if (!confirm('Сбросить настройки к значениям по умолчанию?')) return;
    state.settings = { ...DEFAULT_SETTINGS };
    saveStore();
    applySettingsToUI();
    openSettings();
    showToast('Настройки сброшены');
  }

  function syncComposerModelSelect() {
    const sel = dom.composerModelSelect;
    if (!sel) return;
    const provider = getProviderById(state.settings.provider || detectProviderFromSettings(state.settings));
    const current = String(state.settings.model || '').trim();
    const base = Array.isArray(state.availableModels) && state.availableModels.length > 0
      ? state.availableModels
      : (provider.models || []);
    const models = [...new Set([...base, ...(current ? [current] : [])])].filter(Boolean);

    sel.innerHTML = '';

    const ph = document.createElement('option');
    ph.value = '';
    ph.textContent = models.length ? 'Выбрать модель...' : 'Модель не настроена';
    sel.appendChild(ph);

    for (const m of models) {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      sel.appendChild(opt);
    }

    // For custom provider, add a hint option to open settings
    if (provider.id === 'custom' && models.length === 0) {
      ph.textContent = current ? current : 'Указать модель в настройках...';
      if (current) {
        const opt = document.createElement('option');
        opt.value = current;
        opt.textContent = current;
        sel.innerHTML = '';
        sel.appendChild(opt);
      }
    }

    if (current) {
      // ensure exists
      let has = Array.from(sel.options).some(o => o.value === current);
      if (!has) {
        const opt = document.createElement('option');
        opt.value = current;
        opt.textContent = current;
        sel.appendChild(opt);
      }
      sel.value = current;
    } else {
      sel.value = '';
    }
  }

  function setModelFromComposer(value) {
    const model = String(value || '').trim();
    if (!model) return;
    state.settings.model = model;
    saveStore();
    applySettingsToUI();
  }

  async function refreshModelsForCurrentProvider({ silent = true } = {}) {
    const provider = getProviderById(state.settings.provider || detectProviderFromSettings(state.settings));
    // Seed from presets immediately
    if (!state.availableModels.length) {
      state.availableModels = [...(provider.models || [])];
      syncComposerModelSelect();
    }

    const baseUrl = String(state.settings.baseUrl || provider.baseUrl || '').trim().replace(/\/+$/, '');
    const apiKey = String(state.settings.apiKey || '').trim();
    if (!baseUrl) return;
    if (!window.femboy || !window.femboy.models || typeof window.femboy.models.list !== 'function') return;

    try {
      const result = await window.femboy.models.list({
        provider: provider.type === 'anthropic' ? 'anthropic' : 'openai-compatible',
        baseUrl,
        apiKey
      });
      const models = Array.isArray(result?.models) ? result.models : [];
      if (models.length > 0) {
        const merged = [...new Set([...(provider.models || []), ...models])].sort((a,b)=>a.localeCompare(b));
        state.availableModels = merged;
        syncComposerModelSelect();
      } else {
        // keep presets
        if (!state.availableModels.length) state.availableModels = [...(provider.models || [])];
        syncComposerModelSelect();
      }
    } catch (e) {
      if (!silent) console.warn('Model refresh failed:', e);
      if (!state.availableModels.length) state.availableModels = [...(provider.models || [])];
      syncComposerModelSelect();
    }
  }

  function applySettingsToUI() {
    syncComposerModelSelect();
    updateWelcomeNote();
  }

  async function loadModelsFromProvider({ silent = false, fallbackToPresets = false } = {}) {
    const providerId = dom.settingProvider.value || 'custom';
    const provider = getProviderById(providerId);
    const baseUrl = dom.settingBaseUrl.value.trim().replace(/\/+$/, '') || provider.baseUrl;
    const apiKey = dom.settingApiKey.value.trim();

    if (!baseUrl) {
      if (fallbackToPresets) { setModelSuggestions(provider.id); syncModelSelectToInput(); }
      if (!silent) showToast('Сначала укажи Base URL');
      dom.modelHint.textContent = provider.id === 'custom'
        ? 'Для кастомного провайдера укажи модель вручную.'
        : 'Укажи Base URL, чтобы загрузить модели через API.';
      return;
    }

    const btn = dom.btnLoadModels;
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Загружаю...';
    if (!silent) dom.modelHint.textContent = 'Загружаю список моделей...';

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
        if (fallbackToPresets) { setModelSuggestions(provider.id); syncModelSelectToInput(); }
        if (!silent) {
          showToast('Модели не найдены');
          dom.modelHint.textContent = 'Провайдер не вернул список моделей. Можно вписать модель вручную.';
        } else {
          dom.modelHint.textContent = provider.id === 'custom'
            ? 'Впиши модель вручную или загрузи список.'
            : 'API не вернул список моделей — показан базовый список. Нажми «Обновить список» после проверки ключа/URL.';
        }
        return;
      }

      const merged = [...new Set([...(provider.models || []), ...models])].sort((a,b) => a.localeCompare(b));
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
      state.availableModels = merged;
      syncComposerModelSelect();
      dom.modelHint.textContent = `Моделей в списке: ${merged.length} (загружено с API: ${models.length}).`;
      if (!silent) showToast(`Загружено моделей: ${models.length}`);
    } catch (err) {
      console.error('Failed to load models:', err);
      const msg = (err && err.message) ? err.message : String(err);
      if (!silent) {
        dom.modelHint.textContent = `Не удалось загрузить модели: ${msg}`;
        showToast('Не удалось загрузить модели');
      } else {
        dom.modelHint.textContent = provider.id === 'custom'
          ? 'Для кастомного провайдера укажи модель вручную.'
          : 'Автозагрузка моделей через API не удалась (нужен ключ/доступ). Показан базовый список — можно нажать «Обновить список».';
        setModelSuggestions(provider.id);
        syncModelSelectToInput();
      }
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
  }

  // --------------------------------------------------
  // ATTACHMENTS
  // --------------------------------------------------
  function isImageFile(file) {
    return file && typeof file.type === 'string' && file.type.startsWith('image/');
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  function extFromName(name) {
    const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : '';
  }

  async function onFilesSelected(e) {
    const files = Array.from((e.target && e.target.files) || e.files || []);
    if (e.target) e.target.value = '';
    if (dom.fileInput) dom.fileInput.value = '';
    if (files.length === 0) return;

    for (const file of files) {
      try {
        if (isImageFile(file)) {
          const dataUrl = await readFileAsDataURL(file);
          // Downscale large images to keep payload sane
          const optimized = await shrinkImageDataUrl(dataUrl, 1600, 0.85);
          state.attachments.push({
            id: crypto.randomUUID ? crypto.randomUUID() : ('att_' + Date.now() + '_' + Math.random().toString(16).slice(2)),
            kind: 'image',
            name: file.name || 'image',
            mime: file.type || 'image/png',
            dataUrl: optimized,
            size: file.size || 0
          });
        } else {
          // text-like files
          const maxChars = 120000;
          let text = await readFileAsText(file);
          let truncated = false;
          if (text.length > maxChars) {
            text = text.slice(0, maxChars) + '\n\n[...файл обрезан для отправки...]';
            truncated = true;
          }
          state.attachments.push({
            id: crypto.randomUUID ? crypto.randomUUID() : ('att_' + Date.now() + '_' + Math.random().toString(16).slice(2)),
            kind: 'text',
            name: file.name || 'file.txt',
            mime: file.type || 'text/plain',
            text,
            truncated,
            size: file.size || 0
          });
        }
      } catch (err) {
        console.error('Failed to attach file:', err);
        showToast('Не удалось прикрепить файл: ' + (file.name || ''));
      }
    }
    renderAttachments();
    updateCharCount();
  }

  function shrinkImageDataUrl(dataUrl, maxDim = 1600, quality = 0.85) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        if (scale >= 1 && String(dataUrl).length < 1_500_000) {
          resolve(dataUrl);
          return;
        }
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0,0,width,height);
        ctx.drawImage(img, 0, 0, width, height);
        // Use jpeg for big photos to reduce payload; keep png for small/transparent-ish cases
        const isPng = String(dataUrl).startsWith('data:image/png');
        const out = (isPng && scale === 1)
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', quality);
        resolve(out);
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  function removeAttachment(id) {
    state.attachments = state.attachments.filter(a => a.id !== id);
    renderAttachments();
    updateCharCount();
  }

  function renderAttachments() {
    const row = dom.attachmentsRow;
    if (!row) return;
    row.innerHTML = '';
    row.classList.toggle('has-files', state.attachments.length > 0);
    for (const att of state.attachments) {
      const chip = document.createElement('div');
      chip.className = 'attachment-chip';
      if (att.kind === 'image' && att.dataUrl) {
        const img = document.createElement('img');
        img.className = 'attachment-chip-preview';
        img.src = att.dataUrl;
        img.alt = att.name || 'image';
        chip.appendChild(img);
      } else {
        const icon = document.createElement('span');
        icon.style.color = '#bdbdbd';
        icon.textContent = '📎';
        chip.appendChild(icon);
      }
      const name = document.createElement('span');
      name.className = 'attachment-chip-name';
      name.textContent = att.name || 'вложение';
      chip.appendChild(name);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'attachment-chip-remove';
      remove.title = 'Убрать';
      remove.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
      remove.addEventListener('click', () => removeAttachment(att.id));
      chip.appendChild(remove);

      row.appendChild(chip);
    }
  }

  function buildUserMessageContent(text, attachments) {
    const hasImages = attachments.some(a => a.kind === 'image');
    const textParts = [];
    const trimmed = String(text || '').trim();
    if (trimmed) textParts.push(trimmed);

    // Include text file contents inline
    const textFiles = attachments.filter(a => a.kind === 'text');
    for (const f of textFiles) {
      const fence = extFromName(f.name) || '';
      textParts.push(`\n\n[Вложенный файл: ${f.name}]\n\`\`\`${fence}\n${f.text || ''}\n\`\`\``);
    }

    const finalText = textParts.join('\n').trim() || (hasImages ? 'Что на изображении?' : '');

    if (!hasImages) {
      return { content: finalText, displayContent: finalText, attachmentsMeta: attachments.map(a => ({ kind: a.kind, name: a.name })) };
    }

    // OpenAI-style multimodal content; main.js converts for Anthropic.
    const parts = [{ type: 'text', text: finalText }];
    for (const img of attachments.filter(a => a.kind === 'image')) {
      parts.push({
        type: 'image_url',
        image_url: { url: img.dataUrl }
      });
    }
    return { content: parts, displayContent: finalText, attachmentsMeta: attachments.map(a => ({ kind: a.kind, name: a.name, dataUrl: a.kind === 'image' ? a.dataUrl : undefined })) };
  }

  // --------------------------------------------------
  // MESSAGING / API
  // --------------------------------------------------
  function getActiveProject() {
    if (!state.activeProjectId) return null;
    return (state.projects || []).find(p => p.id === state.activeProjectId) || null;
  }

  function buildProjectContext() {
    const p = getActiveProject();
    if (!p) return '';
    const lines = [];
    lines.push(`Текущий проект: ${p.name || 'Без названия'}`);
    if (p.path) lines.push(`Путь: ${p.path}`);
    if (p.notes) lines.push(`Заметки проекта: ${p.notes}`);
    return lines.join('\n');
  }

  function buildMessagesForAPI(chat) {
    const msgs = [];

    const systemPrompt = (state.settings.systemPrompt || '').trim();
    const modeNote = state.mode === 'plan'
      ? 'Режим: PLAN. Сначала анализируй, уточняй детали, предлагай план. Не вноси большие изменения в код без запроса — сначала план.'
      : 'Режим: BUILD. Давай конкретные решения, рабочий код и понятные шаги.';
    const projectCtx = buildProjectContext();

    const finalSystem = [systemPrompt, modeNote, projectCtx].filter(Boolean).join('\n\n');
    if (finalSystem) {
      msgs.push({ role: 'system', content: finalSystem });
    }

    for (const m of chat.messages) {
      if (m.role !== 'user' && m.role !== 'assistant') continue;
      if (m.role === 'assistant' && m.pending && !m.content) continue;
      // content can be string or multimodal array (for images)
      const content = m.content;
      if (Array.isArray(content)) {
        msgs.push({ role: m.role, content });
      } else {
        msgs.push({ role: m.role, content: content || '' });
      }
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
    const attachments = [...state.attachments];
    if (!text && attachments.length === 0) return;

    const chat = ensureActiveChat();

    const built = buildUserMessageContent(text, attachments);
    const userMsg = {
      id: uid(),
      role: 'user',
      content: built.content,           // may be string or multimodal array
      displayContent: built.displayContent,
      attachments: built.attachmentsMeta,
      createdAt: nowISO()
    };
    chat.messages.push(userMsg);
    chat.updatedAt = nowISO();
    updateChatTitleFromFirstMessage(chat);

    dom.promptInput.value = '';
    state.attachments = [];
    renderAttachments();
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

  const FUN_STATUSES = [
    'kissing boys...',
    'doing some work for you...',
    'vibecoding...',
    'la la la la la~',
    'thinking cute thoughts...',
    'making magic...',
    'boykissing in progress...',
    'cooking code...',
    'uwu compiling vibes...',
    'summoning braincells...'
  ];

  const ASCII_FRAMES = [
    '(づ｡◕‿‿◕｡)づ',
    '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧',
    '(｡･ω･｡)ﾉ♡',
    '(*^‿^*)',
    '(✿◠‿◠)',
    '(=^･ω･^=)',
    '(っ˘ω˘ς )'
  ];

  let _statusTimer = null;
  let _statusFrame = 0;

  function startFunStatus() {
    stopFunStatus();
    const pick = () => {
      const phrase = FUN_STATUSES[Math.floor(Math.random() * FUN_STATUSES.length)];
      const art = ASCII_FRAMES[_statusFrame % ASCII_FRAMES.length];
      _statusFrame++;
      setStatus(`${art}  ${phrase}`);
      // also update typing indicator text if present
      const typing = document.querySelector('.typing-indicator[data-fun="1"] .typing-ascii');
      if (typing) typing.textContent = art;
      const typingText = document.querySelector('.typing-indicator[data-fun="1"] .typing-phrase');
      if (typingText) typingText.textContent = phrase;
    };
    pick();
    _statusTimer = setInterval(pick, 1400);
  }

  function stopFunStatus() {
    if (_statusTimer) {
      clearInterval(_statusTimer);
      _statusTimer = null;
    }
  }

  function syncGeneratingUI() {
    const generating = state.isGenerating;
    dom.sendIcon.style.display = generating ? 'none' : '';
    dom.stopIcon.style.display = generating ? '' : 'none';
    dom.btnSend.classList.toggle('stop-mode', generating);
    dom.btnSend.title = generating ? 'Остановить' : 'Отправить';
    dom.promptInput.disabled = generating;
    if (generating) {
      startFunStatus();
    } else {
      stopFunStatus();
      setStatus('Готово');
    }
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
  // PROJECTS
  // --------------------------------------------------
  function renderProjectSelect() {
    if (!dom.projectSelect) return;
    const current = state.activeProjectId || '';
    dom.projectSelect.innerHTML = '<option value="">Все проекты</option>';
    for (const p of (state.projects || [])) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name || 'Проект';
      dom.projectSelect.appendChild(opt);
    }
    dom.projectSelect.value = (state.projects || []).some(p => p.id === current) ? current : '';
    if (!dom.projectSelect.value) state.activeProjectId = '';
  }

  function openProjectModal(projectId = null) {
    const p = projectId ? (state.projects || []).find(x => x.id === projectId) : null;
    dom.projectModal.dataset.editingId = p ? p.id : '';
    dom.projectModalTitle.textContent = p ? 'Настройки проекта' : 'Новый проект';
    dom.projectName.value = p ? (p.name || '') : '';
    dom.projectPath.value = p ? (p.path || '') : '';
    dom.projectNotes.value = p ? (p.notes || '') : '';
    dom.btnDeleteProject.style.display = p ? '' : 'none';
    dom.projectModal.classList.add('open');
    setTimeout(() => dom.projectName.focus(), 30);
  }

  function closeProjectModal() {
    dom.projectModal.classList.remove('open');
    dom.projectModal.dataset.editingId = '';
  }

  function saveProjectFromModal() {
    const editingId = dom.projectModal.dataset.editingId || '';
    const name = dom.projectName.value.trim() || 'Проект';
    const path = dom.projectPath.value.trim();
    const notes = dom.projectNotes.value.trim();

    if (editingId) {
      const p = (state.projects || []).find(x => x.id === editingId);
      if (p) {
        p.name = name;
        p.path = path;
        p.notes = notes;
        p.updatedAt = nowISO();
      }
    } else {
      const p = {
        id: uid(),
        name,
        path,
        notes,
        createdAt: nowISO(),
        updatedAt: nowISO()
      };
      state.projects.push(p);
      state.activeProjectId = p.id;
    }

    saveStore();
    renderProjectSelect();
    renderChatList();
    closeProjectModal();
    showToast('Проект сохранён');
  }

  function deleteProjectById(projectId) {
    const idx = (state.projects || []).findIndex(p => p.id === projectId);
    if (idx === -1) return;
    const name = state.projects[idx].name || 'Проект';
    if (!confirm(`Удалить проект "${name}"? Чаты останутся, но отвяжутся от проекта.`)) return;
    state.projects.splice(idx, 1);
    for (const c of state.chats) {
      if (c.projectId === projectId) c.projectId = '';
    }
    if (state.activeProjectId === projectId) state.activeProjectId = '';
    saveStore();
    renderProjectSelect();
    renderChatList();
    closeProjectModal();
    showToast('Проект удалён');
  }

  function setActiveProject(projectId) {
    state.activeProjectId = projectId || '';
    saveStore();
    renderProjectSelect();
    renderChatList();
    // If active chat is outside selected project, switch to latest in project
    if (state.activeProjectId) {
      const active = getActiveChat();
      if (!active || (active.projectId || '') !== state.activeProjectId) {
        const next = state.chats
          .filter(c => (c.projectId || '') === state.activeProjectId)
          .sort((a,b) => new Date(b.updatedAt||b.createdAt||0) - new Date(a.updatedAt||a.createdAt||0))[0];
        if (next) {
          state.activeChatId = next.id;
          saveStore();
          renderChatList();
          renderActiveChat();
        }
      }
    }
  }

  // --------------------------------------------------
  // SEARCH POPUP
  // --------------------------------------------------
  function openSearchPopup() {
    if (!dom.searchPopup) return;
    dom.searchPopup.classList.add('open');
    dom.searchPopupInput.value = '';
    renderSearchResults('');
    setTimeout(() => dom.searchPopupInput.focus(), 30);
  }

  function closeSearchPopup() {
    if (!dom.searchPopup) return;
    dom.searchPopup.classList.remove('open');
  }

  function messageTextForSearch(msg) {
    if (!msg) return '';
    if (typeof msg.displayContent === 'string' && msg.displayContent.trim()) return msg.displayContent;
    if (typeof msg.content === 'string') return msg.content;
    if (Array.isArray(msg.content)) {
      return msg.content.map(p => (p && p.type === 'text' ? (p.text || '') : '')).join(' ');
    }
    return '';
  }

  function findChatSnippet(chat, q) {
    const messages = Array.isArray(chat.messages) ? chat.messages : [];
    for (let i = messages.length - 1; i >= 0; i--) {
      const text = messageTextForSearch(messages[i]);
      const lower = text.toLowerCase();
      const idx = lower.indexOf(q);
      if (idx !== -1) {
        const start = Math.max(0, idx - 28);
        const end = Math.min(text.length, idx + q.length + 52);
        let snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();
        if (start > 0) snippet = '…' + snippet;
        if (end < text.length) snippet = snippet + '…';
        return snippet;
      }
    }
    return '';
  }

  function renderSearchResults(query) {
    const q = String(query || '').trim().toLowerCase();
    const sorted = [...state.chats].sort((a, b) => {
      const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return tb - ta;
    });

    const filtered = q ? sorted.map(chat => {
      const title = String(chat.title || '').toLowerCase();
      const inTitle = title.includes(q);
      const snippet = inTitle ? '' : findChatSnippet(chat, q);
      const inMessages = Boolean(snippet);
      return { chat, inTitle, inMessages, snippet };
    }).filter(x => x.inTitle || x.inMessages) : sorted.map(chat => ({ chat, inTitle: false, inMessages: false, snippet: '' }));

    dom.searchPopupResults.innerHTML = '';
    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = q ? 'Ничего не найдено.' : 'Пока нет чатов.';
      dom.searchPopupResults.appendChild(empty);
      return;
    }

    for (const itemData of filtered.slice(0, 80)) {
      const chat = itemData.chat;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'search-result-item';
      item.innerHTML = `
        <div class="search-result-main">
          <span class="search-result-title"></span>
          <span class="search-result-snippet"></span>
        </div>
        <span class="search-result-meta"></span>
      `;
      item.querySelector('.search-result-title').textContent = chat.title || 'Новый чат';
      const snippetEl = item.querySelector('.search-result-snippet');
      if (itemData.snippet) {
        snippetEl.textContent = itemData.snippet;
        snippetEl.style.display = '';
      } else {
        snippetEl.style.display = 'none';
      }
      item.querySelector('.search-result-meta').textContent = formatTime(chat.updatedAt || chat.createdAt);
      item.addEventListener('click', () => {
        openChat(chat.id);
        closeSearchPopup();
      });
      dom.searchPopupResults.appendChild(item);
    }
  }

  // --------------------------------------------------
  // CARET TRAIL (Kitty/Neovide-like)
  // --------------------------------------------------
  function initCaretTrail() {
    const shell = document.getElementById('composerInputShell');
    const textarea = dom.promptInput;
    const canvas = document.getElementById('caretTrailCanvas');
    const caret = document.getElementById('fakeCaret');
    if (!shell || !textarea || !canvas || !caret) return;

    const ctx = canvas.getContext('2d');
    const mirror = document.createElement('div');
    mirror.className = 'caret-mirror';
    // Mirror must match textarea typography/layout exactly
    mirror.style.position = 'absolute';
    mirror.style.left = '-9999px';
    mirror.style.top = '0';
    mirror.style.visibility = 'hidden';
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.wordWrap = 'break-word';
    mirror.style.overflowWrap = 'break-word';
    mirror.style.pointerEvents = 'none';
    mirror.style.boxSizing = 'border-box';
    document.body.appendChild(mirror);

    let target = { x: 0, y: 0, h: 22 };
    let current = { x: 0, y: 0, h: 22 };
    let prevTarget = { x: 0, y: 0, h: 22 };
    let visible = false;
    let typingUntil = 0;
    let rafId = null;
    let lastTs = 0;

    // Trail particles/segments
    const trail = []; // {x,y,tx,ty,h,th,alpha,width,glow,life,maxLife}
    let lastEmit = 0;

    function syncMirrorStyles() {
      const cs = getComputedStyle(textarea);
      const props = [
        'fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','textTransform',
        'wordSpacing','textIndent','paddingTop','paddingRight','paddingBottom','paddingLeft',
        'borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth',
        'borderTopStyle','borderRightStyle','borderBottomStyle','borderLeftStyle',
        'lineHeight','boxSizing'
      ];
      for (const p of props) mirror.style[p] = cs[p];
      // Use actual textarea width; border-box sizing is copied so this matches layout.
      mirror.style.width = cs.width;
    }

    function measureCaret() {
      syncMirrorStyles();
      const value = textarea.value || '';
      const pos = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : value.length;

      const before = value.slice(0, pos);
      const after = value.slice(pos) || '.';

      // Use a marker span for caret position
      mirror.textContent = '';
      const beforeNode = document.createTextNode(before);
      const marker = document.createElement('span');
      marker.textContent = after.charAt(0) === '\n' ? '\n' : after.charAt(0);
      // We want position at start of marker (i.e. end of before)
      // Better: place a zero-width marker between before and after
      mirror.textContent = '';
      mirror.appendChild(document.createTextNode(before));
      const caretMarker = document.createElement('span');
      caretMarker.textContent = '\u200b';
      mirror.appendChild(caretMarker);
      // trailing content not necessary for position; but needed for line wrapping consistency
      const rest = document.createTextNode(after);
      mirror.appendChild(rest);

      const mirrorRect = mirror.getBoundingClientRect();
      const markerRect = caretMarker.getBoundingClientRect();
      const taRect = textarea.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();

      const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight) || 22;
      const x = (markerRect.left - mirrorRect.left) - textarea.scrollLeft + (taRect.left - shellRect.left);
      const y = (markerRect.top - mirrorRect.top) - textarea.scrollTop + (taRect.top - shellRect.top);

      // Clamp inside shell
      const maxX = shell.clientWidth - 4;
      const maxY = shell.clientHeight - 2;
      return {
        x: Math.max(0, Math.min(maxX, x)),
        y: Math.max(0, Math.min(maxY, y)),
        h: lineHeight
      };
    }

    function updateTarget() {
      const m = measureCaret();
      prevTarget = { ...target };
      target = m;
      // If first time / big teleport after hidden, snap
      if (!visible || (Math.abs(current.x - target.x) > 2000)) {
        current = { ...target };
      }
      typingUntil = performance.now() + 450;
      shell.classList.add('typing');
    }

    function resizeCanvas() {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, shell.clientWidth);
      const h = Math.max(1, shell.clientHeight);
      const nextW = Math.floor(w * dpr);
      const nextH = Math.floor(h * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function emitTrail(from, to, dt) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist < 0.5) return;

      // Big jump => brighter, longer-lived comet ribbon
      const bigJump = dist > 60;
      const veryBig = dist > 180;
      const life = bigJump ? (veryBig ? 0.55 : 0.42) : 0.26;
      const width = bigJump ? (veryBig ? 10 : 7) : 4;
      const alpha = bigJump ? (veryBig ? 0.55 : 0.42) : 0.22;
      const glow = bigJump ? (veryBig ? 22 : 14) : 8;

      trail.push({
        x: from.x, y: from.y, h: from.h,
        tx: to.x, ty: to.y, th: to.h,
        age: 0,
        life,
        width,
        alpha,
        glow,
        bigJump
      });

      // Limit trail size
      if (trail.length > 28) trail.splice(0, trail.length - 28);
    }

    function draw() {
      resizeCanvas();
      const w = shell.clientWidth;
      const h = shell.clientHeight;
      ctx.clearRect(0, 0, w, h);

      if (trail.length === 0) return;

      for (const seg of trail) {
        const t = seg.age / seg.life;
        const ease = 1 - Math.pow(1 - t, 2);
        const inv = 1 - t;
        const alpha = seg.alpha * inv;

        // Ribbon from old to current interpolated point (elastic tail)
        const headX = seg.x + (seg.tx - seg.x) * Math.min(1, ease * 1.15);
        const headY = seg.y + (seg.ty - seg.y) * Math.min(1, ease * 1.15);
        const tailX = seg.x + (seg.tx - seg.x) * Math.max(0, ease - 0.18);
        const tailY = seg.y + (seg.ty - seg.y) * Math.max(0, ease - 0.18);
        const headH = seg.h + (seg.th - seg.h) * Math.min(1, ease * 1.1);
        const tailH = seg.h + (seg.th - seg.h) * Math.max(0, ease - 0.18);

        const dx = headX - tailX;
        const dy = headY - tailY;
        const len = Math.sqrt(dx*dx + dy*dy);
        if (len < 0.3) continue;

        // Draw a soft glowing ribbon as a thick line with round caps
        const isLight = document.body.classList.contains('theme-light');
        const core = isLight ? 'rgba(20,20,20,' : 'rgba(255,255,255,';
        const glowCol = isLight ? 'rgba(0,0,0,' : 'rgba(255,255,255,';

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Outer glow
        ctx.strokeStyle = glowCol + (alpha * 0.35) + ')';
        ctx.lineWidth = seg.width + 6 * inv;
        ctx.shadowColor = glowCol + (alpha * 0.7) + ')';
        ctx.shadowBlur = seg.glow * inv;
        ctx.beginPath();
        ctx.moveTo(tailX + 1, tailY + tailH / 2);
        // Slight curve for elasticity
        const cx = (tailX + headX) / 2 + (dy * 0.04);
        const cy = (tailY + headY) / 2 - (dx * 0.02) + ((tailH + headH) / 4);
        ctx.quadraticCurveTo(cx, cy, headX + 1, headY + headH / 2);
        ctx.stroke();

        // Core ribbon
        ctx.shadowBlur = seg.glow * 0.5 * inv;
        ctx.strokeStyle = core + (alpha * 0.85) + ')';
        ctx.lineWidth = Math.max(1.5, seg.width * inv);
        ctx.beginPath();
        ctx.moveTo(tailX + 1, tailY + tailH / 2);
        ctx.quadraticCurveTo(cx, cy, headX + 1, headY + headH / 2);
        ctx.stroke();

        // Comet head sparkle on big jumps
        if (seg.bigJump && t < 0.7) {
          const ha = alpha * (0.9 - t);
          ctx.fillStyle = core + ha + ')';
          ctx.shadowColor = glowCol + ha + ')';
          ctx.shadowBlur = 18 * inv;
          ctx.beginPath();
          ctx.ellipse(headX + 1, headY + headH / 2, Math.max(2, 4 * inv), Math.max(2, headH * 0.35), 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
    }

    function tick(ts) {
      rafId = requestAnimationFrame(tick);
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (!visible) {
        // decay trail anyway
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].age += dt;
          if (trail[i].age >= trail[i].life) trail.splice(i, 1);
        }
        draw();
        return;
      }

      // Smooth caret movement (lerp). Faster when far (comet jump), softer when close.
      const dx = target.x - current.x;
      const dy = target.y - current.y;
      const dist = Math.sqrt(dx*dx + dy*dy);

      const speed = dist > 120 ? 18 : dist > 40 ? 14 : 11;
      const factor = 1 - Math.exp(-speed * dt);
      const prev = { ...current };
      current.x += dx * factor;
      current.y += dy * factor;
      current.h += (target.h - current.h) * (1 - Math.exp(-14 * dt));

      // Emit trail segments when moving noticeably
      const moveDist = Math.sqrt(Math.pow(current.x - prev.x, 2) + Math.pow(current.y - prev.y, 2));
      if (moveDist > 0.4) {
        emitTrail(prev, current, dt);
      } else if (dist > 0.8) {
        // still approaching target
        emitTrail(prev, current, dt);
      }

      // Age trail
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt;
        if (trail[i].age >= trail[i].life) trail.splice(i, 1);
      }

      // Position fake caret
      caret.style.left = current.x + 'px';
      caret.style.top = current.y + 'px';
      caret.style.height = Math.max(14, current.h) + 'px';
      const outOfView = current.y < -4 || current.y > shell.clientHeight - 4;
      caret.style.opacity = outOfView ? '0' : (shell.classList.contains('typing') ? '1' : '');

      // Stretch caret slightly during movement for elastic feel
      const stretch = Math.min(10, dist * 0.08 + moveDist * 0.35);
      if (stretch > 0.5) {
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        // keep mostly vertical caret but add slight width stretch on horizontal jumps
        const horizontalness = Math.abs(dx) / (Math.abs(dx) + Math.abs(dy) + 0.001);
        const w = 2 + stretch * horizontalness * 0.6;
        caret.style.width = w.toFixed(2) + 'px';
        caret.style.borderRadius = '2px';
      } else {
        caret.style.width = '2px';
      }

      // typing blink control
      if (performance.now() > typingUntil) {
        shell.classList.remove('typing');
      }

      draw();
    }

    function show() {
      visible = true;
      shell.classList.add('focused');
      updateTarget();
      current = { ...target };
      caret.style.opacity = '1';
    }

    function hide() {
      visible = false;
      shell.classList.remove('focused', 'typing');
      caret.style.opacity = '0';
    }

    // Event wiring
    const schedule = () => { requestAnimationFrame(updateTarget); };
    textarea.addEventListener('focus', () => { show(); schedule(); });
    textarea.addEventListener('blur', hide);
    textarea.addEventListener('input', schedule);
    textarea.addEventListener('keydown', schedule);
    textarea.addEventListener('keyup', schedule);
    textarea.addEventListener('click', schedule);
    textarea.addEventListener('mouseup', schedule);
    textarea.addEventListener('select', schedule);
    textarea.addEventListener('scroll', schedule);
    window.addEventListener('resize', () => { resizeCanvas(); schedule(); });

    // Observe size changes (textarea auto-resize)
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => { resizeCanvas(); schedule(); });
      ro.observe(textarea);
      ro.observe(shell);
    }

    // Initial
    resizeCanvas();
    updateTarget();
    current = { ...target };
    shell.classList.add('caret-ready');
    rafId = requestAnimationFrame(tick);

    // Expose for debugging/cleanup if needed
    window.__femboyCaretTrail = { stop() { if (rafId) cancelAnimationFrame(rafId); } };
  }

  // --------------------------------------------------
  // UI ACTIONS
  // --------------------------------------------------
  function isMobileLayout() {
    return window.innerWidth <= 860;
  }

  function closeSidebarOnMobile() {
    dom.sidebar.classList.remove('open');
    if (isMobileLayout()) syncSidebarToggleIcon();
  }

  function syncSidebarToggleIcon() {
    const mobile = isMobileLayout();
    const collapsed = mobile ? !dom.sidebar.classList.contains('open') : dom.sidebar.classList.contains('collapsed');
    if (dom.btnToggleSidebar) {
      dom.btnToggleSidebar.classList.toggle('is-collapsed', collapsed);
      dom.btnToggleSidebar.title = collapsed ? 'Показать чаты' : 'Скрыть чаты';
      dom.btnToggleSidebar.setAttribute('aria-label', collapsed ? 'Показать чаты' : 'Скрыть чаты');
    }
  }

  function toggleSidebar() {
    if (isMobileLayout()) {
      dom.sidebar.classList.toggle('open');
      syncSidebarToggleIcon();
      return;
    }
    state.sidebarCollapsed = !state.sidebarCollapsed;
    dom.sidebar.classList.toggle('collapsed', state.sidebarCollapsed);
    syncSidebarToggleIcon();
    saveStore();
  }

  function hideSidebar() {
    if (isMobileLayout()) {
      dom.sidebar.classList.remove('open');
      return;
    }
    state.sidebarCollapsed = true;
    dom.sidebar.classList.add('collapsed');
    syncSidebarToggleIcon();
    saveStore();
  }

  function setMode(mode) {
    state.mode = mode === 'plan' ? 'plan' : 'build';
    dom.modeBuild.classList.toggle('active', state.mode === 'build');
    dom.modePlan.classList.toggle('active', state.mode === 'plan');

    const chat = getActiveChat();
    if (chat) {
      const project = getActiveProject();
      const modeLabel = state.mode === 'plan' ? 'Plan mode' : 'Build mode';
      dom.chatSubtitle.textContent = project ? `${modeLabel} · ${project.name}` : modeLabel;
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

    // Settings
    dom.btnOpenSettings.addEventListener('click', openSettings);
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

    // Escape closes modal / sidebar / search
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dom.searchPopup.classList.contains('open')) closeSearchPopup();
        else openSearchPopup();
        return;
      }
      if (e.key === 'Escape') {
        if (dom.searchPopup.classList.contains('open')) {
          closeSearchPopup();
          return;
        }
        if (dom.projectModal.classList.contains('open')) {
          closeProjectModal();
          return;
        }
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

    // Auto-reload models when baseUrl/apiKey change (debounced)
    const debouncedAutoLoad = debounce(() => {
      const providerId = dom.settingProvider.value || 'custom';
      if (providerId !== 'custom') loadModelsFromProvider({ silent: true });
    }, 700);
    dom.settingBaseUrl.addEventListener('input', debouncedAutoLoad);
    dom.settingApiKey.addEventListener('input', debouncedAutoLoad);

    // Projects
    if (dom.projectSelect) dom.projectSelect.addEventListener('change', () => setActiveProject(dom.projectSelect.value));
    if (dom.btnAddProject) dom.btnAddProject.addEventListener('click', () => openProjectModal(null));
    if (dom.btnEditProject) dom.btnEditProject.addEventListener('click', () => {
      if (!state.activeProjectId) { showToast('Сначала выбери проект'); return; }
      openProjectModal(state.activeProjectId);
    });
    if (dom.btnCloseProjectModal) dom.btnCloseProjectModal.addEventListener('click', closeProjectModal);
    if (dom.btnCancelProject) dom.btnCancelProject.addEventListener('click', closeProjectModal);
    if (dom.btnSaveProject) dom.btnSaveProject.addEventListener('click', saveProjectFromModal);
    if (dom.btnDeleteProject) dom.btnDeleteProject.addEventListener('click', () => {
      const id = dom.projectModal.dataset.editingId;
      if (id) deleteProjectById(id);
    });
    if (dom.btnPickProjectFolder) dom.btnPickProjectFolder.addEventListener('click', async () => {
      try {
        if (!window.femboy?.dialog?.pickFolder) {
          showToast('Выбор папки доступен в десктопном приложении');
          return;
        }
        const folder = await window.femboy.dialog.pickFolder();
        if (folder) dom.projectPath.value = folder;
      } catch (e) {
        console.warn('Folder pick failed:', e);
      }
    });
    if (dom.projectModal) {
      dom.projectModal.addEventListener('click', (e) => {
        if (e.target === dom.projectModal) closeProjectModal();
      });
    }

    // Toggle API key visibility
    dom.btnToggleKey.addEventListener('click', () => {
      const isPass = dom.settingApiKey.type === 'password';
      dom.settingApiKey.type = isPass ? 'text' : 'password';
      dom.btnToggleKey.title = isPass ? 'Скрыть' : 'Показать';
    });

    // Composer
    dom.btnSend.addEventListener('click', sendCurrentMessage);
    if (dom.composerModelSelect) {
      dom.composerModelSelect.addEventListener('change', () => {
        const v = dom.composerModelSelect.value;
        if (v) {
          setModelFromComposer(v);
        } else {
          // restore current
          syncComposerModelSelect();
        }
      });
    }
    if (dom.btnAttach && dom.fileInput) {
      dom.btnAttach.addEventListener('click', () => dom.fileInput.click());
      dom.fileInput.addEventListener('change', onFilesSelected);
    }
    dom.promptInput.addEventListener('keydown', handleComposerKeydown);
    dom.promptInput.addEventListener('input', () => {
      updateCharCount();
      autoResizeTextarea();
    });

    // Chat search popup
    if (dom.btnChatSearch) dom.btnChatSearch.addEventListener('click', openSearchPopup);
    if (dom.btnCloseSearch) dom.btnCloseSearch.addEventListener('click', closeSearchPopup);
    if (dom.searchPopup) {
      dom.searchPopup.addEventListener('click', (e) => {
        if (e.target === dom.searchPopup) closeSearchPopup();
      });
    }
    if (dom.searchPopupInput) {
      dom.searchPopupInput.addEventListener('input', () => {
        renderSearchResults(dom.searchPopupInput.value || '');
      });
      dom.searchPopupInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeSearchPopup();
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

    // Prevent drag/drop from navigating away, but allow dropping files into composer
    document.addEventListener('dragover', (e) => { e.preventDefault(); });
    document.addEventListener('drop', (e) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length > 0) {
        // simulate file input selection
        onFilesSelected({ target: { files } });
      }
    });
  }

  async function init() {
    loadStore();
    bindEvents();
    applySettingsToUI();
    setMode(state.mode || 'build');
    renderProjectSelect();
    renderAttachments();
    refreshModelsForCurrentProvider({ silent: true }).catch(() => {});

    if (state.sidebarCollapsed) {
      dom.sidebar.classList.add('collapsed');
    }
    syncSidebarToggleIcon();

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

    // Caret trail (Kitty/Neovide-like)
    try {
      initCaretTrail();
    } catch (e) {
      console.warn('Caret trail init failed:', e);
    }

    // Focus input
    setTimeout(() => {
      dom.promptInput.focus();
    }, 300);

    // Subtle: show version in console
    console.log('%cFemboy Code%c v1.3.1 — cute code, serious power ♡', 'font-weight:bold;color:#fff;background:#111;padding:4px 8px;border-radius:6px', 'color:#aaa');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
