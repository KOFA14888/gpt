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
    width: 1360,
    height: 860,
    minWidth: 980,
    minHeight: 640,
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

// Chat completion proxy (streaming) to avoid CORS issues.
// Sends chunks back via event channel.
ipcMain.handle('chat:request', async (event, payload) => {
  const { baseUrl, apiKey, body } = payload || {};
  if (!baseUrl || typeof baseUrl !== 'string') {
    throw new Error('API base URL is missing.');
  }

  const urlStr = baseUrl.replace(/\/+$/, '') + '/chat/completions';
  const urlObj = new URL(urlStr);
  const isHttps = urlObj.protocol === 'https:';
  const lib = isHttps ? https : http;

  const bodyStr = JSON.stringify(body);
  const headers = {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(bodyStr)
  };
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  return await new Promise((resolve, reject) => {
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
      const status = res.statusCode || 0;

      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        buffer += chunk;

        // SSE parsing
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          if (!trimmed.startsWith('data:')) continue;
          const data = trimmed.slice(5).trim();
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data);
            // OpenAI-style delta
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (typeof delta === 'string' && delta.length > 0) {
              fullText += delta;
              event.sender.send('chat:chunk', { requestId, delta, done: false });
            } else {
              // Some providers return full message
              const msg = parsed?.choices?.[0]?.message?.content;
              if (typeof msg === 'string' && msg.length > 0 && fullText.length === 0) {
                fullText = msg;
                event.sender.send('chat:chunk', { requestId, delta: msg, done: false });
              }
            }
          } catch {
            // Non-JSON data line; ignore
          }
        }
      });

      res.on('end', () => {
        // Try to parse any remaining buffer as a full JSON response (non-streaming fallback)
        if (buffer.trim()) {
          const trimmed = buffer.trim();
          if (trimmed.startsWith('data:')) {
            const data = trimmed.slice(5).trim();
            if (data && data !== '[DONE]') {
              try {
                const parsed = JSON.parse(data);
                const delta = parsed?.choices?.[0]?.delta?.content || parsed?.choices?.[0]?.message?.content;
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
            } catch {
              if (status >= 400) {
                reject(new Error(`API error (${status}): ${trimmed.slice(0, 500)}`));
                return;
              }
            }
          }
        }

        if (status >= 400 && fullText.length === 0) {
          reject(new Error(`API error (${status})`));
          return;
        }

        event.sender.send('chat:chunk', { requestId, delta: '', done: true });
        resolve({ requestId, ok: true, status, text: fullText });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(bodyStr);
    req.end();
  });
});
