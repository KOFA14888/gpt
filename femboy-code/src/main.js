const { app, BrowserWindow, ipcMain, shell, nativeTheme } = require('electron');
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

// Open external
ipcMain.handle('shell:openExternal', (_e, url) => {
  if (typeof url === 'string' && (url.startsWith('http:') || url.startsWith('https:'))) {
    return shell.openExternal(url);
  }
});

// List local background images from assets/backgrounds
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
    // Anthropic Messages API
    let endpoint = baseUrl;
    if (endpoint.endsWith('/messages')) {
      // full endpoint already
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
      const content = typeof m.content === 'string' ? m.content : '';
      if (role === 'system') {
        if (content.trim()) systemParts.push(content);
        continue;
      }
      if (role === 'user' || role === 'assistant') {
        outMessages.push({ role, content });
      }
    }

    // Anthropic requires at least one message; also ensure alternation starts properly.
    if (outMessages.length === 0) {
      throw new Error('No messages to send.');
    }

    const body = {
      model,
      messages: outMessages,
      max_tokens: 4096,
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
    // already full
  } else {
    endpoint = endpoint + '/chat/completions';
  }

  const body = {
    model,
    messages: messages.map(m => ({
      role: m.role,
      content: typeof m.content === 'string' ? m.content : ''
    })).filter(m => m.role === 'system' || m.role === 'user' || m.role === 'assistant'),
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
      let errorBody = '';
      const status = res.statusCode || 0;
      const contentType = String(res.headers['content-type'] || '').toLowerCase();

      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        // If it's clearly an error JSON response (non-200), accumulate for message.
        if (status >= 400 && !contentType.includes('text/event-stream')) {
          errorBody += chunk;
          if (errorBody.length > 8000) errorBody = errorBody.slice(0, 8000);
          return;
        }

        buffer += chunk;

        // SSE parsing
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
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (typeof delta === 'string' && delta.length > 0) {
              fullText += delta;
              event.sender.send('chat:chunk', { requestId, delta, done: false });
              continue;
            }

            // OpenAI-compatible full message
            const msg = parsed?.choices?.[0]?.message?.content;
            if (typeof msg === 'string' && msg.length > 0 && fullText.length === 0) {
              fullText = msg;
              event.sender.send('chat:chunk', { requestId, delta: msg, done: false });
              continue;
            }

            // Anthropic content_block_delta
            if (parsed?.type === 'content_block_delta') {
              const t = parsed?.delta?.text;
              if (typeof t === 'string' && t.length > 0) {
                fullText += t;
                event.sender.send('chat:chunk', { requestId, delta: t, done: false });
              }
              continue;
            }

            // Anthropic error inside stream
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
        // Flush remaining buffer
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
                  (parsed?.type === 'content_block_delta' ? parsed?.delta?.text : null) ||
                  (Array.isArray(parsed?.content) ? parsed.content.map(c => c?.text || '').join('') : null);
                if (typeof delta === 'string' && delta.length > 0) {
                  fullText += delta;
                  event.sender.send('chat:chunk', { requestId, delta, done: false });
                }
              } catch { /* ignore */ }
            }
          } else {
            // Maybe a plain JSON response (non-streaming or error)
            try {
              const parsed = JSON.parse(trimmed);
              if (status >= 400) {
                const errMsg = parsed?.error?.message || parsed?.message || JSON.stringify(parsed);
                reject(new Error(`API error (${status}): ${errMsg}`));
                return;
              }
              // OpenAI non-streaming
              const msg = parsed?.choices?.[0]?.message?.content;
              if (typeof msg === 'string' && fullText.length === 0) {
                fullText = msg;
                event.sender.send('chat:chunk', { requestId, delta: msg, done: false });
              }
              // Anthropic non-streaming
              if (!msg && Array.isArray(parsed?.content) && fullText.length === 0) {
                const text = parsed.content
                  .filter(p => p && p.type === 'text' && typeof p.text === 'string')
                  .map(p => p.text)
                  .join('');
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

        event.sender.send('chat:chunk', { requestId, delta: '', done: true });
        resolve({ requestId, ok: true, status, text: fullText, provider });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(bodyStr);
    req.end();
  });
}

ipcMain.handle('chat:request', async (event, payload) => {
  return await requestChatCompletion(event, payload);
});
