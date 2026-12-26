// Flux Autonomous AI — Local Open-Source Engine Manager, Model Hub & Real Account Session Vault
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFile } = require('child_process');
const { session, BrowserWindow } = require('electron');

const AGENT_PARTITION = 'persist:flux-agent';

// Curated best free downloadable non-API open-source models (via local Ollama)
const CURATED_MODELS = [
  { id: 'qwen3:8b', name: 'Qwen 3 8B', size: '5.2 GB', ram: '8 GB+', badge: 'Best Agent', vision: false, desc: 'Top open-source tool-calling & autonomous web reasoning.' },
  { id: 'qwen3:4b', name: 'Qwen 3 4B', size: '2.6 GB', ram: '6 GB+', badge: 'Fast Agent', vision: false, desc: 'Snappy multi-step web agent for lighter Macs.' },
  { id: 'qwen3:1.7b', name: 'Qwen 3 1.7B', size: '1.4 GB', ram: '4 GB+', badge: 'Ultra-Light', vision: false, desc: 'Instant low-disk autonomous assistant.' },
  { id: 'gemma3:4b', name: 'Gemma 3 4B', size: '3.3 GB', ram: '6 GB+', badge: 'Vision + Fast', vision: true, desc: 'Sees live screenshots of websites + fast reasoning.' },
  { id: 'qwen2.5vl:7b', name: 'Qwen 2.5 VL 7B', size: '6.0 GB', ram: '8 GB+', badge: 'Pro Vision', vision: true, desc: 'High-accuracy screen reading, UI vision & browsing.' },
  { id: 'deepseek-r1:8b', name: 'DeepSeek R1 8B', size: '4.9 GB', ram: '8 GB+', badge: 'Reasoning', vision: false, desc: 'Deep step-by-step thinking for complex research.' },
  { id: 'llama3.1:8b', name: 'Llama 3.1 8B', size: '4.9 GB', ram: '8 GB+', badge: 'All-Round', vision: false, desc: 'Reliable open-weight general assistant & tool use.' },
  { id: 'qwen2.5-coder:7b', name: 'Qwen 2.5 Coder 7B', size: '4.7 GB', ram: '8 GB+', badge: 'Code & Web', vision: false, desc: 'Best open-source coding, DOM extraction & tech tasks.' },
  { id: 'qwen2.5:14b', name: 'Qwen 2.5 14B', size: '9.0 GB', ram: '16 GB+', badge: 'Pro 14B', vision: false, desc: 'Flagship local accuracy for multi-step workflows.' },
];

const VISION_HINTS = ['vl', 'vision', 'gemma3', 'llava', 'minicpm-v', 'moondream', 'bakllava', 'pixtral'];
const TRACKER_HOSTS = new Set([
  'doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'googletagmanager.com',
  'google-analytics.com', 'adnxs.com', 'criteo.com', 'taboola.com', 'outbrain.com', 'scorecardresearch.com',
  'facebook.net', 'adsrvr.org', 'pubmatic.com', 'rubiconproject.com', 'demdex.net', 'krxd.net',
  'quantserve.com', 'bing.com', 'clarity.ms', 'hotjar.com', 'segment.io', 'mixpanel.com',
]);

function rootDomain(raw) {
  const clean = String(raw || '').trim().toLowerCase().replace(/^\.+/, '').replace(/^www\./, '');
  if (!clean || clean === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(clean)) return clean;
  const parts = clean.split('.');
  if (parts.length <= 2) return clean;
  const sld = parts[parts.length - 2];
  const tld = parts[parts.length - 1];
  if (tld.length === 2 && ['co', 'com', 'org', 'net', 'gov', 'edu', 'ac'].includes(sld) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function isVisionModel(name) {
  const s = String(name || '').toLowerCase();
  return VISION_HINTS.some((k) => s.includes(k));
}

const SEARCH_TOOLS = [
  { type: 'function', function: { name: 'parallel_search', description: 'Run 2 to 4 web searches simultaneously to get live prices, news, or facts fast.', parameters: { type: 'object', properties: { queries: { type: 'array', items: { type: 'string' }, description: '2 to 4 concise search queries to run in parallel' } }, required: ['queries'] } } },
  { type: 'function', function: { name: 'parallel_fetch', description: 'Fetch clean text/prices from 1 to 4 URLs in parallel when search snippets are not detailed enough.', parameters: { type: 'object', properties: { urls: { type: 'array', items: { type: 'string' }, description: '1 to 4 https:// URLs to read' } }, required: ['urls'] } } },
];

const BROWSER_TOOLS = [
  ...SEARCH_TOOLS,
  { type: 'function', function: { name: 'navigate', description: 'Open an interactive website in Wali Browser (Outlook, Gmail, Google Calendar, Canvas, forms). Never call navigate twice to the same URL.', parameters: { type: 'object', properties: { url: { type: 'string', description: 'Full https:// URL to open' } }, required: ['url'] } } },
  { type: 'function', function: { name: 'inspect', description: 'Inspect current page URL, visible text, and numbered interactive elements [id] in Wali Browser.', parameters: { type: 'object', properties: {} } } },
  { type: 'function', function: { name: 'click', description: 'Click an interactive element [id] from inspect.', parameters: { type: 'object', properties: { id: { type: 'integer' } }, required: ['id'] } } },
  { type: 'function', function: { name: 'type', description: 'Type text into an input, textarea, or rich-text editor [id].', parameters: { type: 'object', properties: { id: { type: 'integer' }, text: { type: 'string' }, clear: { type: 'boolean' }, submit: { type: 'boolean' } }, required: ['id', 'text'] } } },
  { type: 'function', function: { name: 'press_key', description: 'Press a keyboard key (Enter, Tab, Escape, ArrowDown, Backspace).', parameters: { type: 'object', properties: { key: { type: 'string' } }, required: ['key'] } } },
  { type: 'function', function: { name: 'select', description: 'Select an option in a <select> dropdown [id].', parameters: { type: 'object', properties: { id: { type: 'integer' }, value: { type: 'string' } }, required: ['id', 'value'] } } },
  { type: 'function', function: { name: 'scroll', description: 'Scroll Wali Browser up, down, top, or bottom.', parameters: { type: 'object', properties: { direction: { type: 'string', enum: ['down', 'up', 'top', 'bottom'] }, id: { type: 'integer' } }, required: ['direction'] } } },
  { type: 'function', function: { name: 'extract', description: 'Extract full clean text, links, or tables from the current page.', parameters: { type: 'object', properties: { mode: { type: 'string', enum: ['text', 'links', 'tables'] } } } } },
  { type: 'function', function: { name: 'ask_user', description: 'Pop up Wali Browser for the user whenever sign-in, 2FA, private details, or CAPTCHA is needed.', parameters: { type: 'object', properties: { question: { type: 'string' } }, required: ['question'] } } },
  { type: 'function', function: { name: 'save_file', description: 'Save/download a file (.ics, .md, .csv, .txt) for the user.', parameters: { type: 'object', properties: { filename: { type: 'string' }, content: { type: 'string' } }, required: ['filename', 'content'] } } },
];

function toolsForMode(toolMode) {
  if (toolMode === 'none') return null;
  if (toolMode === 'search') return SEARCH_TOOLS;
  return BROWSER_TOOLS;
}

function createFluxAgentManager(dataDir, getSettings) {
  const dir = path.join(dataDir, 'flux-agent');
  fs.mkdirSync(dir, { recursive: true });
  const cache = new Map();
  const statusCache = new Map();
  const activeChats = new Map();
  let ollamaChild = null;
  let installing = false;

  const fileFor = (pid) => path.join(dir, `state-${String(pid || 'default').replace(/[^a-z0-9_-]/gi, '')}.json`);

  function loadState(pid = 'default') {
    const key = pid || 'default';
    if (cache.has(key)) return cache.get(key);
    let st = null;
    try { st = JSON.parse(fs.readFileSync(fileFor(key), 'utf8')); } catch { /* fresh */ }
    if (!st || typeof st !== 'object') st = {};
    st = {
      activeModel: st.activeModel || '',
      ollamaUrl: st.ollamaUrl || '',
      ollamaToken: st.ollamaToken || '',
      engineMode: st.engineMode || 'ollama',
      voicePreset: st.voicePreset || 'neural-us',
      voiceApiKey: st.voiceApiKey || '',
      voiceId: st.voiceId || '',
      cloudApiKey: st.cloudApiKey || '',
      cloudProvider: st.cloudProvider || '',
      cloudModel: st.cloudModel || '',
      cloudEndpoint: st.cloudEndpoint || '',
      preferCloud: !!st.preferCloud,
      grantedDomains: Array.isArray(st.grantedDomains) ? st.grantedDomains : [],
      mirrorAll: !!st.mirrorAll,
      maxSteps: Number(st.maxSteps) || 22,
      memory: Array.isArray(st.memory) ? st.memory : [],
      history: Array.isArray(st.history) ? st.history : [],
    };
    cache.set(key, st);
    return st;
  }

  function saveState(pid = 'default', st) {
    const key = pid || 'default';
    cache.set(key, st);
    try { fs.writeFileSync(fileFor(key), JSON.stringify(st, null, 2), 'utf8'); } catch { /* ignore */ }
    return st;
  }

  function ollamaBase() {
    return (getSettings?.()?.ai?.ollamaUrl || 'http://127.0.0.1:11434').replace(/\/$/, '');
  }

  function findOllamaBinary() {
    const candidates = [
      '/Applications/Ollama.app/Contents/Resources/ollama',
      path.join(os.homedir(), 'Applications', 'Ollama.app', 'Contents', 'Resources', 'ollama'),
      path.join(dir, 'Ollama.app', 'Contents', 'Resources', 'ollama'),
      path.join(dir, 'ollama'),
      '/opt/homebrew/bin/ollama',
      '/usr/local/bin/ollama',
    ];
    for (const p of candidates) {
      try {
        if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
      } catch { /* broken symlink */ }
    }
    return null;
  }

  async function readLines(res) {
    // Async generator helper
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    const out = [];
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const parts = buf.split('\n');
      buf = parts.pop();
      for (const l of parts) if (l.trim()) out.push(l);
    }
    if (buf.trim()) out.push(buf);
    return out;
  }

  async function* streamLines(res) {
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const parts = buf.split('\n');
      buf = parts.pop();
      for (const l of parts) if (l.trim()) yield l;
    }
    if (buf.trim()) yield buf;
  }

  // Live dynamic cache of 100% $0.00 free tool-capable OpenRouter models (stays free forever even as models rotate!)
  let freeModelsCache = { ts: 0, list: [] };
  const freeModelCooldown = new Map(); // modelId -> untilTs
  let lastWorkingFreeModel = '';

  const DEFAULT_FREE_MODELS = [
    'google/gemma-4-31b-it:free',
    'z-ai/glm-5.3:free',
    'google/gemma-4-26b-a4b-it:free',
    'scaledown/toolcall:free',
    'prime-intellect/intellect-4:free',
    'recursive/flint-v1.1:free',
    'openrouter/free',
  ];

  async function getLiveFreeOpenRouterModels() {
    const now = Date.now();
    if (freeModelsCache.list.length && now - freeModelsCache.ts < 30 * 60000) {
      return freeModelsCache.list;
    }
    try {
      const r = await fetch('https://openrouter.ai/api/v1/models', { signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const j = await r.json();
        const live = (j.data || [])
          .filter((m) => {
            if (!m?.id || m.id.startsWith('~') || /lyria/i.test(m.id)) return false;
            if (m.id === 'openrouter/free') return true;
            return m.id.endsWith(':free') && Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0;
          })
          .filter((m) => (m.supported_parameters || []).includes('tools') || m.id === 'openrouter/free')
          .map((m) => m.id);
        if (live.length) {
          // Prioritize reliable non-Nvidia free models first, then any remaining live free models
          const ranked = [
            ...DEFAULT_FREE_MODELS.filter((id) => live.includes(id)),
            ...live.filter((id) => !DEFAULT_FREE_MODELS.includes(id) && !id.startsWith('nvidia/')),
            ...live.filter((id) => id.startsWith('nvidia/')),
          ];
          freeModelsCache = { ts: now, list: [...new Set(ranked)] };
          return freeModelsCache.list;
        }
      }
    } catch { /* fallback to defaults */ }
    return DEFAULT_FREE_MODELS;
  }

  function detectCloudConfig(keyRaw, provRaw = '', modelRaw = '', endpointRaw = '') {
    const key = String(keyRaw || '').trim();
    if (!key) return { available: false, provider: '', model: '', apiKey: '', endpoint: '', vision: false };
    let provider = String(provRaw || '').toLowerCase().trim();
    if (!provider || provider === 'auto') {
      if (key.startsWith('AIza')) provider = 'gemini';
      else if (key.startsWith('gsk_')) provider = 'groq';
      else if (key.startsWith('sk-or-')) provider = 'openrouter';
      else if (key.startsWith('sk-ant-')) provider = 'anthropic';
      else if (key.startsWith('sk-proj-')) provider = 'openai';
      else if (key.startsWith('sk-')) provider = 'qwen';
      else provider = 'qwen';
    }
    if (provider === 'qwen' || provider === 'dashscope') {
      const endpoint = String(endpointRaw || 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '');
      const model = modelRaw || 'qwen-plus';
      return { available: true, provider: 'qwen', model, apiKey: key, endpoint, vision: /vl/i.test(model) };
    }
    if (provider === 'qwen-openrouter' || provider === 'openrouter' || provider === 'openrouter-free') {
      // 100% Free Forever ($0.00) unless user explicitly typed a custom model override
      const m = modelRaw || lastWorkingFreeModel || 'google/gemma-4-31b-it:free';
      return { available: true, provider: 'openrouter', model: m, apiKey: key, endpoint: 'https://openrouter.ai/api/v1', vision: /vl|vision|gemma-4|gemini|gpt-4o|claude/i.test(m) };
    }
    if (provider === 'gemini') {
      return { available: true, provider: 'gemini', model: modelRaw || 'gemini-2.5-flash', apiKey: key, endpoint: '', vision: true };
    }
    if (provider === 'groq') {
      return { available: true, provider: 'groq', model: modelRaw || 'llama-3.3-70b-versatile', apiKey: key, endpoint: 'https://api.groq.com/openai/v1', vision: false };
    }
    if (provider === 'anthropic') {
      return { available: true, provider: 'anthropic', model: modelRaw || 'claude-3-5-sonnet-latest', apiKey: key, endpoint: '', vision: true };
    }
    const endpoint = String(endpointRaw || 'https://api.openai.com/v1').replace(/\/+$/, '');
    return { available: true, provider: provider || 'openai', model: modelRaw || 'gpt-4o-mini', apiKey: key, endpoint, vision: true };
  }

  function getCloudAiConfig(pid = 'default') {
    const ag = loadState(pid);
    if (ag.cloudApiKey) {
      return detectCloudConfig(ag.cloudApiKey, ag.cloudProvider, ag.cloudModel, ag.cloudEndpoint);
    }
    const ai = getSettings?.()?.ai || {};
    if (ai.apiKey) {
      return detectCloudConfig(ai.apiKey, ai.provider, ai.model, ai.endpoint);
    }
    return { available: false, provider: '', model: '', apiKey: '', endpoint: '', vision: false };
  }

  function normalizeOllamaUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    // If the user pasted a Colab output block, auto-extract the real tunnel URL!
    const tunnelM = s.match(/https?:\/\/[a-z0-9.-]+\.(?:trycloudflare\.com|ngrok(?:-free)?\.app|ngrok\.io|loca\.lt)(?::\d+)?/i);
    if (tunnelM) return tunnelM[0].replace(/\/+$/, '');
    // Reject accidental code / multi-line pastes
    if (/[\s#]/.test(s) || s.length > 260) return '';
    const candidate = /^https?:\/\//i.test(s) ? s : `https://${s}`;
    try {
      const parsed = new URL(candidate);
      if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname) return '';
      return parsed.origin;
    } catch {
      return '';
    }
  }

  function resolveOllamaTarget(pid = 'default') {
    const ag = loadState(pid);
    const custom = normalizeOllamaUrl(ag.ollamaUrl);
    const base = custom || ollamaBase();
    const isCloud = !/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/i.test(base);
    return { base, isCloud, token: String(ag.ollamaToken || '').trim() };
  }

  function ollamaHeaders(token = '', json = false) {
    const h = {
      'ngrok-skip-browser-warning': 'true',
      'User-Agent': 'FrayBrowser/1.0',
    };
    if (json) h['Content-Type'] = 'application/json';
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }

  // Probe active Ollama server (Cloud GPU via Google Colab/Drive/Kaggle/Tunnel OR Local Mac Ollama)
  async function getEngineStatus(pid = 'default') {
    const bin = findOllamaBinary();
    const ramGb = Math.round(os.totalmem() / (1024 ** 3));
    const target = resolveOllamaTarget(pid);
    const cloudCfg = getCloudAiConfig(pid);
    const cloud = { available: cloudCfg.available, provider: cloudCfg.provider, model: cloudCfg.model, vision: cloudCfg.vision };

    const probeOllama = async (base, isCloud, token) => {
      try {
        const r = await fetch(`${base}/api/tags`, {
          headers: ollamaHeaders(token),
          signal: AbortSignal.timeout(isCloud ? 4500 : 1600),
        });
        if (!r.ok) return null;
        const j = await r.json();
        const models = (j.models || []).map((m) => ({
          name: m.name,
          size: m.size || 0,
          modified: m.modified_at || '',
          vision: isVisionModel(m.name),
        }));
        let cpuOnly = false;
        if (isCloud) {
          try {
            const ps = await fetch(`${base}/api/ps`, { headers: ollamaHeaders(token), signal: AbortSignal.timeout(1600) });
            if (ps.ok) {
              const pj = await ps.json();
              const loaded = Array.isArray(pj.models) ? pj.models : [];
              cpuOnly = loaded.some((m) => Number(m.size || 0) > 2e9 && Number(m.size_vram || 0) === 0);
            }
          } catch { /* optional */ }
        }
        return {
          running: true,
          engine: isCloud ? 'cloud-ollama' : 'ollama',
          isCloud,
          cpuOnly,
          endpoint: base,
          installedBinary: bin || (isCloud ? null : 'running'),
          installing,
          ramGb,
          models,
          curated: CURATED_MODELS,
          cloud,
        };
      } catch {
        return null;
      }
    };

    const primary = await probeOllama(target.base, target.isCloud, target.token);
    if (primary) return primary;

    if (target.isCloud) {
      const localFallback = await probeOllama(ollamaBase(), false, '');
      if (localFallback) return localFallback;
    }

    for (const port of [1234, 8080]) {
      try {
        const r = await fetch(`http://127.0.0.1:${port}/v1/models`, { signal: AbortSignal.timeout(700) });
        if (r.ok) {
          const j = await r.json();
          const list = Array.isArray(j.data) ? j.data : [];
          if (list.length) {
            return {
              running: true,
              engine: 'local-openai',
              isCloud: false,
              endpoint: `http://127.0.0.1:${port}`,
              installedBinary: bin,
              installing,
              ramGb,
              models: list.map((m) => ({ name: m.id, size: 0, modified: '', vision: isVisionModel(m.id) })),
              curated: CURATED_MODELS,
              cloud,
            };
          }
        }
      } catch { /* ignore */ }
    }

    return {
      running: false,
      engine: 'none',
      isCloud: target.isCloud,
      endpoint: target.base,
      installedBinary: bin,
      installing,
      ramGb,
      models: [],
      curated: CURATED_MODELS,
      cloud,
    };
  }

  async function startEngine() {
    const st = await getEngineStatus();
    if (st.running) return { ok: true, status: st };
    const bin = findOllamaBinary();
    if (!bin) return { ok: false, error: 'Local AI engine not installed yet. Click Install Local Engine to set it up automatically.' };

    try {
      if (!ollamaChild || ollamaChild.killed) {
        ollamaChild = spawn(bin, ['serve'], {
          detached: true,
          stdio: 'ignore',
          env: { ...process.env, OLLAMA_ORIGINS: '*', OLLAMA_HOST: '127.0.0.1:11434' },
        });
        ollamaChild.unref();
      }
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }

    for (let i = 0; i < 16; i++) {
      await new Promise((r) => setTimeout(r, 400));
      const next = await getEngineStatus();
      if (next.running) return { ok: true, status: next };
    }
    return { ok: false, error: 'Engine started but is still warming up — try refreshing in a moment.' };
  }

  // 1-click free local Ollama engine download & unpack into FluxData/flux-agent/Ollama.app (zero admin password needed!)
  async function installEngine(emitProgress) {
    if (installing) return { ok: false, error: 'Already installing local engine…' };
    const existing = findOllamaBinary();
    if (existing) return startEngine();

    installing = true;
    const zipPath = path.join(dir, 'Ollama-darwin.zip');
    try {
      emitProgress?.({ phase: 'downloading', pct: 2, text: 'Downloading free open-source Ollama engine for macOS…' });
      const res = await fetch('https://ollama.com/download/Ollama-darwin.zip', {
        redirect: 'follow',
        headers: { 'User-Agent': 'FrayBrowser/1.0' },
      });
      if (!res.ok) throw new Error(`Download failed (HTTP ${res.status})`);
      const total = Number(res.headers.get('content-length') || 0);
      const ws = fs.createWriteStream(zipPath);
      const reader = res.body.getReader();
      let received = 0;
      let lastPct = -1;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        ws.write(Buffer.from(value));
        received += value.length;
        const pct = total ? Math.min(92, Math.round((received / total) * 90)) : null;
        if (pct !== null && pct !== lastPct) {
          lastPct = pct;
          const mb = (received / (1024 * 1024)).toFixed(1);
          const totMb = (total / (1024 * 1024)).toFixed(0);
          emitProgress?.({ phase: 'downloading', pct, text: `Downloading local engine… ${mb} / ${totMb} MB` });
        }
      }
      await new Promise((resolve, reject) => { ws.on('finish', resolve); ws.on('error', reject); ws.end(); });

      emitProgress?.({ phase: 'extracting', pct: 95, text: 'Unpacking local AI engine…' });
      await new Promise((resolve, reject) => {
        execFile('ditto', ['-xk', zipPath, dir], (err) => (err ? reject(err) : resolve()));
      });
      try { fs.unlinkSync(zipPath); } catch { /* ignore */ }

      emitProgress?.({ phase: 'starting', pct: 98, text: 'Starting local AI engine…' });
      const started = await startEngine();
      emitProgress?.({ phase: 'done', pct: 100, text: started.ok ? 'Local AI engine ready' : (started.error || 'Installed') });
      return started;
    } catch (err) {
      try { fs.unlinkSync(zipPath); } catch { /* ignore */ }
      const msg = String(err.message || err);
      emitProgress?.({ phase: 'error', pct: 0, text: msg });
      return { ok: false, error: msg };
    } finally {
      installing = false;
    }
  }

  async function pullModel(model, emitProgress, pid = 'default') {
    const target = resolveOllamaTarget(pid);
    let st = await getEngineStatus(pid);
    if (!st.running && !target.isCloud) {
      const started = await startEngine();
      if (!started.ok) return { ok: false, error: started.error || 'Start Ollama first.' };
      st = await getEngineStatus(pid);
    }
    if (!st.running) {
      return { ok: false, error: target.isCloud ? `Cloud Ollama at ${target.base} is unreachable — run your Colab/Cloud cell first.` : 'Start Ollama first.' };
    }
    try {
      const res = await fetch(`${st.endpoint}/api/pull`, {
        method: 'POST',
        headers: ollamaHeaders(target.token, true),
        body: JSON.stringify({ name: model, stream: true }),
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      for await (const line of streamLines(res)) {
        try {
          const j = JSON.parse(line);
          if (j.error) return { ok: false, error: j.error };
          const pct = j.total ? Math.round((j.completed / j.total) * 100) : null;
          emitProgress?.({ model, status: j.status || '', pct });
        } catch { /* partial */ }
      }
      emitProgress?.({ model, status: 'done', pct: 100 });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  }

  async function deleteModel(model, pid = 'default') {
    const target = resolveOllamaTarget(pid);
    const st = await getEngineStatus(pid);
    const base = st.running ? st.endpoint : target.base;
    try {
      const res = await fetch(`${base}/api/delete`, {
        method: 'DELETE',
        headers: ollamaHeaders(target.token, true),
        body: JSON.stringify({ name: model }),
      });
      return { ok: res.ok };
    } catch { return { ok: false }; }
  }

  // Pick the smartest installed local model automatically
  function pickBestModel(models, preferred) {
    const names = (models || []).map((m) => m.name);
    if (!names.length) return '';
    if (preferred && names.includes(preferred)) return preferred;
    const priority = ['qwen3:8b', 'qwen2.5:14b', 'qwen3:4b', 'qwen2.5vl:7b', 'deepseek-r1:8b', 'llama3.1:8b', 'qwen2.5-coder:7b', 'gemma3:4b', 'qwen3:1.7b'];
    for (const p of priority) {
      const hit = names.find((n) => n === p || n.startsWith(`${p.split(':')[0]}:${p.split(':')[1]}`));
      if (hit) return hit;
    }
    return names[0];
  }

  // Stream a single LLM turn — OLLAMA-FIRST with cached status & smart mode-scoped tools!
  async function runChatTurn(sender, { id, model, messages, images = [], toolMode = 'browser', pid = 'default' }) {
    const ctrl = new AbortController();
    activeChats.set(id, ctrl);
    const emitChunk = (text) => { if (!sender.isDestroyed()) sender.send('flux:chunk', { id, text }); };
    const activeTools = toolsForMode(toolMode);

    try {
      const ag = loadState(pid);
      const target = resolveOllamaTarget(pid);
      const cachedSt = statusCache.get(pid);
      let st = (cachedSt && Date.now() - cachedSt.ts < 45000 && cachedSt.data?.running) ? cachedSt.data : null;
      if (!st) {
        st = await getEngineStatus(pid);
        statusCache.set(pid, { ts: Date.now(), data: st });
      }
      if (!st.running && !target.isCloud && st.installedBinary) {
        await startEngine();
        st = await getEngineStatus(pid);
        statusCache.set(pid, { ts: Date.now(), data: st });
      }

      const chosenOllama = st.running ? pickBestModel(st.models, model || ag.activeModel) : '';
      const useOllama = Boolean(st.running && chosenOllama && ag.engineMode !== 'api');

      if (useOllama) {
        let fullText = '';
        let toolCall = null;
        const labelPrefix = st.isCloud ? 'cloud-ollama' : st.engine === 'local-openai' ? 'local' : 'ollama';

        if (st.engine === 'local-openai') {
          const res = await fetch(`${st.endpoint}/v1/chat/completions`, {
            method: 'POST',
            signal: ctrl.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: chosenOllama,
              stream: true,
              temperature: 0.3,
              ...(activeTools ? { tools: activeTools, tool_choice: 'auto' } : {}),
              messages,
            }),
          });
          if (!res.ok) throw new Error(`Local server error ${res.status}`);
          const tcAccum = new Map();
          for await (const line of streamLines(res)) {
            if (!line.startsWith('data:')) continue;
            const d = line.slice(5).trim();
            if (d === '[DONE]') break;
            try {
              const delta = JSON.parse(d).choices?.[0]?.delta;
              if (delta?.content) { fullText += delta.content; emitChunk(delta.content); }
              if (Array.isArray(delta?.tool_calls)) {
                for (const tc of delta.tool_calls) {
                  const idx = tc.index ?? 0;
                  let cur = tcAccum.get(idx);
                  if (!cur) { cur = { name: '', args: '' }; tcAccum.set(idx, cur); }
                  if (tc.function?.name) cur.name += tc.function.name;
                  if (tc.function?.arguments) cur.args += tc.function.arguments;
                }
              }
            } catch { /* partial */ }
          }
          if (tcAccum.size) {
            const first = [...tcAccum.values()][0];
            if (first?.name) {
              let parsedArgs = {};
              try { parsedArgs = first.args ? JSON.parse(first.args) : {}; } catch { parsedArgs = {}; }
              toolCall = { tool: first.name, args: parsedArgs };
            }
          }
        } else {
          const payloadMsgs = messages.map((m, idx) => {
            if (idx === messages.length - 1 && m.role === 'user' && images?.length && isVisionModel(chosenOllama)) {
              return { ...m, images };
            }
            return m;
          });
          const ctxSize = st.cpuOnly ? 4096 : 8192;
          const predLim = st.cpuOnly ? 440 : 1024;
          const callOllama = (withTools) => fetch(`${st.endpoint}/api/chat`, {
            method: 'POST',
            signal: ctrl.signal,
            headers: ollamaHeaders(target.token, true),
            body: JSON.stringify({
              model: chosenOllama,
              stream: true,
              think: false,
              keep_alive: '45m',
              options: { temperature: 0.3, num_ctx: ctxSize, num_predict: predLim },
              messages: payloadMsgs,
              ...(withTools && activeTools ? { tools: activeTools } : {}),
            }),
          });

          let res = await callOllama(Boolean(activeTools));
          // Auto-retry once on Cloudflare 524 (happens during first cold model load into RAM/VRAM)
          if (res.status === 524) {
            res = await callOllama(Boolean(activeTools));
          }
          if (!res.ok && res.status === 400 && activeTools) {
            const retryNoTools = await callOllama(false);
            if (retryNoTools.ok) res = retryNoTools;
          }
          if (!res.ok) {
            statusCache.delete(pid);
            const rawErr = (await res.text()).trim();
            if (res.status === 524) {
              throw new Error('Cloud Ollama timed out (524) — your Google Colab runtime is running on CPU instead of a GPU. In Colab, go to Runtime → Change runtime type → T4 GPU, click Play, and paste the new URL (or pull qwen3:1.7b for fast CPU speed).');
            }
            if (res.status === 530 || res.status === 502 || res.status === 503 || /^<!doctype html|<html/i.test(rawErr)) {
              throw new Error(`Cloud Ollama tunnel disconnected (HTTP ${res.status}). Press Play in Google Colab and paste the new trycloudflare.com URL into Wali.`);
            }
            throw new Error(`Ollama error ${res.status}: ${rawErr.slice(0, 200)}`);
          }

          for await (const line of streamLines(res)) {
            let j;
            try { j = JSON.parse(line); } catch { continue; }
            if (j.error) throw new Error(j.error);
            const delta = j.message?.content || '';
            if (delta) { fullText += delta; emitChunk(delta); }
            if (!toolCall && Array.isArray(j.message?.tool_calls) && j.message.tool_calls.length) {
              const fn = j.message.tool_calls[0]?.function;
              if (fn?.name) {
                let parsedArgs = fn.arguments || {};
                if (typeof parsedArgs === 'string') {
                  try { parsedArgs = JSON.parse(parsedArgs); } catch { parsedArgs = {}; }
                }
                toolCall = { tool: fn.name, args: parsedArgs };
              }
            }
          }
        }

        if (!sender.isDestroyed()) sender.send('flux:done', { id, model: `${labelPrefix}:${chosenOllama}`, text: fullText, toolCall });
        return { ok: true, model: `${labelPrefix}:${chosenOllama}`, text: fullText, toolCall };
      }

      const cloud = getCloudAiConfig(pid);
      if (!cloud.available) {
        throw new Error(st.running && !chosenOllama
          ? 'WALI_NEEDS_OLLAMA: Ollama is connected! Pull a free Qwen model (like qwen3:8b or qwen3:4b) in the Ollama panel to start.'
          : 'WALI_NEEDS_OLLAMA: Connect free Cloud Ollama (Google Colab + Google Drive) or Local Ollama to run models 100% free.');
      }

      let fullText = '';
      const usedModel = `${cloud.provider}:${cloud.model}`;

      if (cloud.provider === 'gemini') {
        const sysMsg = messages.find((m) => m.role === 'system')?.content || '';
        const contents = messages
          .filter((m) => m.role !== 'system')
          .map((m, idx, arr) => {
            const parts = [{ text: String(m.content || '') }];
            if (idx === arr.length - 1 && m.role === 'user' && images?.length) {
              for (const b64 of images) parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
            }
            return { role: m.role === 'assistant' ? 'model' : 'user', parts };
          });
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cloud.model)}:generateContent?key=${encodeURIComponent(cloud.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...(sysMsg ? { system_instruction: { parts: [{ text: sysMsg }] } } : {}),
            contents,
            generationConfig: { temperature: 0.25 },
          }),
        });
        if (!res.ok) throw new Error(`Gemini error ${res.status}: ${(await res.text()).slice(0, 220)}`);
        const j = await res.json();
        fullText = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
        if (fullText) emitChunk(fullText);
      } else if (cloud.provider === 'anthropic') {
        const sysMsg = messages.find((m) => m.role === 'system')?.content || '';
        const msgs = messages.filter((m) => m.role !== 'system').map((m, idx, arr) => {
          if (idx === arr.length - 1 && m.role === 'user' && images?.length) {
            return {
              role: 'user',
              content: [
                ...images.map((b64) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } })),
                { type: 'text', text: String(m.content || '') },
              ],
            };
          }
          return { role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') };
        });
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          signal: ctrl.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': cloud.apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({ model: cloud.model, max_tokens: 2500, system: sysMsg, messages: msgs }),
        });
        if (!res.ok) throw new Error(`Anthropic error ${res.status}: ${(await res.text()).slice(0, 220)}`);
        const j = await res.json();
        fullText = (j.content || []).map((c) => c.text || '').join('');
        if (fullText) emitChunk(fullText);
      } else {
        const buildMsgsForModel = (modelId) => {
          const allowVis = /vl|vision|gemma-4|gemini|gpt-4o|claude/i.test(modelId);
          return messages.map((m, idx) => {
            if (idx === messages.length - 1 && m.role === 'user' && images?.length && allowVis) {
              return {
                role: 'user',
                content: [
                  { type: 'text', text: String(m.content || '') },
                  ...images.map((b64) => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}` } })),
                ],
              };
            }
            return m;
          });
        };

        const callOpenAiCompat = (endpoint, modelId, withTools = true) => fetch(`${endpoint}/chat/completions`, {
          method: 'POST',
          signal: ctrl.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cloud.apiKey}`,
            ...(cloud.provider === 'openrouter' ? { 'HTTP-Referer': 'https://fraybrowser.js.org', 'X-Title': 'Fray Wali Agent' } : {}),
          },
          body: JSON.stringify({
            model: modelId,
            stream: true,
            temperature: 0.25,
            max_tokens: 1600,
            messages: buildMsgsForModel(modelId),
            ...(withTools && activeTools ? { tools: activeTools, tool_choice: 'auto', parallel_tool_calls: false } : {}),
          }),
        });

        const tryReadStream = async (res) => {
          let txt = '';
          const tcAccum = new Map();
          for await (const line of streamLines(res)) {
            if (!line.startsWith('data:')) continue;
            const d = line.slice(5).trim();
            if (d === '[DONE]') break;
            let parsed;
            try { parsed = JSON.parse(d); } catch { continue; }
            if (parsed.error) throw new Error(parsed.error.message || JSON.stringify(parsed.error));
            const delta = parsed.choices?.[0]?.delta;
            if (delta?.content) { txt += delta.content; emitChunk(delta.content); }
            if (Array.isArray(delta?.tool_calls)) {
              for (const tc of delta.tool_calls) {
                const idx = tc.index ?? 0;
                let cur = tcAccum.get(idx);
                if (!cur) { cur = { name: '', args: '' }; tcAccum.set(idx, cur); }
                if (tc.function?.name) cur.name += tc.function.name;
                if (tc.function?.arguments) cur.args += tc.function.arguments;
              }
            }
          }
          let toolCall = null;
          if (tcAccum.size) {
            const first = [...tcAccum.values()][0];
            if (first?.name) {
              let parsedArgs = {};
              try { parsedArgs = first.args ? JSON.parse(first.args) : {}; } catch { parsedArgs = {}; }
              toolCall = { tool: first.name, args: parsedArgs };
            }
          }
          return { txt, toolCall };
        };

        // Build candidate list: for OpenRouter, rotate seamlessly across live $0 free models on ANY 402/429/500/502/503/504!
        let candidates = [cloud.model];
        if (cloud.provider === 'openrouter') {
          const liveFree = await getLiveFreeOpenRouterModels();
          const now = Date.now();
          const healthy = liveFree.filter((id) => (freeModelCooldown.get(id) || 0) <= now);
          const cooled = liveFree.filter((id) => (freeModelCooldown.get(id) || 0) > now);
          const ordered = [
            ...(lastWorkingFreeModel && (freeModelCooldown.get(lastWorkingFreeModel) || 0) <= now ? [lastWorkingFreeModel] : []),
            cloud.model,
            ...healthy,
            ...cooled,
          ];
          candidates = [...new Set(ordered)].slice(0, 7);
        }

        let lastErr = '';
        for (const candModel of candidates) {
          let res = await callOpenAiCompat(cloud.endpoint, candModel, true);
          if (!res.ok && (res.status === 400 || res.status === 422)) {
            const retryNoTools = await callOpenAiCompat(cloud.endpoint, candModel, false);
            if (retryNoTools.ok) res = retryNoTools;
          }
          if (!res.ok && cloud.provider === 'qwen' && cloud.endpoint.includes('dashscope-intl.aliyuncs.com') && (res.status === 401 || res.status === 403 || res.status === 404)) {
            res = await callOpenAiCompat('https://dashscope.aliyuncs.com/compatible-mode/v1', candModel, true);
          }
          if (!res.ok) {
            lastErr = `${cloud.provider} error ${res.status}: ${(await res.text()).slice(0, 220)}`;
            if (cloud.provider === 'openrouter' && [400, 402, 404, 429, 500, 502, 503, 504].includes(res.status)) {
              freeModelCooldown.set(candModel, Date.now() + 5 * 60000);
              continue;
            }
            throw new Error(lastErr);
          }
          try {
            const { txt, toolCall } = await tryReadStream(res);
            if (!txt && !toolCall) {
              freeModelCooldown.set(candModel, Date.now() + 3 * 60000);
              lastErr = `Empty response from ${candModel}`;
              continue;
            }
            if (cloud.provider === 'openrouter' && (candModel.endsWith(':free') || candModel === 'openrouter/free')) {
              lastWorkingFreeModel = candModel;
            }
            if (!sender.isDestroyed()) sender.send('flux:done', { id, model: `${cloud.provider}:${candModel}`, text: txt, toolCall });
            return { ok: true, model: `${cloud.provider}:${candModel}`, text: txt, toolCall };
          } catch (streamErr) {
            lastErr = String(streamErr?.message || streamErr);
            if (cloud.provider === 'openrouter' && streamErr?.name !== 'AbortError') {
              freeModelCooldown.set(candModel, Date.now() + 5 * 60000);
              continue;
            }
            throw streamErr;
          }
        }
        throw new Error(lastErr || 'All free models are temporarily busy — please retry in a moment.');
      }

      if (!sender.isDestroyed()) sender.send('flux:done', { id, model: usedModel, text: fullText });
      return { ok: true, model: usedModel, text: fullText };
    } catch (err) {
      const msg = err?.name === 'AbortError' ? null : String(err?.message || err);
      if (!sender.isDestroyed()) sender.send('flux:done', { id, error: msg, aborted: err?.name === 'AbortError' });
      return { ok: false, error: msg };
    } finally {
      activeChats.delete(id);
    }
  }

  function cancelChat(id) {
    activeChats.get(id)?.abort();
    activeChats.delete(id);
  }

  // ═══════════════════ REAL ACCOUNT VAULT & SESSION SYNC ═══════════════════
  function cookieToSetDetails(c) {
    const host = String(c.domain || '').replace(/^\./, '');
    if (!host) return null;
    const scheme = c.secure ? 'https' : 'http';
    const out = {
      url: `${scheme}://${host}${c.path || '/'}`,
      name: c.name,
      value: c.value,
      path: c.path || '/',
      secure: !!c.secure,
      httpOnly: !!c.httpOnly,
    };
    if (c.domain && c.domain.startsWith('.')) out.domain = c.domain;
    if (c.expirationDate) out.expirationDate = c.expirationDate;
    if (c.sameSite && ['unspecified', 'no_restriction', 'lax', 'strict'].includes(c.sameSite)) {
      out.sameSite = c.sameSite;
    }
    return out;
  }

  async function discoverAccounts(pid, userPartition) {
    const st = loadState(pid);
    const grantedMap = new Map(st.grantedDomains.map((g) => [g.domain, g]));
    const byDomain = new Map();

    try {
      const userSes = session.fromPartition(userPartition || 'persist:flux');
      const all = await userSes.cookies.get({});
      for (const c of all) {
        const rd = rootDomain(c.domain);
        if (!rd || TRACKER_HOSTS.has(rd) || !rd.includes('.')) continue;
        let rec = byDomain.get(rd);
        if (!rec) { rec = { domain: rd, cookieCount: 0, authHits: 0 }; byDomain.set(rd, rec); }
        rec.cookieCount++;
        if (c.httpOnly || /sess|auth|token|sid|login|user|account|id|csrf|logged/i.test(c.name)) {
          rec.authHits++;
        }
      }
    } catch { /* ignore */ }

    // Also include domains directly signed in inside Flux's own browser
    const agentDomains = new Map();
    try {
      const agentSes = session.fromPartition(AGENT_PARTITION);
      const aAll = await agentSes.cookies.get({});
      for (const c of aAll) {
        const rd = rootDomain(c.domain);
        if (!rd || TRACKER_HOSTS.has(rd) || !rd.includes('.')) continue;
        agentDomains.set(rd, (agentDomains.get(rd) || 0) + 1);
      }
    } catch { /* ignore */ }

    const merged = new Map();
    for (const [d, info] of byDomain) {
      if (info.authHits >= 1 || info.cookieCount >= 3 || grantedMap.has(d)) {
        const g = grantedMap.get(d);
        merged.set(d, {
          domain: d,
          cookieCount: info.cookieCount,
          granted: !!g || st.mirrorAll,
          syncedAt: g?.syncedAt || 0,
          inAgent: agentDomains.get(d) || 0,
          source: g?.source || 'profile',
        });
      }
    }
    for (const g of st.grantedDomains) {
      if (!merged.has(g.domain)) {
        merged.set(g.domain, {
          domain: g.domain,
          cookieCount: g.cookieCount || 0,
          granted: true,
          syncedAt: g.syncedAt || 0,
          inAgent: agentDomains.get(g.domain) || 0,
          source: g.source || 'manual',
        });
      }
    }
    for (const [d, cnt] of agentDomains) {
      if (!merged.has(d) && cnt >= 2) {
        merged.set(d, {
          domain: d,
          cookieCount: 0,
          granted: true,
          syncedAt: Date.now(),
          inAgent: cnt,
          source: 'agent',
        });
      }
    }

    return [...merged.values()].sort((a, b) => (Number(b.granted) - Number(a.granted)) || (b.cookieCount - a.cookieCount) || a.domain.localeCompare(b.domain));
  }

  async function copyDomainCookies(userPartition, domain) {
    const rd = rootDomain(domain);
    if (!rd) return 0;
    const userSes = session.fromPartition(userPartition || 'persist:flux');
    const agentSes = session.fromPartition(AGENT_PARTITION);
    const all = await userSes.cookies.get({});
    let copied = 0;
    for (const c of all) {
      const host = String(c.domain || '').replace(/^\./, '').toLowerCase();
      if (host === rd || host.endsWith(`.${rd}`)) {
        const details = cookieToSetDetails(c);
        if (!details) continue;
        try { await agentSes.cookies.set(details); copied++; } catch { /* ignore malformed */ }
      }
    }
    return copied;
  }

  async function grantAccount(pid, userPartition, domain) {
    const rd = rootDomain(domain);
    if (!rd) return { ok: false, error: 'Invalid domain' };
    const count = await copyDomainCookies(userPartition, rd);
    const st = loadState(pid);
    const idx = st.grantedDomains.findIndex((x) => x.domain === rd);
    const entry = { domain: rd, grantedAt: idx >= 0 ? st.grantedDomains[idx].grantedAt : Date.now(), syncedAt: Date.now(), cookieCount: count, source: 'profile' };
    if (idx >= 0) st.grantedDomains[idx] = entry;
    else st.grantedDomains.unshift(entry);
    saveState(pid, st);
    return { ok: true, domain: rd, count };
  }

  async function revokeAccount(pid, domain) {
    const rd = rootDomain(domain);
    const st = loadState(pid);
    st.grantedDomains = st.grantedDomains.filter((x) => x.domain !== rd);
    saveState(pid, st);

    try {
      const agentSes = session.fromPartition(AGENT_PARTITION);
      const all = await agentSes.cookies.get({});
      for (const c of all) {
        const host = String(c.domain || '').replace(/^\./, '').toLowerCase();
        if (host === rd || host.endsWith(`.${rd}`)) {
          const scheme = c.secure ? 'https' : 'http';
          try { await agentSes.cookies.remove(`${scheme}://${host}${c.path || '/'}`, c.name); } catch { /* */ }
        }
      }
      await agentSes.clearStorageData({ origin: `https://${rd}` }).catch(() => {});
      await agentSes.clearStorageData({ origin: `https://www.${rd}` }).catch(() => {});
    } catch { /* ignore */ }
    return { ok: true, domain: rd };
  }

  async function syncAllGranted(pid, userPartition) {
    const st = loadState(pid);
    const userSes = session.fromPartition(userPartition || 'persist:flux');
    const agentSes = session.fromPartition(AGENT_PARTITION);
    let total = 0;

    if (st.mirrorAll) {
      const all = await userSes.cookies.get({});
      for (const c of all) {
        const rd = rootDomain(c.domain);
        if (!rd || TRACKER_HOSTS.has(rd)) continue;
        const details = cookieToSetDetails(c);
        if (!details) continue;
        try { await agentSes.cookies.set(details); total++; } catch { /* */ }
      }
      return { ok: true, synced: total, mode: 'all' };
    }

    for (const g of st.grantedDomains) {
      const n = await copyDomainCookies(userPartition, g.domain);
      g.syncedAt = Date.now();
      g.cookieCount = n;
      total += n;
    }
    saveState(pid, st);
    return { ok: true, synced: total, mode: 'selected' };
  }

  async function clearAgentBrowser(pid) {
    const st = loadState(pid);
    st.grantedDomains = [];
    st.mirrorAll = false;
    saveState(pid, st);
    try {
      const agentSes = session.fromPartition(AGENT_PARTITION);
      await agentSes.clearStorageData();
      await agentSes.clearCache();
    } catch { /* ignore */ }
    return { ok: true };
  }

  function updateConfig(pid, patch = {}) {
    statusCache.delete(pid);
    const st = loadState(pid);
    if (patch.activeModel !== undefined) st.activeModel = String(patch.activeModel || '');
    if (patch.ollamaUrl !== undefined) st.ollamaUrl = normalizeOllamaUrl(patch.ollamaUrl);
    if (patch.ollamaToken !== undefined) st.ollamaToken = String(patch.ollamaToken || '').trim();
    if (patch.engineMode !== undefined) st.engineMode = patch.engineMode === 'api' ? 'api' : 'ollama';
    if (patch.voicePreset !== undefined) st.voicePreset = String(patch.voicePreset || 'neural-us').trim();
    if (patch.voiceApiKey !== undefined) st.voiceApiKey = String(patch.voiceApiKey || '').trim();
    if (patch.voiceId !== undefined) st.voiceId = String(patch.voiceId || '').trim();
    if (patch.cloudApiKey !== undefined) st.cloudApiKey = String(patch.cloudApiKey || '').trim();
    if (patch.cloudProvider !== undefined) st.cloudProvider = String(patch.cloudProvider || '').trim();
    if (patch.cloudModel !== undefined) st.cloudModel = String(patch.cloudModel || '').trim();
    if (patch.cloudEndpoint !== undefined) st.cloudEndpoint = String(patch.cloudEndpoint || '').trim();
    if (patch.preferCloud !== undefined) st.preferCloud = !!patch.preferCloud;
    if (patch.mirrorAll !== undefined) st.mirrorAll = !!patch.mirrorAll;
    if (patch.maxSteps !== undefined) st.maxSteps = Math.max(3, Math.min(35, Number(patch.maxSteps) || 22));
    if (Array.isArray(patch.memory)) st.memory = patch.memory.slice(0, 80);
    if (Array.isArray(patch.history)) st.history = patch.history.slice(0, 30);
    return saveState(pid, st);
  }

  // ═══════════════════ PARALLEL MULTI-SUBAGENT FAST SEARCH & PAGE FETCH ═══════════════════
  function stripHtmlToText(html) {
    return String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function runHiddenWorker(url, evalJs, partition, timeoutMs = 3800, earlyCheck = null) {
    const win = new BrowserWindow({
      show: false,
      width: 1024,
      height: 700,
      webPreferences: {
        partition: partition || 'persist:flux',
        images: false,
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        backgroundThrottling: false,
      },
    });
    try {
      win.webContents.setAudioMuted(true);
      const deadline = Date.now() + timeoutMs;
      await new Promise((resolve) => {
        let done = false;
        const finish = () => { if (!done) { done = true; resolve(); } };
        win.webContents.once('dom-ready', finish);
        win.webContents.once('did-fail-load', finish);
        setTimeout(finish, Math.min(2600, timeoutMs));
        win.loadURL(url).catch(finish);
      });
      if (win.isDestroyed()) return null;
      // Fast poll every 140ms so we grab results the instant they render (~700ms instead of 5s!)
      while (Date.now() < deadline && !win.isDestroyed()) {
        const res = await win.webContents.executeJavaScript(evalJs).catch(() => null);
        if (!earlyCheck || earlyCheck(res)) return res;
        await new Promise((r) => setTimeout(r, 140));
      }
      if (win.isDestroyed()) return null;
      return await win.webContents.executeJavaScript(evalJs).catch(() => null);
    } catch {
      return null;
    } finally {
      try { if (!win.isDestroyed()) win.destroy(); } catch { /* ignore */ }
    }
  }

  async function searchOneSubagent(query, partition) {
    const q = String(query || '').trim();
    const t0 = Date.now();
    if (!q) return { query: q, ms: 0, results: [] };

    const ddgJs = `(() => {
      const out = [];
      const cards = [...document.querySelectorAll('article[data-testid="result"], .result, li[data-layout="organic"]')].slice(0, 5);
      for (const c of cards) {
        const a = c.querySelector('a[data-testid="result-title-a"], h2 a, a.result__a');
        const snip = c.querySelector('[data-result="snippet"], .result__snippet, [data-testid="result-snippet"]')?.innerText?.trim() || '';
        if (a && a.href && a.innerText.trim()) {
          out.push({ title: a.innerText.replace(/\\s+/g, ' ').trim().slice(0, 95), url: a.href, snippet: snip.replace(/\\s+/g, ' ').slice(0, 170) });
        }
      }
      return out;
    })()`;

    let results = await runHiddenWorker(
      `https://duckduckgo.com/?q=${encodeURIComponent(q)}&ia=web`,
      ddgJs,
      partition,
      3600,
      (r) => Array.isArray(r) && r.length >= 3,
    );
    if (!Array.isArray(results) || results.length < 2) {
      const gJs = `(() => {
        const out = [];
        for (const h3 of [...document.querySelectorAll('h3')].slice(0, 6)) {
          const a = h3.closest('a');
          if (!a || !a.href || !/^https?:/.test(a.href) || /google\\.com\\/search/.test(a.href)) continue;
          const wrap = a.closest('div.g, div[data-hveid], div.MjjYud') || h3.parentElement?.parentElement;
          const snip = (wrap?.innerText || '').replace(h3.innerText, '').replace(/\\s+/g, ' ').trim().slice(0, 170);
          out.push({ title: h3.innerText.trim().slice(0, 95), url: a.href, snippet: snip });
          if (out.length >= 4) break;
        }
        return out;
      })()`;
      const gRes = await runHiddenWorker(
        `https://www.google.com/search?q=${encodeURIComponent(q)}&hl=en`,
        gJs,
        partition,
        3600,
        (r) => Array.isArray(r) && r.length >= 3,
      );
      if (Array.isArray(gRes) && gRes.length) results = gRes;
    }
    return { query: q, ms: Date.now() - t0, results: Array.isArray(results) ? results.slice(0, 4) : [] };
  }

  async function parallelSearch(queries, partition, emitProgress) {
    const list = (Array.isArray(queries) ? queries : [queries])
      .map((q) => String(q || '').trim())
      .filter(Boolean)
      .slice(0, 4);
    if (!list.length) return [];
    const batchId = `ps-${Date.now()}`;
    const statuses = list.map((q, i) => ({ idx: i, label: q, status: 'running', count: 0, ms: 0 }));
    emitProgress?.({ batchId, kind: 'search', items: statuses });

    const out = await Promise.all(list.map(async (q, i) => {
      const r = await searchOneSubagent(q, partition);
      statuses[i] = { idx: i, label: q, status: 'done', count: r.results.length, ms: r.ms };
      emitProgress?.({ batchId, kind: 'search', items: [...statuses] });
      return r;
    }));
    return out;
  }

  async function fetchOneSubagent(rawUrl, partition) {
    let url = String(rawUrl || '').trim();
    if (!url) return { url: '', title: '', text: '', ms: 0 };
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    const t0 = Date.now();
    // 1) Blazing-fast pure HTTP fetch first (~250ms!)
    try {
      const r = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(4000),
      });
      if (r.ok) {
        const html = await r.text();
        const titleM = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const title = titleM ? stripHtmlToText(titleM[1]).slice(0, 120) : url;
        const text = stripHtmlToText(html).slice(0, 2200);
        if (text.length >= 260 && !/enable javascript|checking your browser|access denied|robot/i.test(text.slice(0, 300))) {
          return { url, title, text, ms: Date.now() - t0 };
        }
      }
    } catch { /* fall back to headless worker */ }

    // 2) Hidden image-free Chromium worker fallback for JS-rendered pages
    const pageJs = `(() => {
      const c = document.body ? document.body.cloneNode(true) : null;
      if (c) c.querySelectorAll('script,style,noscript,svg,iframe,nav,footer').forEach((n) => n.remove());
      return {
        title: (document.title || '').slice(0, 120),
        text: (c?.innerText || '').replace(/[ \\t]+/g, ' ').replace(/\\n{3,}/g, '\\n\\n').trim().slice(0, 2200),
      };
    })()`;
    const res = await runHiddenWorker(url, pageJs, partition, 6500);
    return { url, title: res?.title || url, text: res?.text || '(Could not read page)', ms: Date.now() - t0 };
  }

  async function parallelFetch(urls, partition, emitProgress) {
    const list = (Array.isArray(urls) ? urls : [urls])
      .map((u) => String(u || '').trim())
      .filter(Boolean)
      .slice(0, 6);
    if (!list.length) return [];
    const batchId = `pf-${Date.now()}`;
    const statuses = list.map((u, i) => ({ idx: i, label: rootDomain(u) || u.slice(0, 32), status: 'running', count: 0, ms: 0 }));
    emitProgress?.({ batchId, kind: 'fetch', items: statuses });

    const out = await Promise.all(list.map(async (u, i) => {
      const r = await fetchOneSubagent(u, partition);
      statuses[i] = { idx: i, label: rootDomain(u) || u.slice(0, 32), status: 'done', count: r.text.length, ms: r.ms };
      emitProgress?.({ batchId, kind: 'fetch', items: [...statuses] });
      return r;
    }));
    return out;
  }

  return {
    AGENT_PARTITION,
    CURATED_MODELS,
    getState: loadState,
    updateConfig,
    getEngineStatus,
    startEngine,
    installEngine,
    pullModel,
    deleteModel,
    runChatTurn,
    cancelChat,
    discoverAccounts,
    grantAccount,
    revokeAccount,
    syncAllGranted,
    clearAgentBrowser,
    parallelSearch,
    parallelFetch,
    readLines,
  };
}

module.exports = { createFluxAgentManager, AGENT_PARTITION, CURATED_MODELS };
