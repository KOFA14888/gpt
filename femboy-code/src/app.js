/**
 * FEMBOY CODE — renderer app logic
 * Minimal black & white AI coding assistant.
 */
(() => {
  'use strict';

  // --------------------------------------------------
  // PROVIDERS
  // --------------------------------------------------
  // Model lists are NOT hardcoded: whatever the provider returns from /models is
  // the truth. Presets only carry connection info + a fallback default model.
  const PROVIDERS = [
    {
      id: 'openai',
      name: 'OpenAI',
      type: 'openai-compatible',
      baseUrl: 'https://api.openai.com/v1',
      defaultModel: '',
      placeholder: 'sk-...',
      note: 'Официальный OpenAI API. Список моделей загружается с твоего аккаунта.'
    },
    {
      id: 'openrouter',
      name: 'OpenRouter',
      type: 'openai-compatible',
      baseUrl: 'https://openrouter.ai/api/v1',
      defaultModel: '',
      placeholder: 'sk-or-...',
      note: 'OpenRouter: много провайдеров и моделей через один ключ.'
    },
    {
      id: 'anthropic',
      name: 'Anthropic (Claude)',
      type: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      defaultModel: '',
      placeholder: 'sk-ant-...',
      note: 'Нативный Anthropic Messages API.'
    },
    {
      id: 'gemini',
      name: 'Google Gemini',
      type: 'openai-compatible',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      defaultModel: '',
      placeholder: 'AIza...',
      note: 'Gemini через OpenAI-compatible endpoint.'
    },
    {
      id: 'nvidia',
      name: 'NVIDIA NIM',
      type: 'openai-compatible',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      defaultModel: '',
      placeholder: 'nvapi-...',
      note: 'NVIDIA NIM (build.nvidia.com): бесплатный OpenAI-compatible шлюз к моделям NVIDIA и др.'
    },
    {
      id: 'deepseek',
      name: 'DeepSeek',
      type: 'openai-compatible',
      baseUrl: 'https://api.deepseek.com/v1',
      defaultModel: '',
      placeholder: 'sk-...',
      note: 'DeepSeek API.'
    },
    {
      id: 'groq',
      name: 'Groq',
      type: 'openai-compatible',
      baseUrl: 'https://api.groq.com/openai/v1',
      defaultModel: '',
      placeholder: 'gsk_...',
      note: 'Groq (быстрый inference).'
    },
    {
      id: 'mistral',
      name: 'Mistral',
      type: 'openai-compatible',
      baseUrl: 'https://api.mistral.ai/v1',
      defaultModel: '',
      placeholder: '...',
      note: 'Mistral AI.'
    },
    {
      id: 'xai',
      name: 'xAI (Grok)',
      type: 'openai-compatible',
      baseUrl: 'https://api.x.ai/v1',
      defaultModel: '',
      placeholder: 'xai-...',
      note: 'xAI Grok.'
    },
    {
      id: 'together',
      name: 'Together AI',
      type: 'openai-compatible',
      baseUrl: 'https://api.together.xyz/v1',
      defaultModel: '',
      placeholder: '...',
      note: 'Together AI.'
    },
    {
      id: 'fireworks',
      name: 'Fireworks',
      type: 'openai-compatible',
      baseUrl: 'https://api.fireworks.ai/inference/v1',
      defaultModel: '',
      placeholder: '...',
      note: 'Fireworks AI.'
    },
    {
      id: 'perplexity',
      name: 'Perplexity',
      type: 'openai-compatible',
      baseUrl: 'https://api.perplexity.ai',
      defaultModel: '',
      placeholder: 'pplx-...',
      note: 'Perplexity API (online-модели).'
    },
    {
      id: 'cohere',
      name: 'Cohere',
      type: 'openai-compatible',
      baseUrl: 'https://api.cohere.ai/compatibility/v1',
      defaultModel: '',
      placeholder: '...',
      note: 'Cohere compatibility endpoint.'
    },
    {
      id: 'ollama',
      name: 'Ollama (локально)',
      type: 'openai-compatible',
      baseUrl: 'http://localhost:11434/v1',
      defaultModel: '',
      placeholder: '(не нужен)',
      note: 'Локальный Ollama — список берётся из запущенного сервера.'
    },
    {
      id: 'lmstudio',
      name: 'LM Studio (локально)',
      type: 'openai-compatible',
      baseUrl: 'http://localhost:1234/v1',
      defaultModel: '',
      placeholder: '(не нужен)',
      note: 'Локальный LM Studio server.'
    },
    {
      id: 'custom',
      name: 'Custom (OpenAI-compatible)',
      type: 'openai-compatible',
      baseUrl: '',
      defaultModel: '',
      placeholder: 'sk-...',
      note: 'Любой OpenAI-compatible endpoint. Укажи Base URL, ключ и ID модели.'
    }
  ];

  // Rough USD per 1M tokens (input, output, cached input). Used only for the
  // session cost estimate; unknown models fall back to 0 and show as "—".
  const MODEL_PRICING = [
    [/^gpt-4\.1-mini/i,   [0.40, 1.60, 0.10]],
    [/^gpt-4\.1-nano/i,   [0.10, 0.40, 0.025]],
    [/^gpt-4\.1/i,        [2.00, 8.00, 0.50]],
    [/^gpt-4o-mini/i,     [0.15, 0.60, 0.075]],
    [/^gpt-4o/i,          [2.50, 10.00, 1.25]],
    [/^o4-mini/i,         [1.10, 4.40, 0.275]],
    [/^o3-mini/i,         [1.10, 4.40, 0.55]],
    [/^o3\b/i,            [2.00, 8.00, 0.50]],
    [/^o1-mini/i,         [1.10, 4.40, 0.55]],
    [/^o1\b/i,            [15.00, 60.00, 7.50]],
    [/^gpt-3\.5/i,        [0.50, 1.50, 0]],
    [/claude.*opus/i,     [15.00, 75.00, 1.50]],
    [/claude.*sonnet/i,   [3.00, 15.00, 0.30]],
    [/claude.*haiku/i,    [0.80, 4.00, 0.08]],
    [/gemini-2\.5-pro/i,  [1.25, 10.00, 0.31]],
    [/gemini-2\.5-flash/i,[0.30, 2.50, 0.075]],
    [/gemini-2\.0-flash/i,[0.10, 0.40, 0.025]],
    [/deepseek.*reason/i, [0.55, 2.19, 0.14]],
    [/deepseek/i,         [0.27, 1.10, 0.07]],
    [/grok-3/i,           [3.00, 15.00, 0.75]],
    [/llama-?3\.3.*70b/i, [0.59, 0.79, 0]],
    [/mistral-large/i,    [2.00, 6.00, 0]],
    [/sonar-pro/i,        [3.00, 15.00, 0]],
    [/sonar/i,            [1.00, 1.00, 0]]
  ];

  function getModelPricing(model) {
    const m = String(model || '');
    for (const [re, price] of MODEL_PRICING) {
      if (re.test(m)) return price;
    }
    return null;
  }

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
  if (base.includes('api.nvidia.com') || base.includes('integrate.api.nvidia')) return 'nvidia';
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
    model: '',
    temperature: 0.7,
    uiScale: 1,
    modelByProvider: {},
    apiKeyByProvider: {},
    // Base URL was the only per-provider value that had no bucket: switching
    // away from Custom wiped it and switching back had nothing to restore,
    // which then failed every request with "API ещё не подключён".
    baseUrlByProvider: {},
    // Honesty rule: never claim to be something it is not, never hide that it
    // runs inside Femboy Code, and say the real model if it knows it.
    systemPrompt: 'Ты находишься в агентской оболочке Femboy Code. Будь полезным ассистентом.'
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
    availableModels: [],
    modelsError: '',
    modelMeta: {},           // modelId -> { context }
    modelWindows: {},        // providerId -> { modelId: context }
    soundsEnabled: true,
    collapsedProjects: {},   // projectId -> true
    snowEnabled: true,
    sidebarWidth: 0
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
    railChatBadge: $('railChatBadge'),
    btnSidebarHome: $('btnSidebarHome'),
    btnOpenSettings: $('btnOpenSettings'),

    // main top
    btnToggleSidebar: $('btnToggleSidebar'),
    sidebarResizer: $('sidebarResizer'),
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
    btnComposerModel: $('btnComposerModel'),
    composerModelMenu: $('composerModelMenu'),
    composerModelLabel: $('composerModelLabel'),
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
    providerHint: $('providerHint'),
    btnSettingsProviderPicker: $('btnSettingsProviderPicker'),
    settingsProviderPickerLabel: $('settingsProviderPickerLabel'),
    settingsProviderMenu: $('settingsProviderMenu'),
    settingsProviderList: $('settingsProviderList'),
    modelCustomField: $('modelCustomField'),
    modelContextWindow: $('modelContextWindow'),
    btnApplyCustomModel: $('btnApplyCustomModel'),
    settingContextTokens: $('settingContextTokens'),
    contextTokensLabel: $('contextTokensLabel'),
    btnContextAuto: $('btnContextAuto'),
    contextHint: $('contextHint'),
    projectFolderName: $('projectFolderName'),
    projectFolderPath: $('projectFolderPath'),
    btnProjectPicker: $('btnProjectPicker'),
    projectPickerMenu: $('projectPickerMenu'),
    projectPickerList: $('projectPickerList'),
    projectPickerLabel: $('projectPickerLabel'),
    confirmModal: $('confirmModal'),
    confirmTitle: $('confirmTitle'),
    confirmText: $('confirmText'),
    confirmCheckWrap: $('confirmCheckWrap'),
    confirmCheck: $('confirmCheck'),
    confirmCheckLabel: $('confirmCheckLabel'),
    btnConfirmOk: $('btnConfirmOk'),
    btnConfirmCancel: $('btnConfirmCancel'),
    chatCtxMenu: $('chatCtxMenu'),
    snowCanvas: $('snowCanvas'),
    btnSessionStats: $('btnSessionStats'),
    sessionPanel: $('sessionPanel'),
    sessionPanelBody: $('sessionPanelBody'),
    btnSessionPanelClose: $('btnSessionPanelClose'),
    baseUrlField: $('baseUrlField'),
    apiKeyField: $('apiKeyField'),
    settingBaseUrl: $('settingBaseUrl'),
    settingApiKey: $('settingApiKey'),
    settingModel: $('settingModel'),
    settingModelSelect: $('settingModelSelect'),
    btnLoadModels: $('btnLoadModels'),
    modelHint: $('modelHint'),
    btnSettingsModelPicker: $('btnSettingsModelPicker'),
    settingsModelPickerLabel: $('settingsModelPickerLabel'),
    settingsModelMenu: $('settingsModelMenu'),
    settingsModelSearch: $('settingsModelSearch'),
    settingsModelList: $('settingsModelList'),
    settingTemp: $('settingTemp'),
    settingSystem: $('settingSystem'),
    settingUiScale: $('settingUiScale'),
    settingSnow: $('settingSnow'),
    uiScaleValue: $('uiScaleValue'),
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
    projectPath: $('projectPath'),
    projectPathHint: $('projectPathHint'),
    btnDeleteProject: $('btnDeleteProject'),
    btnCancelProject: $('btnCancelProject'),
    btnSaveProject: $('btnSaveProject'),
    btnPickProjectFolder: $('btnPickProjectFolder'),

    // misc
    toast: $('toast'),
    updateBanner: $('updateBanner'),
    updateBannerText: $('updateBannerText'),
    btnUpdateLater: $('btnUpdateLater'),
    btnUpdateInstall: $('btnUpdateInstall'),
    bgRoot: $('bgRoot'),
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

  // CSS.escape is missing on some older embedded Chromium builds (and in
  // tests); message ids are simple ascii, so a small fallback is enough.
  function cssEscape(value) {
    const str = String(value == null ? '' : value);
    try {
      if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(str);
    } catch { /* fall through */ }
    return str.replace(/[^a-zA-Z0-9_-]/g, ch => '\\' + ch);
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

  // --------------------------------------------------
  // ANIMATED HIDE (Windows-like close transitions)
  // --------------------------------------------------
  function hideWithAnimation(el, cls = 'is-closing', ms = 140) {
    if (!el || el.classList.contains(cls)) return;
    if (el.classList.contains('hidden')) return;
    el.classList.add(cls);
    setTimeout(() => {
      el.classList.remove(cls);
      el.classList.add('hidden');
    }, ms);
  }

  function closeModalWithAnimation(overlay) {
    if (!overlay || !overlay.classList.contains('open')) return;
    overlay.classList.add('is-closing');
    setTimeout(() => {
      overlay.classList.remove('is-closing');
      overlay.classList.remove('open');
    }, 150);
  }

  // --------------------------------------------------
  // TOASTS (stacked, top-left, animated)
  // --------------------------------------------------
  // Several toasts can be visible at once (e.g. "готово" + "ошибка"). The old
  // single node replaced its own content, so a second message silently ate the
  // first one — including its "Отменить" action.
  function ensureToastStack() {
    let stack = document.getElementById('toastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.id = 'toastStack';
      document.body.appendChild(stack);
    }
    return stack;
  }

  // Two levels: `showToast` is the notification channel (model finished,
  // errors — top right, chime) and `showHintToast` is quiet inline feedback.
  function showHintToast(message, duration = 1800, action = null) {
    return showToast(message, duration, action, 'hint');
  }

  function showToast(message, duration = 2200, action = null, level = 'notice') {
    const stack = ensureToastStack();
    if (!stack) return null;
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + level;
    toast.setAttribute('role', 'status');

    const icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.setAttribute('aria-hidden', 'true');
    toast.appendChild(icon);

    const text = document.createElement('span');
    text.className = 'toast-text';
    text.textContent = message;
    toast.appendChild(text);

    if (action && typeof action.onClick === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action';
      btn.textContent = action.label || 'Отменить';
      btn.addEventListener('click', () => {
        dismissToast(toast);
        action.onClick();
      });
      toast.appendChild(btn);
    }

    stack.appendChild(toast);
    // Keep at most 4 visible so the queue never covers the chat.
    while (stack.children.length > 4) stack.removeChild(stack.firstChild);

    stack.classList.toggle('raised', document.body.classList.contains('is-maximized'));
    requestAnimationFrame(() => toast.classList.add('show'));
    const timer = setTimeout(() => dismissToast(toast), duration);
    toast.addEventListener('mouseenter', () => clearTimeout(timer), { once: true });
    return toast;
  }

  function dismissToast(toast) {
    if (!toast || toast.dataset.gone) return;
    toast.dataset.gone = '1';
    toast.classList.remove('show');
    toast.addEventListener('transitionend', () => toast.remove(), { once: true });
    setTimeout(() => toast.remove(), 400);
  }

  // --------------------------------------------------
  // CONFIRM / PROMPT POPUP (replaces window.confirm)
  // --------------------------------------------------
  let _confirmResolve = null;
  function openConfirm({
    title = 'Подтверждение',
    text = '',
    okLabel = 'Подтвердить',
    cancelLabel = 'Отмена',
    danger = false,
    checkbox = null,
    input = null
  } = {}) {
    if (!dom.confirmModal) return Promise.resolve({ ok: false, dismissed: true });
    if (_confirmResolve) { _confirmResolve({ ok: false, dismissed: true }); _confirmResolve = null; }

    dom.confirmTitle.textContent = title;
    dom.confirmText.textContent = text;
    dom.btnConfirmOk.textContent = okLabel;
    dom.btnConfirmCancel.textContent = cancelLabel;
    dom.btnConfirmOk.classList.toggle('danger-btn', !!danger);

    // Optional checkbox ("also revert the files touched in this turn")
    if (dom.confirmCheckWrap) {
      dom.confirmCheckWrap.classList.toggle('is-hidden', !checkbox);
      dom.confirmCheck.checked = !!(checkbox && checkbox.checked);
      dom.confirmCheckLabel.textContent = (checkbox && checkbox.label) || '';
    }

    // Optional text input (rename)
    let inputEl = dom.confirmModal.querySelector('.confirm-input');
    if (input) {
      if (!inputEl) {
        inputEl = document.createElement('input');
        inputEl.type = 'text';
        inputEl.className = 'field-input confirm-input';
        dom.confirmText.after(inputEl);
      }
      inputEl.classList.remove('is-hidden');
      inputEl.value = input.value || '';
      inputEl.placeholder = input.placeholder || '';
    } else if (inputEl) {
      inputEl.classList.add('is-hidden');
      inputEl.value = '';
    }

    dom.confirmModal.classList.add('open');
    trapFocus(dom.confirmModal.querySelector('.modal'));
    setTimeout(() => {
      if (input && inputEl) { inputEl.focus(); inputEl.select(); }
      else dom.btnConfirmOk.focus();
    }, 40);

    return new Promise((resolve) => {
      _confirmResolve = (ok) => {
        const result = ok === 'dismiss'
          ? { ok: false, dismissed: true }
          : ok
            ? {
                ok: true,
                checked: !!(dom.confirmCheck && dom.confirmCheck.checked),
                value: input ? String(inputEl.value || '').trim() : ''
              }
            : { ok: false };
        resolve(result);
      };
    });
  }

  function closeConfirmModal() {
    closeModalWithAnimation(dom.confirmModal);
    releaseFocusTrap();
  }

  function resolveConfirm(ok) {
    const fn = _confirmResolve;
    _confirmResolve = null;
    closeConfirmModal();
    if (fn) fn(ok);
  }

  // --------------------------------------------------
  // SESSION STATS
  // --------------------------------------------------
  // Accumulated per chat (token usage, cache hits, cost). Values come from the
  // provider's own `usage` block when it sends one; otherwise we estimate from
  // characters so the panel is never empty.
  function emptyUsage() {
    return { prompt: 0, completion: 0, cached: 0, requests: 0, estimated: false };
  }

  function chatUsage(chat) {
    if (!chat) return emptyUsage();
    if (!chat.usage || typeof chat.usage !== 'object') chat.usage = emptyUsage();
    const u = chat.usage;
    for (const k of ['prompt', 'completion', 'cached', 'requests']) {
      if (!Number.isFinite(Number(u[k]))) u[k] = 0;
    }
    return u;
  }

  function usageFromResponse(data) {
    const u = data?.usage || data?.usageMetadata;
    if (!u || typeof u !== 'object') return null;
    const prompt = Number(u.prompt_tokens ?? u.input_tokens ?? u.promptTokenCount ?? 0) || 0;
    const completion = Number(u.completion_tokens ?? u.output_tokens ?? u.candidatesTokenCount ?? 0) || 0;
    const cached = Number(
      u.prompt_tokens_details?.cached_tokens ??
      u.cache_read_input_tokens ??
      u.cachedContentTokenCount ??
      u.cached_tokens ??
      0
    ) || 0;
    if (!prompt && !completion && !cached) return null;
    return { prompt, completion, cached };
  }

  function recordUsage(chat, usage, message) {
    if (!chat || !usage) return;
    const u = chatUsage(chat);
    u.prompt += usage.prompt || 0;
    u.completion += usage.completion || 0;
    u.cached += usage.cached || 0;
    u.requests += 1;
    if (message) message.usage = { ...(message.usage || {}), ...usage };
    updateSessionPanel();
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString('ru-RU');
  }

  function formatCost(usd) {
    if (!usd) return '—';
    if (usd < 0.01) return '<$0.01';
    return '$' + usd.toFixed(usd < 1 ? 3 : 2);
  }

  function formatDuration(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    if (total < 60) return total + ' с';
    const m = Math.floor(total / 60);
    const h = Math.floor(m / 60);
    if (h) return `${h} ч ${m % 60} мин`;
    return `${m} мин`;
  }

  // Context window priority: the provider's own metadata for the selected
  // model -> a manual override -> a per-model static table.
  function modelContextWindow(modelId = state.settings.model) {
    const id = String(modelId || '').trim();
    if (!id) return 0;
    const providerId = state.settings.provider || detectProviderFromSettings(state.settings);
    const fromApi = state.modelWindows?.[providerId]?.[id];
    if (Number(fromApi) > 0) return Number(fromApi);
    const fromMeta = state.modelMeta?.[id];
    if (Number(fromMeta) > 0) return Number(fromMeta);
    return 0;
  }

  // Fallback table used only when the API doesn't publish a window.
  const CONTEXT_FALLBACK = [
    [/^deepseek.*reason/i, 131072],
    [/deepseek/i, 1048576],
    [/gemini-2\.5-pro/i, 1048576],
    [/gemini-2\.5-flash/i, 1048576],
    [/gemini-2\.0-flash/i, 1048576],
    [/gemini-1\.5/i, 1048576],
    [/claude/i, 200000],
    [/gpt-4\.1/i, 1047576],
    [/gpt-4o/i, 128000],
    [/^o1|^o3|^o4/i, 200000],
    [/gpt-3\.5/i, 16385],
    [/llama-?3\.3/i, 131072],
    [/mistral-large/i, 131072],
    [/grok-3/i, 131072],
    [/sonar/i, 127072],
    [/nvidia|nemotron/i, 131072]
  ];

  function fallbackContextWindow(modelId) {
    const id = String(modelId || '');
    for (const [re, n] of CONTEXT_FALLBACK) if (re.test(id)) return n;
    return 0;
  }

  function chatContextWindow() {
    const manual = Number(state.settings?.contextTokens);
    if (Number.isFinite(manual) && manual > 0) return Math.min(manual, 2_000_000);
    const fromModel = modelContextWindow();
    if (fromModel) return fromModel;
    return fallbackContextWindow(state.settings.model) || 128000;
  }

  function updateSessionPanel() {
    const body = dom.sessionPanelBody;
    if (!body || dom.sessionPanel.classList.contains('hidden')) return;
    const chat = getActiveChat();
    if (!chat) {
      body.innerHTML = '<div class="session-empty">Нет активного чата.</div>';
      return;
    }
    const u = chatUsage(chat);
    const provider = getProviderById(state.settings.provider || detectProviderFromSettings(state.settings));
    const model = state.settings.model || '—';
    const pricing = getModelPricing(model);
    const cost = pricing
      ? ((u.prompt - u.cached) / 1e6) * pricing[0] + (u.cached / 1e6) * pricing[2] + (u.completion / 1e6) * pricing[1]
      : 0;
    const windowSize = chatContextWindow();
    const contextUsed = Math.min(u.prompt, windowSize);
    const pct = windowSize ? Math.min(100, Math.round((contextUsed / windowSize) * 100)) : 0;
    const userMsgs = chat.messages.filter(m => m.role === 'user').length;
    const toolCalls = chat.messages.reduce((n, m) => n + (Array.isArray(m.toolEvents) ? m.toolEvents.length : 0), 0);
    const created = chat.createdAt ? new Date(chat.createdAt) : null;
    const elapsed = created ? Date.now() - created.getTime() : 0;
    const reasoningMs = chat.messages.reduce((n, m) => n + (Number(m.reasoningMs) || 0), 0);

    const rows = [
      ['Провайдер', escapeHtml(provider.name || provider.id)],
      ['Модель', escapeHtml(model)],
      ['Режим', state.mode === 'plan' ? 'Plan' : 'Build'],
      ['Сообщений', `${userMsgs} от тебя · ${chat.messages.length - userMsgs} от модели`],
      ['Действий с файлами', formatNumber(toolCalls)],
      ['Запросов к API', formatNumber(u.requests)],
      ['Токенов на входе', formatNumber(u.prompt)],
      ['Токенов на выходе', formatNumber(u.completion)],
      ['Из кэша', u.cached ? formatNumber(u.cached) : '—'],
      ['Время размышления', reasoningMs ? formatDuration(reasoningMs) : '—'],
      ['Цена сессии', pricing ? formatCost(cost) : '—'],
      ['Начало сессии', created ? created.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'],
      ['Длительность', created ? formatDuration(elapsed) : '—']
    ];

    body.innerHTML = `
      <div class="session-context">
        <div class="session-context-head">
          <span>Контекстное окно</span>
          <span class="session-context-pct">${pct}%</span>
        </div>
        <div class="session-context-bar"><span style="width:${pct}%"></span></div>
        <div class="session-context-note">${formatNumber(contextUsed)} / ${formatNumber(windowSize)} токенов</div>
      </div>
      <div class="session-rows">
        ${rows.map(([k, v]) => `<div class="session-row"><span class="session-key">${k}</span><span class="session-val">${v}</span></div>`).join('')}
      </div>
    `;
  }

  function positionSessionPanel() {
    const btn = dom.btnSessionStats;
    const panel = dom.sessionPanel;
    if (!btn || !panel) return;
    const r = btn.getBoundingClientRect();
    const width = panel.offsetWidth || 330;
    const height = panel.offsetHeight || 320;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    // Open to the right of the stats button and keep it fully on screen: the
    // old version pinned it above the button, which pushed it off the window on
    // smaller sizes (it looked like the panel stopped opening at all).
    let left = r.right - width;
    left = Math.max(12, Math.min(left, vw - width - 12));
    let top = r.top - height - 10;
    if (top < 12) top = Math.min(Math.max(12, vh - height - 12), r.bottom + 10);
    panel.style.left = left + 'px';
    panel.style.top = Math.max(12, top) + 'px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  }

  function toggleSessionPanel(force) {
    if (!dom.sessionPanel) return;
    const show = typeof force === 'boolean' ? force : dom.sessionPanel.classList.contains('hidden');
    if (show) {
      dom.sessionPanel.classList.remove('hidden', 'is-closing');
      // The panel is not modal, but a leaked focus trap from a previous dialog
      // would keep the whole app inert (clicks ignored, nothing opens).
      releaseFocusTrap();
      // It is measured on the next frame: offsetWidth is 0 while hidden, and
      // that used to place the panel at the very edge of the screen.
      positionSessionPanel();
      requestAnimationFrame(positionSessionPanel);
    } else {
      hideWithAnimation(dom.sessionPanel, 'is-closing', 130);
    }
    dom.btnSessionStats?.setAttribute('aria-expanded', show ? 'true' : 'false');
    if (show) updateSessionPanel();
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
    if (typeof setStatusAnimated === 'function') {
      setStatusAnimated(text);
    } else if (dom.statusText) {
      dom.statusText.textContent = text;
    }
  }

  let _lastTextareaH = 28;
  function autoResizeTextarea() {
    const el = dom.promptInput;
    if (!el) return;
    // Fast path: measure without animation. Only animate when height actually changes.
    const prev = _lastTextareaH || el.offsetHeight || 28;
    const prevTransition = el.style.transition;
    el.style.transition = 'none';
    el.style.height = 'auto';
    const next = Math.max(28, Math.min(el.scrollHeight, 220));
    const overflow = el.scrollHeight > 220 ? 'auto' : 'hidden';

    if (Math.abs(prev - next) < 1) {
      // No height change (common case while typing) — avoid forced reflow/animation.
      el.style.height = next + 'px';
      el.style.overflowY = overflow;
      el.style.transition = prevTransition;
      _lastTextareaH = next;
      return;
    }

    // Height changed (paste/newline/delete line): animate smoothly.
    el.style.height = prev + 'px';
    el.style.overflowY = overflow;
    // Force reflow so the browser starts the transition from prev.
    void el.offsetHeight;
    el.style.transition = prevTransition || 'height 180ms cubic-bezier(0.2, 0.8, 0.2, 1)';
    el.style.height = next + 'px';
    _lastTextareaH = next;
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
    // Custom has no preset on purpose: inheriting OpenAI's URL would quietly
    // send the user's key to the wrong host.
    if (!merged.baseUrl && provider.id !== 'custom') {
      merged.baseUrl = provider.baseUrl || DEFAULT_SETTINGS.baseUrl;
    }
    if (!merged.model) merged.model = provider.defaultModel || DEFAULT_SETTINGS.model;
    merged.temperature = Math.min(1.5, Math.max(0, Number(merged.temperature)));
    if (!Number.isFinite(merged.temperature)) merged.temperature = DEFAULT_SETTINGS.temperature;
    const uiScale = Number(merged.uiScale);
    merged.uiScale = Number.isFinite(uiScale) ? Math.min(1.3, Math.max(0.8, uiScale)) : 1;
    if (!merged.modelByProvider || typeof merged.modelByProvider !== 'object') merged.modelByProvider = {};
    if (!merged.apiKeyByProvider || typeof merged.apiKeyByProvider !== 'object') merged.apiKeyByProvider = {};
    if (!merged.baseUrlByProvider || typeof merged.baseUrlByProvider !== 'object') merged.baseUrlByProvider = {};
    // migrate legacy single apiKey to provider bucket
    const pid = merged.provider || 'openai';
    if (merged.apiKey && !merged.apiKeyByProvider[pid]) {
      merged.apiKeyByProvider[pid] = String(merged.apiKey);
    }
    merged.apiKey = String(merged.apiKeyByProvider[pid] || merged.apiKey || '');
    merged.baseUrl = String(merged.baseUrl || '').trim().replace(/\/+$/, '');
    // Seed the bucket from whatever single value existed before (legacy config),
    // so an already-working Custom URL is not lost on the first save.
    if (merged.baseUrl && !merged.baseUrlByProvider[pid]) {
      merged.baseUrlByProvider[pid] = merged.baseUrl;
    }
    // And fold the active provider's bucket entry back into the live value.
    const bucketed = merged.baseUrlByProvider[pid];
    if (bucketed) merged.baseUrl = String(bucketed).trim().replace(/\/+$/, '');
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
            projectId: typeof c.projectId === 'string' ? c.projectId : '',
            messages: (Array.isArray(c.messages) ? c.messages : []).map(m => restoreMessageContent(m))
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
        if (parsed.modelWindows && typeof parsed.modelWindows === 'object') {
          state.modelWindows = parsed.modelWindows;
          state.modelMeta = Object.assign({}, ...Object.values(parsed.modelWindows));
        }
        if (typeof parsed.snowEnabled === 'boolean') {
          state.snowEnabled = parsed.snowEnabled;
        }
        if (Number.isFinite(Number(parsed.sidebarWidth))) {
          state.sidebarWidth = Math.min(420, Math.max(200, Number(parsed.sidebarWidth)));
        }
      }
    } catch (e) {
      console.warn('Failed to load store:', e);
    }
  }

  // Images used to be persisted twice (once inside multimodal `content`, once in
  // `attachments[].dataUrl`), which blew the 5 MB localStorage quota. Keep a
  // single copy: the attachment thumbnail. Old chats get the same treatment.
  function serializeChats(chats) {
    return (chats || []).map(c => ({
      ...c,
      messages: (c.messages || []).map(m => {
        if (!Array.isArray(m.content)) return m;
        const textParts = m.content.filter(p => p && p.type === 'text').map(p => p.text || '');
        return { ...m, content: textParts.join('\n').trim() || '[вложение]' };
      })
    }));
  }

  // Chat text is stored flat; rebuild the multimodal payload for messages that
  // still have saved image previews so vision keeps working after a reload.
  function restoreMessageContent(msg) {
    if (!msg || typeof msg !== 'object') return msg;
    if (Array.isArray(msg.content)) return msg;
    const imgs = Array.isArray(msg.attachments)
      ? msg.attachments.filter(a => a && a.kind === 'image' && a.dataUrl)
      : [];
    if (!imgs.length) return msg;
    const parts = [{ type: 'text', text: String(msg.content || '') }];
    for (const img of imgs) parts.push({ type: 'image_url', image_url: { url: img.dataUrl } });
    return { ...msg, content: parts };
  }

  function saveStore() {
    const payload = {
      settings: state.settings,
      chats: serializeChats(state.chats),
      projects: state.projects,
      activeProjectId: state.activeProjectId,
      activeChatId: state.activeChatId,
      mode: state.mode,
      activeBgIndex: state.activeBgIndex,
      sidebarCollapsed: state.sidebarCollapsed,
      sidebarWidth: state.sidebarWidth,
      modelWindows: state.modelWindows || {},
      snowEnabled: state.snowEnabled !== false
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return;
    } catch (e) {
      console.warn('Failed to save store:', e);
    }
    // Still too big: drop image previews (they are re-attachable), never the
    // user's text, and tell the user what happened instead of failing silently.
    try {
      const slimChats = payload.chats.map(c => ({
        ...c,
        messages: (c.messages || []).map(m => ({
          ...m,
          attachments: Array.isArray(m.attachments)
            ? m.attachments.map(a => ({ kind: a.kind, name: a.name }))
            : m.attachments
        }))
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...payload, chats: slimChats }));
      showHintToast('История почти заполнена: превью картинок не сохранены', 4000);
    } catch (e2) {
      console.warn('Failed to save store (fallback):', e2);
      showHintToast('Не удалось сохранить историю: мало места', 4000);
    }
  }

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
      return `\n\n@@CODEBLOCK${index}@@\n\n`;
    });

    // Escape HTML
    let html = escapeHtml(placeholdered);

    // Inline code (before other inline transforms)
    const inlineCodes = [];
    html = html.replace(/`([^`\n]+?)`/g, (_m, code) => {
      const idx = inlineCodes.length;
      inlineCodes.push(code);
      return `@@INLINECODE${idx}@@`;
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

    // Strikethrough
    html = html.replace(/~~([^~\n]+?)~~/g, '<del>$1</del>');

    // Images ![alt](url)
    html = html.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, (_m, alt, url) => {
      const safeUrl = url.replace(/"/g, '&quot;');
      return `<img src="${safeUrl}" alt="${alt}" class="md-image" loading="lazy" />`;
    });

    // Links [text](url)
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, label, url) => {
      const safeUrl = url.replace(/"/g, '&quot;');
      return `<a href="${safeUrl}" data-external-link="true">${label}</a>`;
    });

    // Task lists
    html = html.replace(/((?:^(?:\s*[-*+]\s+\[(?: |x|X)\]\s+.+)\n?)+)/gm, (block) => {
      const items = block
        .trim()
        .split('\n')
        .map(line => {
          const m = line.match(/^\s*[-*+]\s+\[( |x|X)\]\s+(.+)$/);
          if (!m) return '';
          const checked = m[1].toLowerCase() === 'x';
          return `<li class="task-item"><label class="task-label"><input type="checkbox" disabled ${checked ? 'checked' : ''} /><span>${m[2].trim()}</span></label></li>`;
        })
        .filter(Boolean)
        .join('');
      return `<ul class="task-list">${items}</ul>`;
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

    // Tables (streaming-tolerant)
    const renderTableBlock = (block) => {
      let lines = block.trim().split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length < 1) return null;
      if (!/^\|/.test(lines[0])) return null;
      // Auto-close an incomplete last row (missing trailing pipe) while streaming
      if (lines.length > 0 && /^\|/.test(lines[lines.length - 1]) && !/\|\s*$/.test(lines[lines.length - 1])) {
        lines[lines.length - 1] = lines[lines.length - 1] + ' |';
      }
      const isTableLine = (l) => /^\|.*\|\s*$/.test(l);
      if (!lines.every(isTableLine)) return null;

      const parseRow = (l) => l.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map(c => c.trim());
      const header = parseRow(lines[0]);

      // If we only have a header row so far (streaming), render a minimal table
      if (lines.length === 1) {
        const th = header.map((c)=>`<th style="text-align:left">${c}</th>`).join('');
        return `<div class="table-wrap"><table><thead><tr>${th}</tr></thead><tbody></tbody></table></div>`;
      }

      const sep = parseRow(lines[1]);
      const isSepCell = (c) => /^:?-{1,}:?$/.test(c.replace(/\s+/g,''));
      const looksSep = sep.length > 0 && sep.every(isSepCell);
      // Streaming-tolerant: accept a partial separator row like "| --- | -" or "| :-- |"
      const looksPartialSep = sep.length > 0 && sep.every(c => /^:?-*:?$/.test(c.replace(/\s+/g,''))) && sep.some(c => /-/.test(c));
      if (!looksSep && !looksPartialSep) return null;

      const aligns = sep.map(c => {
        const t = c.replace(/\s+/g,'');
        const left = t.startsWith(':');
        const right = t.endsWith(':');
        if (left && right) return 'center';
        if (right) return 'right';
        return 'left';
      });
      const rows = lines.slice(2).map(parseRow);
      const th = header.map((c,i)=>`<th style="text-align:${aligns[i]||'left'}">${c}</th>`).join('');
      const body = rows.map(r => `<tr>${r.map((c,i)=>`<td style="text-align:${aligns[i]||'left'}">${c || ''}</td>`).join('')}</tr>`).join('');
      return `<div class="table-wrap"><table><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`;
    };

    // Ensure tables are separated into their own blocks
    html = html.replace(/(^[^\n|].*\n)(\|.+\|\s*\n\|[-:| ]+\|)/gm, '$1\n$2');
    html = html.replace(/(\|[-:| ]+\|(?:\n\|.+\|)+)(\n[^\n|].*)/gm, '$1\n$2');

    // Paragraphs / line breaks
    // Split by double newlines into blocks, but keep block elements intact
    const blocks = html.split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
    html = blocks.map(block => {
      if (/^@@CODEBLOCK\d+@@$/.test(block)) return block;
      if (/^<(h\d|ul|ol|li|blockquote|hr|pre|table|div)/i.test(block)) return block;
      const table = renderTableBlock(block);
      if (table) return table;
      // Single line breaks inside paragraph
      const withBreaks = block.replace(/\n/g, '<br />');
      return `<p>${withBreaks}</p>`;
    }).join('\n');

    // Restore inline code
    html = html.replace(/@@INLINECODE(\d+)@@/g, (_m, idx) => {
      const code = inlineCodes[Number(idx)] ?? '';
      return `<code>${code}</code>`;
    });

    // Restore code blocks
    html = html.replace(/@@CODEBLOCK(\d+)@@/g, (_m, idx) => {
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
        }).join('');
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
      if (dom.railChatBadge) dom.railChatBadge.style.display = 'none';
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
    if (dom.railChatBadge) {
      const total = state.chats.length;
      dom.railChatBadge.textContent = total > 99 ? '99+' : String(total);
      dom.railChatBadge.style.display = total > 0 ? '' : 'none';
    }

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'chat-list-empty';
      empty.textContent = 'Ничего не найдено.';
      dom.chatList.appendChild(empty);
      return;
    }

    // Group by project so a long history stays navigable. "Без проекта" comes
    // last; each group is a collapsible section.
    const groups = [];
    const projectById = new Map((state.projects || []).map(p => [p.id, p]));
    if (!state.activeProjectId) {
      const buckets = new Map();
      for (const chat of filtered) {
        const key = chat.projectId && projectById.has(chat.projectId) ? chat.projectId : '';
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(chat);
      }
      const ordered = [...buckets.keys()].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : 0));
      for (const key of ordered) {
        groups.push({
          id: key,
          name: key ? (projectById.get(key)?.name || 'Проект') : 'Без проекта',
          path: key ? (projectById.get(key)?.path || '') : '',
          chats: buckets.get(key)
        });
      }
    } else {
      const p = projectById.get(state.activeProjectId);
      groups.push({ id: state.activeProjectId, name: p?.name || 'Проект', path: p?.path || '', chats: filtered });
    }

    for (const group of groups) {
      const collapsed = !!state.collapsedProjects[group.id];
      const groupEl = document.createElement('div');
      groupEl.className = 'chat-group' + (collapsed ? ' collapsed' : '');

      const head = document.createElement('button');
      head.type = 'button';
      head.className = 'chat-group-head';
      head.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      head.innerHTML = `
        <span class="chat-group-chevron" aria-hidden="true"></span>
        <span class="chat-group-name"></span>
        <span class="chat-group-count"></span>
      `;
      head.querySelector('.chat-group-name').textContent = group.name;
      head.querySelector('.chat-group-count').textContent = String(group.chats.length);
      head.title = group.path || group.name;
      head.addEventListener('click', () => {
        state.collapsedProjects[group.id] = !state.collapsedProjects[group.id];
        saveStore();
        renderChatList();
      });
      groupEl.appendChild(head);

      if (!collapsed) {
        for (const chat of group.chats) {
          groupEl.appendChild(createChatItem(chat));
        }
      }
      dom.chatList.appendChild(groupEl);
    }
    return;
  }

  function createChatItem(chat) {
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

      // Right-click: rename / export / import / delete
      item.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        openChatCtxMenu(chat.id, e.clientX, e.clientY);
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

    return item;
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
    dom.chatSubtitle.textContent = project ? project.name : 'Готов к работе';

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

  function renderReasoningBlock(reasoning, isStreaming, displayText = null, reasoningMs = 0) {
    const text = String(reasoning || '').trim();
    if (!text) return '';
    const shown = displayText !== null ? String(displayText) : text;
    const openAttr = isStreaming ? ' open' : '';
    const streamingAttr = isStreaming ? ' data-streaming="1"' : '';
    // The elapsed time belongs to the thinking block only — tool cards show
    // their own durations, so the summary stays quiet after it finishes.
    const secs = Number(reasoningMs) > 0 ? Math.max(1, Math.round(Number(reasoningMs) / 1000)) : 0;
    const timeHtml = isStreaming
      ? '<span class="reasoning-time" data-reasoning-live="1"></span>'
      : (secs ? `<span class="reasoning-time">${secs} с</span>` : '');
    return `
      <details class="reasoning-block"${openAttr}${streamingAttr}>
        <summary class="reasoning-summary">
          <span class="reasoning-summary-icon" aria-hidden="true"></span>
          <span class="reasoning-title">${isStreaming ? 'Размышление…' : 'Размышление'}</span>
          ${timeHtml}
        </summary>
        <div class="reasoning-content markdown-body">${renderMarkdown(shown)}</div>
      </details>
    `;
  }

  function pushTimelineText(msg, text) {
    const t = String(text || '');
    if (!t) return;
    if (!Array.isArray(msg.timeline)) msg.timeline = [];
    const last = msg.timeline[msg.timeline.length - 1];
    if (last && last.type === 'text') last.text = (last.text || '') + t;
    else msg.timeline.push({ type: 'text', text: t });
  }
  function pushTimelineTool(msg, toolEventId) {
    if (!toolEventId) return;
    if (!Array.isArray(msg.timeline)) msg.timeline = [];
    msg.timeline.push({ type: 'tool', toolId: toolEventId });
  }
  function pushTimelineQuestions(msg, questionsId) {
    if (!questionsId) return;
    if (!Array.isArray(msg.timeline)) msg.timeline = [];
    msg.timeline.push({ type: 'questions', questionsId });
  }
  function syncContentFromTimeline(msg) {
    if (!Array.isArray(msg.timeline)) return;
    const text = msg.timeline
      .filter(s => s && s.type === 'text' && typeof s.text === 'string')
      .map(s => s.text)
      .join('');
    if (text.trim()) msg.content = text;
  }

  function fileNameFromPath(p) {
    const s = String(p || '').replace(/\\/g, '/').trim();
    if (!s) return 'файл';
    const parts = s.split('/').filter(Boolean);
    return parts[parts.length - 1] || s;
  }
  function fileIconInline() {
    return '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="flex-shrink:0"><path d="M7 3h7l5 5v13H7V3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 3v5h5" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  }
  function fileIconSvg() {
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="vertical-align:-2px;flex-shrink:0"><path d="M7 3h7l5 5v13H7V3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 3v5h5" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  }
  function renderDiffHtml(oldText, newText) {
    const oldLines = String(oldText ?? '').replace(/\r\n/g, '\n').split('\n');
    const newLines = String(newText ?? '').replace(/\r\n/g, '\n').split('\n');
    const parts = [];
    for (const l of oldLines) parts.push(`<span class="diff-line diff-del">${escapeHtml('- ' + l)}</span>`);
    for (const l of newLines) parts.push(`<span class="diff-line diff-add">${escapeHtml('+ ' + l)}</span>`);
    return parts.join('');
  }
  function renderToolDetailHtml(ev) {
    const name = ev?.name || '';
    const args = ev?.args || {};
    const result = ev?.result;
    if (name === 'run_command') {
      const cmd = String(args.command || '').trim();
      const out = [];
      if (cmd) out.push(`<div class="tool-terminal"><div class="tool-terminal-cmd"><span class="tool-terminal-prompt">$</span><span class="tool-terminal-command">${escapeHtml(cmd)}</span></div></div>`);
      const body = [];
      if (result && typeof result === 'object') {
        if (result.stdout) body.push(escapeHtml(String(result.stdout)));
        if (result.stderr) body.push(escapeHtml(String(result.stderr)));
        if (typeof result.exitCode === 'number') body.push(escapeHtml(`Код выхода: ${result.exitCode}`));
        if (result.error) body.push(escapeHtml(`Ошибка: ${result.error}`));
      } else if (result != null) {
        body.push(escapeHtml(String(result)));
      }
      if (body.length) out.push(`<div class="tool-terminal-out"><pre>${body.join('\n\n')}</pre></div>`);
      return out.join('') || '<div class="tool-event-empty">Нет деталей</div>';
    }

    if (name === 'edit_file') {
      const file = fileNameFromPath(args.path);
      const diff = renderDiffHtml(args.oldText ?? '', args.newText ?? '');
      return `<div class="tool-file-head"><span class="tool-file-chip">${fileIconSvg()}<span class="tool-file-name">${escapeHtml(file)}</span></span><span class="tool-file-path">${escapeHtml(String(args.path || ''))}</span></div>
      <div class="tool-diff"><pre><code>${diff}</code></pre></div>`;
    }

    if (name === 'write_file') {
      const file = fileNameFromPath(args.path);
      const content = String(args.content ?? '');
      const preview = content.slice(0, 4000);
      const body = preview.split('\n').map(l => `<span class="diff-line diff-add">${escapeHtml('+ ' + l)}</span>`).join('');
      const extra = content.length > 4000 ? `<span class="diff-line">${escapeHtml('... (обрезано)')}</span>` : '';
      return `<div class="tool-file-head"><span class="tool-file-chip">${fileIconSvg()}<span class="tool-file-name">${escapeHtml(file)}</span></span><span class="tool-file-path">${escapeHtml(String(args.path || ''))}</span></div>
      <div class="tool-diff"><pre><code>${body}${extra}</code></pre></div>`;
    }

    if (name === 'read_file') {
      const file = fileNameFromPath(args.path);
      let body = '';
      if (result && typeof result === 'object') {
        const content = typeof result.content === 'string' ? result.content : '';
        body = `<pre>${escapeHtml(content.slice(0, 4000))}${content.length > 4000 ? '\n... (обрезано)' : ''}</pre>`;
      } else {
        body = '<div class="tool-event-empty">Нет деталей</div>';
      }
      return `<div class="tool-file-head"><span class="tool-file-chip">${fileIconSvg()}<span class="tool-file-name">${escapeHtml(file)}</span></span><span class="tool-file-path">${escapeHtml(String(args.path || ''))}</span></div>${body ? `<div class="tool-terminal-out">${body}</div>` : ''}`;
    }

    // fallback
    const detail = toolDetailText(name, args, result);
    return detail ? `<pre>${escapeHtml(detail)}</pre>` : '<div class="tool-event-empty">Нет деталей</div>';
  }

  function toolEventIcon(name) {
    switch (name) {
      case 'read_file':
        return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M7 3h7l5 5v13H7V3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 3v5h5" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      case 'write_file':
      case 'edit_file':
        return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 20h4l10.2-10.2a1 1 0 0 0 0-1.4L15.6 5.8a1 1 0 0 0-1.4 0L4 16v4Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      case 'list_dir':
        return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-10Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      case 'search_in_files':
        return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.6"/><path d="M16.2 16.2 20 20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
      case 'run_command':
        return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="3" y="4.5" width="18" height="15" rx="2.5" stroke="currentColor" stroke-width="1.5"/><path d="m7.5 10 2.5 2-2.5 2M12.5 14h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      case 'ask_questions':
        return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.5"/><path d="M9.7 9.6a2.4 2.4 0 1 1 3.3 2.2c-.6.3-1 .9-1 1.6v.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="16.6" r="0.9" fill="currentColor"/></svg>';
      default:
        return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.5"/></svg>';
    }
  }

  function renderToolEvents(events) {
    const list = Array.isArray(events) ? events : [];
    if (!list.length) return '';
    // Chip row like v1.3.14: one line per action, collapsible, and the box is
    // only drawn for the shell/code blocks (file chips, terminal, diff).
    const items = list.map(ev => {
      const status = ev.status || 'done';
      const label = escapeHtml(ev.label || toolActionLabel(ev.name, ev.args || {}));
      const detailHtml = renderToolDetailHtml(ev);
      const idAttr = ev.id ? ` data-tool-id="${escapeHtml(ev.id)}"` : '';
      const ms = Number(ev.durationMs) || 0;
      const dur = ms > 0 ? `<span class="tool-event-time">${ms < 1000 ? ms + ' мс' : (ms / 1000).toFixed(1) + ' с'}</span>` : '';
      const statusMark = status === 'running'
        ? '<span class="tool-spinner" aria-hidden="true"></span>'
        : (status === 'error'
            ? '<span class="tool-event-error-mark" aria-hidden="true">!</span>'
            : '<span class="tool-event-done-mark" aria-hidden="true"></span>');
      return `
        <details class="tool-event tool-event-${escapeHtml(status)}"${idAttr}>
          <summary class="tool-event-summary">
            <span class="tool-event-chevron" aria-hidden="true"></span>
            <span class="tool-event-icon" aria-hidden="true">${toolEventIcon(ev.name)}</span>
            <span class="tool-event-label">${label}</span>
            ${dur}
            ${statusMark}
          </summary>
          <div class="tool-event-detail">${detailHtml}</div>
        </details>
      `;
    }).join('');
    return `<div class="tool-events">${items}</div>`;
  }

  // Questions live inline in the conversation: while unanswered they are a small
  // card at the exact place the agent asked, and once answered they collapse into
  // a compact "question -> answer" list. Nothing is sticky or pinned.
  function renderQuestionBlock(q) {
    if (!q) return '';
    const questions = Array.isArray(q.questions) ? q.questions : [];
    const answered = !!q.answered;
    const title = escapeHtml(q.title || 'Вопросы');
    const answers = (q.answers && typeof q.answers === 'object') ? q.answers : {};
    const drafts = (state.questionDrafts && state.questionDrafts[q.id]) || {};

    if (answered) {
      const rows = questions.map(item => {
        const qid = String(item.id || '');
        const answer = answers[qid];
        if (!answer) return '';
        return `<div class="qa-row">
            <span class="qa-q">${escapeHtml(item.question || item.text || 'Вопрос')}</span>
            <span class="qa-arrow" aria-hidden="true">→</span>
            <span class="qa-a">${escapeHtml(String(answer))}</span>
          </div>`;
      }).join('');
      return `<div class="question-block question-answered-block" data-question-block="${escapeHtml(q.id)}">
          <span class="qa-title">Ответил на вопросы</span>
          ${rows || '<div class="qa-row"><span class="qa-a">Без ответа</span></div>'}
        </div>`;
    }

    // First unanswered question is the one on screen (wizard step).
    let currentIndex = 0;
    const idx = questions.findIndex(item => !drafts[String(item.id || '')]);
    currentIndex = idx === -1 ? 0 : idx;
    if (Number.isInteger(q._step) && questions[q._step]) currentIndex = q._step;

    const dots = questions.length > 1
      ? `<div class="question-dots" aria-hidden="true">${questions.map((_, i) =>
          `<span class="question-dot${i === currentIndex ? ' active' : ''}"></span>`).join('')}</div>`
      : '';

    const item = questions[currentIndex] || null;
    let itemHtml = '';
    if (item) {
      const qid = String(item.id || ('q' + (currentIndex + 1)));
      const qText = escapeHtml(item.question || item.text || 'Вопрос');
      const opts = Array.isArray(item.options) ? item.options : [];
      const rec = item.recommended != null ? String(item.recommended) : '';
      const optionsHtml = opts.map((opt, oi) => {
        const oid = String(opt.id || ('o' + (oi + 1)));
        const label = escapeHtml(opt.label || opt.text || String(opt));
        const isRec = rec && (rec === oid || rec === String(oi) || rec === opt.label || rec === opt.text);
        const labelOfOpt = opt.label || opt.text || oid;
        const selected = drafts[qid] === labelOfOpt;
        const cls = `question-option${isRec ? ' recommended' : ''}${selected ? ' selected' : ''}`;
        const recBadge = isRec ? '<span class="question-rec">Рекомендую</span>' : '';
        return `<button type="button" class="${cls}" aria-pressed="${selected ? 'true' : 'false'}" data-question-set="${escapeHtml(q.id)}" data-question-id="${escapeHtml(qid)}" data-option-id="${escapeHtml(oid)}" data-option-label="${escapeHtml(labelOfOpt)}">${label}${recBadge}</button>`;
      }).join('');
      itemHtml = `
        <div class="question-item">
          <div class="question-text">${qText}</div>
          <div class="question-options">${optionsHtml || '<div class="question-empty">Нет вариантов</div>'}</div>
          <div class="question-custom">
            <input type="text" class="question-custom-input" data-question-set="${escapeHtml(q.id)}" data-question-id="${escapeHtml(qid)}" placeholder="Свой ответ..." />
          </div>
        </div>`;
    }

    const isLast = currentIndex >= questions.length - 1;
    return `
      <div class="question-block" data-question-block="${escapeHtml(q.id)}" data-question-index="${currentIndex}">
        <div class="question-inline-head">
          <span class="question-title">${title}</span>
          ${dots}
        </div>
        ${itemHtml}
        <div class="question-actions">
          <span class="question-step">${questions.length > 1 ? `Вопрос ${currentIndex + 1} из ${questions.length}` : ''}</span>
          <button type="button" class="question-submit" data-question-submit="${escapeHtml(q.id)}">${isLast ? 'Ответить' : 'Далее'}</button>
        </div>
      </div>`;
  }

  function renderTimeline(msg, { isStreaming = false, hasReasoning = false } = {}) {
    const timeline = Array.isArray(msg?.timeline) ? msg.timeline : null;
    if (!timeline || timeline.length === 0) return null;
    const toolEvents = Array.isArray(msg.toolEvents) ? msg.toolEvents : [];
    const toolById = new Map(toolEvents.map(ev => [ev.id, ev]));
    let html = '';
    let lastTextIndex = -1;
    for (let i = 0; i < timeline.length; i++) if (timeline[i]?.type === 'text') lastTextIndex = i;

    for (let i = 0; i < timeline.length; i++) {
      const seg = timeline[i];
      if (!seg) continue;
      if (seg.type === 'text') {
        const raw = String(seg.text || '');
        const { visible } = extractThinkTags(raw);
        const isLastText = (i === lastTextIndex);
        const cursor = (isStreaming && isLastText && String(visible).trim()) ? '<span class="stream-cursor" aria-hidden="true"></span>' : '';
        if (visible && visible.trim()) {
          html += `<div class="markdown-body">${renderMarkdown(visible)}${cursor}</div>`;
        } else if (isStreaming && isLastText) {
          // may be only thinking or waiting
        }
      } else if (seg.type === 'tool') {
        const ev = toolById.get(seg.toolId);
        if (ev) html += renderToolEvents([ev]);
      } else if (seg.type === 'questions') {
        const q = (Array.isArray(msg.questions) ? msg.questions : []).find(x => x.id === seg.questionsId);
        if (q) html += renderQuestionBlock(q);
      }
    }

    if (isStreaming && !html.trim() && !hasReasoning) {
      html = `<div class="typing-indicator" data-fun="1" aria-label="Печатает"><div class="typing-ascii">[>      ]</div><div class="typing-phrase">думаю...</div></div>`;
    }
    return html;
  }

  function mkMessageAction(text, svgPaths, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'message-action-btn';
    btn.title = text;
    btn.setAttribute('aria-label', text);
    btn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">${svgPaths}</svg>`;
    const label = document.createElement('span');
    label.textContent = text;
    btn.appendChild(label);
    btn.addEventListener('click', () => onClick(btn, label));
    return btn;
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

    const hasTimeline = Array.isArray(msg.timeline) && msg.timeline.length > 0;
    if (msg.pending && !msg.content && !msg.reasoning && !hasTimeline && !(Array.isArray(msg.toolEvents) && msg.toolEvents.length)) {
      bubble.innerHTML = `
        <div class="typing-indicator" data-fun="1" aria-label="Печатает">
          <div class="typing-ascii">[>      ]</div>
          <div class="typing-phrase">думаю...</div>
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
        html += '<div class="msg-file-badges">' + files.map(a => `<span class="msg-file-badge">${fileIconInline()}<span>${escapeHtml(a.name || 'file')}</span></span>`).join('') + '</div>';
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
      const isStreaming = !!msg.pending || (state.isGenerating && state._streamingMsg && state._streamingMsg.id === msg.id);
      const reasoningHtml = renderReasoningBlock(reasoning, !!isStreaming && !!reasoning, null, msg.reasoningMs || 0);
      const timelineHtml = renderTimeline(msg, { isStreaming, hasReasoning: !!reasoning });
      if (timelineHtml !== null) {
        bubble.innerHTML = `${reasoningHtml}${timelineHtml}`;
      } else {
        const toolEventsHtml = renderToolEvents(msg.toolEvents);
        const cursor = (isStreaming && !!String(visible).trim()) ? '<span class="stream-cursor" aria-hidden="true"></span>' : '';
        const contentHtml = visible
          ? `<div class="markdown-body streaming-content">${renderMarkdown(visible)}${cursor}</div>`
          : ((isStreaming && !toolEventsHtml && !reasoning) ? `<div class="typing-indicator" data-fun="1" aria-label="Печатает"><div class="typing-ascii">[>      ]</div><div class="typing-phrase">думаю...</div></div>` : '');
        bubble.innerHTML = `${reasoningHtml}${toolEventsHtml}${contentHtml}`;
      }
    }

    body.appendChild(meta);
    body.appendChild(bubble);

    if (msg.role === 'user') {
      // "Откат и изменить": everything after this message is dropped and its
      // text goes back into the composer — that is what people expect when they
      // realize a prompt was wrong.
      const actions = document.createElement('div');
      actions.className = 'message-actions message-actions-user';

      const copyBtn = mkMessageAction('Копировать', '<rect x="9" y="9" width="10" height="10" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M7 15H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1" stroke="currentColor" stroke-width="1.6"/>', async (btn, label) => {
        const src = typeof msg.displayContent === 'string' ? msg.displayContent : String(msg.content || '');
        const ok = await copyToClipboard(src);
        if (!ok) { showHintToast('Не удалось скопировать'); return; }
        btn.classList.add('copied');
        if (label) label.textContent = 'Скопировано';
        setTimeout(() => { btn.classList.remove('copied'); if (label) label.textContent = 'Копировать'; }, 1400);
      });
      actions.appendChild(copyBtn);

      const rollbackEdit = mkMessageAction('Откат и изменить', '<path d="M9 7H5v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.2 11a7 7 0 1 1 1.4 5.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>', () => {
        rollbackToMessage(msg.id, { edit: true });
      });
      actions.appendChild(rollbackEdit);

      body.appendChild(actions);
    }

    // Assistant replies: copy only (rollback belongs to the user's message).
    if (msg.role === 'assistant' && !msg.pending && msg.content) {
      const actions = document.createElement('div');
      actions.className = 'message-actions';
      const copyBtn = mkMessageAction('Копировать', '<rect x="9" y="9" width="10" height="10" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M7 15H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1" stroke="currentColor" stroke-width="1.6"/>', async (btn, label) => {
        const ok = await copyToClipboard(msg.content || '');
        if (!ok) { showHintToast('Не удалось скопировать'); return; }
        btn.classList.add('copied');
        if (label) label.textContent = 'Скопировано';
        setTimeout(() => { btn.classList.remove('copied'); if (label) label.textContent = 'Копировать'; }, 1400);
      });
      actions.appendChild(copyBtn);
      body.appendChild(actions);
    }

    el.appendChild(body);
    return el;
  }

  // --------------------------------------------------
  // COMPLETION CHIME (WebAudio, no bundled asset)
  // --------------------------------------------------
  // Two short sine notes with an exponential tail. Short, quiet and clearly not
  // the Windows notification sound.
  function playDoneSound(kind = 'done') {
    if (state.settings?.soundsEnabled === false) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!playDoneSound._ctx) playDoneSound._ctx = new Ctx();
      const ctx = playDoneSound._ctx;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const notes = kind === 'error' ? [392, 294] : [660, 990];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = now + i * 0.11;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(kind === 'error' ? 0.08 : 0.11, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    } catch { /* audio is a nicety, never break the app */ }
  }

  // The only "the model is done" notification: top-right, above everything.
  function notifyAnswerReady(msg) {
    const model = state.settings.model || 'модель';
    const tools = Array.isArray(msg?.toolEvents) ? msg.toolEvents.length : 0;
    const seconds = msg?.reasoningMs ? Math.round(msg.reasoningMs / 1000) : 0;
    const bits = [model];
    if (seconds) bits.push(`${seconds} с на размышление`);
    if (tools) bits.push(`${tools} ${plural(tools, 'действие', 'действия', 'действий')}`);
    document.body.classList.add('answer-ready-pulse');
    setTimeout(() => document.body.classList.remove('answer-ready-pulse'), 900);
    showToast(`Модель закончила · ${bits.join(' · ')}`, 3600);
    playDoneSound('done');
  }

  function notifyError(text) {
    showToast(text, 5000, null, 'error');
    playDoneSound('error');
  }

  function stopReasoningInterpolator(bubble) {
    if (bubble && bubble._reasonRaf) {
      cancelAnimationFrame(bubble._reasonRaf);
      bubble._reasonRaf = 0;
    }
  }

  function startReasoningClock(bubble) {
    if (!bubble || bubble._reasonClock) return;
    const started = Date.now();
    bubble._reasonClock = setInterval(() => {
      const el = bubble.querySelector('[data-reasoning-live]');
      if (!el) return;
      const secs = Math.max(1, Math.round((Date.now() - started) / 1000));
      el.textContent = `${secs} с`;
    }, 500);
  }

  function stopReasoningClock(bubble) {
    if (bubble && bubble._reasonClock) {
      clearInterval(bubble._reasonClock);
      bubble._reasonClock = 0;
      const el = bubble.querySelector('[data-reasoning-live]');
      if (el) el.removeAttribute('data-reasoning-live');
    }
  }

  function ensureReasoningInterpolator(bubble) {
    if (!bubble || bubble._reasonRaf) return;
    const tick = () => {
      bubble._reasonRaf = 0;
      const target = String(bubble._reasonTarget || '');
      const shown = Number(bubble._reasonShown || 0);
      if (!target) {
        bubble._reasonShown = 0;
        return;
      }
      if (shown >= target.length) {
        bubble._reasonShown = target.length;
        return;
      }
      // Fast catch-up: never hide content too much during interpolation.
      const remaining = target.length - shown;
      const step = Math.max(6, Math.ceil(remaining * 0.28));
      const nextLen = Math.min(target.length, shown + step);
      bubble._reasonShown = nextLen;
      const reasonEl = bubble.querySelector('.reasoning-content');
      if (reasonEl) {
        const nextText = target.slice(0, nextLen);
        const html = renderMarkdown(nextText);
        if (reasonEl.innerHTML !== html) reasonEl.innerHTML = html;
        const distance = reasonEl.scrollHeight - reasonEl.scrollTop - reasonEl.clientHeight;
        if (distance > 0) {
          reasonEl.scrollTop = reasonEl.scrollHeight;
        }
      }
      if (nextLen < target.length) {
        bubble._reasonRaf = requestAnimationFrame(tick);
      }
    };
    bubble._reasonRaf = requestAnimationFrame(tick);
  }

  function syncReasoningInterpolation(bubble, reason, isStreaming) {
    if (!bubble) return;
    if (isStreaming) startReasoningClock(bubble);
    else stopReasoningClock(bubble);
    const target = String(reason || '');
    bubble._reasonTarget = target;
    const reasonEl = bubble.querySelector('.reasoning-content');
    if (!reasonEl) {
      stopReasoningInterpolator(bubble);
      bubble._reasonShown = 0;
      return;
    }
    if (!target) {
      stopReasoningInterpolator(bubble);
      bubble._reasonShown = 0;
      reasonEl.innerHTML = '';
      return;
    }
    if (!isStreaming) {
      stopReasoningInterpolator(bubble);
      bubble._reasonShown = target.length;
      const html = renderMarkdown(target);
      if (reasonEl.innerHTML !== html) reasonEl.innerHTML = html;
      return;
    }
    // While streaming: reveal smoothly but keep up.
    if (typeof bubble._reasonShown !== 'number') bubble._reasonShown = 0;
    if (bubble._reasonShown > target.length) bubble._reasonShown = target.length;
    // If the block is new and we have a lot of text already, don't hide too much.
    if (bubble._reasonShown === 0 && target.length > 0) {
      bubble._reasonShown = Math.max(0, target.length - Math.min(target.length, 180));
    }
    ensureReasoningInterpolator(bubble);
  }

  function updateMessageElement(messageId, content, { pending = false, error = false, reasoning = '' } = {}) {
    const el = dom.messageList.querySelector(`[data-message-id="${cssEscape(messageId)}"]`);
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

    const msg = (state._streamingMsg && state._streamingMsg.id === messageId)
      ? state._streamingMsg
      : (getActiveChat()?.messages?.find(m => m.id === messageId) || null);

    const isStreaming = !!pending || (state.isGenerating && state._streamingMsg && state._streamingMsg.id === messageId);
    const hasTimeline = Array.isArray(msg?.timeline) && msg.timeline.length > 0;
    const hasToolEvents = Array.isArray(msg?.toolEvents) && msg.toolEvents.length > 0;
    const hasQuestions = Array.isArray(msg?.questions) && msg.questions.length > 0;

    if (isStreaming && !visible && !reason && !hasTimeline && !hasToolEvents && !hasQuestions) {
      bubble.innerHTML = `
        <div class="typing-indicator" data-fun="1" aria-label="Печатает">
          <div class="typing-ascii">[>      ]</div>
          <div class="typing-phrase">думаю...</div>
        </div>
      `;
      return;
    }

    const prevReasoning = bubble.querySelector('.reasoning-block');
    const reasoningWasOpen = prevReasoning ? prevReasoning.open : null;
    const prevReasonShown = Number(bubble._reasonShown || 0);
    const toolOpenState = {};
    bubble.querySelectorAll('.tool-event').forEach((el) => {
      const id = el.getAttribute('data-tool-id');
      if (id) toolOpenState[id] = el.open;
    });

    const isStreamingReason = !!isStreaming && !!reason;
    const reasonDisplay = isStreamingReason
      ? reason.slice(0, Math.min(prevReasonShown, reason.length))
      : reason;
    const reasoningHtml = renderReasoningBlock(reason, isStreamingReason, reasonDisplay);
    const timelineHtml = msg ? renderTimeline(msg, { isStreaming, hasReasoning: !!reason }) : null;

    if (timelineHtml !== null) {
      bubble.innerHTML = `${reasoningHtml}${timelineHtml}`;
    } else {
      const toolEventsHtml = renderToolEvents(msg?.toolEvents);
      const cursor = (isStreaming && !!String(visible).trim()) ? '<span class="stream-cursor" aria-hidden="true"></span>' : '';
      const contentHtml = visible
        ? `<div class="markdown-body streaming-content">${renderMarkdown(visible)}${cursor}</div>`
        : ((isStreaming && !toolEventsHtml && !reason) ? `<div class="typing-indicator" data-fun="1" aria-label="Печатает"><div class="typing-ascii">[>      ]</div><div class="typing-phrase">думаю...</div></div>` : '');
      bubble.innerHTML = `${reasoningHtml}${toolEventsHtml}${contentHtml}`;
    }

    const newReasoning = bubble.querySelector('.reasoning-block');
    if (newReasoning && reasoningWasOpen !== null) newReasoning.open = reasoningWasOpen;
    if (newReasoning && isStreamingReason && !prevReasoning) {
      // First appearance: allow a single reveal animation, then interpolate.
      newReasoning.removeAttribute('data-streaming');
    }
    bubble.querySelectorAll('.tool-event').forEach((el) => {
      const id = el.getAttribute('data-tool-id');
      if (id && Object.prototype.hasOwnProperty.call(toolOpenState, id)) el.open = toolOpenState[id];
    });

    // Interpolate reasoning reveal in real time (fast catch-up, never hides too much).
    syncReasoningInterpolation(bubble, reason, isStreamingReason);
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
    if (state.attachments && state.attachments.length) {
      // Draft attachments belong to the chat they were added in.
      state.attachments = [];
      renderAttachments();
    }
    state.activeChatId = chatId;
    saveStore();
    renderChatList();
    renderActiveChat();
    closeSidebarOnMobile();
    scrollMessagesToBottom(false);
  }

  // --------------------------------------------------
  // CHAT ROLLBACK / EXPORT / IMPORT / CONTEXT MENU
  // --------------------------------------------------
  function lastFileToolEvents(msg) {
    const events = Array.isArray(msg?.toolEvents) ? msg.toolEvents : [];
    return events
      .filter(ev => ev && (ev.name === 'write_file' || ev.name === 'edit_file') && ev.args && ev.args.path)
      .map(ev => ({
        name: ev.name,
        path: ev.args.path,
        oldText: ev.name === 'edit_file' ? (ev.args.oldText ?? '') : '',
        newText: ev.args.newText ?? ev.args.content ?? '',
        // write_file against a path that did not exist: undo = delete.
        created: ev.name === 'write_file' && !!(ev.result && ev.result.ok && ev.result.created)
      }));
  }

  // Undo file changes made while producing `msg` (reverse order, best effort).
  async function revertToolFileChanges(changeList, projectPathOverride = '') {
    const changes = Array.isArray(changeList) ? changeList : lastFileToolEvents(changeList);
    if (!changes.length) return { reverted: 0, failed: 0 };
    const projectPath = projectPathOverride || getActiveProjectPath();
    if (!projectPath || !window.femboy?.fs) return { reverted: 0, failed: changes.length, reason: 'no-folder' };

    let reverted = 0;
    let failed = 0;
    for (const change of [...changes].reverse()) {
      try {
        if (change.name === 'write_file') {
          if (change.created && window.femboy.fs.remove) {
            const res = await window.femboy.fs.remove({ projectPath, path: change.path });
            if (res && res.ok) reverted++;
            else failed++;
          } else if (change.oldText) {
            await window.femboy.fs.writeFile({ projectPath, path: change.path, content: change.oldText });
            reverted++;
          } else {
            failed++;
          }
        } else {
          await window.femboy.fs.editFile({
            projectPath,
            path: change.path,
            oldText: change.newText,
            newText: change.oldText,
            replaceAll: true
          });
          reverted++;
        }
      } catch {
        failed++;
      }
    }
    return { reverted, failed };
  }

  async function rollbackToMessage(messageId, { edit = false } = {}) {
    const chat = getActiveChat();
    if (!chat) return;
    const idx = chat.messages.findIndex(m => m.id === messageId);
    if (idx === -1) return;

    const target = chat.messages[idx];
    const removed = chat.messages.slice(idx);
    const produced = removed.slice(1); // everything the model made after it
    const fileChanges = produced.flatMap(m => lastFileToolEvents(m));
    const hasFileChanges = fileChanges.length > 0;
    const text = typeof target.displayContent === 'string' ? target.displayContent : String(target.content || '');
    // Rollback targets the user's own message, so that message stays in the
    // chat; "rollback and edit" drops it and puts the text back in the composer.
    const chatProjectPath = getActiveProjectPath(chat);

    const result = await openConfirm({
      title: edit ? 'Откатить и изменить?' : 'Откатить до этого сообщения?',
      text: [
        edit
          ? 'Чат вернётся к этому сообщению, а его текст окажется в поле ввода.'
          : 'Всё, что было после этого сообщения, будет удалено.',
        hasFileChanges
          ? `Модель изменила ${fileChanges.length} ${plural(fileChanges.length, 'файл', 'файла', 'файлов')} — изменения можно откатить вместе с чатом.`
          : ''
      ].filter(Boolean).join(' '),
      okLabel: edit ? 'Откатить и вставить' : 'Откатить',
      danger: true,
      checkbox: hasFileChanges ? { label: 'Также откатить изменения файлов', checked: true } : null
    });
    if (!result.ok) return;

    let revertInfo = '';
    if (result.checked && hasFileChanges) {
      const out = await revertToolFileChanges(fileChanges, chatProjectPath);
      revertInfo = out.failed
        ? `Файлы: откачено ${out.reverted}, не удалось ${out.failed}`
        : `Файлы: откачено ${out.reverted}`;
    }

    if (state.isGenerating && state._streamingChat === chat) {
      state.abortRequested = true;
      try { await window.femboy?.chat?.abort?.(state.activeRequestId); } catch { /* ignore */ }
      state.isGenerating = false;
      syncGeneratingUI();
    }
    cancelPendingQuestions('aborted');

    chat.messages = chat.messages.slice(0, edit ? idx : idx + 1);
    chat.updatedAt = nowISO();
    saveStore();
    renderChatList();
    renderActiveChat();
    updateSessionPanel();

    if (edit) {
      dom.promptInput.value = text;
      dom.promptInput.dispatchEvent(new Event('input'));
      dom.promptInput.focus();
      dom.promptInput.selectionStart = dom.promptInput.selectionEnd = dom.promptInput.value.length;
    }
    showHintToast(revertInfo || 'Откат выполнен', 2600);
  }

  function plural(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  }

  function downloadTextFile(filename, text, mime = 'application/json') {
    try {
      const blob = new Blob([text], { type: mime + ';charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return true;
    } catch (e) {
      console.warn('download failed', e);
      return false;
    }
  }

  function safeFileName(name) {
    return String(name || 'chat').replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 60) || 'chat';
  }

  function exportChat(chatId, format = 'json') {
    const chat = state.chats.find(c => c.id === chatId);
    if (!chat) return;
    const base = safeFileName(chat.title);
    if (format === 'md') {
      const lines = [`# ${chat.title || 'Чат'}`, ''];
      for (const m of chat.messages) {
        const who = m.role === 'user' ? '**Ты**' : '**Femboy Code**';
        const text = typeof m.displayContent === 'string' ? m.displayContent : String(m.content || '');
        lines.push(`${who} · ${formatTime(m.createdAt)}`, '', text, '');
      }
      downloadTextFile(`${base}.md`, lines.join('\n'), 'text/markdown');
    } else {
      const payload = {
        format: 'femboy-code-chat',
        version: 1,
        exportedAt: nowISO(),
        chat: serializeChats([chat])[0]
      };
      downloadTextFile(`${base}.json`, JSON.stringify(payload, null, 2));
    }
    showHintToast('Чат экспортирован');
  }

  function importChatFromFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        const raw = await readFileAsText(file);
        const parsed = JSON.parse(raw);
        const source = parsed?.chat || (Array.isArray(parsed) ? parsed[0] : parsed);
        if (!source || !Array.isArray(source.messages)) throw new Error('Неверный формат файла');

        // Fresh ids so an import never overwrites an existing chat.
        const chat = {
          ...source,
          id: uid(),
          title: String(source.title || 'Импортированный чат'),
          projectId: '',
          createdAt: source.createdAt || nowISO(),
          updatedAt: nowISO(),
          messages: source.messages.map(m => ({
            ...m,
            id: m.id || (uid() + '_m'),
            content: restoreMessageContent(m).content
          }))
        };
        state.chats.unshift(chat);
        state.activeChatId = chat.id;
        saveStore();
        renderChatList();
        renderActiveChat();
        showHintToast('Чат импортирован');
      } catch (e) {
        showToast('Не удалось импортировать: ' + (e?.message || 'ошибка чтения'));
      }
    });
    input.click();
  }

  function openChatCtxMenu(chatId, x, y) {
    const menu = dom.chatCtxMenu;
    if (!menu) return;
    menu.dataset.chatId = chatId;
    menu.classList.remove('hidden');
    // Keep the menu inside the window.
    const rect = menu.getBoundingClientRect();
    const left = Math.min(x, window.innerWidth - rect.width - 8);
    const top = Math.min(y, window.innerHeight - rect.height - 8);
    menu.style.left = Math.max(8, left) + 'px';
    menu.style.top = Math.max(8, top) + 'px';
    const first = menu.querySelector('.ctx-item');
    if (first) first.focus();
  }

  function closeChatCtxMenu() {
    hideWithAnimation(dom.chatCtxMenu, 'is-closing', 110);
  }

  async function handleChatCtxAction(action) {
    const chatId = dom.chatCtxMenu?.dataset.chatId || '';
    const chat = state.chats.find(c => c.id === chatId);
    closeChatCtxMenu();
    if (!chat) return;

    if (action === 'rename') {
      const res = await openConfirm({
        title: 'Переименовать чат',
        text: 'Новое название чата.',
        okLabel: 'Сохранить',
        input: { value: chat.title || '', placeholder: 'Название чата' }
      });
      if (!res.ok) return;
      chat.title = res.value || chat.title || 'Новый чат';
      chat.titleLocked = true; // do not let auto-title overwrite it
      chat.updatedAt = nowISO();
      saveStore();
      renderChatList();
      renderActiveChat();
      return;
    }
    if (action === 'export') return exportChat(chatId, 'json');
    if (action === 'export-md') return exportChat(chatId, 'md');
    if (action === 'import') return importChatFromFile();
    if (action === 'delete') return deleteChat(chatId);
  }

  async function deleteChat(chatId) {
    const idx = state.chats.findIndex(c => c.id === chatId);
    if (idx === -1) return;

    const chat = state.chats[idx];
    const isStreamingThisChat = state.isGenerating && state._streamingChat === chat;
    if (isStreamingThisChat) {
      // Stop the stream first, otherwise the loop keeps writing into a chat
      // object that no longer exists and isGenerating stays stuck.
      state.abortRequested = true;
      cancelPendingQuestions('aborted');
      try { await window.femboy?.chat?.abort?.(state.activeRequestId); } catch { /* ignore */ }
      state._streamingMsg = null;
      state._streamingChat = null;
      state.isGenerating = false;
      syncGeneratingUI();
    }

    const wasActive = state.activeChatId === chatId;
    state.chats.splice(idx, 1);

    if (wasActive) {
      const next = state.chats[0] || null;
      state.activeChatId = next ? next.id : null;
    }

    saveStore();
    renderChatList();
    renderActiveChat();
    showToast(`Чат «${truncate(chat.title || 'Новый чат', 28)}» удалён`, 5000, {
      label: 'Вернуть',
      onClick: () => {
        // Restore at its original position so the list order stays familiar.
        state.chats.splice(Math.min(idx, state.chats.length), 0, chat);
        if (wasActive) state.activeChatId = chat.id;
        saveStore();
        renderChatList();
        renderActiveChat();
      }
    });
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
    showHintToast('Чат очищен');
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
    // New UI: provider listbox (same style as model picker).
    if (dom.settingsProviderList) {
      dom.settingsProviderList.innerHTML = '';
      for (const p of PROVIDERS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'model-picker-item' + (p.id === activeId ? ' active' : '');
        btn.dataset.providerId = p.id;
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', p.id === activeId ? 'true' : 'false');
        btn.innerHTML = `<span class="model-picker-item-name"></span>`;
        btn.querySelector('.model-picker-item-name').textContent = p.name;
        btn.addEventListener('click', () => {
          // stash current provider key before switching
          const currentId = dom.settingProvider.value || state.settings.provider || 'openai';
          if (!state.settings.apiKeyByProvider || typeof state.settings.apiKeyByProvider !== 'object') {
            state.settings.apiKeyByProvider = {};
          }
          state.settings.apiKeyByProvider[currentId] = dom.settingApiKey.value.trim();
          selectProvider(p.id, { applyPreset: true });
          closeSettingsProviderMenu();
        });
        dom.settingsProviderList.appendChild(btn);
      }
    }
    syncSettingsProviderPicker();
  }

  function syncSettingsProviderPicker() {
    const currentId = dom.settingProvider?.value || state.settings.provider || 'openai';
    const p = getProviderById(currentId);
    if (dom.settingsProviderPickerLabel) dom.settingsProviderPickerLabel.textContent = p.name || p.id;
    if (dom.settingsProviderList) {
      dom.settingsProviderList.querySelectorAll('.model-picker-item').forEach(item => {
        const active = item.dataset.providerId === currentId;
        item.classList.toggle('active', active);
        item.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }
  }

  function getUiZoom() {
    // On Android/web we scale via documentElement.style.zoom; on Electron zoom is handled by webContents.
    // Fixed-position coordinates must be divided by CSS zoom, otherwise the menu shifts.
    const z = parseFloat(document.documentElement.style.zoom || '');
    return (Number.isFinite(z) && z > 0) ? z : 1;
  }

  function positionFixedMenu(menu, anchor) {
    if (!menu || !anchor) return;
    const z = getUiZoom();
    const r = anchor.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const gap = 8;
    const margin = 8;
    const spaceBelow = vh - r.bottom - gap * z;
    const spaceAbove = r.top - gap * z;
    const openUp = spaceBelow < 220 * z && spaceAbove > spaceBelow;
    const availVisual = Math.max(140 * z, (openUp ? (spaceAbove - margin * z) : (spaceBelow - margin * z)));
    const maxH = Math.min(320, Math.round(availVisual / z));
    const width = Math.round(r.width / z);
    const left = Math.min(Math.round((vw - margin * z) / z - width), Math.max(margin, Math.round(r.left / z)));
    menu.style.position = 'fixed';
    menu.style.left = left + 'px';
    menu.style.width = width + 'px';
    menu.style.right = 'auto';
    menu.style.maxHeight = maxH + 'px';
    menu.style.overflowY = 'auto';
    menu.style.zIndex = '400';
    if (openUp) {
      menu.style.top = 'auto';
      menu.style.bottom = Math.max(margin, Math.round((vh - r.top) / z + gap)) + 'px';
    } else {
      menu.style.top = Math.round(r.bottom / z + gap) + 'px';
      menu.style.bottom = 'auto';
    }
  }

  function openSettingsProviderMenu() {
    if (!dom.settingsProviderMenu) return;
    closeSettingsModelMenu();
    syncSettingsProviderPicker();
    // Portal to <body> so fixed positioning is relative to viewport (not shifted by modal/overflow ancestors).
    if (dom.settingsProviderMenu.parentElement !== document.body) {
      document.body.appendChild(dom.settingsProviderMenu);
    }
    positionFixedMenu(dom.settingsProviderMenu, dom.btnSettingsProviderPicker);
    dom.settingsProviderMenu.classList.remove('hidden');
    dom.btnSettingsProviderPicker?.setAttribute('aria-expanded', 'true');
  }
  function closeSettingsProviderMenu() {
    if (!dom.settingsProviderMenu) return;
    hideWithAnimation(dom.settingsProviderMenu, 'is-closing', 120);
    dom.btnSettingsProviderPicker?.setAttribute('aria-expanded', 'false');
  }
  function toggleSettingsProviderMenu() {
    if (!dom.settingsProviderMenu) return;
    if (dom.settingsProviderMenu.classList.contains('hidden')) openSettingsProviderMenu();
    else closeSettingsProviderMenu();
  }

  function setModelSuggestions(providerId, extraModels = []) {
    // No preset lists: the only models shown are the ones the provider returns
    // for this key/URL, plus the user's own custom ID.
    const models = [...new Set([...(extraModels || [])])].filter(Boolean);
    dom.settingModelSelect.innerHTML = '';

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = models.length ? '— Выбрать модель —' : '— Список пуст: нажми «Обновить список» —';
    dom.settingModelSelect.appendChild(placeholder);

    for (const m of models) {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      dom.settingModelSelect.appendChild(opt);
    }

    if (typeof syncSettingsModelPicker === 'function') syncSettingsModelPicker();

    // Also update datalist-like hint
    dom.modelHint.textContent = models.length
      ? `Доступно моделей: ${models.length} (по твоему ключу).`
      : 'Список пуст — проверь ключ/URL и нажми «Обновить список».';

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
    // The manual model id is a row inside the picker, visible for Custom only.
    if (dom.modelCustomField) dom.modelCustomField.classList.toggle('is-hidden', !isCustom);
    dom.modelHint.textContent = isCustom
      ? 'Custom-провайдер: впиши ID модели в поле ниже списка.'
      : 'Модели загружаются с API провайдера по твоему ключу.';
    if (isCustom) {
      dom.settingModel.placeholder = 'model-name';
    } else if (dom.settingModelSelect.options.length <= 1) {
      dom.settingModelSelect.innerHTML = '<option value="">— Загрузка моделей... —</option>';
    }
    updateContextControls();
  }

  // Context window slider: manual override + "Авто" (provider metadata).
  function updateContextControls() {
    if (!dom.settingContextTokens) return;
    const model = String(state.settings.model || '').trim();
    const fromApi = modelContextWindow(model);
    const manual = Number(state.settings.contextTokens) || 0;
    const effective = chatContextWindow();
    const auto = !manual;
    dom.settingContextTokens.value = String(Math.min(2000000, Math.max(8000, effective)));
    dom.settingContextTokens.disabled = auto;
    if (dom.contextTokensLabel) {
      dom.contextTokensLabel.textContent = auto
        ? `${formatNumber(effective)} (авто)`
        : `${formatNumber(effective)} (вручную)`;
    }
    if (dom.contextHint) {
      dom.contextHint.textContent = fromApi
        ? `Провайдер сообщает ${formatNumber(fromApi)} токенов для этой модели.`
        : (manual
            ? 'Задан вручную — будет использоваться вместо данных провайдера.'
            : 'Провайдер не сообщил лимит: используется оценка. Нажми «Обновить список» после выбора модели.');
    }
    if (dom.btnContextAuto) dom.btnContextAuto.textContent = auto ? 'Авто' : 'Сбросить';
  }

  function selectProvider(providerId, { applyPreset = false, keepModel = false } = {}) {
    const provider = getProviderById(providerId);
    dom.settingProvider.value = provider.id;

    // Sync provider picker UI
    if (dom.settingsProviderList) {
      dom.settingsProviderList.querySelectorAll('.model-picker-item').forEach(item => {
        const active = item.dataset.providerId === provider.id;
        item.classList.toggle('active', active);
        item.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }
    if (dom.settingsProviderPickerLabel) dom.settingsProviderPickerLabel.textContent = provider.name || provider.id;

    // Base URL only for custom. Keep API key visible for providers that need it.
    const isCustom = provider.id === 'custom';
    const needsKey = provider.id !== 'ollama' && provider.id !== 'lmstudio';
    if (dom.baseUrlField) dom.baseUrlField.classList.toggle('is-hidden', !isCustom);
    if (dom.apiKeyField) dom.apiKeyField.classList.toggle('is-hidden', !needsKey);

    if (applyPreset) {
      // Switching provider: the list belongs to the previous one, drop it and
      // fetch the real one for this provider/key.
      state.availableModels = [];
      state.availableModelsProviderId = provider.id;
    }
    setModelSuggestions(provider.id, state.availableModelsProviderId === provider.id ? state.availableModels : []);
    updateProviderHint(provider.id);
    setModelFieldMode(provider.id);

    if (applyPreset) {
      // Remembered URL wins, then the preset, and only Custom may end up empty
      // (the user has to fill it in, and saving refuses while it is blank).
      const rememberedUrl = state.settings?.baseUrlByProvider?.[provider.id];
      if (rememberedUrl) dom.settingBaseUrl.value = rememberedUrl;
      else if (provider.baseUrl) dom.settingBaseUrl.value = provider.baseUrl;
      else if (provider.id === 'custom') dom.settingBaseUrl.value = '';

      if (!keepModel) {
        const remembered = state.settings?.modelByProvider?.[provider.id];
        if (remembered) {
          dom.settingModel.value = remembered;
        } else if (provider.defaultModel) {
          dom.settingModel.value = provider.defaultModel;
        } else if (provider.id === 'custom' && !dom.settingModel.value.trim()) {
          dom.settingModel.value = '';
        }
      }

      if ((provider.id === 'ollama' || provider.id === 'lmstudio')) {
        dom.settingApiKey.placeholder = '(не нужен)';
      } else {
        dom.settingApiKey.placeholder = 'sk-...';
      }

      const rememberedKey = state.settings?.apiKeyByProvider?.[provider.id];
      dom.settingApiKey.value = rememberedKey || '';
    } else {
      const rememberedKey = state.settings?.apiKeyByProvider?.[provider.id];
      if (rememberedKey != null && !dom.settingApiKey.value) dom.settingApiKey.value = rememberedKey;
    }


    syncModelSelectToInput();
    if (typeof syncSettingsModelPicker === 'function') syncSettingsModelPicker();

    if (provider.id !== 'custom' && applyPreset) {
      dom.settingModelSelect.innerHTML = '<option value="">— Загрузка моделей из API... —</option>';
      loadModelsFromProvider({ silent: true, fallbackToPresets: true });
    }
  }

  function syncModelSelectToInput() {
    const val = dom.settingModel.value.trim();
    if (!val) {
      dom.settingModelSelect.value = '';
      if (dom.settingsModelPickerLabel) dom.settingsModelPickerLabel.textContent = 'Выбрать модель';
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
    if (dom.settingsModelPickerLabel) dom.settingsModelPickerLabel.textContent = val;
  }

  function getSettingsModelOptions() {
    const out = [];
    const seen = new Set();
    if (dom.settingModelSelect) {
      for (const opt of Array.from(dom.settingModelSelect.options)) {
        const v = String(opt.value || '').trim();
        if (!v || seen.has(v)) continue;
        seen.add(v);
        out.push(v);
      }
    }
    const current = String(dom.settingModel?.value || '').trim();
    if (current && !seen.has(current)) out.unshift(current);
    return out;
  }

  function syncSettingsModelPicker() {
    if (!dom.settingsModelList) return;
    const current = String(dom.settingModel?.value || '').trim();
    if (dom.settingsModelPickerLabel) dom.settingsModelPickerLabel.textContent = current || 'Выбрать модель';

    const q = String(dom.settingsModelSearch?.value || '').trim().toLowerCase();
    const models = getSettingsModelOptions();
    const filtered = q ? models.filter(m => m.toLowerCase().includes(q)) : models;

    // Context window line: shows the number the provider published for this model.
    if (dom.modelContextWindow) {
      const win = modelContextWindow(current);
      const hasApi = !!state.modelWindows?.[state.settings.provider || '']?.[current];
      dom.modelContextWindow.classList.toggle('is-hidden', !current);
      dom.modelContextWindow.textContent = current
        ? `Контекстное окно: ${formatNumber(win || 0)} токенов${hasApi ? ' · из API' : (win ? ' · оценочно' : '')}`
        : '';
    }

    // Manual id input lives inside the picker and only for Custom endpoints.
    const isCustom = (dom.settingProvider?.value || '') === 'custom';
    if (dom.modelCustomField) dom.modelCustomField.classList.toggle('is-hidden', !isCustom);

    dom.settingsModelList.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'model-picker-empty';
      empty.textContent = models.length ? 'Ничего не найдено.' : 'Список моделей пуст. Нажми «Обновить список».';
      dom.settingsModelList.appendChild(empty);
      return;
    }

    for (const m of filtered) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'model-picker-item' + (m === current ? ' active' : '');
      item.innerHTML = `<span class="model-picker-item-name"></span>`;
      item.querySelector('.model-picker-item-name').textContent = m;
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dom.settingModel.value = m;
        syncModelSelectToInput();
        closeSettingsModelMenu();
      });
      dom.settingsModelList.appendChild(item);
    }
  }

  function openSettingsModelMenu() {
    if (!dom.settingsModelMenu) return;
    closeSettingsProviderMenu();
    syncSettingsModelPicker();
    // Portal to <body> so fixed positioning is relative to viewport (not shifted by modal/overflow ancestors).
    if (dom.settingsModelMenu.parentElement !== document.body) {
      document.body.appendChild(dom.settingsModelMenu);
    }
    positionFixedMenu(dom.settingsModelMenu, dom.btnSettingsModelPicker);
    dom.settingsModelMenu.classList.remove('hidden');
    setTimeout(() => dom.settingsModelSearch?.focus({ preventScroll: true }), 0);
  }

  function closeSettingsModelMenu() {
    hideWithAnimation(dom.settingsModelMenu, 'is-closing', 120);
  }

  function toggleSettingsModelMenu() {
    if (!dom.settingsModelMenu) return;
    if (dom.settingsModelMenu.classList.contains('hidden')) openSettingsModelMenu();
    else closeSettingsModelMenu();
  }

  // Snapshot of settings taken when the modal opens, so Cancel really reverts
  // everything the modal changed (provider keys, remembered models, ...).
  let _settingsSnapshot = null;
  // Snow is state, not a styled setting, so it needs its own snapshot: the
  // toggle applies live when checked and Cancel has to undo it.
  let _settingsSnow = null;

  function openSettings() {
    _settingsSnapshot = JSON.parse(JSON.stringify(state.settings || {}));
    _settingsSnow = state.snowEnabled !== false;
    populateProviderSelect();
    const providerId = state.settings.provider || detectProviderFromSettings(state.settings);
    populateProviderStrip(providerId);

    const providerKey = state.settings.apiKeyByProvider?.[providerId] || '';

    dom.settingProvider.value = providerId;
    dom.settingBaseUrl.value = state.settings.baseUrl || '';
    dom.settingApiKey.value = providerKey;
    dom.settingModel.value = state.settings.model || '';
    dom.settingTemp.value = String(state.settings.temperature ?? 0.7);
    dom.settingSystem.value = state.settings.systemPrompt || '';
    if (dom.settingUiScale) dom.settingUiScale.value = String(state.settings.uiScale ?? 1);
    if (dom.settingSnow) dom.settingSnow.checked = state.snowEnabled !== false;
    syncTempLabel();
    syncUiScaleLabel();
    selectProvider(providerId, { applyPreset: false });

    // Restore actual values after selectProvider (which may adjust hints/placeholders)
    const providerForUrl = getProviderById(providerId);
    dom.settingBaseUrl.value = state.settings.baseUrl
      || state.settings.baseUrlByProvider?.[providerId]
      || (providerForUrl.id === 'custom' ? '' : providerForUrl.baseUrl || '');
    dom.settingModel.value = state.settings.model || getProviderById(providerId).defaultModel || '';
    dom.settingApiKey.value = providerKey;
    if (dom.settingUiScale) dom.settingUiScale.value = String(state.settings.uiScale ?? 1);
    syncUiScaleLabel();
    applyUiScale(state.settings.uiScale ?? 1, { immediate: true });
    syncModelSelectToInput();
    if (typeof syncSettingsModelPicker === 'function') syncSettingsModelPicker();

    dom.settingsModal.classList.add('open');
    trapFocus(dom.settingsModal.querySelector('.modal'));

    if (providerId !== 'custom') {
      loadModelsFromProvider({ silent: true });
    }
  }

  // Anything typed but not saved? Used to warn before a silent cancel.
  function settingsFormDiffers() {
    const snap = _settingsSnapshot || {};
    const providerId = dom.settingProvider.value || 'custom';
    const url = dom.settingBaseUrl.value.trim().replace(/\/+$/, '');
    const key = dom.settingApiKey.value.trim();
    const model = dom.settingModel.value.trim();
    const temp = String(parseFloat(dom.settingTemp.value));
    const sys = dom.settingSystem.value.trim();
    const scale = String(parseFloat(dom.settingUiScale?.value || '1'));
    const snow = dom.settingSnow ? !!dom.settingSnow.checked : true;
    return (
      providerId !== (snap.provider || '') ||
      url !== String(snap.baseUrl || '') ||
      key !== String((snap.apiKeyByProvider || {})[providerId] || snap.apiKey || '') ||
      model !== String(snap.model || '') ||
      temp !== String(Number(snap.temperature ?? 0.7)) ||
      sys !== String(snap.systemPrompt || '') ||
      scale !== String(Number(snap.uiScale ?? 1)) ||
      snow !== state.snowEnabled !== false
    );
  }

  async function closeSettings({ keepChanges = false, restoreFocus = true, confirmDiscard = true } = {}) {
    // Closing by cross, Esc or a click outside used to throw away a half-typed
    // URL/key without a word. Ask once; "Сохранить" saves instead of losing it.
    if (!keepChanges && confirmDiscard && _settingsSnapshot && settingsFormDiffers()) {
      const answer = await openConfirm({
        title: 'Есть несохранённые изменения',
        text: 'Закрыть настройки без сохранения? Введённый адрес, ключ или модель пропадут.',
        okLabel: 'Сохранить',
        cancelLabel: 'Закрыть без сохранения',
        checkbox: null
      });
      if (answer?.dismissed) return;        // Esc / click outside: stay in settings
      if (answer?.ok) { saveSettingsFromForm(); return; }
      // "Закрыть без сохранения" falls through to the plain close below.
    }
    closeModalWithAnimation(dom.settingsModal);
    releaseFocusTrap();
    closeSettingsProviderMenu();
    closeSettingsModelMenu();

    if (!keepChanges && _settingsSnapshot) {
      // Cancel: roll back provider/model/key bookkeeping mutated while open.
      state.settings = normalizeSettings(_settingsSnapshot);
      applySettingsToUI();
      if (_settingsSnow !== null) setSnowEnabled(_settingsSnow);
    }
    _settingsSnow = null;
    _settingsSnapshot = null;

    // Revert live-previewed UI scale when closing without saving
    if (dom.settingUiScale) dom.settingUiScale.value = String(state.settings.uiScale ?? 1);
    syncUiScaleLabel();
    applyUiScale(state.settings.uiScale ?? 1, { immediate: true });
    if (restoreFocus) dom.btnOpenSettings?.focus({ preventScroll: true });
  }


  function syncTempLabel() {
    const n = Number(dom.settingTemp.value);
    dom.tempValue.textContent = (Math.round(n * 100) / 100).toString();
  }

  function syncUiScaleLabel() {
    if (!dom.uiScaleValue || !dom.settingUiScale) return;
    const n = Number(dom.settingUiScale.value || 1);
    dom.uiScaleValue.textContent = Math.round(n * 100) + '%';
  }

  let _uiScaleTimer = 0;
  let _uiScaleLast = 0;
  function applyUiScale(scale, opts = {}) {
    const n = Math.min(1.3, Math.max(0.8, Number(scale) || 1));
    const immediate = !!opts.immediate;
    const doApply = () => {
      _uiScaleLast = Date.now();
      if (window.femboy?.app?.setZoomFactor) {
        window.femboy.app.setZoomFactor(n).catch(() => {
          document.documentElement.style.zoom = String(n);
        });
      } else {
        document.documentElement.style.zoom = String(n);
      }
    };
    clearTimeout(_uiScaleTimer);
    if (immediate) { doApply(); return; }
    const delay = Math.max(0, 100 - (Date.now() - _uiScaleLast));
    _uiScaleTimer = setTimeout(doApply, delay);
  }

  // Inline field error inside the settings modal: the user sees what is wrong
  // and where, instead of the modal closing or a toast that scrolls away.
  function showSettingsError(message, field) {
    const modal = dom.settingsModal?.querySelector('.modal');
    let bar = document.getElementById('settingsError');
    if (!bar && modal) {
      bar = document.createElement('div');
      bar.id = 'settingsError';
      bar.className = 'settings-error';
      bar.setAttribute('role', 'alert');
      const footer = modal.querySelector('.modal-footer');
      if (footer) modal.insertBefore(bar, footer);
      else modal.appendChild(bar);
    }
    if (bar) {
      bar.textContent = message;
      bar.classList.remove('is-hidden');
    }
    if (field) {
      field.classList.add('has-error');
      try { field.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch {}
      const input = field.matches('input, textarea') ? field : field.querySelector('input, textarea, select');
      if (input && input.focus) input.focus({ preventScroll: true });
      const clear = () => {
        field.classList.remove('has-error');
        if (bar) bar.classList.add('is-hidden');
        input?.removeEventListener('input', clear);
      };
      input?.addEventListener('input', clear, { once: true });
    }
    return bar;
  }

  function saveSettingsFromForm() {
    const providerId = dom.settingProvider.value || 'custom';
    const provider = getProviderById(providerId);
    const baseUrl = dom.settingBaseUrl.value.trim().replace(/\/+$/, '');
    const apiKey = dom.settingApiKey.value.trim();
    const model = dom.settingModel.value.trim() || provider.defaultModel || DEFAULT_SETTINGS.model;
    const temperature = Math.min(1.5, Math.max(0, parseFloat(dom.settingTemp.value)));
    const systemPrompt = dom.settingSystem.value.trim() || DEFAULT_SETTINGS.systemPrompt;
    const uiScale = Math.min(1.3, Math.max(0.8, parseFloat(dom.settingUiScale?.value || String(state.settings.uiScale ?? 1)) || (state.settings.uiScale ?? 1)));

    // Custom lives or dies by its URL: refuse to save a blank one instead of
    // silently writing '' into the config and breaking every request later.
    if (provider.id === 'custom' && !baseUrl) {
      showSettingsError('Custom-провайдеру нужен API Base URL — например https://api.openai.com/v1', dom.settingBaseUrl);
      return false;
    }
    if (baseUrl && !/^https?:\/\//i.test(baseUrl)) {
      showSettingsError('Base URL должен начинаться с http:// или https://', dom.settingBaseUrl);
      return false;
    }

    const apiKeyByProvider = { ...(state.settings.apiKeyByProvider || {}) };
    apiKeyByProvider[provider.id] = apiKey;
    // The URL is per provider too, exactly like the key and the model.
    const baseUrlByProvider = { ...(state.settings.baseUrlByProvider || {}) };
    const resolvedUrl = baseUrl || provider.baseUrl || '';
    if (resolvedUrl) baseUrlByProvider[provider.id] = resolvedUrl;

    state.settings = {
      ...state.settings,
      provider: provider.id,
      baseUrl: resolvedUrl,
      apiKey,
      apiKeyByProvider,
      baseUrlByProvider,
      model,
      temperature: Number.isFinite(temperature) ? temperature : DEFAULT_SETTINGS.temperature,
      uiScale,
      systemPrompt,
      modelByProvider: {
        ...(state.settings.modelByProvider || {}),
        [provider.id]: model
      }
    };

    // Snow is a state flag rather than a styled setting: it starts/stops the
    // canvas right away, and Cancel must be able to put it back.
    const snowBefore = state.snowEnabled !== false;
    const snowNext = dom.settingSnow ? !!dom.settingSnow.checked : snowBefore;
    if (snowNext !== snowBefore) setSnowEnabled(snowNext);

    saveStore();
    state.availableModels = [];
    state.availableModelsProviderId = provider.id;
    applySettingsToUI();
    closeSettings({ keepChanges: true });
    showHintToast('Настройки сохранены');
    refreshModelsForCurrentProvider({ silent: true }).catch(() => {});
    return true;
  }

  // One-click sanity check: can we actually reach the provider with the key
  // and see the configured model in its list?
  async function resetSettings() {
    const resetOk = await openConfirm({
      title: 'Сбросить настройки?',
      text: 'Провайдер, ключ, модель и системный промпт вернутся к значениям по умолчанию.',
      okLabel: 'Сбросить',
      danger: true
    });
    if (!resetOk.ok) return;
    state.settings = { ...DEFAULT_SETTINGS, modelByProvider: {}, apiKeyByProvider: {} };
    // "Сбросить" should give back a working app, snow included.
    if (state.snowEnabled === false) setSnowEnabled(true);
    state.availableModels = [];
    state.availableModelsProviderId = null;
    saveStore();
    applySettingsToUI();
    openSettings();
    showHintToast('Настройки сброшены');
  }

  function getAvailableModelsForCurrentProvider() {
    const provider = getProviderById(state.settings.provider || detectProviderFromSettings(state.settings));
    const current = String(state.settings.model || '').trim();
    const isCustom = provider.id === 'custom';
    const cached = (state.availableModelsProviderId === provider.id && Array.isArray(state.availableModels))
      ? state.availableModels
      : [];
    // Custom endpoints have no list at all — the typed id is the list.
    if (isCustom && !cached.length) return current ? [current] : [];
    return [...new Set([...cached, ...(current ? [current] : [])])].filter(Boolean);
  }

  function syncComposerModelSelect() {
    const menu = dom.composerModelMenu;
    const label = dom.composerModelLabel;
    const btn = dom.btnComposerModel;
    if (!menu || !label || !btn) return;

    const current = String(state.settings.model || '').trim();
    const models = getAvailableModelsForCurrentProvider();

    label.textContent = current || (models.length ? 'Выбрать модель' : 'Модель');
    btn.title = current ? `Модель: ${current}` : 'Выбрать модель';

    const existingSearch = menu.querySelector('.model-picker-search');
    const prevQuery = existingSearch ? existingSearch.value : '';
    menu.innerHTML = '';

    if (!models.length) {
      const empty = document.createElement('div');
      empty.className = 'composer-model-empty';
      empty.textContent = 'Нет моделей. Открой Настройки.';
      menu.appendChild(empty);
      return;
    }

    const search = document.createElement('input');
    search.type = 'text';
    search.className = 'model-picker-search';
    search.placeholder = 'Поиск модели...';
    search.value = prevQuery;
    menu.appendChild(search);

    const list = document.createElement('div');
    list.className = 'model-picker-list';
    menu.appendChild(list);

    const renderList = (query) => {
      const q = String(query || '').trim().toLowerCase();
      list.innerHTML = '';
      const filtered = q ? models.filter(m => m.toLowerCase().includes(q)) : models;
      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'model-picker-empty';
        empty.textContent = 'Ничего не найдено.';
        list.appendChild(empty);
        return;
      }
      for (const m of filtered) {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'composer-model-item' + (m === current ? ' active' : '');
        item.dataset.model = m;
        item.innerHTML = `<span class="composer-model-item-name"></span>${m === current ? '<span class="composer-model-item-badge">активна</span>' : ''}`;
        item.querySelector('.composer-model-item-name').textContent = m;
        item.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          setModelFromComposer(m);
          closeComposerModelMenu();
        });
        list.appendChild(item);
      }
    };

    search.addEventListener('input', () => renderList(search.value));
    search.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeComposerModelMenu();
      }
    });

    renderList(prevQuery);
  }

  function closeComposerModelMenu() {
    hideWithAnimation(dom.composerModelMenu, 'is-closing', 120);
  }

  function toggleComposerModelMenu() {
    if (!dom.composerModelMenu) return;
    const willOpen = dom.composerModelMenu.classList.contains('hidden');
    dom.searchPopup?.classList.remove('open');
    if (willOpen) {
      syncComposerModelSelect();
      dom.composerModelMenu.classList.remove('hidden');
      const search = dom.composerModelMenu.querySelector('.model-picker-search');
      if (search) {
        search.value = '';
        search.dispatchEvent(new Event('input'));
        setTimeout(() => search.focus(), 0);
      }
    } else {
      dom.composerModelMenu.classList.add('hidden');
    }
  }

  function setModelFromComposer(value) {
    const model = String(value || '').trim();
    if (!model) return;
    state.settings.model = model;
    const providerId = state.settings.provider || detectProviderFromSettings(state.settings);
    if (!state.settings.modelByProvider || typeof state.settings.modelByProvider !== 'object') {
      state.settings.modelByProvider = {};
    }
    state.settings.modelByProvider[providerId] = model;
    saveStore();
    applySettingsToUI();
  }

  // Cache of `modelId -> context window` per provider, persisted so the stats
  // panel knows the real window before the first request of a session.
  function rememberModelWindows(providerId, meta) {
    if (!meta || typeof meta !== 'object') return;
    state.modelWindows = state.modelWindows || {};
    const next = { ...(state.modelWindows[providerId] || {}) };
    for (const [id, value] of Object.entries(meta)) {
      const n = Number(value);
      if (Number.isFinite(n) && n > 0) next[id] = Math.round(n);
    }
    state.modelWindows[providerId] = next;
    state.modelMeta = { ...(state.modelMeta || {}), ...next };
    saveStore();
    updateContextControls();
    updateSessionPanel();
  }

  async function refreshModelsForCurrentProvider({ silent = true } = {}) {
    const provider = getProviderById(state.settings.provider || detectProviderFromSettings(state.settings));

    // Reset stale cache when provider changed (never seed with model presets:
    // a wrong model id just produces confusing 404s from the provider).
    if (state.availableModelsProviderId !== provider.id) {
      state.availableModels = [];
      state.availableModelsProviderId = provider.id;
    }
    syncComposerModelSelect();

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
      rememberModelWindows(provider.id, result?.meta);
      const currentProviderId = state.settings.provider || detectProviderFromSettings(state.settings);
      if (currentProviderId !== provider.id) return;

      if (models.length > 0) {
        state.availableModels = [...new Set(models)].sort((a, b) => a.localeCompare(b));
        state.availableModelsProviderId = provider.id;
        state.modelsError = '';
      } else {
        state.modelsError = 'Провайдер вернул пустой список моделей';
      }
      setModelSuggestions(provider.id, state.availableModels);
      syncModelSelectToInput();
      syncSettingsModelPicker();
      syncComposerModelSelect();
    } catch (e) {
      if (!silent) console.warn('Model refresh failed:', e);
      state.modelsError = (e && e.message) ? e.message : String(e);
      setModelSuggestions(provider.id, state.availableModels || []);
      syncComposerModelSelect();
    }
  }

  function applySettingsToUI() {
    syncComposerModelSelect();
    updateWelcomeNote();
    applyUiScale(state.settings.uiScale ?? 1, { immediate: true });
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

      const merged = [...new Set(models)].sort((a,b) => a.localeCompare(b));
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
      state.availableModelsProviderId = providerId;
      syncSettingsModelPicker();
      // also update in-chat picker if this provider is the active one
      if ((state.settings.provider || detectProviderFromSettings(state.settings)) === providerId) {
        syncComposerModelSelect();
      }
      dom.modelHint.textContent = `Моделей в списке: ${merged.length} (загружено с API: ${models.length}).`;
      if (!silent) showHintToast(`Загружено моделей: ${models.length}`);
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

  // Images and files copied in Explorer/Finder/screenshot tools arrive here as
  // clipboard items; the file picker pipeline is reused so limits, downscaling
  // and text extraction all behave identically.
  async function handlePasteEvent(e) {
    if (!e.clipboardData) return;
    const items = Array.from(e.clipboardData.items || []);
    const files = [];
    for (const item of items) {
      if (item.kind !== 'file') continue;
      const file = item.getAsFile();
      if (!file) continue;
      // Screenshots come as "image.png" with no meaningful name.
      const named = file.name && file.name !== 'image.png'
        ? file
        : new File([file], `screenshot-${Date.now()}.${(file.type.split('/')[1] || 'png')}`, { type: file.type });
      files.push(named);
    }
    if (!files.length) return; // plain text paste: keep the default behavior
    e.preventDefault();
    await addFiles(files);
  }

  const MAX_ATTACHMENTS = 10;
  const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;

  async function onFilesSelected(e) {
    const files = Array.from((e.target && e.target.files) || e.files || []);
    if (e.target) e.target.value = '';
    if (dom.fileInput) dom.fileInput.value = '';
    if (files.length === 0) return;
    await addFiles(files);
  }

  async function addFiles(files) {
    for (const file of files) {
      if (state.attachments.length >= MAX_ATTACHMENTS) {
        showToast(`Максимум ${MAX_ATTACHMENTS} вложений на сообщение`);
        break;
      }
      if ((file.size || 0) > MAX_ATTACHMENT_BYTES) {
        showToast(`«${file.name}» больше 25 МБ — пропущен`);
        continue;
      }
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
  }

  function shrinkImageDataUrl(dataUrl, maxDim = 1600, quality = 0.85) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        if (scale >= 1 && String(dataUrl).length < 1500000) {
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
    const displayContent = trimmed || (hasImages ? 'Что на изображении?' : '');
    if (trimmed) textParts.push(trimmed);

    // Include text file contents inline
    const textFiles = attachments.filter(a => a.kind === 'text');
    for (const f of textFiles) {
      const fence = extFromName(f.name) || '';
      textParts.push(`\n\n[Вложенный файл: ${f.name}]\n\`\`\`${fence}\n${f.text || ''}\n\`\`\``);
    }

    const finalText = textParts.join('\n').trim() || (hasImages ? 'Что на изображении?' : '');

    if (!hasImages) {
      // `content` carries the inlined file text for the model, `displayContent`
      // is what the user bubble shows (kept short, files are listed as chips).
      return { content: finalText, displayContent, attachmentsMeta: attachments.map(a => ({ kind: a.kind, name: a.name })) };
    }

    // OpenAI-style multimodal content; main.js converts for Anthropic.
    const parts = [{ type: 'text', text: finalText }];
    for (const img of attachments.filter(a => a.kind === 'image')) {
      parts.push({
        type: 'image_url',
        image_url: { url: img.dataUrl }
      });
    }
    return { content: parts, displayContent, attachmentsMeta: attachments.map(a => ({ kind: a.kind, name: a.name, dataUrl: a.kind === 'image' ? a.dataUrl : undefined })) };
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
    lines.push(`Project: ${p.name || 'Untitled'}`);
    if (p.path) lines.push(`Path: ${p.path}`);
    return lines.join('\n');
  }

  // Rough token estimate (chars/4) — good enough to keep requests inside the
  // provider window instead of letting the API return 400.
  function estimateTokens(value) {
    if (typeof value === 'string') return Math.ceil(value.length / 4);
    if (Array.isArray(value)) return value.reduce((sum, part) => sum + estimateTokens(part?.text || ''), 0);
    return 0;
  }

  // Keep the newest messages that fit into the budget, but always keep the most
  // recent user turn so the model still sees the actual request.
  function trimMessagesToBudget(msgs, maxTokens) {
    const out = [];
    let used = 0;
    for (let i = msgs.length - 1; i >= 0; i--) {
      const m = msgs[i];
      if (!m || m.role === 'system') continue;
      const cost = estimateTokens(m.content) + 4;
      if (out.length > 0 && used + cost > maxTokens) break;
      out.unshift(m);
      used += cost;
    }
    return out;
  }

  function buildMessagesForAPI(chat) {
    const msgs = [];

    const systemPrompt = (state.settings.systemPrompt || '').trim();
    const modeNote = state.mode === 'plan'
      ? 'Mode: PLAN. Analyze first, ask clarifications, propose plan before big code changes.'
      : 'Mode: BUILD. Give concrete fixes/code/steps.';
    const projectCtx = buildProjectContext();

    const finalSystem = [systemPrompt, modeNote, projectCtx].filter(Boolean).join('\n');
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

    const systemMsg = msgs.length && msgs[0].role === 'system' ? msgs[0] : null;
    const bodyMsgs = systemMsg ? msgs.slice(1) : msgs;
    const budget = Number(state.settings?.contextTokens) > 0
      ? Math.min(Number(state.settings.contextTokens), 200000)
      : 120000;
    const trimmed = trimMessagesToBudget(bodyMsgs, budget);
    return systemMsg ? [systemMsg, ...trimmed] : trimmed;
  }

  // The workspace belongs to the *chat*, not to a global "active project":
  // switching the project in one chat used to move every other chat with it.
  function chatProject(chat) {
    const c = chat || (typeof getActiveChat === 'function' ? getActiveChat() : null);
    const id = c && typeof c.projectId === 'string' ? c.projectId : '';
    return id ? (state.projects || []).find(p => p.id === id) || null : null;
  }

  function projectPathOf(project) {
    return project && typeof project.path === 'string' ? project.path.trim() : '';
  }

  function getActiveProjectPath(chat) {
    return projectPathOf(chatProject(chat));
  }

  function canUseProjectTools(chat) {
    return state.mode === 'build' && !!getActiveProjectPath(chat) && !!window.femboy?.fs;
  }

  function buildProjectTools() {
    return [
      { type: 'function', function: {
        name: 'list_dir',
        description: 'List project files/dirs.',
        parameters: { type: 'object', properties: {
          path: { type: 'string', description: 'Relative path. Default "."' },
          depth: { type: 'integer', description: '1-4. Default 1.' }
        } }
      }},
      { type: 'function', function: {
        name: 'read_file',
        description: 'Read project text file.',
        parameters: { type: 'object', properties: {
          path: { type: 'string' },
          maxBytes: { type: 'integer', description: 'Default 200000.' }
        }, required: ['path'] }
      }},
      { type: 'function', function: {
        name: 'write_file',
        description: 'Create/overwrite project text file.',
        parameters: { type: 'object', properties: {
          path: { type: 'string' },
          content: { type: 'string' }
        }, required: ['path', 'content'] }
      }},
      { type: 'function', function: {
        name: 'edit_file',
        description: 'Replace text in project file.',
        parameters: { type: 'object', properties: {
          path: { type: 'string' },
          oldText: { type: 'string' },
          newText: { type: 'string' },
          replaceAll: { type: 'boolean' }
        }, required: ['path', 'oldText', 'newText'] }
      }},
      { type: 'function', function: {
        name: 'search_in_files',
        description: 'Search text in project.',
        parameters: { type: 'object', properties: {
          query: { type: 'string' },
          path: { type: 'string', description: 'Default "."' },
          maxResults: { type: 'integer', description: 'Default 40.' }
        }, required: ['query'] }
      }},
      { type: 'function', function: {
        name: 'run_command',
        description: 'Run shell command in project.',
        parameters: { type: 'object', properties: {
          command: { type: 'string' },
          cwd: { type: 'string', description: 'Relative cwd. Default "."' },
          timeoutMs: { type: 'integer', description: 'Default 30000.' }
        }, required: ['command'] }
      }},
      { type: 'function', function: {
        name: 'ask_questions',
        description: 'Ask user clarifying questions and wait for answers.',
        parameters: { type: 'object', properties: {
          title: { type: 'string' },
          questions: { type: 'array', items: { type: 'object', properties: {
            id: { type: 'string' },
            question: { type: 'string' },
            options: { type: 'array', items: { type: 'object', properties: {
              id: { type: 'string' },
              label: { type: 'string' }
            }, required: ['label'] } },
            recommended: { type: 'string', description: 'Recommended option id/label.' },
            allowCustom: { type: 'boolean' }
          }, required: ['question'] } }
        }, required: ['questions'] }
      }}
    ];
  }

  async function executeProjectTool(name, args, chat) {
    const projectPath = getActiveProjectPath(chat);
    if (!projectPath) throw new Error('Папка проекта не выбрана.');
    const a = args && typeof args === 'object' ? args : {};
    switch (name) {
      case 'list_dir':
        return await window.femboy.fs.listDir({ projectPath, path: a.path || '.', depth: a.depth || 1 });
      case 'read_file':
        return await window.femboy.fs.readFile({ projectPath, path: a.path, maxBytes: a.maxBytes });
      case 'write_file':
        return await window.femboy.fs.writeFile({ projectPath, path: a.path, content: a.content ?? '' });
      case 'edit_file':
        return await window.femboy.fs.editFile({ projectPath, path: a.path, oldText: a.oldText ?? '', newText: a.newText ?? '', replaceAll: !!a.replaceAll });
      case 'search_in_files':
        return await window.femboy.fs.search({ projectPath, path: a.path || '.', query: a.query || '', maxResults: a.maxResults });
      case 'run_command':
        return await window.femboy.fs.runCommand({ projectPath, command: a.command || '', cwd: a.cwd || '.', timeoutMs: a.timeoutMs });
      default:
        throw new Error('Неизвестный инструмент: ' + name);
    }
  }

  function toolStatusLabel(name, args) {
    const a = args || {};
    switch (name) {
      case 'list_dir': return `Смотрю папку${a.path ? `: ${a.path}` : ''}`;
      case 'read_file': return `Читаю файл${a.path ? `: ${a.path}` : ''}`;
      case 'write_file': return `Записываю файл${a.path ? `: ${a.path}` : ''}`;
      case 'edit_file': return `Редактирую файл${a.path ? `: ${a.path}` : ''}`;
      case 'search_in_files': return `Ищу по проекту${a.query ? `: ${a.query}` : ''}`;
      case 'run_command': return describeCommand(a.command);
      case 'ask_questions': return 'Задаю вопрос';
      default: return 'Выполняю действие';
    }
  }

  // --------------------------------------------------
  // TOOL-CALL RECOVERY FROM PLAIN TEXT
  // --------------------------------------------------
  // Not every OpenAI-compatible server fills `tool_calls`. Qwen-style models
  // answer with an XML-ish block (or wrap it in <tools>), some servers answer
  // with a fenced ```json block. If we ignore those, the call is printed into
  // the chat as text and nothing happens.
  const TOOL_NAME_RE = /^[a-z][a-z0-9_]{1,40}$/i;

  // Turn whatever the model gave as `arguments` into an object.
  function coerceToolArgs(raw) {
    if (raw == null) return {};
    if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed) return {};
      const direct = safeJsonParse(trimmed);
      if (direct && typeof direct === 'object' && !Array.isArray(direct)) return direct;
      // Some servers double-encode: "{\"path\":\"a\"}" as a JSON string.
      if (typeof direct === 'string') {
        const twice = safeJsonParse(direct);
        if (twice && typeof twice === 'object' && !Array.isArray(twice)) return twice;
      }
      // Single quotes / trailing commas: try a forgiving pass.
      try {
        const relaxed = trimmed
          .replace(/,\s*([}\]])/g, '$1')
          .replace(/'([^'\\]*)'/g, '"$1"');
        const parsed = JSON.parse(relaxed);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return null;
  }

  // Read a `name` + `arguments` pair out of a parsed object, or out of the raw
  // text of a block when it is not valid JSON.
  function toolCallFromObject(obj) {
    if (!obj || typeof obj !== 'object') return null;
    const fn = obj.function && typeof obj.function === 'object' ? obj.function : obj;
    const name = String(fn.name || fn.tool || fn.tool_name || obj.name || '').trim();
    if (!name || !TOOL_NAME_RE.test(name)) return null;

    // Reject echoes of the tool *definitions* (the model repeating the schema
    // back at us): those carry `parameters` + `description`, never `arguments`.
    const hasArgs = fn.arguments !== undefined || fn.args !== undefined
      || obj.arguments !== undefined || obj.args !== undefined || fn.input !== undefined;
    const looksLikeDefinition = !hasArgs && (
      fn.parameters !== undefined || fn.description !== undefined
      || obj.type === 'function' || obj.type === 'tool'
    );
    if (looksLikeDefinition) return null;

    const rawArgs = hasArgs
      ? (fn.arguments ?? fn.args ?? fn.input ?? obj.arguments ?? obj.args)
      : (fn.parameters ?? {});
    const args = coerceToolArgs(rawArgs);
    if (!args) return null;
    // A definition's parameters schema is never a valid call payload.
    if (!hasArgs && (args.type === 'object' || args.properties !== undefined)) return null;
    return { name, arguments: args };
  }

  function toolCallFromText(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    const direct = safeJsonParse(raw.trim());
    if (direct) return toolCallFromObject(direct);
    // key=value style: name=read_file path="src/app.js"
    const nameMatch = raw.match(/\bname\s*[:=]\s*["']?([A-Za-z_][\w]*)["']?/);
    if (nameMatch) {
      const args = {};
      const re = /(\w+)\s*[:=]\s*("([^"]*)"|'([^']*)'|(-?\d+(?:\.\d+)?)|(true|false))/g;
      let m;
      while ((m = re.exec(raw))) {
        const key = m[1];
        if (key === 'name') continue;
        args[key] = m[3] ?? m[4] ?? (m[5] !== undefined ? Number(m[5]) : m[6] === 'true');
      }
      if (Object.keys(args).length) return { name: nameMatch[1], arguments: args };
    }
    return null;
  }

  // Remove a matched span (plus a trailing blank line) from the visible text.
  function cutSpan(text, start, end) {
    const before = text.slice(0, start);
    let after = text.slice(end);
    after = after.replace(/^[ \t]*(\r?\n)?/, '');
    return (before.replace(/[ \t]+$/, '') + (before && after ? '\n\n' : '') + after).replace(/\n{3,}/g, '\n\n');
  }

  // Scan the assistant text for one executable tool call. Returns
  // { call, text } where text no longer contains the markup, or null.
  function recoverToolCallFromText(text, allowedNames) {
    if (typeof text !== 'string' || !text.trim()) return null;
    const allowed = allowedNames instanceof Set ? allowedNames : new Set(allowedNames || []);
    const isAllowed = (name) => !allowed.size || allowed.has(name);

    // Candidates are collected with their span so the markup can be removed
    // from the chat text afterwards.
    const candidates = [];
    // 1) <tool_call>...</tool_call>, 2) <tools>...</tools> (Qwen sometimes wraps
    //    the call there instead of emitting a proper tag).
    for (const tag of ['tool_call', 'tools', 'function_call']) {
      const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'gi');
      let m;
      while ((m = re.exec(text))) {
        candidates.push({ start: m.index, end: m.index + m[0].length, body: m[1] });
      }
    }
    // 3) fenced JSON blocks (```json ... ``` or ``` ... ```) that mention a name.
    const fenceRe = /```(?:json|tool_call|tool)?\s*\n?([\s\S]*?)```/gi;
    let fm;
    while ((fm = fenceRe.exec(text))) {
      if (!/\bname\b/i.test(fm[1]) && !/"arguments"\s*:/i.test(fm[1])) continue;
      candidates.push({ start: fm.index, end: fm.index + fm[0].length, body: fm[1] });
    }

    candidates.sort((a, b) => a.start - b.start);
    for (const cand of candidates) {
      let call = null;
      // The body may contain the call itself, a list of calls, or plain text.
      const parsed = safeJsonParse(cand.body.trim().replace(/^[^\[{]*/, '').replace(/[^\]}]*$/, ''));
      if (parsed) {
        const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.tool_calls) ? parsed.tool_calls : [parsed]);
        for (const item of list) {
          const c = toolCallFromObject(item);
          if (c) { call = c; break; }
        }
      }
      if (!call) call = toolCallFromText(cand.body);
      // Definitions echo ({"type":"function","function":{...}}) must not run: a
      // schema has "parameters", not "arguments".
      if (call && !isAllowed(call.name)) call = null;
      if (!call) continue;
      return { call, text: cutSpan(text, cand.start, cand.end) };
    }
    return null;
  }

  function describeCommand(cmd) {
    const c = String(cmd || '').trim();
    const lc = c.toLowerCase();
    if (!c) return 'Выполняю команду';
    if (/^(npm|pnpm|yarn)\s+(install|i)\b/.test(lc)) return 'Устанавливаю зависимости';
    if (/^(npm|pnpm|yarn)\s+run\s+build\b/.test(lc)) return 'Собираю проект';
    if (/^(npm|pnpm|yarn)\s+run\s+dev\b|^(npm|pnpm|yarn)\s+start\b/.test(lc)) return 'Запускаю проект';
    if (/^(npm|pnpm|yarn)\s+run\s+test\b|^pytest\b|^npm\s+test\b/.test(lc)) return 'Запускаю тесты';
    if (/^(npm|pnpm|yarn)\s+run\s+lint\b|^eslint\b/.test(lc)) return 'Проверяю код';
    if (/^git\s+status\b/.test(lc)) return 'Проверяю изменения в git';
    if (/^git\s+diff\b/.test(lc)) return 'Смотрю отличия в коде';
    if (/^git\s+add\b/.test(lc)) return 'Подготавливаю файлы к сохранению';
    if (/^git\s+commit\b/.test(lc)) return 'Сохраняю изменения в git';
    if (/^git\s+push\b/.test(lc)) return 'Отправляю изменения';
    if (/^git\s+pull\b/.test(lc)) return 'Подтягиваю изменения';
    if (/^ls\b|^dir\b|^find\b|^tree\b/.test(lc)) return 'Смотрю файлы проекта';
    if (/^cat\b|^type\b|^Get-Content\b/i.test(c)) return 'Смотрю содержимое файла';
    if (/^mkdir\b/.test(lc)) return 'Создаю папку';
    if (/^rm\b|^del\b|^Remove-Item\b/i.test(c)) return 'Удаляю файл или папку';
    if (/^node\s+--check\b/.test(lc)) return 'Проверяю синтаксис';
    if (/^python\b.*\b-m\s+py_compile\b/.test(lc)) return 'Проверяю синтаксис';
    return 'Выполняю команду в проекте';
  }

  function toolActionLabel(name, args) {
    const a = args || {};
    switch (name) {
      case 'list_dir': return `Смотрю папку${a.path ? ` «${a.path}»` : ''}`;
      case 'read_file': return `Читаю файл${a.path ? ` «${a.path}»` : ''}`;
      case 'write_file': return `Записываю файл${a.path ? ` «${a.path}»` : ''}`;
      case 'edit_file': return `Редактирую файл${a.path ? ` «${a.path}»` : ''}`;
      case 'search_in_files': return `Ищу по проекту${a.query ? `: «${a.query}»` : ''}`;
      case 'run_command': return describeCommand(a.command);
      case 'ask_questions': return 'Задал вопросы';
      default: return 'Выполняю действие';
    }
  }

  function toolDetailText(name, args, result) {
    const a = args || {};
    let out = '';
    if (name === 'run_command') {
      if (a.command) out += `Команда:\n${a.command}\n\n`;
      if (result && typeof result === 'object') {
        if (result.stdout) out += `Вывод:\n${result.stdout}\n\n`;
        if (result.stderr) out += `Ошибки:\n${result.stderr}\n\n`;
        if (typeof result.exitCode === 'number') out += `Код выхода: ${result.exitCode}\n`;
        if (result.error) out += `Ошибка: ${result.error}\n`;
      } else if (result != null) {
        out += String(result);
      }
      return out.trim();
    }
    if (a.path) out += `Путь: ${a.path}\n`;
    if (name === 'search_in_files' && a.query) out += `Запрос: ${a.query}\n`;
    if (name === 'edit_file') {
      if (a.oldText) out += `\nБыло:\n${String(a.oldText).slice(0, 1200)}\n`;
      if (a.newText) out += `\nСтало:\n${String(a.newText).slice(0, 1200)}\n`;
    }
    if (name === 'write_file' && typeof a.content === 'string') {
      out += `\nСодержимое:\n${a.content.slice(0, 2000)}${a.content.length > 2000 ? '\n...[обрезано]' : ''}\n`;
    }
    if (result != null) {
      if (name === 'list_dir' && result && typeof result === 'object') {
        const entries = Array.isArray(result.entries) ? result.entries : [];
        out += `\nНайдено элементов: ${entries.length}`;
        if (entries.length) out += `\n${entries.slice(0, 200).map(e => `- ${e.path || e.name || e}`).join('\n')}${entries.length > 200 ? '\n...[обрезано]' : ''}`;
      } else if (name === 'read_file' && result && typeof result === 'object') {
        if (typeof result.bytes === 'number') out += `\nРазмер: ${result.bytes} байт\n`;
        const content = typeof result.content === 'string' ? result.content : '';
        if (content) out += `\nСодержимое:\n${content.slice(0, 4000)}${content.length > 4000 ? '\n...[обрезано]' : ''}`;
      } else if (name === 'search_in_files' && result && typeof result === 'object') {
        const matches = Array.isArray(result.matches) ? result.matches : (Array.isArray(result.results) ? result.results : []);
        if (matches.length) {
          out += `\nСовпадения (${matches.length}):\n${matches.slice(0, 100).map(m => {
            if (typeof m === 'string') return `- ${m}`;
            const p = m.path || m.file || '';
            const line = m.line ? `:${m.line}` : '';
            const text = m.text ? ` — ${String(m.text).trim().slice(0, 180)}` : '';
            return `- ${p}${line}${text}`;
          }).join('\n')}${matches.length > 100 ? '\n...[обрезано]' : ''}`;
        } else {
          out += `\nСовпадений не найдено.`;
        }
      } else if ((name === 'write_file' || name === 'edit_file') && result && typeof result === 'object') {
        if (result.ok) out += `\nГотово.`;
        if (result.path) out += `\nФайл: ${result.path}`;
        if (typeof result.bytes === 'number') out += `\nРазмер: ${result.bytes} байт`;
        if (result.error) out += `\nОшибка: ${result.error}`;
      } else {
        const r = typeof result === 'string' ? result : JSON.stringify(result, null, 2);
        out += `\nРезультат:\n${r.slice(0, 4000)}${r.length > 4000 ? '\n...[обрезано]' : ''}`;
      }
    }
    return out.trim();
  }

  function buildToolSystemPrefix(chat) {
    const project = chatProject(chat);
    if (!project || !project.path) return '';
    return `\n\n[Project]\n${project.name || 'Project'}\n${project.path}\nBuild mode: use tools for files/search/commands. Prefer small edits. If unclear, use ask_questions. After changes, explain briefly.`;
  }

  async function runAgentToolLoop({ chat, assistantMsg, payloadBase, onStatus }) {
    const projectPath = getActiveProjectPath(chat);
    const provider = getProviderById(state.settings.provider || detectProviderFromSettings(state.settings));
    const isAnthropic = provider.type === 'anthropic';

    // Build initial messages (OpenAI-compatible format)
    const baseMessages = buildMessagesForAPI(chat);

    // Inject project tool context into system prompt (first system message)
    const prefix = buildToolSystemPrefix(chat);
    if (prefix) {
      if (baseMessages.length && baseMessages[0].role === 'system' && typeof baseMessages[0].content === 'string') {
        baseMessages[0] = { ...baseMessages[0], content: baseMessages[0].content + prefix };
      } else {
        baseMessages.unshift({ role: 'system', content: prefix.trim() });
      }
    }

    const tools = buildProjectTools();
    let messages = baseMessages;
    let finalText = '';
    let toolLog = '';
    let totalToolCalls = 0;
    const maxSteps = 8;

    for (let step = 0; step < maxSteps; step++) {
      if (state.abortRequested) throw new Error('aborted');

      onStatus(step === 0 ? 'Думаю...' : 'Продолжаю...');

      let response;
      if (isAnthropic) {
        // Minimal Anthropic tool loop support
        const sys = messages.find(m => m.role === 'system')?.content || '';
        const mapped = messages.filter(m => m.role !== 'system').map(m => {
          if (m.role === 'tool') {
            return { role: 'user', content: [{ type: 'tool_result', tool_use_id: m.tool_call_id, content: String(m.content || '') }] };
          }
          if (m.role === 'assistant' && Array.isArray(m.tool_calls)) {
            const blocks = [];
            if (m.content) blocks.push({ type: 'text', text: String(m.content) });
            for (const tc of m.tool_calls) {
              blocks.push({ type: 'tool_use', id: tc.id, name: tc.function?.name, input: safeJsonParse(tc.function?.arguments) || {} });
            }
            return { role: 'assistant', content: blocks };
          }
          // user/assistant normal
          if (Array.isArray(m.content)) {
            // convert OpenAI image/text parts to Anthropic-ish where possible
            return {
              role: m.role,
              content: m.content.map(p => {
                if (p?.type === 'text') return { type: 'text', text: p.text || '' };
                if (p?.type === 'image_url' && typeof p.image_url?.url === 'string') {
                  const url = p.image_url.url;
                  const mdata = url.match(/^data:(.*?);base64,(.*)$/);
                  if (mdata) return { type: 'image', source: { type: 'base64', media_type: mdata[1] || 'image/png', data: mdata[2] } };
                }
                return { type: 'text', text: '[unsupported content]' };
              })
            };
          }
          return { role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') };
        });

        // Anthropic requires alternating roles: merge consecutive tool_result
        // blocks (and any adjacent user turns) into a single user message.
        const nonSystem = [];
        for (const m of mapped) {
          const prev = nonSystem[nonSystem.length - 1];
          if (prev && prev.role === m.role) {
            const prevBlocks = Array.isArray(prev.content) ? prev.content : [{ type: 'text', text: String(prev.content || '') }];
            const nextBlocks = Array.isArray(m.content) ? m.content : [{ type: 'text', text: String(m.content || '') }];
            prev.content = [...prevBlocks, ...nextBlocks];
          } else {
            nonSystem.push({ role: m.role, content: m.content });
          }
        }

        const anthTools = tools.map(t => ({
          name: t.function.name,
          description: t.function.description,
          input_schema: t.function.parameters || { type: 'object', properties: {} }
        }));

        const body = {
          model: payloadBase.body.model,
          max_tokens: 4096,
          system: sys,
          messages: nonSystem,
          tools: anthTools,
          temperature: payloadBase.body.temperature
        };
        response = await window.femboy.chat.requestOnce({ ...payloadBase, body });
        const data = response?.data || {};
        const agentUsage = usageFromResponse(data);
        if (agentUsage) recordUsage(chat, agentUsage, assistantMsg);
        const contentBlocks = Array.isArray(data.content) ? data.content : [];
        const textParts = contentBlocks.filter(b => b && b.type === 'text').map(b => b.text || '').join('');
        const thinkingParts = contentBlocks
          .filter(b => b && (b.type === 'thinking' || b.type === 'redacted_thinking'))
          .map(b => b.thinking || b.text || '')
          .filter(Boolean)
          .join('\n');
        const toolUses = contentBlocks.filter(b => b && b.type === 'tool_use');
        if (thinkingParts) {
          assistantMsg.reasoning = (assistantMsg.reasoning ? assistantMsg.reasoning + '\n' : '') + thinkingParts;
        }
        if (textParts) {
          const sep = finalText ? '\n\n' : '';
          finalText = finalText + sep + textParts;
          pushTimelineText(assistantMsg, sep + textParts);
          assistantMsg.content = finalText;
          onStatus(toolUses.length ? 'Использую инструменты...' : 'Отвечаю...');
          scheduleAssistantRender(assistantMsg);
        } else if (thinkingParts) {
          scheduleAssistantRender(assistantMsg);
        }
        if (!toolUses.length) {
          syncContentFromTimeline(assistantMsg);
          if (!assistantMsg.content && Array.isArray(assistantMsg.toolEvents) && assistantMsg.toolEvents.length) assistantMsg.content = 'Готово.';
          if (!assistantMsg.content) assistantMsg.content = '(пустой ответ)';
          return assistantMsg.content;
        }
        // append assistant tool_use message
        const assistantToolCalls = toolUses.map(tu => ({
          id: tu.id,
          type: 'function',
          function: { name: tu.name, arguments: JSON.stringify(tu.input || {}) }
        }));
        messages = [...messages, { role: 'assistant', content: textParts || '', tool_calls: assistantToolCalls }];
        // execute tools
        for (const tu of toolUses) {
          if (state.abortRequested) throw new Error('aborted');
          totalToolCalls++;
          const name = tu.name;
          const args = tu.input || {};
          onStatus(toolStatusLabel(name, args));

          if (name === 'ask_questions') {
            let qResult;
            try {
              qResult = await handleAskQuestionsTool(args, assistantMsg, onStatus);
            } catch (e) {
              qResult = { error: String(e?.message || e) };
            }
            scheduleAssistantRender(assistantMsg);
            messages.push({ role: 'tool', tool_call_id: tu.id, name, content: JSON.stringify(qResult) });
            continue;
          }

          if (!Array.isArray(assistantMsg.toolEvents)) assistantMsg.toolEvents = [];
          const ev = { id: uid(), name, args, status: 'running', result: null, label: toolActionLabel(name, args) };
          assistantMsg.toolEvents.push(ev);
          pushTimelineTool(assistantMsg, ev.id);
          assistantMsg.content = finalText;
          scheduleAssistantRender(assistantMsg);
          let result;
          const _toolStarted = Date.now();
          try {
            result = await executeProjectTool(name, args, chat);
            ev.status = 'done';
            ev.result = result;
          } catch (e) {
            ev.status = 'error';
            ev.result = { error: String(e?.message || e) };
            result = ev.result;
          }
          ev.durationMs = Date.now() - _toolStarted;
          scheduleAssistantRender(assistantMsg);
          messages.push({ role: 'tool', tool_call_id: tu.id, name, content: JSON.stringify(result) });
        }
        continue;
      }

      // OpenAI-compatible
      const body = {
        ...payloadBase.body,
        messages,
        tools,
        tool_choice: 'auto',
        stream: false
      };
      delete body.stream; // requestOnce sets stream false, but be explicit
      // Stream the answer instead of waiting for one blob: the user sees the
      // reply appear token by token, exactly like the reasoning block. Tool
      // calls still come from the non-streamed message at the end; the text we
      // assembled from deltas is used as a fallback when the server sends none.
      let streamedText = '';
      let sawStream = false;
      const streamUnsub = typeof window.femboy.chat.onChunk === 'function'
        ? window.femboy.chat.onChunk((chunk) => {
            if (!chunk || chunk.done) return;
            if (chunk.requestId && payloadBase.requestId && chunk.requestId !== payloadBase.requestId) return;
            if (state.abortRequested) return;
            if (typeof chunk.reasoning === 'string' && chunk.reasoning) {
              sawStream = true;
              assistantMsg.reasoning = (assistantMsg.reasoning ? assistantMsg.reasoning + '\n' : '') + chunk.reasoning;
              scheduleAssistantRender(assistantMsg);
            }
            const delta = typeof chunk.delta === 'string' ? chunk.delta : '';
            if (!delta) return;
            sawStream = true;
            streamedText += delta;
            assistantMsg.content = (finalText ? finalText + '\n\n' : '') + streamedText;
            assistantMsg.pending = false;
            scheduleAssistantRender(assistantMsg);
          })
        : null;
      let streamedGracefully = false;
      try {
        body.stream = true;
        response = await window.femboy.chat.request({ ...payloadBase, body });
        streamedGracefully = sawStream;
      } catch (streamErr) {
        // A server may reject streaming while accepting a plain request: retry
        // once without it rather than failing the whole turn.
        try {
          body.stream = false;
          response = await window.femboy.chat.requestOnce({ ...payloadBase, body });
        } catch {
          throw streamErr;
        }
      } finally {
        if (typeof streamUnsub === 'function') streamUnsub();
      }
      const data = response?.data || {};
      const agentUsage = usageFromResponse(data);
      if (agentUsage) recordUsage(chat, agentUsage, assistantMsg);
      const choice = data?.choices?.[0] || {};
      const msg = choice?.message || {};
      let toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
      const rawText = typeof msg.content === 'string' ? msg.content : (Array.isArray(msg.content) ? msg.content.map(p => p?.text || '').join('') : '');
      // If the server streamed the text but the final message is empty (or the
      // request did not return one), fall back to what was already shown so the
      // answer is not duplicated or lost.
      const text = rawText || (streamedGracefully ? streamedText : '');
      const reasoning = typeof msg.reasoning_content === 'string' ? msg.reasoning_content
        : (typeof msg.reasoning === 'string' ? msg.reasoning
        : (typeof msg.thinking === 'string' ? msg.thinking : ''));
      if (reasoning) {
        assistantMsg.reasoning = (assistantMsg.reasoning ? assistantMsg.reasoning + '\n' : '') + reasoning;
      }

      // Some OpenAI-compatible servers (notably Qwen-based ones) put the call in
      // the text instead of `tool_calls`. Recover it, and strip the markup so
      // the user does not see raw XML/JSON in the chat.
      let textForChat = text;
      if (!toolCalls.length && text) {
        const allowed = new Set(tools.map(t => t.function?.name).filter(Boolean));
        const recovered = recoverToolCallFromText(text, allowed);
        if (recovered) {
          const callId = `call_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
          toolCalls = [{
            id: callId,
            type: 'function',
            function: { name: recovered.call.name, arguments: JSON.stringify(recovered.call.arguments) }
          }];
          textForChat = recovered.text;
        }
      }

      if (textForChat) {
        // When the same text already arrived as deltas keep the timeline entry
        // consistent: remember how much of the final block was streamed so only
        // the remainder is appended (no duplication, no lost tail).
        const alreadyShown = streamedGracefully && streamedText && textForChat.startsWith(streamedText.trim());
        const remainder = alreadyShown ? textForChat.slice(streamedText.trim().length) : '';
        const sep = finalText ? '\n\n' : '';
        if (!alreadyShown) {
          finalText = finalText + sep + textForChat;
          pushTimelineText(assistantMsg, sep + textForChat);
        } else {
          finalText = finalText ? finalText + '\n\n' + streamedText.trim() : streamedText.trim();
          pushTimelineText(assistantMsg, (sep || '') + streamedText.trim());
          if (remainder.trim()) {
            finalText += remainder;
            pushTimelineText(assistantMsg, remainder);
          }
        }
        assistantMsg.content = finalText;
        scheduleAssistantRender(assistantMsg);
      } else if (reasoning) {
        scheduleAssistantRender(assistantMsg);
      }

      if (!toolCalls.length) {
        syncContentFromTimeline(assistantMsg);
        if (!assistantMsg.content && Array.isArray(assistantMsg.toolEvents) && assistantMsg.toolEvents.length) assistantMsg.content = 'Готово.';
        if (!assistantMsg.content) assistantMsg.content = '(пустой ответ)';
        return assistantMsg.content;
      }

      messages = [...messages, { role: 'assistant', content: textForChat || '', tool_calls: toolCalls }];

      for (const tc of toolCalls) {
        if (state.abortRequested) throw new Error('aborted');
        totalToolCalls++;
        const name = tc?.function?.name || tc?.name || '';
        const args = safeJsonParse(tc?.function?.arguments) || tc?.function?.arguments || {};
        onStatus(toolStatusLabel(name, args));

        if (name === 'ask_questions') {
          let qResult;
          try {
            qResult = await handleAskQuestionsTool(args, assistantMsg, onStatus);
          } catch (e) {
            qResult = { error: String(e?.message || e) };
          }
          scheduleAssistantRender(assistantMsg);
          messages.push({
            role: 'tool',
            tool_call_id: tc.id || `tool_${Date.now()}_${Math.random().toString(16).slice(2)}`,
            name,
            content: JSON.stringify(qResult)
          });
          continue;
        }

        if (!Array.isArray(assistantMsg.toolEvents)) assistantMsg.toolEvents = [];
        const ev = { id: uid(), name, args, status: 'running', result: null, label: toolActionLabel(name, args) };
        assistantMsg.toolEvents.push(ev);
        pushTimelineTool(assistantMsg, ev.id);
        assistantMsg.content = finalText;
        scheduleAssistantRender(assistantMsg);
        let result;
        const _toolStarted = Date.now();
        try {
          result = await executeProjectTool(name, args, chat);
          ev.status = 'done';
          ev.result = result;
        } catch (e) {
          ev.status = 'error';
          ev.result = { error: String(e?.message || e) };
          result = ev.result;
        }
        ev.durationMs = Date.now() - _toolStarted;
        scheduleAssistantRender(assistantMsg);
        messages.push({
          role: 'tool',
          tool_call_id: tc.id || `tool_${Date.now()}_${Math.random().toString(16).slice(2)}`,
          name,
          content: JSON.stringify(result)
        });
      }

      if (totalToolCalls > 30) {
        return finalText || 'Сделано много действий с файлами. Остановился, чтобы не зациклиться.';
      }
    }

    return finalText || 'Достигнут лимит шагов инструментов. Уточни задачу или попроси продолжить.';
  }

  function safeJsonParse(str) {
    if (typeof str !== 'string') return null;
    try { return JSON.parse(str); } catch { return null; }
  }

  function waitForQuestionAnswers(questionSetId) {
    return new Promise((resolve) => {
      if (!state.pendingQuestionResolvers) state.pendingQuestionResolvers = {};
      state.pendingQuestionResolvers[questionSetId] = resolve;
    });
  }

  function resolveQuestionAnswers(questionSetId, answers) {
    const fn = state.pendingQuestionResolvers && state.pendingQuestionResolvers[questionSetId];
    if (fn) {
      delete state.pendingQuestionResolvers[questionSetId];
      fn(answers);
    }
  }

  function cancelPendingQuestions(reason = 'cancelled') {
    const pending = state.pendingQuestionResolvers || {};
    for (const id of Object.keys(pending)) {
      try { pending[id]({ __cancelled: true, reason }); } catch {}
      delete pending[id];
    }
  }

  async function handleAskQuestionsTool(args, assistantMsg, onStatus) {
    const qid = uid();
    const qset = {
      id: qid,
      title: String(args?.title || 'Вопросы'),
      questions: Array.isArray(args?.questions) ? args.questions.map((q, i) => ({
        id: String(q?.id || ('q' + (i + 1))),
        question: String(q?.question || q?.text || 'Вопрос'),
        options: Array.isArray(q?.options) ? q.options.map((o, j) => ({
          id: String((o && o.id) || ('o' + (j + 1))),
          label: String((o && (o.label || o.text)) || o || '')
        })).filter(o => o.label) : [],
        recommended: q?.recommended != null ? String(q.recommended) : '',
        allowCustom: q?.allowCustom !== false
      })) : [],
      answered: false,
      answers: {}
    };
    if (!Array.isArray(assistantMsg.questions)) assistantMsg.questions = [];
    assistantMsg.questions.push(qset);
    pushTimelineQuestions(assistantMsg, qset.id);
    onStatus('Нужен ответ на вопрос');
    scheduleAssistantRender(assistantMsg);
    saveStore();
    const answers = await waitForQuestionAnswers(qid);
    if (answers && answers.__cancelled) {
      throw new Error('Ожидание ответа отменено');
    }
    qset.answered = true;
    qset.answers = (answers && answers.answers && typeof answers.answers === 'object') ? answers.answers : {};
    scheduleAssistantRender(assistantMsg);
    saveStore();
    return { ok: true, answers: qset.answers };
  }

  // Move the question popup to the next unanswered question of the same set.
  function advanceQuestionWizard(qsetId) {
    const chat = getActiveChat();
    if (!chat) return;
    for (const m of chat.messages) {
      if (!Array.isArray(m.questions)) continue;
      const set = m.questions.find(x => x.id === qsetId);
      if (!set) continue;
      const idx = set.questions.findIndex(item => {
        const qid = String(item.id || '');
        return !(state.questionDrafts?.[qsetId]?.[qid]);
      });
      if (idx === -1) return;
      set._step = idx;
      const block = dom.messageList.querySelector(`[data-question-block="${cssEscape(qsetId)}"]`);
      if (block) {
        const tmp = document.createElement('div');
        tmp.innerHTML = renderQuestionBlock(set);
        const nextEl = tmp.firstElementChild;
        if (nextEl) {
          nextEl.classList.add('question-step-enter');
          block.replaceWith(nextEl);
        }
        // No scrolling: the question stays exactly where it was asked.
      }
      return;
    }
  }

  let _assistantRenderTimer = null;
  let _assistantRenderMsg = null;
  function scheduleAssistantRender(msg) {
    _assistantRenderMsg = msg;
    if (_assistantRenderTimer) return;
    _assistantRenderTimer = setTimeout(() => {
      _assistantRenderTimer = null;
      const m = _assistantRenderMsg;
      _assistantRenderMsg = null;
      if (!m) return;
      const shouldStick = isNearBottom(dom.messages);
      updateMessageElement(m.id, m.content, { pending: !!m.pending, error: !!m.error, reasoning: m.reasoning || '' });
      if (shouldStick) scrollMessagesToBottom(false);
    }, 40);
  }

  async function sendCurrentMessage() {
    if (state.isGenerating) {
      // Hard stop: ask the backend to drop the connection, then let the
      // in-flight promise settle (its catch/finally cleans up the UI).
      state.abortRequested = true;
      cancelPendingQuestions('aborted');
      setStatus('Останавливаю...');
      try { await window.femboy?.chat?.abort?.(state.activeRequestId); } catch { /* best effort */ }
      const msg = state._streamingMsg;
      if (msg && !msg.content) {
        msg.pending = true;
      }
      syncGeneratingUI();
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
      // Say precisely what is missing. The generic "API ещё не подключён" used to
      // hide the real cause, e.g. a Custom provider whose URL was wiped.
      const problems = [];
      if (!hasBaseUrl) {
        problems.push(
          provider.id === 'custom'
            ? 'не задан **API Base URL** для Custom-провайдера (например `https://api.openai.com/v1`)'
            : `у провайдера **${provider.name || provider.id}** нет адреса API`
        );
      }
      if (needsKey && !hasApiKey) {
        problems.push(`не указан **API Key** для **${provider.name || provider.id}**`);
      }
      assistantMsg.pending = false;
      assistantMsg.content =
        "Запрос не отправлен: " + problems.join('; ') + ".\n\n" +
        "Открой **Настройки** → " + (provider.name || provider.id) +
        " и заполни недостающее поле. Модель: " + (state.settings.model || 'не выбрана') + ".";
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

    const requestId = `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    state.activeRequestId = requestId;

    const payload = {
      requestId,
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

    if (canUseProjectTools(chat)) {
      try {
        setStatus('Думаю...');
        const resultText = await runAgentToolLoop({
          chat,
          assistantMsg,
          payloadBase: payload,
          onStatus: (t) => { if (!state.abortRequested) setStatus(t); }
        });
        assistantMsg.pending = false;
        if (state.abortRequested) {
          if (!assistantMsg.content) assistantMsg.content = resultText || '_Генерация остановлена._';
          else assistantMsg.content += '\n\n_[Остановлено пользователем]_';
        } else {
          assistantMsg.content = resultText || assistantMsg.content || '_Пустой ответ от модели._';
        }
      } catch (err) {
        assistantMsg.pending = false;
        assistantMsg.error = true;
        const msg = (err && err.message) ? err.message : String(err);
        if (state.abortRequested || msg === 'aborted') {
          assistantMsg.error = false;
          if (!assistantMsg.content) assistantMsg.content = '_Генерация остановлена._';
        } else {
          assistantMsg.content = `**Ошибка**\n\n\`${msg}\`\n\nПроверь провайдера, ключ, модель и Base URL.`;
          notifyError('Ошибка: ' + msg.slice(0, 120));
          console.error('Agent loop failed:', err);
        }
      } finally {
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
        updateSessionPanel();
        if (stick) scrollMessagesToBottom(false);
        if (!state.abortRequested && !assistantMsg.error) notifyAnswerReady(assistantMsg);
      }
      return;
    }

    let receivedAny = false;
    let renderPending = false;
    let streamUsage = null;
    const _thinkStart = Date.now();
    let _firstContentAt = 0;

    // Full markdown re-render is O(n log n) per tick; adapt the cadence to the
    // answer size so long responses stay smooth instead of pegging the CPU.
    const flushStreamRender = () => {
      renderPending = false;
      if (state._streamingMsg !== assistantMsg) return;
      const shouldStick = isNearBottom(dom.messages);
      updateMessageElement(assistantMsg.id, assistantMsg.content, { pending: false, error: false, reasoning: assistantMsg.reasoning || '' });
      if (shouldStick) scrollMessagesToBottom(false);
    };

    const scheduleStreamRender = () => {
      if (renderPending) return;
      renderPending = true;
      const size = (assistantMsg.content || '').length;
      const gap = size < 4000 ? 45 : size < 12000 ? 90 : 160;
      setTimeout(flushStreamRender, gap);
    };

    const onChunk = (data) => {
      if (!state.isGenerating) return;
      if (state.abortRequested) return;
      if (state._streamingMsg !== assistantMsg) return;
      if (!data) return;
      if (state.activeRequestId && data.requestId && data.requestId !== state.activeRequestId) return;
      if (!state.activeRequestId && data.requestId) state.activeRequestId = data.requestId;
      if (data.done) return;

      if (data.usage) {
        recordUsage(chat, data.usage, assistantMsg);
        streamUsage = data.usage;
      }

      const delta = typeof data.delta === 'string' ? data.delta : '';
      const reasoning = typeof data.reasoning === 'string' ? data.reasoning : '';
      if (!delta && !reasoning) return;

      receivedAny = true;
      if (reasoning) {
        assistantMsg.reasoning = (assistantMsg.reasoning || '') + reasoning;
      }
      if (delta) {
        if (!_firstContentAt) _firstContentAt = Date.now();
        assistantMsg.content += delta;
      }
      assistantMsg.pending = false;
      chat.updatedAt = nowISO();
      scheduleStreamRender();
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

      // Thinking time = from request start to the first visible token.
      if (assistantMsg.reasoning) {
        const endThink = _firstContentAt || Date.now();
        assistantMsg.reasoningMs = Math.max(0, endThink - _thinkStart);
      }
      // Providers without a usage block still get an estimate so the panel works.
      if (!streamUsage && !state.abortRequested) {
        recordUsage(chat, {
          prompt: estimateTokens(JSON.stringify(payload.body.messages || [])),
          completion: estimateTokens(assistantMsg.content || ''),
          cached: 0
        }, assistantMsg);
      }
      if (!state.abortRequested) notifyAnswerReady(assistantMsg);

    } catch (err) {
      assistantMsg.pending = false;
      const msg = (err && err.message) ? err.message : String(err);
      if (state.abortRequested || /aborted/i.test(msg)) {
        // User pressed stop — not an error.
        assistantMsg.error = false;
        if (!assistantMsg.content) assistantMsg.content = '_Генерация остановлена._';
        else assistantMsg.content += '\n\n_[Остановлено пользователем]_';
      } else {
        assistantMsg.error = true;
        assistantMsg.content =
          `**Ошибка API**\n\n\`${msg}\`\n\n` +
          `Проверь провайдера, ключ, модель и Base URL.`;
        notifyError('Ошибка API: ' + msg.slice(0, 120));
        console.error('Chat request failed:', err);
      }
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
    'la la la la la',
    'never gonna give you up...',
    'думаю...',
    'собираю ответ...',
    'готовлю магию...',
    'ещё чуть-чуть...'
  ];
  const FUN_ASCII = [
    '[>      ]',
    '[=>     ]',
    '[==>    ]',
    '[===>   ]',
    '[====>  ]',
    '[=====> ]',
    '[======>]',
    '[ ======]',
    '[  =====]',
    '[   ====]',
    '[    ===]',
    '[     ==]',
    '[      =]',
    '[      <]',
    '[     <=]',
    '[    <==]',
    '[   <===]',
    '[  <====]',
    '[ <=====]',
    '[<======]'
  ];

  let _statusTimer = null;
  let _statusLast = '';

  function setStatusAnimated(text) {
    const el = dom.statusText;
    if (!el) return;
    const next = String(text || '');
    if (next === _statusLast) return;
    _statusLast = next;
    el.classList.remove('status-fade-in');
    el.classList.add('status-fade-out');
    clearTimeout(setStatusAnimated._t);
    setStatusAnimated._t = setTimeout(() => {
      el.textContent = next;
      el.classList.remove('status-fade-out');
      el.classList.add('status-fade-in');
    }, 120);
  }

  function startFunStatus() {
    stopFunStatus();
    let tick = 0;
    const render = () => {
      const phrase = FUN_STATUSES[Math.floor(tick / 12) % FUN_STATUSES.length];
      const frame = FUN_ASCII[tick % FUN_ASCII.length];
      tick++;
      if (dom.statusText) {
        _statusLast = frame + ' ' + phrase;
        dom.statusText.textContent = _statusLast;
        dom.statusText.classList.remove('status-fade-out');
        dom.statusText.classList.add('status-fade-in');
      }
      document.querySelectorAll('.typing-phrase').forEach(el => { el.textContent = phrase; });
      document.querySelectorAll('.typing-ascii').forEach(el => { el.textContent = frame; });
    };
    render();
    _statusTimer = setInterval(render, 160);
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
    dom.promptInput.disabled = false; // allow typing while generating (stop is on send button)
    if (generating) {
      startFunStatus();
    } else {
      stopFunStatus();
      if (dom.statusText) {
        _statusLast = '';
        dom.statusText.textContent = '';
        dom.statusText.classList.remove('status-fade-out');
      }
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
      showHintToast('Фоны не найдены');
      return;
    }
    setBackgroundByIndex(state.activeBgIndex + 1, false);
    showHintToast(`Фон ${state.activeBgIndex + 1} / ${state.backgrounds.length}`);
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

    // Do not preload all backgrounds at once (saves RAM on low-end PCs).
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

    // Same listbox UI as the model picker.
    if (dom.projectPickerList) {
      dom.projectPickerList.innerHTML = '';
      const makeItem = (id, name, sub) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'model-picker-item' + (id === current ? ' active' : '');
        btn.dataset.projectId = id;
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', id === current ? 'true' : 'false');
        const nameEl = document.createElement('span');
        nameEl.className = 'model-picker-item-name';
        nameEl.textContent = name;
        btn.appendChild(nameEl);
        if (sub) {
          const subEl = document.createElement('span');
          subEl.className = 'model-picker-item-sub';
          subEl.textContent = sub;
          btn.appendChild(subEl);
        }
        btn.addEventListener('click', () => {
          setActiveProject(id);
          closeProjectPickerMenu();
        });
        dom.projectPickerList.appendChild(btn);
      };
      makeItem('', 'Все чаты', '');
      for (const p of (state.projects || [])) makeItem(p.id, p.name || 'Проект', p.path || '');
    }
    if (dom.projectPickerLabel) {
      const active = (state.projects || []).find(p => p.id === (state.activeProjectId || ''));
      dom.projectPickerLabel.textContent = active ? (active.name || 'Проект') : 'Все чаты';
    }
  }

  function openProjectPickerMenu() {
    if (!dom.projectPickerMenu) return;
    renderProjectSelect();
    positionFixedMenu(dom.projectPickerMenu, dom.btnProjectPicker);
    dom.projectPickerMenu.classList.remove('hidden');
    dom.btnProjectPicker?.setAttribute('aria-expanded', 'true');
  }

  function closeProjectPickerMenu() {
    hideWithAnimation(dom.projectPickerMenu, 'is-closing', 120);
    dom.btnProjectPicker?.setAttribute('aria-expanded', 'false');
  }

  function toggleProjectPickerMenu() {
    if (!dom.projectPickerMenu) return;
    if (dom.projectPickerMenu.classList.contains('hidden')) openProjectPickerMenu();
    else closeProjectPickerMenu();
  }

  function folderNameFromPath(folderPath) {
    const clean = String(folderPath || '').replace(/[\\/]+$/, '');
    const parts = clean.split(/[\\/]/).filter(Boolean);
    return parts[parts.length - 1] || '';
  }

  async function pickProjectFolderDialog() {
    if (!window.femboy?.dialog?.pickFolder) {
      showHintToast('Выбор папки доступен в десктопном приложении');
      return '';
    }
    try {
      return String((await window.femboy.dialog.pickFolder()) || '');
    } catch (e) {
      console.warn('Folder pick failed:', e);
      return '';
    }
  }

  // New project: no dialog window with another dialog inside — the folder
  // chooser opens straight away and the project is created from its name.
  async function createProjectFromFolder() {
    const folder = await pickProjectFolderDialog();
    if (!folder) return null;
    const name = folderNameFromPath(folder) || 'Проект';
    const existing = (state.projects || []).find(p => (p.path || '') === folder);
    if (existing) {
      setActiveProject(existing.id);
      showHintToast(`Проект «${existing.name}» уже есть`);
      return existing;
    }
    const project = { id: uid(), name, path: folder, createdAt: nowISO(), updatedAt: nowISO() };
    state.projects.push(project);
    state.activeProjectId = project.id;
    saveStore();
    renderProjectSelect();
    renderChatList();
    showHintToast(`Проект «${name}» создан`, 2400);
    return project;
  }

  function renderProjectFolderRow(path) {
    if (dom.projectFolderName) dom.projectFolderName.textContent = folderNameFromPath(path) || 'Папка не выбрана';
    if (dom.projectFolderPath) dom.projectFolderPath.textContent = path || '';
    if (dom.projectPath) dom.projectPath.value = path || '';
  }

  function openProjectModal(projectId = null) {
    const p = projectId ? (state.projects || []).find(x => x.id === projectId) : null;
    if (!p) {
      // Creating: go straight to the folder picker, no intermediate popup.
      createProjectFromFolder();
      return;
    }
    dom.projectModal.dataset.editingId = p.id;
    dom.projectModalTitle.textContent = 'Настройки проекта';
    renderProjectFolderRow(p.path || '');
    if (dom.projectPathHint) {
      dom.projectPathHint.textContent = 'Название проекта — имя папки. Чаты проекта сохраняются при смене папки.';
    }
    dom.btnDeleteProject.style.display = '';
    dom.projectModal.classList.add('open');
    trapFocus(dom.projectModal.querySelector('.modal'));
    setTimeout(() => dom.btnPickProjectFolder?.focus(), 40);
  }

  function closeProjectModal() {
    closeModalWithAnimation(dom.projectModal);
    releaseFocusTrap();
    dom.projectModal.dataset.editingId = '';
  }

  function saveProjectFromModal() {
    const editingId = dom.projectModal.dataset.editingId || '';
    const path = dom.projectPath.value.trim();
    const name = folderNameFromPath(path) || 'Проект';

    if (editingId) {
      const p = (state.projects || []).find(x => x.id === editingId);
      if (p) {
        p.name = name;
        p.path = path;
        p.updatedAt = nowISO();
      }
    } else {
      if (!path) {
        showHintToast('Сначала выбери папку проекта');
        return;
      }
      const p = {
        id: uid(),
        name,
        path,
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
    showHintToast('Проект сохранён');
  }

  async function deleteProjectById(projectId) {
    const idx = (state.projects || []).findIndex(p => p.id === projectId);
    if (idx === -1) return;
    const name = state.projects[idx].name || 'Проект';
    const ok = await openConfirm({
      title: 'Удалить проект?',
      text: `Проект «${name}» будет удалён. Чаты останутся, но отвяжутся от проекта.`,
      okLabel: 'Удалить',
      danger: true
    });
    if (!ok.ok) return;
    state.projects.splice(idx, 1);
    for (const c of state.chats) {
      if (c.projectId === projectId) c.projectId = '';
    }
    if (state.activeProjectId === projectId) state.activeProjectId = '';
    saveStore();
    renderProjectSelect();
    renderChatList();
    closeProjectModal();
    showHintToast('Проект удалён');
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
    trapFocus(dom.searchPopup.querySelector('.search-popup'));
    setTimeout(() => dom.searchPopupInput.focus(), 30);
  }

  function closeSearchPopup() {
    releaseFocusTrap();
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
  // CARET TRAIL (smooth single trail)
  // --------------------------------------------------
  function initCaretTrail() {
    const shell = document.getElementById('composerInputShell');
    const textarea = dom.promptInput;
    const canvas = document.getElementById('caretTrailCanvas');
    if (!shell || !textarea || !canvas) return;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      canvas.style.display = 'none';
      return;
    }

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const mirror = document.createElement('div');
    mirror.style.position = 'absolute';
    mirror.style.left = '-9999px';
    mirror.style.top = '0';
    mirror.style.visibility = 'hidden';
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.wordWrap = 'break-word';
    mirror.style.overflowWrap = 'break-word';
    mirror.style.pointerEvents = 'none';
    document.body.appendChild(mirror);

    // 4 corners: 0=TL,1=TR,2=BR,3=BL
    const target = [{x:0,y:0},{x:2,y:0},{x:2,y:18},{x:0,y:18}];
    const corners = target.map(p => ({x:p.x,y:p.y}));
    const taus = [0.06,0.06,0.06,0.06];

    let visible = false;
    let rafId = null;
    let lastTs = 0;
    let scheduled = false;
    let mirrorDirty = true;
    let lastLineHeight = 20;
    let lastMoveAt = 0;
    let lastTargetKey = '';
    let settled = true;

    function syncMirrorStyles() {
      const cs = getComputedStyle(textarea);
      const props = [
        'fontFamily','fontSize','fontWeight','fontStyle','fontStretch','fontVariant','fontKerning',
        'fontFeatureSettings','fontVariationSettings',
        'letterSpacing','textTransform','wordSpacing','textIndent','tabSize',
        'paddingTop','paddingRight','paddingBottom','paddingLeft',
        'borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth',
        'borderTopStyle','borderRightStyle','borderBottomStyle','borderLeftStyle',
        'lineHeight','boxSizing','whiteSpace','wordBreak','overflowWrap','wordWrap',
        'textAlign','direction'
      ];
      for (const p of props) mirror.style[p] = cs[p];
      mirror.style.overflow = 'hidden';
      mirror.style.overflowWrap = cs.overflowWrap || cs.wordWrap || 'break-word';
      // Use fractional layout width minus actual scrollbar width to avoid 1px rounding mismatches
      // (a 1px mismatch makes long wrapped lines reflow and the caret jumps by whole lines).
      const r = textarea.getBoundingClientRect();
      const bL = parseFloat(cs.borderLeftWidth) || 0;
      const bR = parseFloat(cs.borderRightWidth) || 0;
      const sbw = Math.max(0, r.width - bL - bR - textarea.clientWidth);
      const w = Math.max(0, r.width - sbw);
      mirror.style.width = w + 'px';
      lastLineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.7 || 20;
      mirrorDirty = false;
    }

    function measureCaretRect() {
      if (mirrorDirty) syncMirrorStyles();
      // Scrollbar can appear/disappear as text grows (overflow auto <-> hidden), which changes wrapping width.
      const cs2 = getComputedStyle(textarea);
      const r2 = textarea.getBoundingClientRect();
      const bL2 = parseFloat(cs2.borderLeftWidth) || 0;
      const bR2 = parseFloat(cs2.borderRightWidth) || 0;
      const sbw2 = Math.max(0, r2.width - bL2 - bR2 - textarea.clientWidth);
      const targetW = Math.max(0, r2.width - sbw2) + 'px';
      if (mirror.style.width !== targetW) {
        mirror.style.width = targetW;
      }
      // Keep wrapping/font metrics in sync (some browsers report them differently; also caret height must track font)
      if (mirror.style.whiteSpace !== cs2.whiteSpace) mirror.style.whiteSpace = cs2.whiteSpace;
      if (mirror.style.overflowWrap !== (cs2.overflowWrap || cs2.wordWrap)) mirror.style.overflowWrap = cs2.overflowWrap || cs2.wordWrap || 'break-word';
      if (mirror.style.wordBreak !== cs2.wordBreak) mirror.style.wordBreak = cs2.wordBreak;
      lastLineHeight = parseFloat(cs2.lineHeight) || parseFloat(cs2.fontSize) * 1.7 || lastLineHeight;
      const value = textarea.value || '';
      const pos = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : value.length;
      const before = value.slice(0, pos);

      mirror.textContent = '';
      const textNode = document.createTextNode(before);
      mirror.appendChild(textNode);
      // Marker: WORD JOINER (U+2060) is zero-width and does NOT create a line-break opportunity.
      // (The previous ZWSP U+200B created break opportunities and the extra "after" text changed wrapping,
      // which made the caret offset jump on long/wrapped input.)
      const marker = document.createElement('span');
      marker.textContent = '\u2060';
      marker.style.display = 'inline-block';
      marker.style.width = '0';
      marker.style.padding = '0';
      marker.style.border = '0';
      marker.style.lineHeight = 'inherit';
      mirror.appendChild(marker);

      const mirrorRect = mirror.getBoundingClientRect();
      const markerRect = marker.getBoundingClientRect();
      const taRect = textarea.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();

      // Use marker top/left; for wrapped lines this matches the caret origin.
      const x = (markerRect.left - mirrorRect.left) - textarea.scrollLeft + (taRect.left - shellRect.left);
      const y = (markerRect.top - mirrorRect.top) - textarea.scrollTop + (taRect.top - shellRect.top);
      const h = Math.max(14, lastLineHeight);
      const w = 2;
      const maxX = shell.clientWidth - w - 1;
      const maxY = shell.clientHeight - 2;
      return {
        x: Math.max(0, Math.min(maxX, x)),
        y: Math.max(0, Math.min(maxY, y)),
        w,
        h
      };
    }

    function setTargetRect(r) {
      target[0].x = r.x;       target[0].y = r.y;
      target[1].x = r.x + r.w; target[1].y = r.y;
      target[2].x = r.x + r.w; target[2].y = r.y + r.h;
      target[3].x = r.x;       target[3].y = r.y + r.h;
    }

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
      mirrorDirty = true;
    }

    function ensureRunning() {
      if (rafId == null) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    function drawCaretHead() {
      // Crisp caret at target position (single line)
      const x = target[0].x;
      const y = target[0].y;
      const w = target[1].x - target[0].x;
      const h = target[3].y - target[0].y;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(x, y, w, h);
    }

    function updateTargetFromCaret(forceSnap = false) {
      scheduled = false;
      if (!visible) return;

      const r = measureCaretRect();
      const key = `${r.x.toFixed(2)}|${r.y.toFixed(2)}|${r.h.toFixed(2)}`;
      if (key === lastTargetKey && !forceSnap) return;

      const prev = target.map(p => ({x:p.x, y:p.y}));
      setTargetRect(r);

      const dx = r.x - prev[0].x;
      const dy = r.y - prev[0].y;
      const dist = Math.sqrt(dx*dx + dy*dy);

      const now = performance.now();
      const sinceLastMove = now - lastMoveAt;
      lastMoveAt = now;
      lastTargetKey = key;

      // Show trail for real movement; snap for tiny jitter / first placement.
      const bigJump = dist >= 10;
      const movedEnough = dist >= 1.2;
      const shouldTrail = !forceSnap && movedEnough && (bigJump || sinceLastMove >= 20);

      if (!shouldTrail) {
        for (let i = 0; i < 4; i++) { corners[i].x = target[i].x; corners[i].y = target[i].y; }
        settled = true;
        draw();
        return;
      }

      // Fast, smooth trail: front edge catches up quickly, tail lags slightly.
      const jump = Math.min(1, dist / 260);
      const tauMin = 0.012 + jump * 0.010;   // front edge very fast
      const tauMax = 0.055 + jump * 0.070;   // tail short and smooth (not slow)

      const dirX = dx / (dist || 1);
      const dirY = dy / (dist || 1);
      const cxPrev = (prev[0].x + prev[2].x) / 2;
      const cyPrev = (prev[0].y + prev[2].y) / 2;
      const scores = [];
      for (let i = 0; i < 4; i++) {
        const ox = prev[i].x - cxPrev;
        const oy = prev[i].y - cyPrev;
        scores.push(ox * dirX + oy * dirY); // higher = leading
      }
      let sMin = Infinity, sMax = -Infinity;
      for (const s of scores) { if (s < sMin) sMin = s; if (s > sMax) sMax = s; }
      const span = Math.max(0.0001, sMax - sMin);
      for (let i = 0; i < 4; i++) {
        const lead = (scores[i] - sMin) / span; // 1 = leading, 0 = trailing
        const trail = 1 - lead;
        taus[i] = tauMin + (tauMax - tauMin) * trail;
      }

      settled = false;
      ensureRunning();
    }

    function schedule(forceSnap = false) {
      if (!visible || scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => updateTargetFromCaret(forceSnap));
    }

    function draw() {
      const w = shell.clientWidth;
      const h = shell.clientHeight;
      ctx.clearRect(0, 0, w, h);

      if (!visible) return;

      if (!settled) {
        // One trail quad (single shape) with a soft faded look.
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(corners[0].x, corners[0].y);
        ctx.lineTo(corners[1].x, corners[1].y);
        ctx.lineTo(corners[2].x, corners[2].y);
        ctx.lineTo(corners[3].x, corners[3].y);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,255,255,0.30)';
        ctx.fill();
        ctx.restore();
      }

      // Always draw the crisp caret head on top (one line).
      drawCaretHead();
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      let maxDist = 0;
      for (let i = 0; i < 4; i++) {
        const c = corners[i];
        const t = target[i];
        const dx = t.x - c.x;
        const dy = t.y - c.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist > maxDist) maxDist = dist;
        if (dist > 0.12) {
          const k = 1 - Math.exp(-dt / Math.max(0.012, taus[i]));
          c.x += dx * k;
          c.y += dy * k;
        } else {
          c.x = t.x;
          c.y = t.y;
        }
      }

      draw();

      if (maxDist > 0.15) {
        rafId = requestAnimationFrame(tick);
      } else {
        for (let i = 0; i < 4; i++) { corners[i].x = target[i].x; corners[i].y = target[i].y; }
        settled = true;
        draw();
        rafId = null;
        lastTs = 0;
      }
    }

    function show() {
      visible = true;
      shell.classList.add('focused');
      resizeCanvas();
      syncMirrorStyles();
      updateTargetFromCaret(true);
      for (let i = 0; i < 4; i++) { corners[i].x = target[i].x; corners[i].y = target[i].y; }
      settled = true;
      draw();
    }

    function hide() {
      visible = false;
      scheduled = false;
      shell.classList.remove('focused');
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; lastTs = 0; }
      settled = true;
      ctx.clearRect(0, 0, shell.clientWidth, shell.clientHeight);
    }

    textarea.addEventListener('focus', show);
    textarea.addEventListener('blur', hide);
    textarea.addEventListener('input', () => schedule(false));
    textarea.addEventListener('click', () => schedule(false));
    textarea.addEventListener('keyup', (e) => {
      const keys = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'];
      if (keys.includes(e.key)) schedule(false);
    });
    textarea.addEventListener('scroll', () => schedule(false), { passive: true });
    document.addEventListener('selectionchange', () => {
      if (document.activeElement === textarea) schedule(false);
    });
    window.addEventListener('resize', () => { mirrorDirty = true; resizeCanvas(); if (visible) schedule(true); }, { passive: true });

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => {
        mirrorDirty = true;
        resizeCanvas();
        if (visible) schedule(true);
      });
      ro.observe(textarea);
      ro.observe(shell);
    }

    resizeCanvas();
    shell.classList.add('caret-ready');

    if (document.activeElement === textarea) show();

    window.__femboyCaretTrail = { stop() { hide(); } };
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

  // --------------------------------------------------
  // SIDEBAR RESIZE
  // --------------------------------------------------
  function applySidebarWidth(width) {
    const w = Math.min(420, Math.max(200, Math.round(width)));
    state.sidebarWidth = w;
    document.documentElement.style.setProperty('--sidebar-w', w + 'px');
  }

  function initSidebarResize() {
    const handle = dom.sidebarResizer;
    if (!handle) return;
    if (state.sidebarWidth) applySidebarWidth(state.sidebarWidth);

    let startX = 0;
    let startW = 0;
    let dragging = false;

    const onMove = (e) => {
      if (!dragging) return;
      const next = startW + (e.clientX - startX);
      applySidebarWidth(next);
    };
    const stop = () => {
      if (!dragging) return;
      dragging = false;
      document.body.classList.remove('resizing-sidebar');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      saveStore();
    };
    handle.addEventListener('pointerdown', (e) => {
      if (dom.sidebar.classList.contains('collapsed')) return;
      // The handle lives above the canvas/menus; stop the press from reaching
      // the global handlers so a drag is never mistaken for a click.
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      startX = e.clientX;
      startW = dom.sidebar.getBoundingClientRect().width;
      document.body.classList.add('resizing-sidebar');
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', stop);
      try { handle.setPointerCapture?.(e.pointerId); } catch {}
    });
    // Keyboard: arrows nudge the width (a11y).
    handle.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const cur = dom.sidebar.getBoundingClientRect().width;
      applySidebarWidth(cur + (e.key === 'ArrowRight' ? 16 : -16));
      saveStore();
    });
  }

  function setMode(mode, { announce = true } = {}) {
    const prev = state.mode;
    state.mode = mode === 'plan' ? 'plan' : 'build';
    dom.modeBuild.classList.toggle('active', state.mode === 'build');
    dom.modePlan.classList.toggle('active', state.mode === 'plan');
    dom.modeBuild.setAttribute('aria-pressed', state.mode === 'build' ? 'true' : 'false');
    dom.modePlan.setAttribute('aria-pressed', state.mode === 'plan' ? 'true' : 'false');

    const chat = getActiveChat();
    if (chat) {
      const project = getActiveProject();
      dom.chatSubtitle.textContent = project ? project.name : 'Готов к работе';
    }

    // No toast on mode change: it is visible in the switch itself and the
    // notification slot is reserved for "the model finished". Only the audible
    // hint is kept for people who rely on it.
    if (announce && prev !== state.mode) {
      // intentionally silent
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

  // Keeps Tab focus inside an open modal and restores focus on close.
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  let _focusTrapEl = null;
  let _focusTrapPrev = null;
  function trapFocus(container) {
    releaseFocusTrap();
    if (!container) return;
    _focusTrapEl = container;
    _focusTrapPrev = document.activeElement;
    container.addEventListener('keydown', _focusTrapKeydown);
    const first = container.querySelector(FOCUSABLE);
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 20);
  }
  function _focusTrapKeydown(e) {
    if (e.key !== 'Tab' || !_focusTrapEl) return;
    const items = Array.from(_focusTrapEl.querySelectorAll(FOCUSABLE)).filter(el => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function releaseFocusTrap() {
    if (_focusTrapEl) _focusTrapEl.removeEventListener('keydown', _focusTrapKeydown);
    const prev = _focusTrapPrev;
    _focusTrapEl = null;
    _focusTrapPrev = null;
    if (prev && typeof prev.focus === 'function') {
      try { prev.focus({ preventScroll: true }); } catch {}
    }
  }

  function handleComposerKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      // Enter always does something sensible: send, or stop while streaming.
      sendCurrentMessage();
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
  // WINTER: snow + new year fireworks
  // --------------------------------------------------
  // Only active in the New Year window, and only if the user hasn't disabled it.
  // Perf notes: capped DPR (1.5), capped particle count, single rAF loop, the
  // loop is suspended while the window is hidden or a modal covers the app, and
  // nothing is allocated per frame (no objects created in the hot path).
  function winterMode(now = new Date()) {
    const m = now.getMonth();       // 0 = January, 11 = December
    const d = now.getDate();
    // Second half of December through mid-January: snow. Jan 1st adds fireworks.
    if (m === 11 && d >= 10) return 'snow';
    if (m === 0 && d <= 14) return 'newyear';
    return '';
  }

  // Snow is a small 2D simulation, not a particle spray:
  //  * flakes fall and, when they reach the ground, add to the depth map so the
  //    bottom of the window slowly fills up with a real snowdrift;
  //  * the drift is rendered as a smooth curve, so it looks like snow and not
  //    like a bar chart;
  //  * dragging the mouse through it shovels snow aside (depth is pushed left
  //    and right of the cursor) and flings flakes into the air;
  //  * the layer can be turned off in settings at any time.
  let _snow = null;

  const SNOW_MAX_CLUMPS = 520;

  // Snowfall without a drift: flakes fall through the whole window, the pile on
  // the composer is gone. The left button still throws snow around, which is
  // the part people actually play with.
  function initSnow() {
    const canvas = dom.snowCanvas;
    if (!canvas) return null;

    if (_snow && typeof _snow.destroy === 'function') {
      try { _snow.destroy(); } catch {}
      _snow = null;
    }

    const enabled = state.snowEnabled !== false;
    const mode = winterMode();
    if (!enabled || !mode) {
      document.body.classList.remove('snow-on');
      return null;
    }
    document.body.classList.add('snow-on');

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;

    const reduceMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    let w = window.innerWidth;
    let h = window.innerHeight;

    const flakes = [];
    const clumps = [];        // snow thrown by the shovel
    let raf = 0;
    let running = false;
    let lastTime = 0;
    let targetCount = 0;
    let gust = 0;
    let gustTarget = 0;

    // The snow layer covers the whole frame, so it must not compete with the
    // content: flakes are culled in regions where something opaque is drawn
    // (sidebar, modals, composer). That keeps the snowfall where it is visible
    // and stops it from eating the page's paint budget.
    let occluders = [];
    const OCCLUDER_SELECTOR = '.sidebar:not(.collapsed), .modal-overlay.open, .search-popup-overlay.open, .session-panel:not(.hidden), .composer, .titlebar, .toast-stack';
    function refreshOccluders() {
      try {
        occluders = Array.from(document.querySelectorAll(OCCLUDER_SELECTOR))
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0)
          .map((r) => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }));
      } catch { occluders = []; }
    }
    function isOccluded(x, y) {
      for (let i = 0; i < occluders.length; i++) {
        const o = occluders[i];
        if (x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1) return true;
      }
      return false;
    }

    const computeTarget = () => {
      const base = Math.round((w * h) / 16000);
      return Math.min(reduceMotion ? 60 : 150, Math.max(40, base));
    };

    function makeFlake(y) {
      return {
        x: Math.random() * w,
        y: typeof y === 'number' ? y : Math.random() * h,
        r: 0.7 + Math.random() * 1.9,
        vy: 18 + Math.random() * 34,
        vx: 0,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.3 + Math.random() * 0.8,
        alpha: 0.35 + Math.random() * 0.55,
        detail: Math.random() < 0.3,
        spin: Math.random() * Math.PI,
        spinSpeed: (Math.random() - 0.5) * 2.4,
        kicked: 0,
        kvx: 0,
        kvy: 0,
        z: 0.5 + Math.random() * 0.5
      };
    }

    function resize() {
      const app = document.getElementById('app');
      const rect = app ? app.getBoundingClientRect() : null;
      const rw = rect ? rect.width : 0;
      const rh = rect ? rect.height : 0;
      w = Math.max(1, Math.round(rw > 50 ? rw : window.innerWidth));
      h = Math.max(1, Math.round(rh > 50 ? rh : window.innerHeight));
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      targetCount = computeTarget();
      while (flakes.length < targetCount) flakes.push(makeFlake());
      if (flakes.length > targetCount) flakes.length = targetCount;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (f.x > w) f.x = Math.random() * w;
        if (f.y > h) f.y = Math.random() * h;
      }
    }

    // --- shovelling --------------------------------------------------------
    const pointer = { x: -999, y: -999, active: false, overUi: false };
    let lastX = -999;
    let held = false;

    function throwSnow(x, y, power) {
      const dir = x - lastX;
      const dirX = Math.abs(dir) > 1 ? Math.sign(dir) : (Math.random() < 0.5 ? -1 : 1);
      const n = Math.min(30, 5 + Math.round(power * 12));
      for (let i = 0; i < n; i++) {
        if (clumps.length >= SNOW_MAX_CLUMPS) break;
        clumps.push({
          x: x + (Math.random() - 0.5) * 22,
          y: y + (Math.random() - 0.5) * 10,
          vx: dirX * (70 + Math.random() * 260 * power) + (Math.random() - 0.5) * 130,
          vy: -(110 + Math.random() * 300 * power),
          r: 0.8 + Math.random() * 2.3,
          mass: 0.6 + Math.random() * 1.6,
          life: 1,
          decay: 0.32 + Math.random() * 0.35
        });
      }
      // Nearby flakes get tossed too, so the click visibly disturbs the snow.
      let kicked = 0;
      for (let i = 0; i < flakes.length && kicked < 14; i++) {
        const f = flakes[i];
        if (Math.abs(f.x - x) > 110 || Math.abs(f.y - y) > 110) continue;
        f.kicked = 0.4 + Math.random() * 0.8;
        f.kvx = dirX * (100 + Math.random() * 220) + (Math.random() - 0.5) * 90;
        f.kvy = -(140 + Math.random() * 260);
        kicked++;
      }
    }

    // The snow is scenery, so a click anywhere in the window may throw it —
    // except on controls, where the click belongs to the app.
    function isUiTarget(t) {
      return !!(t && t.closest && t.closest(
        'button, input, textarea, select, a, label, .modal, .sidebar, .toast-stack, .session-panel, .ctx-menu, .model-picker-menu, .search-popup'
      ));
    }

    function onPointerDown(e) {
      if (e.button !== 0) return;
      if (isUiTarget(e.target)) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      held = true;
      lastX = -999;
      throwSnow(pointer.x, pointer.y, 0.55);
    }
    function onPointerMove(e) {
      lastX = pointer.x;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.overUi = isUiTarget(e.target);
      if (e.buttons === 1 && !pointer.overUi) throwSnow(pointer.x, pointer.y, 0.22);
    }
    function onPointerUp() { pointer.active = false; held = false; }
    function onPointerLeave() { pointer.active = false; held = false; pointer.x = pointer.y = -999; }
    function onContextMenu(e) {
      if (isUiTarget(e.target)) return;
      throwSnow(e.clientX, e.clientY, 0.9);
      e.preventDefault();
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('resize', resize);
    const ro = window.ResizeObserver ? new ResizeObserver(() => { resize(); refreshOccluders(); }) : null;
    if (ro) ro.observe(canvas.parentElement || document.body);
    const occlTimer = setInterval(refreshOccluders, 900);

    // --- fireworks (Jan 1st) ----------------------------------------------
    const rockets = [];
    const sparks = [];
    function launchFirework() {
      if (rockets.length > 3) return;
      rockets.push({
        x: w * (0.2 + Math.random() * 0.6),
        y: h + 10,
        vy: -(h * (0.55 + Math.random() * 0.25)),
        vx: (Math.random() - 0.5) * 60,
        targetY: h * (0.15 + Math.random() * 0.3),
        hue: Math.floor(Math.random() * 360)
      });
    }
    function boom(x, y, hue) {
      for (let i = 0; i < 42; i++) {
        const a = (Math.PI * 2 * i) / 42 + Math.random() * 0.2;
        const sp = 40 + Math.random() * 110;
        sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, hue: hue + Math.random() * 40 - 20 });
      }
    }

    function drawFlake(f) {
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = '#ffffff';
      if (f.detail && f.r > 1.5) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.spin);
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = (Math.PI / 3) * k;
          const dx = Math.cos(a) * f.r * 1.7;
          const dy = Math.sin(a) * f.r * 1.7;
          ctx.moveTo(-dx, -dy);
          ctx.lineTo(dx, dy);
        }
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        if (f.r > 1.7) {
          ctx.globalAlpha = f.alpha * 0.3;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function step(t) {
      if (!running) return;
      const dt = Math.min(0.04, (t - (lastTime || t)) / 1000);
      lastTime = t;
      ctx.clearRect(0, 0, w, h);

      // Holding the button down keeps throwing snow along the cursor.
      if (pointer.active && held && !pointer.overUi) throwSnow(pointer.x, pointer.y, 0.18);

      // Slow wind so the snowfall is not a straight curtain.
      if (Math.random() < 0.004) gustTarget = (Math.random() - 0.5) * 34;
      gust += (gustTarget - gust) * dt * 0.7;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (f.kicked > 0) {
          // Thrown flakes: gravity, then they go back to falling.
          f.kicked -= dt;
          f.kvx *= 0.99;
          f.kvy += 900 * dt;
          f.x += f.kvx * dt;
          f.y += f.kvy * dt;
        } else {
          f.sway += f.swaySpeed * dt;
          const sway = Math.sin(f.sway) * (6 + f.z * 10);
          f.vx = gust * (0.4 + f.z * 0.9) + sway;
          f.x += f.vx * dt;
          f.y += f.vy * (0.55 + f.z * 0.9) * dt;
          f.spin += f.spinSpeed * dt;
        }

        if (f.x < -6) f.x = w + 4;
        else if (f.x > w + 6) f.x = -4;

        // Nothing to land on any more: recycle from the top of the window.
        if (f.y > h + 8) {
          f.y = -8 - Math.random() * 30;
          f.x = Math.random() * w;
          f.kicked = 0;
          f.kvx = f.kvy = 0;
          // Re-enter from above a visible gap rather than behind the sidebar.
          for (let tries = 0; tries < 6 && isOccluded(f.x, 40); tries++) f.x = Math.random() * w;
        }

        // Only paint what the user can actually see.
        if (!isOccluded(f.x, f.y)) drawFlake(f);
      }

      // Snow thrown by the shovel: gravity, drag, then it simply melts away
      // below the window instead of piling up.
      for (let i = clumps.length - 1; i >= 0; i--) {
        const c = clumps[i];
        c.vy += 950 * dt * c.mass * 0.7;
        c.vx *= 1 - Math.min(0.9, 1.4 * dt);
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.life -= c.decay * dt;
        if (c.life <= 0 || c.y > h + 20) { clumps.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, Math.min(1, c.life)) * 0.92;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (mode === 'newyear' && !reduceMotion) {
        if (Math.random() < 0.004) launchFirework();
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.vy += 120 * dt;
          if (r.y <= r.targetY) { boom(r.x, r.y, r.hue); rockets.splice(i, 1); }
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const p = sparks[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 70 * dt;
          p.life -= dt * 0.9;
          if (p.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = `hsl(${p.hue}, 85%, 68%)`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        for (const r of rockets) ctx.fillRect(r.x - 2, r.y, 3, 7);
      }

      raf = requestAnimationFrame(step);
    }

    function start() {
      if (running) return;
      running = true;
      lastTime = 0;
      raf = requestAnimationFrame(step);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    const onVisibility = () => { if (document.hidden) stop(); else start(); };
    document.addEventListener('visibilitychange', onVisibility);

    function destroy() {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('resize', resize);
      if (ro) ro.disconnect();
      clearInterval(occlTimer);
      document.body.classList.remove('snow-on');
      ctx.clearRect(0, 0, w, h);
    }

    resize();
    refreshOccluders();
    start();
    _snow = { stop, start, resize, destroy };
    return _snow;
  }

  // Toggle from settings: tears the layer down or builds it back up.
  function setSnowEnabled(on) {
    state.snowEnabled = !!on;
    if (state.snowEnabled) initSnow();
    else if (_snow?.destroy) { _snow.destroy(); _snow = null; }
    saveStore();
  }

  // --------------------------------------------------
  // EVENT BINDING & INIT  // --------------------------------------------------
  // EVENT BINDING & INIT
  // --------------------------------------------------
  function bindEvents() {
    // Snow can be switched off for good (and switched back on) from settings.
    if (dom.settingSnow) {
      dom.settingSnow.addEventListener('change', () => setSnowEnabled(dom.settingSnow.checked));
    }

    // Window controls
    dom.btnMinimize.addEventListener('click', () => window.femboy?.window?.minimize());
    dom.btnMaximize.addEventListener('click', () => window.femboy?.window?.maximize());
    dom.btnClose.addEventListener('click', () => window.femboy?.window?.close());

    // Updates
    if (dom.btnUpdateLater) dom.btnUpdateLater.addEventListener('click', hideUpdateBanner);
    if (dom.btnUpdateInstall) dom.btnUpdateInstall.addEventListener('click', installUpdate);

    // Double-click titlebar to maximize/restore
    const titlebar = document.querySelector('.titlebar');
    if (titlebar) {
      titlebar.addEventListener('dblclick', (e) => {
        if (e.target.closest('.titlebar-controls, .mode-toggle, .mode-btn, button, a, input, select, textarea, .no-drag')) return;
        window.femboy?.window?.maximize();
      });
    }
    // Maximized state (rounded corners toggle)
    const applyMaximized = (max) => {
      document.body.classList.toggle('is-maximized', !!max);
      if (dom.btnMaximize) {
        dom.btnMaximize.title = max ? 'Восстановить' : 'Развернуть';
        dom.btnMaximize.setAttribute('aria-label', max ? 'Восстановить' : 'Развернуть');
      }
    };
    const syncMaximized = async () => {
      try {
        applyMaximized(await window.femboy?.window?.isMaximized?.());
      } catch {}
    };
    if (window.femboy?.window?.onMaximizedChange) {
      window.femboy.window.onMaximizedChange((v) => applyMaximized(v));
    }
    syncMaximized();

    // Sidebar
    dom.btnNewChat.addEventListener('click', () => {
      const active = getActiveChat();
      if (active && active.messages.length === 0 && (!active.title || active.title === 'Новый чат')) {
        // Already on an empty new chat
        closeSidebarOnMobile();
        dom.promptInput.focus();
        showHintToast('Уже открыт новый чат');
        return;
      }
      createChat({ activate: true });
      closeSidebarOnMobile();
      dom.promptInput.focus();
    });
    dom.btnToggleSidebar.addEventListener('click', toggleSidebar);
    // Logo in the rail: expand the sidebar when collapsed, otherwise new chat.
    if (dom.btnSidebarHome) {
      dom.btnSidebarHome.addEventListener('click', () => {
        if (dom.sidebar.classList.contains('collapsed')) {
          toggleSidebar();
          return;
        }
        dom.btnNewChat.click();
      });
    }

    // Settings
    dom.btnOpenSettings.addEventListener('click', openSettings);
    if (dom.welcomeOpenSettings) dom.welcomeOpenSettings.addEventListener('click', (e) => { e.preventDefault(); openSettings(); });
    if (dom.welcomeOpenSettingsLink) dom.welcomeOpenSettingsLink.addEventListener('click', (e) => { e.preventDefault(); openSettings(); });
    if (dom.btnCloseSettings) dom.btnCloseSettings.addEventListener('click', closeSettings);
    dom.btnCancelSettings.addEventListener('click', closeSettings);
    dom.btnSaveSettings.addEventListener('click', saveSettingsFromForm);
    dom.btnResetSettings.addEventListener('click', resetSettings);

    // Close modal on overlay click
    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) closeSettings();
    });

    // Question blocks (agent asks clarifying questions)
    dom.messageList.addEventListener('click', (e) => {
      const opt = e.target.closest('.question-option');
      if (opt) {
        if (opt.disabled) return;
        const qsetId = opt.getAttribute('data-question-set');
        const qid = opt.getAttribute('data-question-id');
        const label = opt.getAttribute('data-option-label') || opt.textContent.trim();
        if (!qsetId || !qid) return;
        if (!state.questionDrafts) state.questionDrafts = {};
        if (!state.questionDrafts[qsetId]) state.questionDrafts[qsetId] = {};
        state.questionDrafts[qsetId][qid] = label;
        const block = opt.closest('.question-block');
        if (block) {
          block.querySelectorAll(`.question-option[data-question-id="${cssEscape(qid)}"]`).forEach(b => {
            b.classList.remove('selected');
            b.setAttribute('aria-pressed', 'false');
          });
          opt.classList.add('selected');
          opt.setAttribute('aria-pressed', 'true');
          // Wizard behavior: picking an option immediately advances to the next
          // question (the last one needs an explicit submit).
          const set = (getActiveChat()?.messages || [])
            .flatMap(m => (Array.isArray(m.questions) ? m.questions : []))
            .find(x => x.id === qsetId);
          const total = Array.isArray(set?.questions) ? set.questions.length : 0;
          const idxNow = Number(block.dataset.questionIndex || 0);
          if (total > 1 && idxNow < total - 1) {
            setTimeout(() => advanceQuestionWizard(qsetId), 220);
          }
        }
        return;
      }

      const submit = e.target.closest('[data-question-submit]');
      if (submit) {
        const qsetId = submit.getAttribute('data-question-submit');
        if (!qsetId) return;
        const block = submit.closest('.question-block');
        const answers = { ...(state.questionDrafts?.[qsetId] || {}) };
        if (block) {
          block.querySelectorAll('.question-custom-input').forEach(inp => {
            const qid = inp.getAttribute('data-question-id');
            const val = String(inp.value || '').trim();
            if (qid && val) answers[qid] = val;
          });
          // Not on the last step yet: remember the answer and show the next one.
          const set = (getActiveChat()?.messages || [])
            .flatMap(m => (Array.isArray(m.questions) ? m.questions : []))
            .find(x => x.id === qsetId);
          const total = Array.isArray(set?.questions) ? set.questions.length : 0;
          const idxNow = Number(block.dataset.questionIndex || 0);
          if (total > 1 && idxNow < total - 1) {
            if (!state.questionDrafts[qsetId]) state.questionDrafts[qsetId] = {};
            Object.assign(state.questionDrafts[qsetId], answers);
            advanceQuestionWizard(qsetId);
            return;
          }
          // Auto-pick recommended if unanswered
          block.querySelectorAll('.question-item').forEach(item => {
            const anyBtn = item.querySelector('.question-option');
            const qid = anyBtn?.getAttribute('data-question-id');
            if (!qid || answers[qid]) return;
            const rec = item.querySelector('.question-option.recommended');
            if (rec) answers[qid] = rec.getAttribute('data-option-label') || rec.textContent.trim();
          });
        }
        resolveQuestionAnswers(qsetId, { answers });
        // UI will be updated by the agent loop after resolve; but also disable buttons now
        if (block) {
          block.querySelectorAll('.question-option, .question-submit, .question-custom-input').forEach(el => { el.disabled = true; });
        }
        return;
      }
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
        if (dom.confirmModal?.classList.contains('open')) {
          resolveConfirm('dismiss');
          return;
        }
        if (state.isGenerating) {
          sendCurrentMessage(); // acts as stop while generating
          return;
        }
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

    // Enter saves the settings form: previously it did nothing at all, so a
    // typed URL stayed only in the input until the cross threw it away.
    dom.settingsModal?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (!t || t.tagName === 'TEXTAREA') return;
      if (t.closest('.model-picker-menu, .model-picker-custom, .ctx-menu')) return;
      e.preventDefault();
      saveSettingsFromForm();
    });

    // Temp slider
    dom.settingTemp.addEventListener('input', syncTempLabel);
    if (dom.settingUiScale) {
      dom.settingUiScale.addEventListener('input', () => {
        syncUiScaleLabel();
        applyUiScale(dom.settingUiScale.value);
      });
    }

    // Provider select
    dom.settingProvider.addEventListener('change', () => {
      selectProvider(dom.settingProvider.value, { applyPreset: true });
    });

    // Model select -> input
    dom.settingModelSelect.addEventListener('change', () => {
      const val = dom.settingModelSelect.value;
      if (val) dom.settingModel.value = val;
      if (dom.settingsModelPickerLabel) dom.settingsModelPickerLabel.textContent = dom.settingModel.value.trim() || 'Выбрать модель';
      syncSettingsModelPicker();
    });

    // Load models
    dom.btnLoadModels.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      loadModelsFromProvider();
    });

    // Settings provider picker
    if (dom.btnSettingsProviderPicker) {
      dom.btnSettingsProviderPicker.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSettingsProviderMenu();
      });
    }

    // Settings model picker
    if (dom.btnSettingsModelPicker) {
      dom.btnSettingsModelPicker.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSettingsModelMenu();
      });
    }
    if (dom.settingsModelSearch) {
      dom.settingsModelSearch.addEventListener('input', () => syncSettingsModelPicker());
      dom.settingsModelSearch.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); closeSettingsModelMenu(); }
      });
    }
    if (dom.settingModel) {
      dom.settingModel.addEventListener('input', () => {
        if (dom.settingsModelPickerLabel) dom.settingsModelPickerLabel.textContent = dom.settingModel.value.trim() || 'Выбрать модель';
      });
    }

    // Auto-reload models when baseUrl/apiKey change (debounced)
    // Only auto-refresh the model list when the key looks complete and the
    // user has paused typing, instead of firing a request per keystroke.
    const maybeAutoLoadModels = () => {
      const providerId = dom.settingProvider.value || 'custom';
      if (providerId === 'custom') return;
      const local = providerId === 'ollama' || providerId === 'lmstudio';
      const key = dom.settingApiKey.value.trim();
      if (!local && key.length < 16) return;
      loadModelsFromProvider({ silent: true });
    };
    const debouncedAutoLoad = debounce(maybeAutoLoadModels, 1200);
    dom.settingBaseUrl.addEventListener('input', debouncedAutoLoad);
    dom.settingApiKey.addEventListener('input', debouncedAutoLoad);

    // Projects
    if (dom.projectSelect) dom.projectSelect.addEventListener('change', () => setActiveProject(dom.projectSelect.value));
    if (dom.btnAddProject) dom.btnAddProject.addEventListener('click', () => openProjectModal(null));
    if (dom.btnEditProject) dom.btnEditProject.addEventListener('click', () => {
      if (!state.activeProjectId) { showHintToast('Сначала выбери проект'); return; }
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
      const folder = await pickProjectFolderDialog();
      if (!folder) return;
      const editingId = dom.projectModal.dataset.editingId || '';
      const p = (state.projects || []).find(x => x.id === editingId);
      if (p) {
        p.path = folder;
        // Renaming follows the folder, but the chats stay attached to the project.
        p.name = folderNameFromPath(folder) || p.name;
        p.updatedAt = nowISO();
        saveStore();
        renderProjectSelect();
        renderChatList();
      }
      renderProjectFolderRow(folder);
      showHintToast('Папка проекта обновлена');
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

    // Confirm popup
    if (dom.btnConfirmOk) dom.btnConfirmOk.addEventListener('click', () => resolveConfirm(true));
    if (dom.btnConfirmCancel) dom.btnConfirmCancel.addEventListener('click', () => resolveConfirm(false));
    if (dom.confirmModal) {
      dom.confirmModal.addEventListener('click', (e) => {
        // Clicking the backdrop is a dismissal, not a "no" to the question.
        if (e.target === dom.confirmModal) resolveConfirm('dismiss');
      });
    }

    // Chat context menu
    if (dom.chatCtxMenu) {
      dom.chatCtxMenu.addEventListener('click', (e) => {
        const item = e.target.closest('[data-ctx]');
        if (!item) return;
        handleChatCtxAction(item.getAttribute('data-ctx'));
      });
    }
    document.addEventListener('mousedown', (e) => {
      if (!e.target.closest('#chatCtxMenu')) closeChatCtxMenu();
    });
    document.addEventListener('scroll', closeChatCtxMenu, true);
    window.addEventListener('blur', closeChatCtxMenu);

    // Project listbox
    if (dom.btnProjectPicker) {
      dom.btnProjectPicker.addEventListener('click', (e) => { e.stopPropagation(); toggleProjectPickerMenu(); });
    }
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.project-picker')) closeProjectPickerMenu();
    });

    // Session stats
    if (dom.btnSessionStats) dom.btnSessionStats.addEventListener('click', () => toggleSessionPanel());
    if (dom.btnSessionPanelClose) dom.btnSessionPanelClose.addEventListener('click', () => toggleSessionPanel(false));
    window.addEventListener('resize', () => {
      if (!dom.sessionPanel?.classList.contains('hidden')) positionSessionPanel();
    });
    document.addEventListener('click', (e) => {
      if (dom.sessionPanel?.classList.contains('hidden')) return;
      if (e.target.closest('#sessionPanel') || e.target.closest('#btnSessionStats')) return;
      toggleSessionPanel(false);
    });

    // Paste files/images from the clipboard
    dom.promptInput?.addEventListener('paste', handlePasteEvent);

    // Context window slider / auto
    if (dom.settingContextTokens) {
      dom.settingContextTokens.addEventListener('input', () => {
        const v = Number(dom.settingContextTokens.value);
        state.settings.contextTokens = v;
        if (dom.contextTokensLabel) dom.contextTokensLabel.textContent = `${formatNumber(v)} (вручную)`;
        updateSessionPanel();
      });
    }
    if (dom.btnContextAuto) {
      dom.btnContextAuto.addEventListener('click', () => {
        if (state.settings.contextTokens) {
          delete state.settings.contextTokens;
        } else {
          state.settings.contextTokens = chatContextWindow();
        }
        updateContextControls();
        updateSessionPanel();
      });
    }

    // Custom model id inside the picker
    if (dom.btnApplyCustomModel) {
      dom.btnApplyCustomModel.addEventListener('click', () => {
        const value = String(dom.settingModel.value || '').trim();
        if (!value) { dom.settingModel.focus(); return; }
        dom.settingModel.value = value;
        syncModelSelectToInput();
        syncSettingsModelPicker();
        closeSettingsModelMenu();
      });
    }
    if (dom.settingModel) {
      dom.settingModel.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        dom.btnApplyCustomModel?.click();
      });
    }

    // Composer
    dom.btnSend.addEventListener('click', sendCurrentMessage);
    if (dom.btnComposerModel) {
      dom.btnComposerModel.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleComposerModelMenu();
      });
    }
    document.addEventListener('click', (e) => {
      const menu = dom.composerModelMenu;
      const btn = dom.btnComposerModel;
      if (menu && !menu.classList.contains('hidden')) {
        if (!(menu.contains(e.target) || (btn && btn.contains(e.target)))) closeComposerModelMenu();
      }
      const smenu = dom.settingsModelMenu;
      const sbtn = dom.btnSettingsModelPicker;
      if (smenu && !smenu.classList.contains('hidden')) {
        if (!(smenu.contains(e.target) || (sbtn && sbtn.contains(e.target)))) closeSettingsModelMenu();
      }
      const pmenu = dom.settingsProviderMenu;
      const pbtn = dom.btnSettingsProviderPicker;
      if (pmenu && !pmenu.classList.contains('hidden')) {
        if (!(pmenu.contains(e.target) || (pbtn && pbtn.contains(e.target)))) closeSettingsProviderMenu();
      }
    });
    const repositionSettingsMenus = () => {
      if (dom.settingsModelMenu && !dom.settingsModelMenu.classList.contains('hidden')) positionFixedMenu(dom.settingsModelMenu, dom.btnSettingsModelPicker);
      if (dom.settingsProviderMenu && !dom.settingsProviderMenu.classList.contains('hidden')) positionFixedMenu(dom.settingsProviderMenu, dom.btnSettingsProviderPicker);
    };
    window.addEventListener('resize', repositionSettingsMenus);
    window.addEventListener('scroll', repositionSettingsMenus, { passive: true });
    dom.settingsModal?.addEventListener('scroll', repositionSettingsMenus, { passive: true });
    dom.settingsModal?.querySelector('.modal')?.addEventListener('scroll', repositionSettingsMenus, { passive: true });
    if (dom.btnAttach && dom.fileInput) {
      dom.btnAttach.addEventListener('click', () => dom.fileInput.click());
      dom.fileInput.addEventListener('change', onFilesSelected);
    }
    dom.promptInput.addEventListener('keydown', handleComposerKeydown);
    dom.promptInput.addEventListener('input', () => {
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

    // Global click delegation
    document.addEventListener('click', handleGlobalClick);

    // Prevent drag/drop from navigating away, but allow dropping files into composer
    document.addEventListener('dragover', (e) => { e.preventDefault(); });
    document.addEventListener('drop', (e) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length === 0) return;
      // Dropping onto a modal/overlay must not silently attach files.
      if (e.target.closest?.('.modal-overlay.open, .search-popup-overlay.open, .update-banner:not(.hidden)')) return;
      onFilesSelected({ target: { files } });
    });
  }

  let _didInit = false;
  let _updateInfo = null;

  function showUpdateBanner(info) {
    _updateInfo = info;
    if (!dom.updateBanner || !dom.updateBannerText) return;
    const v = info?.latestVersion ? `v${info.latestVersion}` : 'новая версия';
    const cur = info?.currentVersion ? ` (сейчас v${info.currentVersion})` : '';
    dom.updateBannerText.textContent = `Доступно обновление ${v}${cur}.`;
    dom.updateBanner.classList.remove('hidden');
  }

  function hideUpdateBanner() {
    dom.updateBanner?.classList.add('hidden');
  }

  async function checkForUpdatesOnLaunch() {
    try {
      if (!window.femboy?.updates?.check) return;
      const info = await window.femboy.updates.check();
      if (info && info.ok && info.updateAvailable) {
        showUpdateBanner(info);
      }
    } catch (e) {
      // silent
      console.warn('Update check failed:', e);
    }
  }

  async function installUpdate() {
    if (!window.femboy?.updates?.install) {
      showToast('Обновление доступно только в приложении');
      return;
    }
    if (dom.btnUpdateInstall) {
      dom.btnUpdateInstall.disabled = true;
      dom.btnUpdateInstall.textContent = 'Скачиваю...';
    }
    if (dom.btnUpdateLater) dom.btnUpdateLater.disabled = true;
    if (dom.updateBannerText) dom.updateBannerText.textContent = 'Скачиваю обновление...';

    let unsub = null;
    try {
      if (window.femboy.updates.onProgress) {
        unsub = window.femboy.updates.onProgress((p) => {
          if (!dom.updateBannerText) return;
          const pct = typeof p?.percent === 'number' ? ` (${p.percent}%)` : '';
          dom.updateBannerText.textContent = `Скачиваю обновление...${pct}`;
        });
      }
      const res = await window.femboy.updates.install();
      if (!res || !res.ok) {
        throw new Error(res?.error || 'Не удалось установить обновление');
      }
      if (dom.updateBannerText) dom.updateBannerText.textContent = 'Обновление скачано. Приложение перезапустится...';
    } catch (e) {
      console.error('Update install failed:', e);
      if (dom.updateBannerText) dom.updateBannerText.textContent = `Ошибка обновления: ${String(e?.message || e)}`;
      if (dom.btnUpdateInstall) {
        dom.btnUpdateInstall.disabled = false;
        dom.btnUpdateInstall.textContent = 'Обновить';
      }
      if (dom.btnUpdateLater) dom.btnUpdateLater.disabled = false;
    } finally {
      if (typeof unsub === 'function') unsub();
    }
  }

  // --------------------------------------------------
  // HOST OS
  // --------------------------------------------------
  // Electron reports the real version (including Windows 7/8, which the old
  // user-agent string lied about). Web/Android builds fall back to a guess.
  let _hostOs = null;
  async function applyHostOs() {
    let info = null;
    try { info = await window.femboy?.app?.getInfo?.(); } catch {}
    const osInfo = info?.os || null;
    let platform = osInfo?.platform || info?.platform || 'web';
    let name = osInfo?.name || '';
    let legacy = !!osInfo?.legacy;

    if (!osInfo && platform === 'web') {
      const ua = navigator.userAgent || '';
      if (/Windows NT 6\.1/.test(ua)) { name = 'Windows 7'; legacy = true; platform = 'win32'; }
      else if (/Windows NT 6\.2/.test(ua)) { name = 'Windows 8'; legacy = true; platform = 'win32'; }
      else if (/Windows NT 6\.3/.test(ua)) { name = 'Windows 8.1'; legacy = true; platform = 'win32'; }
      else if (/Windows NT 10/.test(ua)) { name = 'Windows 10/11'; platform = 'win32'; }
      else if (/Mac OS X/.test(ua)) { name = 'macOS'; platform = 'darwin'; }
      else if (/Android/.test(ua)) { name = 'Android'; platform = 'android'; }
      else if (/Linux/.test(ua)) { name = 'Linux'; platform = 'linux'; }
      else name = 'Web';
    }
    _hostOs = { platform, name: name || platform, legacy, release: osInfo?.release || '', arch: osInfo?.arch || '' };

    const root = document.documentElement;
    root.dataset.os = platform;
    root.dataset.osName = _hostOs.name;
    root.classList.toggle('is-legacy-os', legacy);
    document.body.classList.toggle('is-legacy-os', legacy);
    if (legacy) document.body.classList.add('no-transparency');

    const label = document.getElementById('osValue');
    if (label) {
      const arch = _hostOs.arch ? ` · ${_hostOs.arch}` : '';
      label.textContent = `${_hostOs.name}${arch}`;
      label.title = _hostOs.release ? `Версия ядра: ${_hostOs.release}` : '';
    }
    return _hostOs;
  }

  async function init() {
    if (_didInit) return;
    _didInit = true;
    loadStore();
    bindEvents();
    applySettingsToUI();
    setMode(state.mode || 'build', { announce: false });
    renderProjectSelect();
    renderAttachments();
    refreshModelsForCurrentProvider({ silent: true }).catch(() => {});

    if (state.sidebarCollapsed) {
      dom.sidebar.classList.add('collapsed');
    }
    syncSidebarToggleIcon();
    initSidebarResize();

    // Ensure there's at least one chat. The old code created it but never
    // wrote it back on the very first launch (no store existed yet), so after a
    // restart the chat was simply gone. Persist immediately.
    if (state.chats.length === 0) {
      createChat({ activate: true });
      saveStore();
    } else {
      // Validate activeChatId
      if (!state.activeChatId || !state.chats.find(c => c.id === state.activeChatId)) {
        state.activeChatId = state.chats[0].id;
      }
      renderChatList();
      renderActiveChat();
    }

    autoResizeTextarea();
    syncGeneratingUI();

    // Backgrounds are disabled in the current design; skip the (2 MB) preload
    // unless the layer is actually visible.
    if (dom.bgRoot && !dom.bgRoot.hidden) {
      loadBackgrounds().catch((e) => console.warn('Background load failed:', e));
    }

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

    // New year snow (no-op outside the winter window)
    // Host system: tell the DOM which OS this is so the CSS can adapt
    // (no acrylic on Win7/8, no rounded corners, no transparency tricks).
    try { await applyHostOs(); } catch (e) { console.warn('OS detect failed:', e); }

    try { initSnow(); } catch (e) { console.warn('Snow init failed:', e); }

    // Update check (non-blocking)
    checkForUpdatesOnLaunch();

    // Subtle: show version in console
    // Version comes from package.json via the preload bridge (no hardcoding).
    try {
      const info = await window.femboy?.app?.getInfo?.();
      const version = info?.version || '';
      const label = document.getElementById('appVersionLabel');
      if (label) label.textContent = version ? `v${version}` : 'v—';
      if (label && info?.isPortable) label.title = 'Portable-сборка';
      console.log('%cFemboy Code%c ' + (version ? 'v' + version : ''), 'font-weight:bold;color:#fff;background:#111;padding:4px 8px;border-radius:6px', 'color:#aaa');
    } catch { /* not on desktop */ }
  }

  let _splashHidden = false;
  function hideSplash() {
    if (_splashHidden) return;
    _splashHidden = true;
    const splash = document.getElementById('splash');
    if (!splash || splash.classList.contains('hidden')) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    // Short, fixed fade: enough to avoid a flash, nowhere near the old 3.4s.
    const removeDelay = reduceMotion ? 0 : 340;
    setTimeout(() => splash.classList.add('hidden'), 40);
    setTimeout(() => { try { splash.remove(); } catch {} }, 40 + removeDelay + 300);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { init(); hideSplash(); });
  } else {
    init();
    hideSplash();
  }

})();
