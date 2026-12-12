/**
 * FEMBOY CODE — renderer app logic
 * Black & white aesthetic AI coding assistant.
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // CONSTANTS & DEFAULTS
  // --------------------------------------------------
  const STORAGE_KEY = 'femboy_code_v1';

  const DEFAULT_SETTINGS = {
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    temperature: 0.7,
    systemPrompt:
`Ты — Femboy Code, стильный и полезный AI-ассистент для программирования и работы с кодом.
Отвечай понятно, по делу и дружелюбно. Когда уместно, давай примеры кода, объяснения и лучшие практики.
Если задача неоднозначная — задай уточняющие вопросы.
Форматируй ответы аккуратно, используй Markdown.`
  };

  const DEFAULT_WELCOME_BG = null; // will be set from assets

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
    bgLayerA: true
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
    modeToggle: $('modeToggle'),
    modeBuild: $('modeBuild'),
    modePlan: $('modePlan'),
    modelPillText: $('modelPillText'),
    btnTopSettings: $('btnTopSettings'),

    // messages
    messages: $('messages'),
    welcomeScreen: $('welcomeScreen'),
    messageList: $('messageList'),

    // composer
    promptInput: $('promptInput'),
    btnSend: $('btnSend'),
    sendIcon: $('sendIcon'),
    stopIcon: $('stopIcon'),
    btnClearChat: $('btnClearChat'),
    charCount: $('charCount'),
    statusText: $('statusText'),
    composerModeHint: $('composerModeHint'),
    composerModeText: $('composerModeText'),

    // settings modal
    settingsModal: $('settingsModal'),
    btnCloseSettings: $('btnCloseSettings'),
    btnCancelSettings: $('btnCancelSettings'),
    btnSaveSettings: $('btnSaveSettings'),
    btnResetSettings: $('btnResetSettings'),
    welcomeOpenSettings: $('welcomeOpenSettings'),
    settingBaseUrl: $('settingBaseUrl'),
    settingApiKey: $('settingApiKey'),
    settingModel: $('settingModel'),
    settingTemp: $('settingTemp'),
    settingSystem: $('settingSystem'),
    tempValue: $('tempValue'),
    btnToggleKey: $('btnToggleKey'),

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

  // --------------------------------------------------
  // PERSISTENCE
  // --------------------------------------------------
  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.settings && typeof parsed.settings === 'object') {
          state.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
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
        activeBgIndex: state.activeBgIndex
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('Failed to save store:', e);
    }
  }

  const saveStoreDebounced = debounce(saveStore, 250);

  // --------------------------------------------------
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
      const langLabel = block.lang ? escapeHtml(block.lang) : 'code';
      const codeHtml = escapeHtml(block.code);
      return (
        `<div class="code-block" data-lang="${escapeHtml(block.lang || '')}">` +
          `<div class="code-block-header">` +
            `<span class="code-lang">${langLabel}</span>` +
            `<button class="code-copy" type="button" data-copy-code="true">` +
              `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="vertical-align:-2px"><rect x="9" y="9" width="10" height="10" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M7 15H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1" stroke="currentColor" stroke-width="1.6"/></svg>` +
              `<span>Копировать</span>` +
            `</button>` +
          `</div>` +
          `<pre><code>${codeHtml}</code></pre>` +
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
      empty.textContent = 'Пока пусто. Создай новый чат и начни магию ✦';
      dom.chatList.appendChild(empty);
      dom.chatCount.textContent = '0';
      return;
    }

    const sorted = [...state.chats].sort((a, b) => {
      const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return tb - ta;
    });

    dom.chatCount.textContent = String(sorted.length);

    for (const chat of sorted) {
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

    if (!chat) {
      dom.chatTitle.textContent = 'Новый чат';
      dom.chatSubtitle.textContent = 'Спроси что угодно — код, идеи, помощь';
      dom.welcomeScreen.classList.remove('hidden');
      dom.messageList.classList.remove('visible');
      dom.messageList.innerHTML = '';
      return;
    }

    dom.chatTitle.textContent = chat.title || 'Новый чат';
    dom.chatSubtitle.textContent = state.mode === 'plan'
      ? 'Plan mode — думаю и планирую, без лишней спешки'
      : 'Build mode — помогу писать и менять код';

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

  function createMessageElement(msg) {
    const el = document.createElement('div');
    el.className = `message ${msg.role === 'user' ? 'user' : 'assistant'}${msg.error ? ' error' : ''}`;
    el.dataset.messageId = msg.id;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = msg.role === 'user' ? 'You' : 'FC';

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

    if (msg.pending && !msg.content) {
      bubble.innerHTML = `
        <div class="typing-indicator" aria-label="Печатает">
          <span></span><span></span><span></span>
        </div>
      `;
    } else if (msg.role === 'user') {
      // User messages: plain text with line breaks
      bubble.innerHTML = `<div class="markdown-body">${escapeHtml(msg.content || '').replace(/\n/g, '<br />')}</div>`;
    } else {
      bubble.innerHTML = `<div class="markdown-body">${renderMarkdown(msg.content || '')}</div>`;
    }

    body.appendChild(meta);
    body.appendChild(bubble);
    el.appendChild(avatar);
    el.appendChild(body);

    return el;
  }

  function updateMessageElement(messageId, content, { pending = false, error = false } = {}) {
    const el = dom.messageList.querySelector(`[data-message-id="${CSS.escape(messageId)}"]`);
    if (!el) return;

    if (error) el.classList.add('error');
    else el.classList.remove('error');

    const bubble = el.querySelector('.message-bubble');
    if (!bubble) return;

    if (pending && !content) {
      bubble.innerHTML = `
        <div class="typing-indicator" aria-label="Печатает">
          <span></span><span></span><span></span>
        </div>
      `;
      return;
    }

    bubble.innerHTML = `<div class="markdown-body">${renderMarkdown(content || '')}</div>`;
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
  // SETTINGS
  // --------------------------------------------------
  function openSettings() {
    dom.settingBaseUrl.value = state.settings.baseUrl || '';
    dom.settingApiKey.value = state.settings.apiKey || '';
    dom.settingModel.value = state.settings.model || '';
    dom.settingTemp.value = String(state.settings.temperature ?? 0.7);
    dom.settingSystem.value = state.settings.systemPrompt || '';
    dom.tempValue.textContent = Number(dom.settingTemp.value).toFixed(2).replace(/\.00$/, '.0').replace(/(\.\d)0$/, '$1');
    syncTempLabel();
    dom.settingsModal.classList.add('open');
  }

  function closeSettings() {
    dom.settingsModal.classList.remove('open');
  }

  function syncTempLabel() {
    const v = parseFloat(dom.settingTemp.value);
    dom.tempValue.textContent = Number.isFinite(v) ? v.toFixed(2).replace(/\.?0+$/, (m) => m.length > 2 ? m : '.0') : '0.7';
    // simpler: show one decimal when clean
    const n = Number(dom.settingTemp.value);
    dom.tempValue.textContent = (Math.round(n * 100) / 100).toString();
  }

  function saveSettingsFromForm() {
    const baseUrl = dom.settingBaseUrl.value.trim().replace(/\/+$/, '');
    const apiKey = dom.settingApiKey.value.trim();
    const model = dom.settingModel.value.trim() || DEFAULT_SETTINGS.model;
    const temperature = Math.min(2, Math.max(0, parseFloat(dom.settingTemp.value) || 0));
    const systemPrompt = dom.settingSystem.value.trim() || DEFAULT_SETTINGS.systemPrompt;

    state.settings = {
      ...state.settings,
      baseUrl: baseUrl || DEFAULT_SETTINGS.baseUrl,
      apiKey,
      model,
      temperature,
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
    openSettings(); // refresh form
    showToast('Настройки сброшены');
  }

  function applySettingsToUI() {
    dom.modelPillText.textContent = state.settings.model || DEFAULT_SETTINGS.model;
  }

  // --------------------------------------------------
  // MESSAGING / API
  // --------------------------------------------------
  function buildMessagesForAPI(chat) {
    const msgs = [];

    const systemPrompt = (state.settings.systemPrompt || '').trim();
    const modeNote = state.mode === 'plan'
      ? 'Режим: PLAN. Сначала анализируй задачу, задавай уточняющие вопросы, предлагай план и компромиссы. Не пиши большие блоки кода без запроса — сначала план.'
      : 'Режим: BUILD. Помогай реализовывать решения: пиши код, предлагай конкретные правки и рабочие примеры.';

    const finalSystem = [systemPrompt, modeNote].filter(Boolean).join('\n\n');
    if (finalSystem) {
      msgs.push({ role: 'system', content: finalSystem });
    }

    for (const m of chat.messages) {
      if (m.role !== 'user' && m.role !== 'assistant') continue;
      // Skip empty pending assistant placeholder
      if (m.role === 'assistant' && m.pending && !m.content) continue;
      msgs.push({ role: m.role, content: m.content || '' });
    }

    return msgs;
  }

  async function sendCurrentMessage() {
    if (state.isGenerating) {
      // Soft stop: finalize immediately for UX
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

    // Add user message
    const userMsg = {
      id: uid(),
      role: 'user',
      content: text,
      createdAt: nowISO()
    };
    chat.messages.push(userMsg);
    chat.updatedAt = nowISO();
    updateChatTitleFromFirstMessage(chat);

    // Clear input
    dom.promptInput.value = '';
    updateCharCount();
    autoResizeTextarea();

    // Add assistant placeholder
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

    // If no API key/base URL configured, show a friendly local message
    const hasApiKey = Boolean((state.settings.apiKey || '').trim());
    const baseUrl = (state.settings.baseUrl || '').trim();

    if (!baseUrl || !hasApiKey) {
      assistantMsg.pending = false;
      assistantMsg.content =
        "Я готова помогать, но API ещё не подключён. 💡\n\n" +
        "Открой **Настройки** (шестерёнка сверху или кнопка слева) и укажи:\n" +
        "1. **API Base URL** — например `https://api.openai.com/v1`\n" +
        "2. **API Key** — твой ключ\n" +
        "3. **Модель** — например `gpt-4o-mini`\n\n" +
        "После этого я смогу отвечать по-настоящему.\n\n" +
        "Если хочешь локально и бесплатно — можно использовать Ollama (`http://localhost:11434/v1`).";
      chat.updatedAt = nowISO();
      saveStore();
      renderActiveChat();
      scrollMessagesToBottom(true);
      return;
    }

    // Real API call
    state.isGenerating = true;
    state.abortRequested = false;
    state.activeRequestId = null;
    state._streamingMsg = assistantMsg;
    state._streamingChat = chat;
    syncGeneratingUI();

    const payload = {
      baseUrl: state.settings.baseUrl,
      apiKey: state.settings.apiKey,
      body: {
        model: state.settings.model || DEFAULT_SETTINGS.model,
        messages: buildMessagesForAPI(chat),
        temperature: Number.isFinite(Number(state.settings.temperature)) ? Number(state.settings.temperature) : 0.7,
        stream: true
      }
    };

    // We listen for chunks and match to the "current" assistant message.
    // The main process also sends requestId, but we only do one request at a time.
    let receivedAny = false;

    const onChunk = (data) => {
      if (!state.isGenerating) return;
      if (state.abortRequested) return;
      if (state._streamingMsg !== assistantMsg) return;
      if (!data) return;

      // If we know the requestId, filter; otherwise accept first
      if (state.activeRequestId && data.requestId && data.requestId !== state.activeRequestId) return;
      if (!state.activeRequestId && data.requestId) state.activeRequestId = data.requestId;

      if (data.done) return;

      const delta = typeof data.delta === 'string' ? data.delta : '';
      if (!delta) return;

      receivedAny = true;
      assistantMsg.content += delta;
      assistantMsg.pending = false;
      chat.updatedAt = nowISO();

      // Update DOM incrementally
      const shouldStick = isNearBottom(dom.messages);
      updateMessageElement(assistantMsg.id, assistantMsg.content, { pending: false, error: false });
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

      // If aborted by user, keep what we have
      if (state.abortRequested) {
        assistantMsg.pending = false;
        if (!assistantMsg.content) {
          assistantMsg.content = '_Генерация остановлена._';
        } else {
          assistantMsg.content += '\n\n_[Остановлено пользователем]_';
        }
      } else {
        assistantMsg.pending = false;
        // Some providers may not stream deltas; use final text if we got nothing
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
        `**Ошибка запроса к API**\n\n` +
        `\`${msg}\`\n\n` +
        `Проверь:\n- правильность **API Base URL**\n- валидность **API ключа**\n- название **модели**\n- доступ к интернету / провайдеру`;
      console.error('Chat request failed:', err);
    } finally {
      if (typeof unsubscribe === 'function') unsubscribe();
      // If user already stopped manually, don't overwrite the finalized state.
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
    setStatus(generating ? 'Генерирую ответ...' : 'Готово');
  }

  // --------------------------------------------------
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
  function closeSidebarOnMobile() {
    dom.sidebar.classList.remove('open');
  }

  function toggleSidebar() {
    dom.sidebar.classList.toggle('open');
  }

  function setMode(mode) {
    state.mode = mode === 'plan' ? 'plan' : 'build';
    dom.modeBuild.classList.toggle('active', state.mode === 'build');
    dom.modePlan.classList.toggle('active', state.mode === 'plan');

    if (state.mode === 'plan') {
      dom.composerModeText.textContent = 'Plan mode — думаю и планирую, без лишней спешки';
      dom.composerModeHint.classList.add('plan');
    } else {
      dom.composerModeText.textContent = 'Build mode — помогу писать и менять код';
      dom.composerModeHint.classList.remove('plan');
    }

    // Update subtitle for active chat
    const chat = getActiveChat();
    if (chat) {
      dom.chatSubtitle.textContent = state.mode === 'plan'
        ? 'Plan mode — думаю и планирую, без лишней спешки'
        : 'Build mode — помогу писать и менять код';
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
    dom.btnTopSettings.addEventListener('click', openSettings);
    dom.welcomeOpenSettings.addEventListener('click', (e) => { e.preventDefault(); openSettings(); });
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

    // Clear chat
    dom.btnClearChat.addEventListener('click', clearActiveChat);

    // Mode toggle
    dom.modeBuild.addEventListener('click', () => setMode('build'));
    dom.modePlan.addEventListener('click', () => setMode('plan'));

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
