const { app, BrowserWindow, ipcMain, shell, nativeTheme, dialog } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');
const https = require('https');
const http = require('http');
const { exec } = require('child_process');

nativeTheme.themeSource = 'dark';

const CONFIG_PATH = path.join(app.getPath('userData'), 'femboy-code-config.json');

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
  } catch {
    return {};
  }
}

function writeConfig(data) {
  try {
    fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to write config:', e);
  }
}

// Remember window geometry between launches (previously it always reset to 1320x840).
function readWindowState() {
  const cfg = readConfig();
  const state = cfg.windowState && typeof cfg.windowState === 'object' ? cfg.windowState : {};
  return {
    width: Math.max(920, Number(state.width) || 1320),
    height: Math.max(600, Number(state.height) || 840),
    x: Number.isFinite(state.x) ? state.x : undefined,
    y: Number.isFinite(state.y) ? state.y : undefined,
    maximized: !!state.maximized
  };
}

function saveWindowState(win) {
  try {
    if (!win || win.isDestroyed()) return;
    const cfg = readConfig();
    const bounds = win.getNormalBounds ? win.getNormalBounds() : win.getBounds();
    cfg.windowState = { ...bounds, maximized: win.isMaximized() };
    writeConfig(cfg);
  } catch { /* ignore */ }
}

// --------------------------------------------------
// HOST SYSTEM DETECTION
// --------------------------------------------------
// Windows 7 and 8 report their real version only when the manifest says so;
// Electron/Node use the same call, so we check both the version number and the
// release name, then derive a "generation" the UI can switch on.
function detectOsInfo() {
  let release = '';
  try { release = String(os.release() || ''); } catch { release = ''; }
  let version = release;
  try { if (typeof os.version === 'function') version = String(os.version() || release); } catch {}
  const nums = release.match(/^\d+\.\d+\.\d+/);
  const major = nums ? parseInt(nums[0].split('.')[0], 10) : 0;
  const build = nums ? parseInt(nums[0].split('.')[2], 10) : 0;

  const platform = process.platform;
  let name = platform;
  let generation = 0;
  let legacy = false;

  if (platform === 'win32') {
    generation = major; // 6.1 = 7, 6.2 = 8, 6.3 = 8.1, 10.0 = 10/11
    if (major === 6 && build === 1) name = 'Windows 7';
    else if (major === 6 && build === 2) name = 'Windows 8';
    else if (major === 6 && build === 3) name = 'Windows 8.1';
    // Windows 11 keeps reporting 10.0; only the release string says 11.
    else if (major >= 10 && /Windows 11/i.test(version)) name = 'Windows 11';
    else if (major >= 10) name = 'Windows 10';
    else name = release ? `Windows (${release})` : 'Windows';
    // Older Windows means: no transparency, no rounded corners, no acrylic.
    legacy = major > 0 && major < 10;
  } else if (platform === 'darwin') {
    name = 'macOS';
    generation = parseInt((release.split('.')[0] || '0'), 10);
  } else {
    name = 'Linux';
  }

  return {
    platform,
    name,
    release,
    version,
    arch: process.arch,
    legacy,          // Win7/8/8.1: transparent windows are unreliable there
    generation
  };
}

const OS_INFO = detectOsInfo();

function createWindow() {
  const saved = readWindowState();
  const win = new BrowserWindow({
    width: saved.width,
    height: saved.height,
    x: saved.x,
    y: saved.y,
    minWidth: 920,
    minHeight: 600,
    frame: false,
    // Windows 7/8 do not composite transparent windows reliably: the whole
    // window can turn black or leave trails. Fall back to an opaque frame there
    // and let the CSS drop rounded corners via the `is-legacy-os` class.
    transparent: !OS_INFO.legacy,
    roundedCorners: !OS_INFO.legacy,
    backgroundColor: OS_INFO.legacy ? '#060606' : '#00000000',
    hasShadow: true,
    titleBarStyle: 'hidden',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false
  });

  win.once('ready-to-show', () => {
    if (saved.maximized) win.maximize();
    win.show();
  });
  // A frameless maximized window still answers the native resize hit-test on
  // its edges; locking resizable while maximized (the Windows behaviour) is
  // what actually stops it.
  win.on('maximize', () => {
    if (win.isDestroyed()) return;
    win.setResizable(false);
    win.webContents.send('window:maximized-change', true);
  });
  win.on('unmaximize', () => {
    if (win.isDestroyed()) return;
    win.setResizable(true);
    win.webContents.send('window:maximized-change', false);
  });
  win.on('close', () => saveWindowState(win));
  win.loadFile(path.join(__dirname, 'index.html'));

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  return win;
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Window controls
ipcMain.handle('window:minimize', (e) => {
  BrowserWindow.fromWebContents(e.sender)?.minimize();
});
ipcMain.handle('window:maximize', (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (!win) return;
  if (win.isMaximized()) win.unmaximize();
  else win.maximize();
});
ipcMain.handle('window:close', (e) => {
  BrowserWindow.fromWebContents(e.sender)?.close();
});
ipcMain.handle('window:isMaximized', (e) => {
  return BrowserWindow.fromWebContents(e.sender)?.isMaximized() ?? false;
});

// Single source of truth for the version is package.json (app.getVersion()).
ipcMain.handle('app:getInfo', () => ({
  version: getAppVersion(),
  platform: process.platform,
  isPortable: !!process.env.PORTABLE_EXECUTABLE_FILE,
  // Full host description: the renderer uses it to adapt to Win7/8/10/11.
  os: OS_INFO
}));

ipcMain.handle('app:setZoomFactor', (e, factor) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (!win) return;
  const n = Math.min(1.3, Math.max(0.8, Number(factor) || 1));
  win.webContents.setZoomFactor(n);
  return n;
});

// Config
ipcMain.handle('config:get', () => readConfig());
ipcMain.handle('config:set', (_e, data) => {
  const current = readConfig();
  const next = { ...current, ...data };
  writeConfig(next);
  return next;
});

ipcMain.handle('shell:openExternal', (_e, url) => {
  if (typeof url === 'string' && (url.startsWith('http:') || url.startsWith('https:'))) {
    return shell.openExternal(url);
  }
});

ipcMain.handle('dialog:pickFolder', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const res = await dialog.showOpenDialog(win, {
    title: 'Выбери папку проекта',
    properties: ['openDirectory', 'createDirectory']
  });
  if (res.canceled || !res.filePaths || !res.filePaths[0]) return null;
  return res.filePaths[0];
});

ipcMain.handle('backgrounds:list', () => {
  const dir = path.join(__dirname, '..', 'assets', 'backgrounds');
  try {
    const files = fs.readdirSync(dir)
      .filter(f => /\.(png|jpg|jpeg|webp|gif)$/i.test(f))
      .sort()
      .map(f => path.join(dir, f));
    return files;
  } catch {
    return [];
  }
});

function normalizeBaseUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

// Single source of truth for API endpoints. Both the streaming and the
// non-streaming request paths use this, so providers with non-standard base
// URLs (Gemini's `/v1beta/openai`, full `.../chat/completions` URLs, ...) work
// the same way everywhere.
function resolveChatEndpoint({ provider, baseUrl, stream = true }) {
  const base = normalizeBaseUrl(baseUrl);
  if (!base) throw new Error('API base URL is missing.');
  if (provider === 'anthropic') {
    // Accept: .../v1, .../v1/messages, or a bare host.
    if (/\/messages$/.test(base)) return base;
    if (/\/v1$/.test(base)) return `${base}/messages`;
    return `${base}/v1/messages`;
  }
  // OpenAI-compatible: accept a full chat completions URL, a .../v1 style root,
  // or anything else (e.g. Gemini's .../v1beta/openai) and append only the path.
  if (/\/(chat\/completions|completions)$/.test(base)) return base;
  return `${base}/chat/completions`;
}

function resolveModelsEndpoint({ provider, baseUrl }) {
  const base = normalizeBaseUrl(baseUrl);
  if (!base) throw new Error('API base URL is missing.');
  if (/\/models$/.test(base)) return base;
  if (provider === 'anthropic') {
    if (/\/v1$/.test(base)) return `${base}/models`;
    return `${base}/v1/models`;
  }
  return `${base}/models`;
}

// Hard cap for a single chat request so a stalled provider cannot hang the
// request (and the main process) forever.
const CHAT_IDLE_TIMEOUT_MS = 120000;
const CHAT_TOTAL_TIMEOUT_MS = 10 * 60 * 1000;

// Live chat requests, keyed by request id, so the renderer can actually abort.
const activeChatRequests = new Map();

function abortChatRequest(requestId) {
  const entry = activeChatRequests.get(requestId);
  if (!entry) return false;
  try { entry.req.destroy(new Error('aborted')); } catch { /* already closed */ }
  activeChatRequests.delete(requestId);
  return true;
}

function detectProvider(payload) {
  const explicit = String(payload?.provider || '').trim().toLowerCase();
  if (explicit === 'anthropic') return 'anthropic';
  if (explicit === 'openai-compatible' || explicit === 'openai') return 'openai-compatible';
  const base = normalizeBaseUrl(payload?.baseUrl).toLowerCase();
  if (base.includes('anthropic.com')) return 'anthropic';
  return 'openai-compatible';
}

function makeHttpRequest({ urlObj, method = 'GET', headers = {}, bodyStr = null, timeoutMs = 30000 }) {
  const isHttps = urlObj.protocol === 'https:';
  const lib = isHttps ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request({
      protocol: urlObj.protocol,
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method,
      headers,
      timeout: timeoutMs
    }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        data += chunk;
        if (data.length > 5_000_000) {
          req.destroy(new Error('Response too large'));
        }
      });
      res.on('end', () => resolve({ status: res.statusCode || 0, headers: res.headers, data }));
    });
    req.on('timeout', () => req.destroy(new Error('Request timeout')));
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

function extractModelsFromResponse(parsed, provider) {
  if (!parsed) return [];
  let items = [];

  if (Array.isArray(parsed.data)) items = parsed.data;
  else if (Array.isArray(parsed.models)) items = parsed.models;
  else if (Array.isArray(parsed)) items = parsed;

  const names = [];
  for (const item of items) {
    if (typeof item === 'string') {
      names.push(item);
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const id = item.id || item.name || item.model || item.slug;
    if (typeof id === 'string' && id.trim()) names.push(id.trim());
  }

  // Unique + sort
  const uniq = [...new Set(names)];
  // Prefer shorter/clean names first? keep original order mostly but stable sort lightly
  return uniq.sort((a, b) => a.localeCompare(b));
}

// Pull the context window out of whatever shape the provider uses:
// OpenRouter (context_length), DeepSeek/NVIDIA/others (max_context_length,
// max_model_len, context_window), vLLM/Ollama style (n_ctx).
function extractModelsMeta(parsed) {
  const meta = {};
  let items = [];
  if (Array.isArray(parsed?.data)) items = parsed.data;
  else if (Array.isArray(parsed?.models)) items = parsed.models;
  else if (Array.isArray(parsed)) items = parsed;
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const id = item.id || item.name || item.model || item.slug;
    if (typeof id !== 'string' || !id.trim()) continue;
    const raw = item.context_length ?? item.context_window ?? item.max_context_length
      ?? item.max_model_len ?? item.max_input_tokens ?? item.n_ctx ?? item.contextSize
      ?? item.top_provider?.context_length;
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0) meta[id.trim()] = Math.round(n);
  }
  return meta;
}

ipcMain.handle('models:list', async (_event, payload) => {
  const provider = detectProvider(payload);
  const baseUrl = normalizeBaseUrl(payload?.baseUrl);
  const apiKey = String(payload?.apiKey || '').trim();
  if (!baseUrl) throw new Error('API base URL is missing.');

  const endpoint = resolveModelsEndpoint({ provider, baseUrl });
  const headers = { 'Content-Type': 'application/json' };
  if (provider === 'anthropic') {
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
  } else if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const urlObj = new URL(endpoint);
  const res = await makeHttpRequest({ urlObj, method: 'GET', headers, timeoutMs: 20000 });

  if (res.status >= 400) {
    let msg = res.data;
    try { const p = JSON.parse(res.data); msg = p?.error?.message || p?.message || msg; } catch {}
    throw new Error(`Models request failed (${res.status}): ${String(msg).slice(0, 400)}`);
  }

  let parsed = null;
  try { parsed = JSON.parse(res.data); } catch {
    throw new Error('Не удалось разобрать список моделей (ответ не JSON).');
  }

  const models = extractModelsFromResponse(parsed, provider);
  // Context window comes from the provider when it publishes one.
  return { ok: true, models, meta: extractModelsMeta(parsed) };
});

function buildRequestOptions(payload) {
  const provider = detectProvider(payload);
  const baseUrl = normalizeBaseUrl(payload?.baseUrl);
  const apiKey = String(payload?.apiKey || '').trim();
  const rawBody = payload?.body && typeof payload.body === 'object' ? payload.body : {};
  const model = String(rawBody.model || '').trim();
  const messages = Array.isArray(rawBody.messages) ? rawBody.messages : [];
  const temperature = Number.isFinite(Number(rawBody.temperature)) ? Number(rawBody.temperature) : 0.7;
  const stream = rawBody.stream !== false;

  if (!baseUrl) throw new Error('API base URL is missing.');
  if (!model) throw new Error('Model is missing.');

  if (provider === 'anthropic') {
    const endpoint = resolveChatEndpoint({ provider, baseUrl, stream });

    const systemParts = [];
    const outMessages = [];
    for (const m of messages) {
      if (!m || typeof m !== 'object') continue;
      const role = m.role;
      const content = m.content;

      if (role === 'system') {
        const sysText = typeof content === 'string' ? content : '';
        if (sysText.trim()) systemParts.push(sysText);
        continue;
      }
      if (role !== 'user' && role !== 'assistant') continue;

      if (Array.isArray(content)) {
        // Convert OpenAI-style content parts to Anthropic format
        const parts = [];
        for (const part of content) {
          if (!part || typeof part !== 'object') continue;
          if (part.type === 'text') {
            parts.push({ type: 'text', text: String(part.text || '') });
          } else if (part.type === 'image_url') {
            const url = part.image_url?.url || part.image_url || '';
            if (typeof url === 'string' && url.startsWith('data:')) {
              const match = url.match(/^data:([^;]+);base64,(.*)$/);
              if (match) {
                parts.push({
                  type: 'image',
                  source: { type: 'base64', media_type: match[1], data: match[2] }
                });
              }
            } else if (typeof url === 'string' && url.startsWith('http')) {
              parts.push({ type: 'image', source: { type: 'url', url } });
            }
          } else if (part.type === 'image' && part.source) {
            parts.push(part);
          }
        }
        outMessages.push({ role, content: parts.length ? parts : [{ type: 'text', text: '' }] });
      } else {
        outMessages.push({ role, content: typeof content === 'string' ? content : '' });
      }
    }

    if (outMessages.length === 0) {
      throw new Error('No messages to send.');
    }

    const body = {
      model,
      messages: outMessages,
      max_tokens: 8192,
      temperature,
      stream
    };
    const system = systemParts.join('\n\n').trim();
    if (system) body.system = system;

    const urlObj = new URL(endpoint);
    const headers = {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    };
    return { provider, urlObj, headers, body };
  }

  // OpenAI-compatible
  const endpoint = resolveChatEndpoint({ provider, baseUrl, stream });

  const normalized = messages
    .filter(m => m && (m.role === 'system' || m.role === 'user' || m.role === 'assistant'))
    .map(m => {
      // allow array content (vision)
      if (Array.isArray(m.content)) return { role: m.role, content: m.content };
      return { role: m.role, content: typeof m.content === 'string' ? m.content : '' };
    });

  const body = {
    model,
    messages: normalized,
    temperature,
    stream
  };

  const urlObj = new URL(endpoint);
  const headers = {
    'Content-Type': 'application/json'
  };
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
  return { provider, urlObj, headers, body };
}

function requestChatCompletion(event, payload) {
  // Prefer the id the renderer generated so it can abort before the first
  // chunk arrives (no round-trip needed to learn the id).
  const requestId = String(payload?.requestId || '').trim()
    || `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const { provider, urlObj, headers, body } = buildRequestOptions(payload);
  const isHttps = urlObj.protocol === 'https:';
  const lib = isHttps ? https : http;
  const bodyStr = JSON.stringify(body);
  headers['Content-Length'] = Buffer.byteLength(bodyStr);

  return new Promise((resolve, reject) => {
    let settled = false;
    let idleTimer = null;
    let totalTimer = null;

    const cleanup = () => {
      clearTimeout(idleTimer);
      clearTimeout(totalTimer);
      activeChatRequests.delete(requestId);
    };
    const settle = (fn, value) => {
      if (settled) return;
      settled = true;
      cleanup();
      fn(value);
    };
    const fail = (err) => settle(reject, err);
    const finish = (value) => settle(resolve, value);

    const touchIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        try { req.destroy(); } catch {}
        fail(new Error(`Провайдер не отвечает более ${Math.round(CHAT_IDLE_TIMEOUT_MS / 1000)} с. Запрос отменён.`));
      }, CHAT_IDLE_TIMEOUT_MS);
    };
    totalTimer = setTimeout(() => {
      try { req.destroy(); } catch {}
      fail(new Error('Превышено максимальное время ожидания ответа (10 минут).'));
    }, CHAT_TOTAL_TIMEOUT_MS);

    // Named `emitChunk`, not `send`: the previous `send` called itself
    // (recursion) and killed the stream with a stack overflow on the first
    // chunk. Chunks also carry usage stats for the session panel.
    const emitChunk = (chunkPayload) => {
      if (event.sender.isDestroyed()) return;
      event.sender.send('chat:chunk', chunkPayload);
    };

    const req = lib.request({
      protocol: urlObj.protocol,
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers
    }, (res) => {
      let buffer = '';
      let fullText = '';
      let fullReasoning = '';
      let errorBody = '';
      // Token usage reported by the provider (needed for the session stats panel).
      const usage = { prompt: 0, completion: 0, cached: 0 };
      const status = res.statusCode || 0;
      const contentType = String(res.headers['content-type'] || '').toLowerCase();

      touchIdle();
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        if (status >= 400 && !contentType.includes('text/event-stream')) {
          errorBody += chunk;
          if (errorBody.length > 8000) errorBody = errorBody.slice(0, 8000);
          return;
        }

        buffer += chunk;
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';
        for (const line of lines) {
          const trimmed = line.trimEnd();
          if (!trimmed) continue;
          if (!trimmed.startsWith('data:')) continue;
          const data = trimmed.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data);

            // --- usage (OpenAI final chunk / Anthropic message events)
            const u = parsed?.usage;
            if (u && typeof u === 'object') {
              usage.prompt = Number(u.prompt_tokens ?? u.input_tokens ?? usage.prompt) || usage.prompt;
              usage.completion = Number(u.completion_tokens ?? u.output_tokens ?? usage.completion) || usage.completion;
              usage.cached = Number(u.prompt_tokens_details?.cached_tokens ?? u.cache_read_input_tokens ?? usage.cached) || usage.cached;
            }
            if (parsed?.type === 'message_start' && parsed?.message?.usage) {
              const mu = parsed.message.usage;
              usage.prompt = Number(mu.input_tokens ?? usage.prompt) || usage.prompt;
              usage.cached = Number(mu.cache_read_input_tokens ?? usage.cached) || usage.cached;
            }
            if (parsed?.type === 'message_delta' && parsed?.usage) {
              usage.completion = Number(parsed.usage.output_tokens ?? usage.completion) || usage.completion;
            }

            // OpenAI-compatible delta
            const choice = parsed?.choices?.[0];
            const deltaObj = choice?.delta || null;
            if (deltaObj && typeof deltaObj === 'object') {
              const reasoning = deltaObj.reasoning_content || deltaObj.reasoning || deltaObj.thinking;
              if (typeof reasoning === 'string' && reasoning.length > 0) {
                fullReasoning += reasoning;
                emitChunk({ requestId, reasoning, done: false });
              }
              const delta = deltaObj.content;
              if (typeof delta === 'string' && delta.length > 0) {
                fullText += delta;
                emitChunk({ requestId, delta, done: false });
              }
              if (typeof delta === 'string' || typeof reasoning === 'string') continue;
            }

            // OpenAI-compatible full message
            const msg = choice?.message?.content;
            if (typeof msg === 'string' && msg.length > 0 && fullText.length === 0) {
              fullText = msg;
              emitChunk({ requestId, delta: msg, done: false });
              continue;
            }

            // Anthropic content_block_delta
            if (parsed?.type === 'content_block_delta') {
              const d = parsed?.delta || {};
              if (d.type === 'thinking_delta' && typeof d.thinking === 'string') {
                fullReasoning += d.thinking;
                emitChunk({ requestId, reasoning: d.thinking, done: false });
                continue;
              }
              if (d.type === 'text_delta' && typeof d.text === 'string') {
                fullText += d.text;
                emitChunk({ requestId, delta: d.text, done: false });
                continue;
              }
              if (typeof d.text === 'string' && d.text) {
                fullText += d.text;
                emitChunk({ requestId, delta: d.text, done: false });
                continue;
              }
            }

            // Anthropic message delta / errors
            if (parsed?.type === 'error') {
              const m = parsed?.error?.message || parsed?.message || 'Anthropic stream error';
              errorBody = m;
            }
          } catch {
            // ignore non-JSON data
          }
        }
      });

      res.on('end', () => {
        if (buffer.trim()) {
          const trimmed = buffer.trim();
          if (trimmed.startsWith('data:')) {
            const data = trimmed.slice(5).trim();
            if (data && data !== '[DONE]') {
              try {
                const parsed = JSON.parse(data);
                const delta =
                  parsed?.choices?.[0]?.delta?.content ||
                  parsed?.choices?.[0]?.message?.content ||
                  (parsed?.type === 'content_block_delta' ? (parsed?.delta?.text || parsed?.delta?.thinking) : null) ||
                  (Array.isArray(parsed?.content) ? parsed.content.map(c => c?.text || '').join('') : null);
                if (typeof delta === 'string' && delta.length > 0) {
                  fullText += delta;
                  emitChunk({ requestId, delta, done: false });
                }
              } catch { /* ignore */ }
            }
          } else {
            try {
              const parsed = JSON.parse(trimmed);
              if (status >= 400) {
                const errMsg = parsed?.error?.message || parsed?.message || JSON.stringify(parsed);
                fail(new Error(`API error (${status}): ${errMsg}`));
                return;
              }
              const msg = parsed?.choices?.[0]?.message?.content;
              if (typeof msg === 'string' && fullText.length === 0) {
                fullText = msg;
                emitChunk({ requestId, delta: msg, done: false });
              }
              if (!msg && Array.isArray(parsed?.content) && fullText.length === 0) {
                const text = parsed.content.filter(p => p && p.type === 'text' && typeof p.text === 'string').map(p => p.text).join('');
                const thinking = parsed.content.filter(p => p && p.type === 'thinking' && typeof p.thinking === 'string').map(p => p.thinking).join('');
                if (thinking) {
                  fullReasoning += thinking;
                  emitChunk({ requestId, reasoning: thinking, done: false });
                }
                if (text) {
                  fullText = text;
                  emitChunk({ requestId, delta: text, done: false });
                }
              }
            } catch {
              if (status >= 400) {
                fail(new Error(`API error (${status}): ${trimmed.slice(0, 500)}`));
                return;
              }
            }
          }
        }

        if (status >= 400 && fullText.length === 0) {
          let msg = errorBody.trim();
          try {
            const parsed = JSON.parse(msg);
            msg = parsed?.error?.message || parsed?.message || msg;
          } catch { /* keep raw */ }
          fail(new Error(`API error (${status})${msg ? ': ' + msg.slice(0, 500) : ''}`));
          return;
        }

        const finalUsage = (usage.prompt || usage.completion || usage.cached) ? { ...usage } : null;
        emitChunk({ requestId, delta: '', reasoning: '', done: true, usage: finalUsage });
        finish({ requestId, ok: true, status, text: fullText, reasoning: fullReasoning, provider, usage: finalUsage });
      });
      res.on('error', (err) => fail(err));
    });

    req.on('error', (err) => {
      if (err && /aborted/i.test(String(err.message))) fail(new Error('aborted'));
      else fail(err);
    });
    // Keep the socket open but silence idle waits (idle timer covers this).
    req.setTimeout(CHAT_IDLE_TIMEOUT_MS, () => {
      try { req.destroy(); } catch {}
      fail(new Error(`Провайдер не отвечает более ${Math.round(CHAT_IDLE_TIMEOUT_MS / 1000)} с. Запрос отменён.`));
    });
    activeChatRequests.set(requestId, { req, abort: () => { try { req.destroy(); } catch {} } });
    touchIdle();
    req.write(bodyStr);
    req.end();
  });
}

ipcMain.handle('chat:request', async (event, payload) => {
  return await requestChatCompletion(event, payload);
});

// Lets the renderer stop a stream for real instead of only ignoring chunks.
ipcMain.handle('chat:abort', async (_event, requestId) => {
  return { ok: abortChatRequest(String(requestId || '')) };
});

function requestChatCompletionOnce(payload = {}) {
  return new Promise((resolve, reject) => {
    try {
      const provider = payload?.provider || 'openai-compatible';
      const baseUrl = String(payload?.baseUrl || '').trim().replace(/\/+$/, '');
      const apiKey = String(payload?.apiKey || '').trim();
      const body = payload?.body && typeof payload.body === 'object' ? { ...payload.body } : {};

      if (!baseUrl) { reject(new Error('Base URL is empty.')); return; }

      const detected = detectProvider({ provider, baseUrl });
      const urlStr = resolveChatEndpoint({ provider: detected, baseUrl, stream: false });
      const headers = { 'Content-Type': 'application/json' };
      if (detected === 'anthropic') {
        headers['x-api-key'] = apiKey;
        headers['anthropic-version'] = '2023-06-01';
      } else if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }

      const parsedUrl = new URL(urlStr);
      const isHttps = parsedUrl.protocol === 'https:';
      const lib = isHttps ? https : http;

      body.stream = false;
      const bodyStr = JSON.stringify(body);

      const options = {
        method: 'POST',
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (isHttps ? 443 : 80),
        path: parsedUrl.pathname + (parsedUrl.search || ''),
        headers: {
          ...headers,
          'Content-Length': Buffer.byteLength(bodyStr)
        }
      };

      const req = lib.request(options, (res) => {
        const status = res.statusCode || 0;
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => { raw += chunk; if (raw.length > 2_000_000) raw = raw.slice(0, 2_000_000); });
        res.on('end', () => {
          let parsed = null;
          try { parsed = JSON.parse(raw); } catch {}
          if (status >= 400) {
            const msg = parsed?.error?.message || parsed?.message || raw.slice(0, 500) || `HTTP ${status}`;
            reject(new Error(`API error (${status}): ${msg}`));
            return;
          }
          resolve({ ok: true, status, data: parsed, raw });
        });
      });
      req.on('error', reject);
      req.setTimeout(120000, () => {
        try { req.destroy(); } catch {}
        reject(new Error('Провайдер не отвечает более 120 с. Запрос отменён.'));
      });
      req.write(bodyStr);
      req.end();
    } catch (e) {
      reject(e);
    }
  });
}

ipcMain.handle('chat:requestOnce', async (_e, payload) => {
  return await requestChatCompletionOnce(payload);
});

// --------------------------------------------------
// Auto-updates (GitHub releases)
// --------------------------------------------------
const APP_REPO_OWNER = 'KOFA14888';
const APP_REPO_NAME = 'gpt';

function getAppVersion() {
  try { return app.getVersion(); } catch { return '0.0.0'; }
}

function parseSemver(v) {
  const m = String(v || '').trim().replace(/^v/, '').match(/(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return { major: +m[1], minor: +m[2], patch: +m[3] };
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  return pa.patch - pb.patch;
}

function httpsGetJson(urlStr, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) { reject(new Error('Too many redirects')); return; }
    const u = new URL(urlStr);
    const lib = u.protocol === 'https:' ? https : http;
    const req = lib.request({
      method: 'GET',
      hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + (u.search || ''),
      headers: {
        'User-Agent': 'FemboyCode-Updater',
        'Accept': 'application/vnd.github+json'
      }
    }, (res) => {
      const status = res.statusCode || 0;
      if ([301,302,303,307,308].includes(status) && res.headers.location) {
        res.resume();
        const next = new URL(res.headers.location, u).toString();
        resolve(httpsGetJson(next, redirects + 1));
        return;
      }
      let raw = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { raw += c; if (raw.length > 2_000_000) raw = raw.slice(0, 2_000_000); });
      res.on('end', () => {
        if (status >= 400) { reject(new Error(`HTTP ${status}: ${raw.slice(0,200)}`)); return; }
        try { resolve(JSON.parse(raw)); } catch (e) { reject(new Error('Bad JSON from GitHub')); }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

function downloadFile(urlStr, destPath, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) { reject(new Error('Too many redirects')); return; }
    const u = new URL(urlStr);
    const lib = u.protocol === 'https:' ? https : http;
    const req = lib.request({
      method: 'GET',
      hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + (u.search || ''),
      headers: { 'User-Agent': 'FemboyCode-Updater', 'Accept': 'application/octet-stream' }
    }, (res) => {
      const status = res.statusCode || 0;
      if ([301,302,303,307,308].includes(status) && res.headers.location) {
        res.resume();
        const next = new URL(res.headers.location, u).toString();
        resolve(downloadFile(next, destPath, onProgress, redirects + 1));
        return;
      }
      if (status >= 400) {
        res.resume();
        reject(new Error(`Download failed: HTTP ${status}`));
        return;
      }
      const total = Number(res.headers['content-length'] || 0) || 0;
      let got = 0;
      const tmp = destPath + '.part';
      const out = fs.createWriteStream(tmp);
      res.on('data', (chunk) => {
        got += chunk.length;
        if (onProgress) onProgress({ got, total });
      });
      res.pipe(out);
      out.on('finish', () => {
        out.close(() => {
          try {
            fs.renameSync(tmp, destPath);
            resolve({ path: destPath, bytes: got });
          } catch (e) {
            reject(e);
          }
        });
      });
      out.on('error', (e) => {
        try { fs.unlinkSync(tmp); } catch {}
        reject(e);
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function checkForUpdates() {
  const currentVersion = getAppVersion();
  const apiUrl = `https://api.github.com/repos/${APP_REPO_OWNER}/${APP_REPO_NAME}/releases/latest`;
  const release = await httpsGetJson(apiUrl);
  const tag = String(release?.tag_name || '');
  // tag like femboy-code-v1.3.3
  const match = tag.match(/v?(\d+\.\d+\.\d+)/);
  const latestVersion = match ? match[1] : '';
  if (!latestVersion) {
    return { ok: true, updateAvailable: false, currentVersion, latestVersion: null, reason: 'no-version-in-tag' };
  }
  const updateAvailable = compareSemver(latestVersion, currentVersion) > 0;
  const assets = Array.isArray(release?.assets) ? release.assets : [];
  const portable = assets.find(a => /Portable.*\.exe$/i.test(String(a?.name || '')));
  const setup = assets.find(a => /Setup.*\.exe$/i.test(String(a?.name || '')));
  return {
    ok: true,
    updateAvailable,
    currentVersion,
    latestVersion,
    tag,
    name: release?.name || tag,
    url: release?.html_url || null,
    publishedAt: release?.published_at || null,
    portableAsset: portable ? { name: portable.name, url: portable.browser_download_url, size: portable.size } : null,
    setupAsset: setup ? { name: setup.name, url: setup.browser_download_url, size: setup.size } : null,
    isPortable: !!process.env.PORTABLE_EXECUTABLE_FILE
  };
}

ipcMain.handle('updates:check', async () => {
  try {
    return await checkForUpdates();
  } catch (e) {
    return { ok: false, error: String(e?.message || e), currentVersion: getAppVersion() };
  }
});

ipcMain.handle('updates:install', async (event, payload = {}) => {
  try {
    const info = await checkForUpdates();
    if (!info.updateAvailable) return { ok: false, error: 'Обновлений нет.' };

    const isPortable = !!process.env.PORTABLE_EXECUTABLE_FILE;
    const asset = isPortable ? (info.portableAsset || info.setupAsset) : (info.setupAsset || info.portableAsset);
    if (!asset || !asset.url) return { ok: false, error: 'Не найден файл обновления в релизе.' };

    const tempDir = path.join(app.getPath('temp'), 'femboy-code-update');
    fs.mkdirSync(tempDir, { recursive: true });
    const dest = path.join(tempDir, asset.name);

    await downloadFile(asset.url, dest, (p) => {
      try {
        const percent = p.total ? Math.round((p.got / p.total) * 100) : null;
        event.sender.send('updates:progress', { got: p.got, total: p.total, percent });
      } catch {}
    });

    if (isPortable && process.env.PORTABLE_EXECUTABLE_FILE) {
      const currentExe = process.env.PORTABLE_EXECUTABLE_FILE;
      const helperBat = path.join(tempDir, 'apply-update.cmd');
      const script = [
        '@echo off',
        'setlocal enableextensions',
        'echo Updating Femboy Code...',
        'ping 127.0.0.1 -n 3 > nul',
        ':waitloop',
        'tasklist /FI "PID eq ' + process.pid + '" | find "' + process.pid + '" > nul',
        'if not errorlevel 1 (',
        '  ping 127.0.0.1 -n 2 > nul',
        '  goto waitloop',
        ')',
        'copy /Y "' + dest.replace(/"/g, '') + '" "' + currentExe.replace(/"/g, '') + '" > nul',
        'start "" "' + currentExe.replace(/"/g, '') + '"',
        'del "%~f0"',
        ''
      ].join('\r\n');
      fs.writeFileSync(helperBat, script, 'utf-8');

      const child = require('child_process').spawn('cmd.exe', ['/c', helperBat], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true
      });
      child.unref();

      setTimeout(() => { app.quit(); }, 400);
      return { ok: true, mode: 'portable', downloaded: dest };
    }

    // Non-portable (installer): just run installer
    const child = require('child_process').spawn(dest, [], { detached: true, stdio: 'ignore' });
    child.unref();
    setTimeout(() => { app.quit(); }, 400);
    return { ok: true, mode: 'installer', downloaded: dest };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
});

// --------------------------------------------------
// Project file tools (scoped to project root)
// --------------------------------------------------
function assertProjectRoot(projectPath) {
  const root = typeof projectPath === 'string' ? projectPath.trim() : '';
  if (!root) throw new Error('Папка проекта не выбрана.');
  const resolved = path.resolve(root);
  if (!fs.existsSync(resolved)) throw new Error('Папка проекта не найдена: ' + resolved);
  const stat = fs.statSync(resolved);
  if (!stat.isDirectory()) throw new Error('Путь проекта не является папкой: ' + resolved);
  return resolved;
}

function resolveInsideProject(projectPath, targetPath) {
  const root = assertProjectRoot(projectPath);
  const raw = typeof targetPath === 'string' && targetPath.trim() ? targetPath.trim() : '.';
  const resolved = path.resolve(root, raw);
  const rel = path.relative(root, resolved);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Доступ запрещён: путь вне папки проекта.');
  }
  return { root, resolved, rel: rel || '.' };
}

function listDirEntries(dirPath, { depth = 1, limit = 200 } = {}) {
  const results = [];
  const walk = (current, currentDepth) => {
    if (results.length >= limit) return;
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch (e) {
      return;
    }
    entries.sort((a,b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const ent of entries) {
      if (results.length >= limit) break;
      if (ent.name === '.git' || ent.name === 'node_modules' || ent.name === '.DS_Store') continue;
      const full = path.join(current, ent.name);
      const isDir = ent.isDirectory();
      results.push({ name: ent.name, path: full, isDir });
      if (isDir && currentDepth < depth) walk(full, currentDepth + 1);
    }
  };
  walk(dirPath, 1);
  return results;
}

ipcMain.handle('fs:listDir', async (_e, payload = {}) => {
  const { root, resolved, rel } = resolveInsideProject(payload.projectPath, payload.path || '.');
  if (!fs.existsSync(resolved)) throw new Error('Путь не найден: ' + rel);
  const stat = fs.statSync(resolved);
  if (!stat.isDirectory()) throw new Error('Это не папка: ' + rel);
  const entries = listDirEntries(resolved, { depth: Math.max(1, Math.min(4, Number(payload.depth) || 1)), limit: 300 })
    .map(e => ({
      name: e.name,
      isDir: e.isDir,
      path: path.relative(root, e.path).replace(/\\/g, '/')
    }));
  return { root, path: rel.replace(/\\/g, '/'), entries };
});

ipcMain.handle('fs:readFile', async (_e, payload = {}) => {
  const { root, resolved, rel } = resolveInsideProject(payload.projectPath, payload.path);
  if (!fs.existsSync(resolved)) throw new Error('Файл не найден: ' + rel);
  const stat = fs.statSync(resolved);
  if (stat.isDirectory()) throw new Error('Это папка, а не файл: ' + rel);
  const maxBytes = Math.max(1024, Math.min(1024 * 1024, Number(payload.maxBytes) || 200 * 1024));
  if (stat.size > 20 * 1024 * 1024) {
    throw new Error(`Файл слишком большой (${Math.round(stat.size / 1024 / 1024)} МБ). Читай его частями.`);
  }
  // Read only the requested window instead of pulling a whole (possibly huge)
  // file into memory first.
  const fd = fs.openSync(resolved, 'r');
  let buf;
  try {
    const toRead = Math.min(stat.size, maxBytes);
    buf = Buffer.alloc(toRead);
    if (toRead > 0) fs.readSync(fd, buf, 0, toRead, 0);
  } finally {
    fs.closeSync(fd);
  }
  // Reject obvious binaries so the model does not get a wall of mojibake.
  if (buf.subarray(0, 8000).includes(0)) {
    throw new Error(`Похоже, это двоичный файл («${rel}»). Показываю только текстовые.`);
  }
  const content = buf.toString('utf-8');
  return {
    root,
    path: rel.replace(/\\/g, '/'),
    size: stat.size,
    truncated: stat.size > maxBytes,
    content
  };
});

ipcMain.handle('fs:writeFile', async (_e, payload = {}) => {
  const { root, resolved, rel } = resolveInsideProject(payload.projectPath, payload.path);
  const content = typeof payload.content === 'string' ? payload.content : String(payload.content ?? '');
  // `created` lets the rollback undo a brand new file by deleting it.
  const existed = fs.existsSync(resolved);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, content, 'utf-8');
  return {
    root,
    path: rel.replace(/\\/g, '/'),
    bytes: Buffer.byteLength(content, 'utf-8'),
    created: !existed
  };
});

ipcMain.handle('fs:editFile', async (_e, payload = {}) => {
  const { root, resolved, rel } = resolveInsideProject(payload.projectPath, payload.path);
  if (!fs.existsSync(resolved)) throw new Error('Файл не найден: ' + rel);
  const oldText = String(payload.oldText ?? '');
  const newText = String(payload.newText ?? '');
  if (!oldText) throw new Error('oldText пустой.');
  const content = fs.readFileSync(resolved, 'utf-8');
  const count = content.split(oldText).length - 1;
  if (count === 0) throw new Error('Не найден фрагмент для замены в ' + rel);
  if (count > 1 && !payload.replaceAll) throw new Error(`Фрагмент встречается ${count} раз. Уточни oldText или используй replaceAll.`);
  // Use a replacer function so `$&`, `$1`, `$'` in user/model text are treated
  // literally instead of being expanded as regex replacement patterns.
  const next = payload.replaceAll
    ? content.split(oldText).join(newText)
    : content.replace(oldText, () => newText);
  fs.writeFileSync(resolved, next, 'utf-8');
  return { root, path: rel.replace(/\\/g, '/'), replacements: payload.replaceAll ? count : 1 };
});

ipcMain.handle('fs:search', async (_e, payload = {}) => {
  const { root, resolved, rel } = resolveInsideProject(payload.projectPath, payload.path || '.');
  const query = String(payload.query || '').trim();
  if (!query) throw new Error('Пустой запрос поиска.');
  const maxResults = Math.max(1, Math.min(100, Number(payload.maxResults) || 40));
  const results = [];
  const walk = (dir) => {
    if (results.length >= maxResults) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      if (results.length >= maxResults) break;
      if (ent.name === '.git' || ent.name === 'node_modules' || ent.name === 'dist' || ent.name === 'build') continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) { walk(full); continue; }
      if (!ent.isFile()) continue;
      let stat;
      try { stat = fs.statSync(full); } catch { continue; }
      if (stat.size > 512 * 1024) continue;
      let text;
      try { text = fs.readFileSync(full, 'utf-8'); } catch { continue; }
      const idx = text.toLowerCase().indexOf(query.toLowerCase());
      if (idx === -1) continue;
      const start = Math.max(0, idx - 60);
      const end = Math.min(text.length, idx + query.length + 80);
      results.push({
        path: path.relative(root, full).replace(/\\/g, '/'),
        snippet: text.slice(start, end).replace(/\s+/g, ' ').trim()
      });
    }
  };
  walk(resolved);
  return { root, query, results };
});

// Decode child-process output without mangling Cyrillic. utf8 is used when the
// bytes are valid utf8; otherwise the Windows OEM code page (cp866 for ru-RU)
// or cp1251 is used. Small and allocation-free per call.
function decodeConsoleOutput(buffer) {
  if (!buffer || !buffer.length) return '';
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(String(buffer));
  const utf8 = buf.toString('utf8');
  const replacements = (utf8.match(/\uFFFD/g) || []).length;
  if (replacements === 0) return utf8;
  const candidates = ['cp866', 'cp1251', 'latin1'];
  let best = utf8;
  let bestScore = Infinity;
  for (const enc of candidates) {
    let text = '';
    try { text = new TextDecoder(enc).decode(buf); } catch { continue; }
    // Prefer decodings that hit the Cyrillic block and contain no replacement chars.
    const bad = (text.match(/\uFFFD/g) || []).length;
    const cyr = (text.match(/[\u0400-\u04FF]/g) || []).length;
    const score = bad * 10 - cyr;
    if (score < bestScore) { bestScore = score; best = text; }
  }
  return best;
}

// Remove a file (undo for write_file of a new file). Only inside the project.
ipcMain.handle('fs:remove', async (_e, payload = {}) => {
  const root = assertProjectRoot(payload.projectPath);
  const { resolved } = resolveInsideProject(root, payload.path);
  try {
    await fs.promises.unlink(resolved);
    return { ok: true, path: path.relative(root, resolved).replace(/\\/g, '/') };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
});

ipcMain.handle('fs:runCommand', async (_e, payload = {}) => {
  const root = assertProjectRoot(payload.projectPath);
  const command = String(payload.command || '').trim();
  if (!command) throw new Error('Команда пустая.');
  const cwdRel = typeof payload.cwd === 'string' && payload.cwd.trim() ? payload.cwd.trim() : '.';
  const { resolved: cwd } = resolveInsideProject(root, cwdRel);
  const timeout = Math.max(1000, Math.min(120000, Number(payload.timeoutMs) || 30000));
  const maxOutput = 200 * 1024;

  return await new Promise((resolve) => {
    // Windows console tools (git, npm on some installs, cmd built-ins) emit
    // cp866/cp1251 bytes. Decoding them as utf8 produced "кракозябры", so the
    // output is buffered and decoded with the console code page when the utf8
    // reading does not hold up.
    const child = exec(command, {
      cwd,
      timeout,
      windowsHide: true,
      maxBuffer: maxOutput * 2,
      encoding: 'buffer',
      env: { ...process.env }
    }, (error, stdoutBuffer, stderrBuffer) => {
      const out = decodeConsoleOutput(stdoutBuffer);
      const err = decodeConsoleOutput(stderrBuffer);
      const trim = (t) => t.length > maxOutput ? t.slice(0, maxOutput) + '\n...[truncated]' : t;
      resolve({
        root,
        cwd: path.relative(root, cwd).replace(/\\/g, '/') || '.',
        ok: !error,
        exitCode: error && typeof error.code === 'number' ? error.code : (error ? 1 : 0),
        stdout: trim(out),
        stderr: trim(err),
        error: error ? String(error.message || error) : null
      });
    });
    // safety: ensure we resolve
    child.on('error', (e) => {
      // handled by callback in most cases
    });
  });
});
