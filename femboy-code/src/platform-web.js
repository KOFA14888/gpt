/**
 * Platform adapter for non-Electron environments (Android/Web via Capacitor).
 * Provides a window.femboy API compatible with the Electron preload.
 * This file is loaded only when window.femboy is not already defined.
 */
(function () {
  if (window.femboy) return;

  const IS_CAPACITOR = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const STORAGE_KEY = 'femboy_code_config_v1';
  const VFS_KEY = 'femboy_code_vfs_v1';
  // Keep the web/Android adapter version in one obvious constant (the desktop
  // build reads package.json instead).
  const APP_VERSION = '1.3.24-android-test';

  // Windows 7/8 report 6.1/6.2/6.3 in the user agent; 10 and 11 both say 10.
  function detectOsFromUserAgent() {
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    const base = { release: '', arch: '', legacy: false, generation: 0 };
    if (/Windows NT 6\.1/.test(ua)) return { ...base, platform: 'win32', name: 'Windows 7', legacy: true, generation: 6 };
    if (/Windows NT 6\.2/.test(ua)) return { ...base, platform: 'win32', name: 'Windows 8', legacy: true, generation: 6 };
    if (/Windows NT 6\.3/.test(ua)) return { ...base, platform: 'win32', name: 'Windows 8.1', legacy: true, generation: 6 };
    if (/Windows NT 10/.test(ua)) return { ...base, platform: 'win32', name: 'Windows 10/11', generation: 10 };
    if (/Android/.test(ua)) return { ...base, platform: 'android', name: 'Android' };
    if (/Mac OS X/.test(ua)) return { ...base, platform: 'darwin', name: 'macOS' };
    if (/Linux/.test(ua)) return { ...base, platform: 'linux', name: 'Linux' };
    return { ...base, platform: 'web', name: 'Web' };
  }

  function safeJsonParse(s, fallback) {
    try { return JSON.parse(s); } catch { return fallback; }
  }

  function loadConfig() {
    return safeJsonParse(localStorage.getItem(STORAGE_KEY) || '{}', {});
  }
  function saveConfig(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data || {}));
  }

  // ----------------------------
  // Virtual filesystem (per project path)
  // ----------------------------
  function loadVfs() {
    return safeJsonParse(localStorage.getItem(VFS_KEY) || '{}', {});
  }
  function saveVfs(vfs) {
    try {
      localStorage.setItem(VFS_KEY, JSON.stringify(vfs || {}));
    } catch (e) {
      // If storage is full, keep in-memory only.
      window.__FEMBOY_VFS_MEM__ = vfs || {};
      console.warn('VFS save failed:', e);
    }
  }
  function getVfs() {
    if (window.__FEMBOY_VFS_MEM__ && typeof window.__FEMBOY_VFS_MEM__ === 'object') return window.__FEMBOY_VFS_MEM__;
    const v = loadVfs();
    window.__FEMBOY_VFS_MEM__ = v;
    return v;
  }
  function persistVfs() { saveVfs(getVfs()); }

  function normPath(p) {
    let s = String(p || '').replace(/\\/g, '/').trim();
    if (!s) return '.';
    s = s.replace(/\/+/g, '/');
    if (s.length > 1 && s.endsWith('/')) s = s.slice(0, -1);
    if (s.startsWith('./')) s = s.slice(2);
    return s || '.';
  }
  function joinPath(base, p) {
    const b = normPath(base);
    const n = normPath(p);
    if (!n || n === '.') return b;
    if (n.startsWith('/')) return normPath(n);
    if (b === '.' || !b) return n;
    return normPath(b + '/' + n);
  }
  function resolveProjectPath(projectPath, p) {
    const root = normPath(projectPath || '/workspace');
    const target = normPath(p || '.');
    if (target === '.' || target === '') return root;
    if (target.startsWith('/')) {
      // keep inside root
      const rel = target.replace(/^\/+/, '');
      return normPath(root + '/' + rel);
    }
    return normPath(root + '/' + target);
  }
  function relToProject(projectPath, fullPath) {
    const root = normPath(projectPath || '/workspace');
    const full = normPath(fullPath);
    if (full === root) return '.';
    if (full.startsWith(root + '/')) return full.slice(root.length + 1);
    return full;
  }
  function ensureDir(projectPath, dirPath) {
    const vfs = getVfs();
    const full = resolveProjectPath(projectPath, dirPath);
    vfs[full] = vfs[full] || { type: 'dir' };
    vfs[full].type = 'dir';
    // ensure parents
    const root = normPath(projectPath || '/workspace');
    let cur = root;
    vfs[cur] = vfs[cur] || { type: 'dir' };
    const rel = full.startsWith(root + '/') ? full.slice(root.length + 1) : '';
    if (rel) {
      for (const part of rel.split('/').filter(Boolean)) {
        cur = normPath(cur + '/' + part);
        vfs[cur] = vfs[cur] || { type: 'dir' };
        vfs[cur].type = 'dir';
      }
    }
    persistVfs();
    return full;
  }
  function writeFileVfs(projectPath, filePath, content) {
    const vfs = getVfs();
    const full = resolveProjectPath(projectPath, filePath);
    const parent = full.split('/').slice(0, -1).join('/') || '/';
    ensureDir(projectPath, parent.replace(normPath(projectPath || '/workspace'), '.') || '.');
    vfs[full] = { type: 'file', content: String(content ?? ''), updatedAt: new Date().toISOString() };
    persistVfs();
    return { ok: true, path: relToProject(projectPath, full) };
  }
  function readFileVfs(projectPath, filePath, maxBytes) {
    const vfs = getVfs();
    const full = resolveProjectPath(projectPath, filePath);
    const node = vfs[full];
    if (!node || node.type !== 'file') {
      throw new Error(`Файл не найден: ${relToProject(projectPath, full)}`);
    }
    let content = String(node.content ?? '');
    const limit = Math.max(1024, Math.min(Number(maxBytes) || 200000, 2000000));
    let truncated = false;
    if (content.length > limit) { content = content.slice(0, limit); truncated = true; }
    return { ok: true, path: relToProject(projectPath, full), content, truncated };
  }
  function listDirVfs(projectPath, dirPath, depth) {
    const vfs = getVfs();
    const root = normPath(projectPath || '/workspace');
    const full = resolveProjectPath(projectPath, dirPath);
    const node = vfs[full];
    if (node && node.type === 'file') {
      return { ok: true, path: relToProject(projectPath, full), entries: [{ name: full.split('/').pop(), path: relToProject(projectPath, full), type: 'file' }] };
    }
    // auto-create root
    if (!node) ensureDir(projectPath, dirPath);
    const maxDepth = Math.max(0, Math.min(Number(depth) || 1, 4));
    const out = [];
    const seen = new Set();
    function walk(dirFull, relBase, d) {
      if (d < 0) return;
      for (const [k, val] of Object.entries(getVfs())) {
        if (!k.startsWith(dirFull + '/')) continue;
        const rest = k.slice(dirFull.length + 1);
        if (!rest) continue;
        const parts = rest.split('/').filter(Boolean);
        if (parts.length === 0) continue;
        if (parts.length === 1) {
          const name = parts[0];
          const childFull = dirFull + '/' + name;
          const childRel = relBase === '.' ? name : relBase + '/' + name;
          const key = childRel;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({ name, path: childRel, type: val.type === 'dir' ? 'dir' : 'file' });
          if (val.type === 'dir' && d > 0) walk(childFull, childRel, d - 1);
        } else if (d > 0) {
          // intermediate dir may not exist explicitly
          const name = parts[0];
          const childFull = dirFull + '/' + name;
          const childRel = relBase === '.' ? name : relBase + '/' + name;
          if (!seen.has(childRel)) {
            seen.add(childRel);
            out.push({ name, path: childRel, type: 'dir' });
            walk(childFull, childRel, d - 1);
          }
        }
      }
    }
    walk(full, normPath(dirPath || '.'), maxDepth);
    out.sort((a,b) => (a.type === b.type ? a.path.localeCompare(b.path) : (a.type === 'dir' ? -1 : 1)));
    return { ok: true, path: relToProject(projectPath, full), entries: out };
  }
  function editFileVfs(projectPath, filePath, oldText, newText, replaceAll) {
    const file = readFileVfs(projectPath, filePath, 2000000);
    const content = String(file.content ?? '');
    const oldS = String(oldText ?? '');
    const newS = String(newText ?? '');
    if (!oldS) throw new Error('oldText is empty');
    if (!content.includes(oldS)) throw new Error('oldText not found in file');
    let next;
    if (replaceAll) {
      next = content.split(oldS).join(newS);
    } else {
      const idx = content.indexOf(oldS);
      next = content.slice(0, idx) + newS + content.slice(idx + oldS.length);
    }
    writeFileVfs(projectPath, filePath, next);
    return { ok: true, path: relToProject(projectPath, resolveProjectPath(projectPath, filePath)) };
  }
  function searchVfs(projectPath, dirPath, query, maxResults) {
    const root = resolveProjectPath(projectPath, dirPath || '.');
    const q = String(query || '').toLowerCase();
    const limit = Math.max(1, Math.min(Number(maxResults) || 30, 200));
    const results = [];
    if (!q) return { ok: true, results };
    const vfs = getVfs();
    for (const [full, node] of Object.entries(vfs)) {
      if (!full.startsWith(root)) continue;
      if (!node || node.type !== 'file') continue;
      const rel = relToProject(projectPath, full);
      const content = String(node.content ?? '');
      const lines = content.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(q)) {
          results.push({ path: rel, line: i + 1, text: lines[i].slice(0, 400) });
          if (results.length >= limit) return { ok: true, results };
        }
      }
    }
    return { ok: true, results };
  }
  function runCommandVfs(projectPath, command, cwd) {
    const cmd = String(command || '').trim();
    const root = normPath(projectPath || '/workspace');
    const workDir = resolveProjectPath(projectPath, cwd || '.');
    if (!cmd) return { ok: false, error: 'Empty command' };

    // Minimal shell-like commands for Android test mode.
    const parts = cmd.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const bin = parts[0] || '';
    const args = parts.slice(1).map(s => s.replace(/^['"]|['"]$/g, ''));
    try {
      if (bin === 'pwd') return { ok: true, stdout: workDir + '\n', stderr: '', exitCode: 0 };
      if (bin === 'ls') {
        const target = args[0] || '.';
        const list = listDirVfs(projectPath, target === '.' ? relToProject(projectPath, workDir) : target, 1);
        return { ok: true, stdout: (list.entries || []).map(e => e.type === 'dir' ? e.name + '/' : e.name).join('\n') + (list.entries?.length ? '\n' : ''), stderr: '', exitCode: 0 };
      }
      if (bin === 'cat') {
        if (!args[0]) return { ok: false, error: 'cat: missing file', exitCode: 1 };
        const f = readFileVfs(projectPath, args[0], 200000);
        return { ok: true, stdout: f.content, stderr: '', exitCode: 0 };
      }
      if (bin === 'echo') {
        return { ok: true, stdout: args.join(' ') + '\n', stderr: '', exitCode: 0 };
      }
      if (bin === 'mkdir') {
        const target = args.filter(a => a !== '-p')[0] || '';
        if (!target) return { ok: false, error: 'mkdir: missing path', exitCode: 1 };
        ensureDir(projectPath, target);
        return { ok: true, stdout: '', stderr: '', exitCode: 0 };
      }
      if (bin === 'rm') {
        const target = args.filter(a => !a.startsWith('-'))[0] || '';
        if (!target) return { ok: false, error: 'rm: missing path', exitCode: 1 };
        const vfs = getVfs();
        const full = resolveProjectPath(projectPath, target);
        let count = 0;
        for (const k of Object.keys(vfs)) {
          if (k === full || k.startsWith(full + '/')) { delete vfs[k]; count++; }
        }
        persistVfs();
        return { ok: true, stdout: '', stderr: count ? '' : 'not found', exitCode: count ? 0 : 1 };
      }
      return {
        ok: false,
        stdout: '',
        stderr: `Команда "${bin}" не поддерживается в Android-тестовой версии. Доступны базовые команды: pwd, ls, cat, echo, mkdir, rm. Для полного shell-нужен desktop/серверный рантайм.`,
        exitCode: 127
      };
    } catch (e) {
      return { ok: false, stdout: '', stderr: String(e?.message || e), exitCode: 1 };
    }
  }

  // ----------------------------
  // HTTP helpers (models/chat)
  // ----------------------------
  function normalizeBaseUrl(url) { return String(url || '').trim().replace(/\/+$/, ''); }
  function detectProvider(payload) {
    const explicit = String(payload?.provider || '').trim().toLowerCase();
    if (explicit === 'anthropic') return 'anthropic';
    if (explicit === 'openai-compatible' || explicit === 'openai') return 'openai-compatible';
    const base = normalizeBaseUrl(payload?.baseUrl).toLowerCase();
    if (base.includes('anthropic.com')) return 'anthropic';
    return 'openai-compatible';
  }
  function ensureProjectWorkspace() {
    const vfs = getVfs();
    const root = '/workspace';
    vfs[root] = vfs[root] || { type: 'dir' };
    persistVfs();
    return root;
  }

  async function doFetch(url, options) {
    // CapacitorHttp patches global fetch on native when enabled; this still works.
    const res = await fetch(url, options);
    return res;
  }

  function buildHeadersForModels(provider, apiKey) {
    const headers = { 'Content-Type': 'application/json' };
    if (provider === 'anthropic') {
      headers['x-api-key'] = apiKey;
      headers['anthropic-version'] = '2023-06-01';
    } else {
      if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
    }
    return headers;
  }

  function extractModelsFromResponse(parsed) {
    if (!parsed) return [];
    let items = [];
    if (Array.isArray(parsed.data)) items = parsed.data;
    else if (Array.isArray(parsed.models)) items = parsed.models;
    else if (Array.isArray(parsed)) items = parsed;
    const names = [];
    for (const item of items) {
      if (typeof item === 'string') { names.push(item); continue; }
      if (!item || typeof item !== 'object') continue;
      const id = item.id || item.name || item.model || item.slug;
      if (typeof id === 'string' && id.trim()) names.push(id.trim());
    }
    return [...new Set(names)].sort((a, b) => a.localeCompare(b));
  }

  async function listModels(payload) {
    const provider = detectProvider(payload);
    const baseUrl = normalizeBaseUrl(payload?.baseUrl);
    const apiKey = String(payload?.apiKey || '').trim();
    if (!baseUrl) throw new Error('API base URL is missing.');
    let endpoint;
    if (provider === 'anthropic') {
      endpoint = baseUrl.endsWith('/v1') ? baseUrl + '/models' : baseUrl + '/v1/models';
      endpoint = endpoint.replace(/\/v1\/v1\//g, '/v1/');
    } else {
      endpoint = baseUrl.endsWith('/v1') ? baseUrl + '/models' : baseUrl + '/models';
    }
    const res = await doFetch(endpoint, { method: 'GET', headers: buildHeadersForModels(provider, apiKey) });
    const text = await res.text();
    let parsed = null;
    try { parsed = JSON.parse(text); } catch {}
    if (!res.ok) {
      const msg = parsed?.error?.message || parsed?.message || text.slice(0, 400);
      throw new Error(`Models request failed (${res.status}): ${msg}`);
    }
    if (!parsed) throw new Error('Не удалось разобрать список моделей (ответ не JSON).');
    return { ok: true, models: extractModelsFromResponse(parsed) };
  }

  function buildRequest(payload) {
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
      if (endpoint.endsWith('/messages')) { /* ok */ }
      else if (endpoint.endsWith('/v1')) endpoint = endpoint + '/messages';
      else endpoint = endpoint + '/v1/messages';
      const systemParts = [];
      const outMessages = [];
      for (const m of messages) {
        if (!m || typeof m !== 'object') continue;
        const role = m.role;
        const content = m.content;
        if (role === 'system') { const sysText = typeof content === 'string' ? content : ''; if (sysText.trim()) systemParts.push(sysText); continue; }
        if (role !== 'user' && role !== 'assistant') continue;
        if (Array.isArray(content)) {
          const parts = [];
          for (const part of content) {
            if (!part || typeof part !== 'object') continue;
            if (part.type === 'text') parts.push({ type: 'text', text: String(part.text || '') });
            else if (part.type === 'image_url') {
              const url = part.image_url?.url || part.image_url || '';
              if (typeof url === 'string' && url.startsWith('data:')) {
                const match = url.match(/^data:([^;]+);base64,(.*)$/);
                if (match) parts.push({ type: 'image', source: { type: 'base64', media_type: match[1], data: match[2] } });
              } else if (typeof url === 'string' && url.startsWith('http')) {
                parts.push({ type: 'image', source: { type: 'url', url } });
              }
            } else if (part.type === 'image' && part.source) parts.push(part);
          }
          outMessages.push({ role, content: parts.length ? parts : [{ type: 'text', text: '' }] });
        } else {
          outMessages.push({ role, content: typeof content === 'string' ? content : '' });
        }
      }
      if (outMessages.length === 0) throw new Error('No messages to send.');
      const body = { model, messages: outMessages, max_tokens: 8192, temperature, stream };
      const system = systemParts.join('\n\n').trim();
      if (system) body.system = system;
      return { provider, endpoint, headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' }, body };
    }

    let endpoint = baseUrl;
    if (!endpoint.endsWith('/chat/completions')) endpoint = endpoint + '/chat/completions';
    const normalized = messages
      .filter(m => m && (m.role === 'system' || m.role === 'user' || m.role === 'assistant'))
      .map(m => Array.isArray(m.content) ? ({ role: m.role, content: m.content }) : ({ role: m.role, content: typeof m.content === 'string' ? m.content : '' }));
    const body = { model, messages: normalized, temperature, stream };
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
    return { provider, endpoint, headers, body };
  }

  async function requestOnce(payload) {
    const { provider, endpoint, headers, body } = buildRequest(payload);
    body.stream = false;
    const res = await doFetch(endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
    const raw = await res.text();
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch {}
    if (!res.ok) {
      const msg = parsed?.error?.message || parsed?.message || raw.slice(0, 500) || `HTTP ${res.status}`;
      throw new Error(`API error (${res.status}): ${msg}`);
    }
    return { ok: true, status: res.status, data: parsed, raw };
  }

  // Streaming (SSE) for chat:request
  // Abort plumbing for the web/Android adapter so "stop" behaves like desktop.
  let activeStreamController = null;

  async function requestStream(payload, onChunk) {
    const { provider, endpoint, headers, body } = buildRequest(payload);
    body.stream = true;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    activeStreamController = controller;
    const opts = { method: 'POST', headers, body: JSON.stringify(body) };
    if (controller) opts.signal = controller.signal;
    const res = await doFetch(endpoint, opts);
    if (!res.ok) {
      const raw = await res.text();
      let parsed = null; try { parsed = JSON.parse(raw); } catch {}
      const msg = parsed?.error?.message || parsed?.message || raw.slice(0, 500) || `HTTP ${res.status}`;
      throw new Error(`API error (${res.status}): ${msg}`);
    }
    const reader = res.body && res.body.getReader ? res.body.getReader() : null;
    let fullText = '';
    let fullReasoning = '';
    const usage = { prompt: 0, completion: 0, cached: 0 };
    const requestId = String(payload?.requestId || '').trim()
      || `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    if (!reader) {
      // fallback: no streaming body
      const raw = await res.text();
      let parsed = null;
      try {
        parsed = JSON.parse(raw);
        const msg = parsed?.choices?.[0]?.message?.content || '';
        if (msg) { fullText = msg; onChunk({ requestId, delta: msg, done: false }); }
      } catch { fullText = raw; onChunk({ requestId, delta: raw, done: false }); }
      const u = parsed?.usage || parsed?.usageMetadata || null;
      const fallbackUsage = u ? {
        prompt: Number(u.prompt_tokens ?? u.input_tokens ?? u.promptTokenCount ?? 0) || 0,
        completion: Number(u.completion_tokens ?? u.output_tokens ?? u.candidatesTokenCount ?? 0) || 0,
        cached: Number(u.prompt_tokens_details?.cached_tokens ?? u.cache_read_input_tokens ?? 0) || 0
      } : null;
      onChunk({ requestId, delta: '', reasoning: '', done: true, usage: fallbackUsage });
      return { requestId, ok: true, status: res.status, text: fullText, reasoning: fullReasoning, provider, usage: fallbackUsage };
    }
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    function handleLine(line) {
      const trimmed = line.trimEnd();
      if (!trimmed || !trimmed.startsWith('data:')) return;
      const data = trimmed.slice(5).trim();
      if (!data || data === '[DONE]') return;
      let parsed;
      try { parsed = JSON.parse(data); } catch { return; }

      const u = parsed?.usage;
      if (u && typeof u === 'object') {
        usage.prompt = Number(u.prompt_tokens ?? u.input_tokens ?? usage.prompt) || usage.prompt;
        usage.completion = Number(u.completion_tokens ?? u.output_tokens ?? usage.completion) || usage.completion;
        usage.cached = Number(u.prompt_tokens_details?.cached_tokens ?? u.cache_read_input_tokens ?? usage.cached) || usage.cached;
      }
      if (parsed?.type === 'message_start' && parsed?.message?.usage) {
        usage.prompt = Number(parsed.message.usage.input_tokens ?? usage.prompt) || usage.prompt;
        usage.cached = Number(parsed.message.usage.cache_read_input_tokens ?? usage.cached) || usage.cached;
      }
      if (parsed?.type === 'message_delta' && parsed?.usage) {
        usage.completion = Number(parsed.usage.output_tokens ?? usage.completion) || usage.completion;
      }

      const choice = parsed?.choices?.[0];
      const deltaObj = choice?.delta || null;
      if (deltaObj && typeof deltaObj === 'object') {
        const reasoning = deltaObj.reasoning_content || deltaObj.reasoning || deltaObj.thinking;
        if (typeof reasoning === 'string' && reasoning.length > 0) { fullReasoning += reasoning; onChunk({ requestId, reasoning, done: false }); }
        const delta = deltaObj.content;
        if (typeof delta === 'string' && delta.length > 0) { fullText += delta; onChunk({ requestId, delta, done: false }); }
        return;
      }
      const msg = choice?.message?.content;
      if (typeof msg === 'string' && msg.length > 0 && fullText.length === 0) { fullText = msg; onChunk({ requestId, delta: msg, done: false }); return; }
      if (parsed?.type === 'content_block_delta') {
        const d = parsed?.delta || {};
        if (d.type === 'thinking_delta' && typeof d.thinking === 'string') { fullReasoning += d.thinking; onChunk({ requestId, reasoning: d.thinking, done: false }); return; }
        if ((d.type === 'text_delta' || typeof d.text === 'string') && typeof d.text === 'string' && d.text) { fullText += d.text; onChunk({ requestId, delta: d.text, done: false }); return; }
      }
    }
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const line of lines) handleLine(line);
    }
    if (buffer.trim()) handleLine(buffer);
    const finalUsage = (usage.prompt || usage.completion || usage.cached) ? { ...usage } : null;
    onChunk({ requestId, delta: '', reasoning: '', done: true, usage: finalUsage });
    return { requestId, ok: true, status: res.status, text: fullText, reasoning: fullReasoning, provider, usage: finalUsage };
  }

  const chatChunkListeners = new Set();

  document.documentElement.classList.add('platform-web');
  if (IS_CAPACITOR) document.documentElement.classList.add('platform-capacitor');

  window.femboy = {
    __platform: IS_CAPACITOR ? 'android' : 'web',
    window: {
      minimize: async () => {},
      maximize: async () => {},
      close: async () => { window.close(); },
      isMaximized: async () => false,
      onMaximizedChange: (_cb) => () => {}
    },
    app: {
      getInfo: async () => ({
        version: APP_VERSION.replace('-android-test', ''),
        platform: IS_CAPACITOR ? 'android' : 'web',
        isPortable: false,
        // No Node here: the best we can do is the user-agent string.
        os: detectOsFromUserAgent()
      }),
      setZoomFactor: async (factor) => {
        const n = Math.min(1.3, Math.max(0.8, Number(factor) || 1));
        document.documentElement.style.zoom = String(n);
        return n;
      }
    },
    config: {
      get: async () => loadConfig(),
      set: async (data) => { const next = { ...loadConfig(), ...(data || {}) }; saveConfig(next); return next; }
    },
    shell: {
      openExternal: async (url) => { if (typeof url === 'string' && /^https?:/i.test(url)) window.open(url, '_blank', 'noopener'); }
    },
    dialog: {
      pickFolder: async () => {
        // Android/web: use an in-app workspace folder.
        const root = ensureProjectWorkspace();
        const name = prompt('Имя папки проекта (будет создана во внутреннем хранилище):', 'my-project');
        if (name === null) return null;
        const clean = String(name || '').trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-').slice(0, 60) || 'project';
        const full = root + '/' + clean;
        ensureDir(root, clean);
        return full;
      }
    },
    backgrounds: {
      list: async () => []
    },
    models: {
      list: async (payload) => listModels(payload)
    },
    fs: {
      listDir: async ({ projectPath, path, depth }) => listDirVfs(projectPath || ensureProjectWorkspace(), path || '.', depth || 1),
      readFile: async ({ projectPath, path, maxBytes }) => readFileVfs(projectPath || ensureProjectWorkspace(), path, maxBytes),
      writeFile: async ({ projectPath, path, content }) => writeFileVfs(projectPath || ensureProjectWorkspace(), path, content),
      editFile: async ({ projectPath, path, oldText, newText, replaceAll }) => editFileVfs(projectPath || ensureProjectWorkspace(), path, oldText, newText, replaceAll),
      search: async ({ projectPath, path, query, maxResults }) => searchVfs(projectPath || ensureProjectWorkspace(), path || '.', query || '', maxResults || 30),
      runCommand: async ({ projectPath, command, cwd }) => runCommandVfs(projectPath || ensureProjectWorkspace(), command || '', cwd || '.')
    },
    updates: {
      check: async () => {
        // Android test build: report current version, no auto-install.
        return { ok: true, hasUpdate: false, currentVersion: APP_VERSION, latestVersion: APP_VERSION, message: 'Android тестовая версия (проверка обновлений через GitHub Releases).' };
      },
      install: async () => ({ ok: false, message: 'На Android обновление устанавливается вручную из GitHub Releases.' }),
      onProgress: (_cb) => () => {}
    },
    chat: {
      request: async (payload) => requestStream(payload, (data) => { for (const cb of chatChunkListeners) { try { cb(data); } catch {} } }),
      requestOnce: async (payload) => requestOnce(payload),
      abort: async () => {
        if (activeStreamController) {
          try { activeStreamController.abort(); } catch {}
          activeStreamController = null;
          return { ok: true };
        }
        return { ok: false };
      },
      onChunk: (callback) => { chatChunkListeners.add(callback); return () => chatChunkListeners.delete(callback); }
    }
  };
})();
