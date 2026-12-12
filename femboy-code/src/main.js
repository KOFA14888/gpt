const { app, BrowserWindow, ipcMain, shell, nativeTheme, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');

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

function createWindow() {
  const win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 920,
    minHeight: 600,
    frame: false,
    transparent: false,
    roundedCorners: true,
    backgroundColor: '#0a0a0a',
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

  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'index.html'));

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  return win;
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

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

ipcMain.handle('models:list', async (_event, payload) => {
  const provider = detectProvider(payload);
  const baseUrl = normalizeBaseUrl(payload?.baseUrl);
  const apiKey = String(payload?.apiKey || '').trim();
  if (!baseUrl) throw new Error('API base URL is missing.');

  let endpoint;
  let headers = { 'Content-Type': 'application/json' };

  if (provider === 'anthropic') {
    endpoint = baseUrl.endsWith('/v1') ? baseUrl + '/models' : baseUrl + '/v1/models';
    // ensure we don't double /v1/v1
    endpoint = endpoint.replace(/\/v1\/v1\//g, '/v1/');
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
  } else {
    const base = baseUrl;
    // For Gemini OpenAI-compatible, /models works at same base
    if (base.endsWith('/v1')) endpoint = base + '/models';
    else endpoint = base + '/models';
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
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
  return { ok: true, models };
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
    let endpoint = baseUrl;
    if (endpoint.endsWith('/messages')) {
      // ok
    } else if (endpoint.endsWith('/v1')) {
      endpoint = endpoint + '/messages';
    } else {
      endpoint = endpoint + '/v1/messages';
    }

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
  let endpoint = baseUrl;
  if (endpoint.endsWith('/chat/completions')) {
    // ok
  } else {
    endpoint = endpoint + '/chat/completions';
  }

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
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const { provider, urlObj, headers, body } = buildRequestOptions(payload);
  const isHttps = urlObj.protocol === 'https:';
  const lib = isHttps ? https : http;
  const bodyStr = JSON.stringify(body);
  headers['Content-Length'] = Buffer.byteLength(bodyStr);

  return new Promise((resolve, reject) => {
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
      const status = res.statusCode || 0;
      const contentType = String(res.headers['content-type'] || '').toLowerCase();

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

            // OpenAI-compatible delta
            const choice = parsed?.choices?.[0];
            const deltaObj = choice?.delta || null;
            if (deltaObj && typeof deltaObj === 'object') {
              const reasoning = deltaObj.reasoning_content || deltaObj.reasoning || deltaObj.thinking;
              if (typeof reasoning === 'string' && reasoning.length > 0) {
                fullReasoning += reasoning;
                event.sender.send('chat:chunk', { requestId, reasoning, done: false });
              }
              const delta = deltaObj.content;
              if (typeof delta === 'string' && delta.length > 0) {
                fullText += delta;
                event.sender.send('chat:chunk', { requestId, delta, done: false });
              }
              if (typeof delta === 'string' || typeof reasoning === 'string') continue;
            }

            // OpenAI-compatible full message
            const msg = choice?.message?.content;
            if (typeof msg === 'string' && msg.length > 0 && fullText.length === 0) {
              fullText = msg;
              event.sender.send('chat:chunk', { requestId, delta: msg, done: false });
              continue;
            }

            // Anthropic content_block_delta
            if (parsed?.type === 'content_block_delta') {
              const d = parsed?.delta || {};
              if (d.type === 'thinking_delta' && typeof d.thinking === 'string') {
                fullReasoning += d.thinking;
                event.sender.send('chat:chunk', { requestId, reasoning: d.thinking, done: false });
                continue;
              }
              if (d.type === 'text_delta' && typeof d.text === 'string') {
                fullText += d.text;
                event.sender.send('chat:chunk', { requestId, delta: d.text, done: false });
                continue;
              }
              if (typeof d.text === 'string' && d.text) {
                fullText += d.text;
                event.sender.send('chat:chunk', { requestId, delta: d.text, done: false });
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
                  event.sender.send('chat:chunk', { requestId, delta, done: false });
                }
              } catch { /* ignore */ }
            }
          } else {
            try {
              const parsed = JSON.parse(trimmed);
              if (status >= 400) {
                const errMsg = parsed?.error?.message || parsed?.message || JSON.stringify(parsed);
                reject(new Error(`API error (${status}): ${errMsg}`));
                return;
              }
              const msg = parsed?.choices?.[0]?.message?.content;
              if (typeof msg === 'string' && fullText.length === 0) {
                fullText = msg;
                event.sender.send('chat:chunk', { requestId, delta: msg, done: false });
              }
              if (!msg && Array.isArray(parsed?.content) && fullText.length === 0) {
                const text = parsed.content.filter(p => p && p.type === 'text' && typeof p.text === 'string').map(p => p.text).join('');
                const thinking = parsed.content.filter(p => p && p.type === 'thinking' && typeof p.thinking === 'string').map(p => p.thinking).join('');
                if (thinking) {
                  fullReasoning += thinking;
                  event.sender.send('chat:chunk', { requestId, reasoning: thinking, done: false });
                }
                if (text) {
                  fullText = text;
                  event.sender.send('chat:chunk', { requestId, delta: text, done: false });
                }
              }
            } catch {
              if (status >= 400) {
                reject(new Error(`API error (${status}): ${trimmed.slice(0, 500)}`));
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
          reject(new Error(`API error (${status})${msg ? ': ' + msg.slice(0, 500) : ''}`));
          return;
        }

        event.sender.send('chat:chunk', { requestId, delta: '', reasoning: '', done: true });
        resolve({ requestId, ok: true, status, text: fullText, reasoning: fullReasoning, provider });
      });
    });

    req.on('error', (err) => reject(err));
    req.write(bodyStr);
    req.end();
  });
}

ipcMain.handle('chat:request', async (event, payload) => {
  return await requestChatCompletion(event, payload);
});
