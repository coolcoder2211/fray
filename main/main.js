// Flux — main process
'use strict';
const {
  app, BrowserWindow, ipcMain, session, protocol, net, Menu, shell, dialog,
  clipboard, nativeTheme, nativeImage, webContents, systemPreferences,
} = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const os = require('os');
const { pathToFileURL } = require('url');
const BLOCKLIST = new Set(require('./blocklist'));
const { createVault } = require('./vault');
const { createAdblocker } = require('./adblock');
const { createExtensionManager } = require('./extensions');
const { createAuthManager } = require('./auth');
const { createFluxAgentManager, AGENT_PARTITION } = require('./flux-agent');
const waliVoice = require('./wali-voice');
const { createBrainManager } = require('./brain');
const { generateTheme } = require('./theme-ai');
const { createUpdater } = require('./updater');

app.setName('Fray');
app.commandLine.appendSwitch('disable-blink-features', 'AutomationControlled');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-accelerated-2d-canvas');
app.commandLine.appendSwitch('enable-smooth-scrolling');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
const IS_MAC = process.platform === 'darwin';
const IS_WIN = process.platform === 'win32';
const IS_SMOKE_TEST = process.argv.includes('--smoke-test');
const ROOT = path.join(__dirname, '..');
const PAGES = path.join(ROOT, 'src', 'pages');
const PARTITION = 'persist:flux';
const PRIVATE_PARTITION = 'flux-private';

// Clean standard Chromium user agent string + Firefox fallback specifically for Google Sign-In pages.
const CHROME = process.versions.chrome;
const CHROME_MAJOR = CHROME.split('.')[0];
const UA_PLATFORM = IS_MAC ? 'Macintosh; Intel Mac OS X 10_15_7'
  : process.platform === 'win32' ? 'Windows NT 10.0; Win64; x64' : 'X11; Linux x86_64';
const USER_AGENT = `Mozilla/5.0 (${UA_PLATFORM}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_MAJOR}.0.0.0 Safari/537.36`;
const FIREFOX_UA = IS_MAC
  ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:136.0) Gecko/20100101 Firefox/136.0'
  : process.platform === 'win32'
    ? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:136.0) Gecko/20100101 Firefox/136.0'
    : 'Mozilla/5.0 (X11; Linux x86_64; rv:136.0) Gecko/20100101 Firefox/136.0';
const isGoogleAuthHost = (host) => /^(accounts\.google\.[a-z.]+|accounts\.youtube\.com|myaccount\.google\.com|ogs\.google\.com)$/i.test(String(host || ''));
app.userAgentFallback = USER_AGENT;

protocol.registerSchemesAsPrivileged([
  { scheme: 'fray', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
  { scheme: 'flux', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

// ───────────────────────── Store ─────────────────────────
const DATA_DIR = path.join(app.getPath('userData'), 'FrayData');
fs.mkdirSync(DATA_DIR, { recursive: true });
// One-time seamless migration if upgrading from previous FluxData folder
try {
  const legacyDir = path.join(app.getPath('appData'), 'Flux', 'FluxData');
  if (!fs.existsSync(path.join(DATA_DIR, 'settings.json')) && fs.existsSync(legacyDir)) {
    fs.cpSync(legacyDir, DATA_DIR, { recursive: true, errorOnExist: false });
  }
} catch { /* ignore */ }
const vault = createVault(DATA_DIR);
const adblocker = createAdblocker(DATA_DIR);
const extManager = createExtensionManager(DATA_DIR, () => session.fromPartition(PARTITION), CHROME);
const fluxAgent = createFluxAgentManager(DATA_DIR, () => settings());
const brain = createBrainManager(DATA_DIR);
const updater = createUpdater({ getSettings: () => settings(), broadcast: (ch, p) => broadcast(ch, p) });
const cache = new Map();
const timers = new Map();
const DEFAULT_SETTINGS = require('./defaults');

function deepMerge(base, over) {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over === undefined ? base : over;
  const out = { ...base };
  if (over && typeof over === 'object') {
    for (const k of Object.keys(over)) {
      out[k] = (k in base && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]))
        ? deepMerge(base[k], over[k]) : over[k];
    }
  }
  return out;
}

const isSettingsKey = (key) => key === 'settings' || /^p_.+_settings$/.test(key);
const guestSettingsMap = new Map();

function storeGet(key) {
  if (cache.has(key)) return cache.get(key);
  let val = null;
  try { val = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${key}.json`), 'utf8')); } catch { /* none */ }
  if (isSettingsKey(key)) {
    const isProfileSub = key !== 'settings';
    val = deepMerge(DEFAULT_SETTINGS, val || {});
    if (isProfileSub && val.onboardingDone === false) {
      val.onboardingDone = true;
      val.__v2Defaults = true;
      val.__v2SilkBlueDefault = true;
      const baseFb = cache.get('settings')?.firebase || DEFAULT_SETTINGS.firebase;
      if (baseFb?.apiKey) val.firebase = { ...baseFb };
      storeSet(key, val);
    }
    if (!val.__v2Defaults) {
      val.tabs = { ...(val.tabs || {}), newTabTop: true };
      val.__v2Defaults = true;
      storeSet(key, val);
    }
    if ((!val.firebase?.apiKey || !val.firebase?.projectId) && DEFAULT_SETTINGS.firebase?.apiKey) {
      val.firebase = { ...DEFAULT_SETTINGS.firebase };
      storeSet(key, val);
    }
    if (val.searchEngine === 'flux') {
      val.searchEngine = 'google';
      storeSet(key, val);
    }
    if (!val.__v2SilkBlueDefault) {
      val.theme = 'dark';
      val.accent = '#0a84ff';
      val.sidebarGradient = 'ocean';
      val.home = { ...(val.home || {}), wallpaper: 'silk', wallpaperUrl: '' };
      val.studio = { ...(val.studio || {}), preset: 'obsidian', accent2: '#64d2ff', glow: 0 };
      val.__v2SilkBlueDefault = true;
      storeSet(key, val);
    }
    if (!val.__v2SoundsOffDefault) {
      val.audio = { ...(val.audio || {}), active: 'off', soundPack: 'off', uiSounds: false, keySounds: false, tabSounds: false, hoverSounds: false };
      val.__v2SoundsOffDefault = true;
      storeSet(key, val);
    }
  }
  cache.set(key, val);
  return val;
}
function storeSet(key, val) {
  cache.set(key, val);
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => {
    fs.writeFile(path.join(DATA_DIR, `${key}.json`), JSON.stringify(val), () => {});
  }, 400));
}
function flushStore() {
  for (const [key, t] of timers) {
    clearTimeout(t);
    try { fs.writeFileSync(path.join(DATA_DIR, `${key}.json`), JSON.stringify(cache.get(key))); } catch { /* ignore */ }
  }
  timers.clear();
}
function settings(profileId = 'default') {
  const pid = profileId || 'default';
  if (pid === 'guest') {
    if (!guestSettingsMap.has('guest')) {
      const g = structuredClone(DEFAULT_SETTINGS);
      g.onboardingDone = true;
      g.__v2Defaults = true;
      g.__v2SilkBlueDefault = true;
      guestSettingsMap.set('guest', g);
    }
    return guestSettingsMap.get('guest');
  }
  return storeGet(profileStoreKey('settings', pid));
}

function wcProfileId(wc) {
  if (!wc || wc.isDestroyed()) return 'default';
  const win = BrowserWindow.fromWebContents(wc.hostWebContents || wc);
  return win?.__profileId || 'default';
}

function broadcast(channel, payload) {
  for (const wc of webContents.getAllWebContents()) {
    if (wc.isDestroyed()) continue;
    const t = wc.getType();
    const u = wc.getURL();
    if (t === 'window' || (t === 'webview' && (u.startsWith('flux://') || u.startsWith('fray://') || (channel === 'ext:changed' && /chrome(?:webstore\.google|\.google)\.com/i.test(u))))) {
      wc.send(channel, payload);
    }
  }
}
function broadcastProfile(profileId, channel, payload) {
  const targetPid = profileId || 'default';
  for (const wc of webContents.getAllWebContents()) {
    if (wc.isDestroyed()) continue;
    if (wcProfileId(wc) !== targetPid) continue;
    const t = wc.getType();
    const u = wc.getURL();
    if (t === 'window' || (t === 'webview' && (u.startsWith('flux://') || u.startsWith('fray://')))) {
      wc.send(channel, payload);
    }
  }
}
function setSettings(patch, profileId = 'default') {
  const pid = profileId || 'default';
  const next = deepMerge(settings(pid), patch);
  if (pid === 'guest') {
    guestSettingsMap.set('guest', next);
  } else {
    storeSet(profileStoreKey('settings', pid), next);
  }
  broadcastProfile(pid, 'settings:changed', next);
  applyWindowLook(pid);
  applyNetworkLimiter(next.limiter);
  return next;
}

// ── Real Chromium Network Bandwidth Limiter (Flux Limiter) ──
const activeSessions = new Set();
function applyNetworkLimiter(lim = settings()?.limiter) {
  const on = !!(lim?.netEnabled && Number(lim?.netKbps) > 0);
  const bps = on ? Math.max(32, Number(lim.netKbps)) * 1024 : 0;
  for (const ses of activeSessions) {
    try {
      if (on) {
        ses.enableNetworkEmulation({
          offline: false,
          latency: 0,
          downloadThroughput: bps,
          uploadThroughput: Math.round(bps * 0.5),
        });
      } else {
        ses.disableNetworkEmulation();
      }
    } catch { /* ignore */ }
  }
}

// ───────────────────────── Stats ─────────────────────────
function stats() {
  return storeGet('stats') || { blocked: 0, since: Date.now() };
}
let statsDirty = false;
function bumpBlocked() {
  const s = stats();
  s.blocked = (s.blocked || 0) + 1;
  cache.set('stats', s);
  statsDirty = true;
}
setInterval(() => { if (statsDirty) { statsDirty = false; storeSet('stats', stats()); } }, 5000);

// ───────────────────────── Sessions ─────────────────────────
const configured = new WeakSet();
function isBlocked(hostname) {
  let h = hostname;
  while (h && h.includes('.')) {
    if (BLOCKLIST.has(h)) return true;
    h = h.slice(h.indexOf('.') + 1);
  }
  return false;
}

const PAGE_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.flac': 'audio/flac',
  '.aac': 'audio/aac',
  '.webm': 'audio/webm',
  '.mp4': 'video/mp4',
};

async function servePage(request) {
  const u = new URL(request.url);
  const host = u.hostname || 'home';
  let rel = decodeURIComponent(u.pathname);
  if (host === 'userdata') {
    const safe = path.basename(rel);
    const file = path.join(DATA_DIR, safe);
    if (!safe || !fs.existsSync(file)) return new Response('Not found', { status: 404 });
    const upstream = await net.fetch(pathToFileURL(file).toString(), {
      headers: request.headers.has('range') ? { range: request.headers.get('range') } : undefined,
    });
    const headers = new Headers(upstream.headers);
    const ext = path.extname(file).toLowerCase();
    if (PAGE_MIME[ext] && !headers.get('content-type')) headers.set('content-type', PAGE_MIME[ext]);
    headers.set('access-control-allow-origin', '*');
    return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
  }
  if (rel === '/' || rel === '') rel = '/index.html';
  const base = host === 'shared' ? path.join(PAGES, 'shared') : path.join(PAGES, host);
  const file = path.normalize(path.join(base, rel));
  if (!file.startsWith(PAGES) || !fs.existsSync(file)) {
    return new Response('Not found', { status: 404 });
  }
  try {
    const data = await fs.promises.readFile(file);
    const ext = path.extname(file).toLowerCase();
    return new Response(data, {
      status: 200,
      headers: { 'content-type': PAGE_MIME[ext] || 'application/octet-stream', 'cache-control': 'no-store' },
    });
  } catch {
    return net.fetch(pathToFileURL(file).toString());
  }
}

function configureSession(ses) {
  if (configured.has(ses)) return;
  configured.add(ses);
  activeSessions.add(ses);
  ses.setUserAgent(USER_AGENT);
  ses.protocol.handle('fray', servePage);
  ses.protocol.handle('flux', servePage);
  applyNetworkLimiter(settings()?.limiter);

  const isPrivateLanHost = (h) => /^(localhost|127\.|0\.0\.0\.0|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\]|::1)/i.test(h || '');
  const TRACKER_PARAMS = new Set([
    'fbclid', 'gclid', 'dclid', 'msclkid', 'yclid', 'igshid', 'mc_cid', 'mc_eid',
    '_hsenc', '_hsmi', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  ]);

  const HTTP_URLS = { urls: ['http://*/*', 'https://*/*'] };

  // Update an HTTP header in-place preserving its exact existing key casing.
  // In Electron 39 / Chromium's TrustedHeaderClient (WebRequest), deleting a header key
  // under one casing (e.g. "Sec-CH-UA") and re-inserting it under another casing ("sec-ch-ua")
  // puts it in BOTH removed_headers and modified_headers; Chromium applies RemoveHeader
  // case-insensitively and then hits CHECK(GetHeader(key).has_value()) -> SIGTRAP crash.
  const setHeaderPreserveCase = (headers, canonicalName, value) => {
    if (typeof value !== 'string') return;
    const clean = value.replace(/[\r\n]+/g, ' ').trim();
    if (!clean) return;
    const target = canonicalName.toLowerCase();
    let matched = false;
    for (const k of Object.keys(headers)) {
      if (k.toLowerCase() === target) {
        headers[k] = clean;
        matched = true;
      }
    }
    if (!matched) headers[canonicalName] = clean;
  };

  ses.webRequest.onBeforeRequest(HTTP_URLS, (details, cb) => {
    const s = settings(wcProfileId(details.webContents));
    try {
      const u = new URL(details.url);
      const wc = details.webContents && !details.webContents.isDestroyed() ? details.webContents : null;
      const pageUrl = wc ? wc.getURL() : '';
      let pageHost = '';
      try { pageHost = new URL(pageUrl).hostname.replace(/^www\./, ''); } catch { /* */ }

      // 1. Always-HTTPS Upgrade (main frame, excluding local dev hosts)
      if (s.privacy.httpsUpgrade !== false && details.resourceType === 'mainFrame' && u.protocol === 'http:'
        && !isPrivateLanHost(u.hostname)) {
        u.protocol = 'https:';
        return cb({ redirectURL: u.toString() });
      }

      // 2. Live URL Tracking Parameter Stripper (strips fbclid, gclid, utm_*, etc. before page load)
      if (s.privacy.stripUrlTrackers !== false && details.resourceType === 'mainFrame' && /^https?:$/.test(u.protocol) && u.search) {
        let stripped = false;
        for (const k of [...u.searchParams.keys()]) {
          if (TRACKER_PARAMS.has(k.toLowerCase())) { u.searchParams.delete(k); stripped = true; }
        }
        if (stripped) {
          bumpBlocked();
          return cb({ redirectURL: u.toString() });
        }
      }

      // 3. Local Network / Port-Scan Attack Blocker (public websites cannot probe localhost / LAN IPs)
      if (s.privacy.blockLocalhostScan !== false && details.resourceType !== 'mainFrame'
        && /^https?:$/.test(u.protocol) && isPrivateLanHost(u.hostname)
        && pageHost && !isPrivateLanHost(pageHost) && !/^(fray|flux)$/.test(pageHost)) {
        bumpBlocked();
        const wc = details.webContents;
        const host = wc && !wc.isDestroyed() && wc.hostWebContents;
        if (host && !host.isDestroyed()) host.send('shield:blocked', { wcId: wc.id, host: `${u.hostname} (local scan)` });
        return cb({ cancel: true });
      }

      // 4. Phishing & Cryptominer Shield
      if (s.privacy.phishingGuard !== false && /^https?:$/.test(u.protocol) && adblocker.isThreat?.(u)) {
        bumpBlocked();
        const wc = details.webContents;
        const host = wc && !wc.isDestroyed() && wc.hostWebContents;
        if (host && !host.isDestroyed()) host.send('shield:blocked', { wcId: wc.id, host: u.hostname });
        return cb({ cancel: true });
      }

      // 5. Network Ad & Tracker Blocker
      if (s.privacy.adblock && /^https?:$/.test(u.protocol) && adblocker.isBlocked(u, details.resourceType)) {
        // Respect per-site Fray Shield allowlist & never block requests on or to auth/sign-in pages
        const authRe = /(^|\.)(accounts\.google\.[a-z.]+|accounts\.youtube\.com|myaccount\.google\.com|apis\.google\.com|gstatic\.com|googleusercontent\.com|clients6\.google\.com|appleid\.apple\.com|login\.microsoftonline\.com|login\.live\.com|account\.live\.com|account\.microsoft\.com|microsoftonline\.com|msauth\.net|msftauth\.net|live\.com|outlook\.com|office\.com|auth0\.com|okta\.com|duosecurity\.com|recaptcha\.net|hcaptcha\.com|challenges\.cloudflare\.com)$/i;
        if (authRe.test(u.hostname) || (pageHost && (
          authRe.test(pageHost)
          || (Array.isArray(s.privacy.allowlist) && s.privacy.allowlist.includes(pageHost))
        ))) {
          return cb({});
        }
        bumpBlocked();
        const wc = details.webContents;
        const host = wc && !wc.isDestroyed() && wc.hostWebContents;
        if (host && !host.isDestroyed()) host.send('shield:blocked', { wcId: wc.id, host: u.hostname });
        return cb({ cancel: true });
      }
    } catch { /* ignore malformed */ }
    cb({});
  });

  ses.webRequest.onBeforeSendHeaders(HTTP_URLS, (details, cb) => {
    try {
      const h = details.requestHeaders || {};
      let reqHost = '';
      try { reqHost = new URL(details.url).hostname; } catch { /* ignore */ }
      let pageHost = '';
      try {
        const wc = details.webContents && !details.webContents.isDestroyed() ? details.webContents : null;
        if (wc) pageHost = new URL(wc.getURL() || '').hostname;
      } catch { /* ignore */ }

      const scheme = resolveWebTheme(wcProfileId(details.webContents)) === 'light' ? 'light' : 'dark';

      // On Google Sign-In hosts, switch User-Agent cleanly in-place WITHOUT deleting any keys
      // from details.requestHeaders. In Electron 39's ProxyingURLLoaderFactory (TrustedHeaderClient),
      // deleting a header that was added/modified on a prior redirect hop (e.g. google.com -> accounts.google.com)
      // leaves that key in modified_headers after RemoveHeader deletes it, tripping CHECK(GetHeader(key)) -> SIGTRAP.
      if (isGoogleAuthHost(reqHost) || isGoogleAuthHost(pageHost)) {
        setHeaderPreserveCase(h, 'User-Agent', FIREFOX_UA);
        setHeaderPreserveCase(h, 'Sec-CH-Prefers-Color-Scheme', scheme);
        return cb({ requestHeaders: h });
      }

      const curPriv = settings(wcProfileId(details.webContents)).privacy || {};
      if (curPriv.gpc) {
        setHeaderPreserveCase(h, 'Sec-GPC', '1');
      }
      // Cross-origin Referrer trimming: only send origin, never private paths/queries across domains
      if (curPriv.trimReferrer !== false) {
        const refKey = Object.keys(h).find((k) => k.toLowerCase() === 'referer');
        if (refKey && h[refKey]) {
          try {
            const refU = new URL(h[refKey]);
            const dstU = new URL(details.url);
            if (refU.origin !== dstU.origin && /^https?:$/.test(refU.protocol)) {
              h[refKey] = `${refU.origin}/`;
            }
          } catch { /* ignore */ }
        }
      }
      setHeaderPreserveCase(h, 'sec-ch-ua', `"Chromium";v="${CHROME_MAJOR}", "Google Chrome";v="${CHROME_MAJOR}", "Not_A Brand";v="24"`);
      setHeaderPreserveCase(h, 'sec-ch-ua-full-version-list', `"Chromium";v="${CHROME}", "Google Chrome";v="${CHROME}", "Not_A Brand";v="24.0.0.0"`);
      setHeaderPreserveCase(h, 'sec-ch-ua-mobile', '?0');
      setHeaderPreserveCase(h, 'sec-ch-ua-platform', IS_MAC ? '"macOS"' : process.platform === 'win32' ? '"Windows"' : '"Linux"');
      setHeaderPreserveCase(h, 'Sec-CH-Prefers-Color-Scheme', scheme);
      cb({ requestHeaders: h });
    } catch {
      cb({});
    }
  });

  ses.setPermissionRequestHandler((wc, permission, callback, details) => {
    const allowed = ['fullscreen', 'clipboard-sanitized-write', 'pointerLock', 'keyboardLock', 'window-management'];
    if (allowed.includes(permission)) return callback(true);
    if (['media', 'geolocation', 'notifications', 'midi', 'clipboard-read', 'display-capture'].includes(permission)) {
      const origin = (() => { try { return new URL(details.requestingUrl).host; } catch { return 'This site'; } })();
      const what = permission === 'media' ? `use your ${(details.mediaTypes || ['camera/microphone']).join(' & ')}`
        : permission === 'geolocation' ? 'know your location'
        : permission === 'notifications' ? 'show notifications' : `use "${permission}"`;
      const win = BrowserWindow.fromWebContents(wc.hostWebContents || wc) || BrowserWindow.getFocusedWindow();
      const perms = storeGet('permissions') || {};
      const key = `${origin}|${permission}`;
      if (key in perms) return callback(perms[key]);
      dialog.showMessageBox(win, {
        type: 'question', buttons: ['Allow', 'Block'], defaultId: 0, cancelId: 1,
        message: `${origin} wants to ${what}`, checkboxLabel: 'Remember for this site', checkboxChecked: true,
      }).then(({ response, checkboxChecked }) => {
        const ok = response === 0;
        if (checkboxChecked) { perms[key] = ok; storeSet('permissions', perms); }
        callback(ok);
      });
      return;
    }
    callback(false);
  });

  ses.on('will-download', (event, item) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const dir = app.getPath('downloads');
    let name = item.getFilename();
    let target = path.join(dir, name);
    let n = 1;
    while (fs.existsSync(target)) {
      const ext = path.extname(name);
      target = path.join(dir, `${path.basename(name, ext)} (${n++})${ext}`);
    }
    item.setSavePath(target);
    downloads.set(id, item);
    let lastBytes = 0;
    let lastTs = Date.now();
    let smoothSpeed = 0;
    const startedMs = (item.getStartTime() || Date.now() / 1000) * 1000;
    const send = (state) => {
      const now = Date.now();
      const received = item.getReceivedBytes();
      const total = item.getTotalBytes();
      const paused = item.isPaused();
      const dt = (now - lastTs) / 1000;
      if (dt >= 0.25 && !paused && state === 'progressing') {
        const inst = Math.max(0, (received - lastBytes) / dt);
        smoothSpeed = smoothSpeed ? (smoothSpeed * 0.65 + inst * 0.35) : inst;
        lastBytes = received;
        lastTs = now;
      }
      const speed = (state === 'progressing' && !paused) ? Math.round(smoothSpeed) : 0;
      const eta = (speed > 0 && total > received) ? Math.ceil((total - received) / speed) : 0;
      broadcast('download:update', {
        id,
        name: path.basename(target),
        path: target,
        url: item.getURL(),
        mime: item.getMimeType() || '',
        state: paused && state === 'progressing' ? 'paused' : state,
        paused,
        canResume: item.canResume(),
        received,
        total,
        speed,
        eta,
        started: startedMs,
        updatedAt: now,
      });
    };
    send('progressing');
    item.on('updated', (_e, state) => send(state === 'interrupted' ? 'interrupted' : 'progressing'));
    item.once('done', (_e, state) => { send(state); downloads.delete(id); });
  });
}
const downloads = new Map();

function resolveWebTheme(profileId = 'default') {
  const t = settings(profileId)?.theme || 'dark';
  if (t === 'light') return 'light';
  if (t === 'dark') return 'dark';
  return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
}

let lastAppliedWebTheme = null;
async function syncGoogleThemeCookies(scheme) {
  const sessions = [
    session.defaultSession,
    session.fromPartition(PARTITION),
    session.fromPartition(PRIVATE_PARTITION),
  ];
  const updateF6 = (prefVal) => {
    const parts = String(prefVal || '').split('&').filter(Boolean);
    let found = false;
    const next = parts.map((p) => {
      if (!p.startsWith('f6=')) return p;
      found = true;
      const cur = parseInt(p.slice(3), 16) || 0;
      const val = scheme === 'dark' ? ((cur | 0x400) & ~0x40000) : ((cur & ~0x400) | 0x40000);
      return `f6=${val.toString(16)}`;
    });
    if (!found) next.push(scheme === 'dark' ? 'f6=400' : 'f6=40000');
    return next.join('&');
  };
  for (const ses of sessions) {
    try {
      const existing = await ses.cookies.get({ name: 'PREF' });
      const googlePrefs = existing.filter((c) => /(^|\.)google\.[a-z.]+$/i.test(c.domain || ''));
      if (googlePrefs.length) {
        for (const c of googlePrefs) {
          const dom = c.domain.startsWith('.') ? c.domain.slice(1) : c.domain;
          const url = `https://${dom}${c.path || '/'}`;
          const value = updateF6(c.value);
          if (value !== c.value) {
            await ses.cookies.set({
              url,
              name: 'PREF',
              value,
              domain: c.domain,
              path: c.path || '/',
              secure: true,
              httpOnly: !!c.httpOnly,
              sameSite: c.sameSite || 'lax',
              expirationDate: c.expirationDate || Math.floor(Date.now() / 1000) + 31536000,
            }).catch(() => {});
          }
        }
      } else {
        await ses.cookies.set({
          url: 'https://www.google.com/',
          name: 'PREF',
          value: scheme === 'dark' ? 'f6=400' : 'f6=40000',
          domain: '.google.com',
          path: '/',
          secure: true,
          sameSite: 'lax',
          expirationDate: Math.floor(Date.now() / 1000) + 31536000,
        }).catch(() => {});
      }
    } catch { /* ignore */ }
  }
}

// ───────────────────────── Windows ─────────────────────────
function applyWindowLook(profileId = null) {
  const focused = BrowserWindow.getFocusedWindow();
  const activePid = profileId || focused?.__profileId || 'default';
  const activeS = settings(activePid);
  nativeTheme.themeSource = activeS.theme === 'system' ? 'system' : activeS.theme;
  const scheme = resolveWebTheme(activePid);
  const changed = lastAppliedWebTheme !== null && lastAppliedWebTheme !== scheme;
  lastAppliedWebTheme = scheme;

  syncGoogleThemeCookies(scheme).then(() => {
    if (!changed) return;
    // Live-refresh open Google Search tabs so they immediately match Light / Dark mode
    for (const wc of webContents.getAllWebContents()) {
      try {
        if (wc.isDestroyed() || wc.getType() !== 'webview') continue;
        const u = wc.getURL() || '';
        if (/^https?:\/\/(www\.)?google\.[a-z.]+\//i.test(u)) {
          wc.reload();
        }
      } catch { /* ignore */ }
    }
  }).catch(() => {});

  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.__flux) continue;
    if (profileId && win.__profileId !== profileId) continue;
    const s = settings(win.__profileId || 'default');
    const isLight = s.theme === 'light' || (s.theme === 'system' && !nativeTheme.shouldUseDarkColors);
    if (IS_MAC) {
      win.setVibrancy(s.glass ? 'under-window' : null);
      if (!s.glass) win.setBackgroundColor(isLight ? '#eceef2' : '#0e0e10');
    } else if (IS_WIN) {
      win.setBackgroundColor(isLight ? '#eceef3' : '#0b0b12');
      try {
        win.setTitleBarOverlay({
          color: '#00000000',
          symbolColor: isLight ? '#18191f' : '#e8e8f0',
          height: 34,
        });
      } catch { /* unsupported on older Windows */ }
    }
  }
}

// ───────────────────────── Multi-Profiles ─────────────────────────
const DEFAULT_PROFILES = [{ id: 'default', name: 'Personal', color: '#0a84ff', icon: 'home' }];
const PROFILE_SCOPED_KEYS = new Set(['settings', 'session', 'history', 'bookmarks', 'readingList', 'notes', 'highlights', 'sessions', 'boosts', 'zooms', 'todos', 'quicknote', 'permissions']);

function getProfiles() {
  const list = storeGet('profiles');
  if (Array.isArray(list) && list.length) return list;
  storeSet('profiles', DEFAULT_PROFILES);
  return DEFAULT_PROFILES;
}
function saveProfilesList(next) {
  storeSet('profiles', next);
  broadcast('profiles:changed', next);
}
const authManager = createAuthManager(
  DATA_DIR,
  settings,
  getProfiles,
  saveProfilesList,
  (fb) => setSettings({ firebase: fb }),
);
function profileStoreKey(key, profileId) {
  if (!profileId || profileId === 'default' || !PROFILE_SCOPED_KEYS.has(key)) return key;
  return `p_${profileId}_${key}`;
}
function senderProfileId(e) {
  const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
  return win?.__profileId || 'default';
}

function createWindow({ isPrivate = false, isGuest = false, profileId = 'default', url = null } = {}) {
  const prof = getProfiles().find((p) => p.id === profileId) || getProfiles()[0];
  const pid = isGuest ? 'guest' : (prof?.id || 'default');
  const s = settings(pid);
  const titleLabel = isPrivate ? 'Fray — Private' : isGuest ? 'Fray — Guest' : pid !== 'default' ? `Fray — ${prof.name}` : 'Fray';
  const isLightInit = s.theme === 'light' || (s.theme === 'system' && !nativeTheme.shouldUseDarkColors);
  const winIcoPath = path.join(ROOT, 'build', 'icon.ico');
  const winIcon = IS_WIN && fs.existsSync(winIcoPath) ? winIcoPath : path.join(ROOT, 'build', 'icon.png');
  const win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 640, minHeight: 420,
    title: titleLabel,
    show: false,
    autoHideMenuBar: !IS_MAC,
    backgroundColor: IS_MAC && s.glass ? '#00000000' : (isLightInit ? '#eceef3' : '#0b0b12'),
    ...(IS_MAC ? {
      titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 15 },
      vibrancy: s.glass ? 'under-window' : undefined, visualEffectState: 'active',
    } : {
      titleBarStyle: 'hidden',
      titleBarOverlay: {
        color: '#00000000',
        symbolColor: isLightInit ? '#18191f' : '#e8e8f0',
        height: 34,
      },
    }),
    icon: winIcon,
    webPreferences: {
      preload: path.join(__dirname, 'preload-shell.js'),
      webviewTag: true, contextIsolation: true, nodeIntegration: false, sandbox: true,
      spellcheck: true,
    },
  });
  win.__flux = true;
  win.__private = isPrivate || isGuest;
  win.__profileId = pid;
  const q = new URLSearchParams();
  if (isPrivate || isGuest) q.set('private', '1');
  if (isGuest) q.set('guest', '1');
  q.set('profile', pid);
  if (url) q.set('url', url);
  const sameProfileWins = BrowserWindow.getAllWindows().filter((w) => w.__flux && w.__profileId === pid && !w.__private);
  if (sameProfileWins.length === 1 && !isPrivate && !isGuest) q.set('primary', '1');
  win.loadFile(path.join(ROOT, 'src', 'shell', 'index.html'), { search: q.toString() });
  win.once('ready-to-show', () => { if (!IS_SMOKE_TEST) win.show(); });
  if (IS_SMOKE_TEST) {
    const errors = [];
    win.webContents.on('console-message', (_e, level, msg) => {
      if (level >= 3) errors.push(String(msg));
    });
    win.webContents.on('did-fail-load', (_e, code, desc) => {
      errors.push(`did-fail-load ${code}: ${desc}`);
    });
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          const probe = await win.webContents.executeJavaScript(`(() => {
            const F = window.F;
            return {
              hasF: Boolean(F),
              platform: F?.native?.platform || '',
              isWin: Boolean(F?.isWin),
              isMac: Boolean(F?.isMac),
              bodyWin: document.body.classList.contains('win'),
              bodyMac: document.body.classList.contains('mac'),
              mod: F?.mod || '',
              fmtSample: F?.fmtKeys ? F.fmtKeys('⌘⇧T') : '',
              tabsCount: Array.isArray(F?.tabs) ? F.tabs.length : 0,
              hasWali: Boolean(F?.wali),
              hasDownloadsBtn: Boolean(document.querySelector('#btn-dl')),
              backTip: document.querySelector('#btn-back')?.dataset?.tip || '',
            };
          })()`);
          // Verify WebRequest header mutation never triggers Chromium TrustedHeaderClient SIGTRAP
          // when mixed-casing headers (Sec-CH-UA, sec-ch-prefers-color-scheme, User-Agent, Referer) are sent.
          let webRequestOk = false;
          try {
            const http = require('http');
            let navHits = 0;
            const srv = http.createServer((req, res) => {
              if (req.url === '/redir') {
                res.writeHead(302, { Location: '/page' });
                res.end();
                return;
              }
              if (req.url === '/page') {
                navHits += 1;
                res.writeHead(200, {
                  'Content-Type': 'text/html',
                  'ETag': '"fray-smoke-page"',
                  'Accept-CH': 'Sec-CH-UA, Sec-CH-UA-Full-Version-List, Sec-CH-Prefers-Color-Scheme',
                });
                res.end('<!doctype html><title>Fray Smoke</title><script>fetch("/echo").catch(()=>{})</script>');
                return;
              }
              res.writeHead(200, {
                'Content-Type': 'application/json',
                'ETag': '"fray-smoke-1"',
                'Accept-CH': 'Sec-CH-UA, Sec-CH-UA-Full-Version-List, Sec-CH-Prefers-Color-Scheme',
              });
              res.end(JSON.stringify(req.headers));
            });
            await new Promise((r) => srv.listen(0, '127.0.0.1', r));
            const port = srv.address().port;
            const testSes = session.fromPartition(PARTITION);
            const r1 = await testSes.fetch(`http://127.0.0.1:${port}/echo`, {
              headers: {
                'Sec-CH-UA': '"Not_A Brand";v="99"',
                'Sec-CH-UA-Full-Version-List': '"Not_A Brand";v="99.0"',
                'sec-ch-prefers-color-scheme': 'dark',
                'user-agent': 'FraySmokeTest/1.0',
              },
            });
            const h1 = await r1.json();
            const r2 = await testSes.fetch(`http://127.0.0.1:${port}/echo`, {
              headers: {
                'If-None-Match': '"fray-smoke-1"',
                'SEC-CH-UA': '"Old";v="1"',
                'SEC-CH-PREFERS-COLOR-SCHEME': 'light',
              },
            });
            const h2 = await r2.json();
            // Also exercise real renderer navigation + reload through ProxyingURLLoaderFactory / TrustedHeaderClient
            const probeWin = new BrowserWindow({
              show: false, width: 320, height: 240,
              webPreferences: { partition: PARTITION, sandbox: true, contextIsolation: true },
            });
            await probeWin.loadURL(`http://127.0.0.1:${port}/redir`, {
              httpReferrer: `http://localhost:${port}/private/path?secret=1`,
            });
            await probeWin.loadURL(`http://127.0.0.1:${port}/page`);
            probeWin.destroy();
            srv.close();
            webRequestOk = r1.ok && r2.ok && navHits >= 2
              && Boolean(h1['sec-ch-ua']) && Boolean(h2['sec-ch-ua']);
          } catch (wrErr) {
            errors.push(`webRequest: ${wrErr?.message || wrErr}`);
          }
          const fatalErrors = errors.filter((e) => !/violates the following Content Security Policy/i.test(e));
          const ok = probe.hasF && probe.tabsCount >= 1 && probe.hasWali && probe.hasDownloadsBtn && webRequestOk && fatalErrors.length === 0
            && (!IS_WIN || (probe.isWin && probe.bodyWin && probe.fmtSample === 'Ctrl+Shift+T' && !probe.backTip.includes('⌘')));
          console.log(`${ok ? 'SMOKE_TEST_PASS' : 'SMOKE_TEST_FAIL'} ${JSON.stringify({ platform: process.platform, arch: process.arch, webRequestOk, probe, errors: fatalErrors })}`);
          app.exit(ok ? 0 : 1);
        } catch (err) {
          console.error('SMOKE_TEST_FAIL', err?.message || err);
          app.exit(1);
        }
      }, 2800);
    });
  }
  win.on('enter-full-screen', () => win.webContents.send('window:fullscreen', true));
  win.on('leave-full-screen', () => win.webContents.send('window:fullscreen', false));
  win.on('focus', () => {
    if (!settings().firebase?.apiKey) {
      const auto = authManager.tryAutoConnect({ checkClipboard: true });
      if (auto?.connected && !win.webContents.isDestroyed()) {
        win.webContents.send('auth:autoConnected', auto);
      }
    }
  });

  // Lock down every webview the shell attaches.
  win.webContents.on('will-attach-webview', (_e, prefs, params) => {
    delete prefs.preloadURL;
    prefs.preload = path.join(__dirname, 'preload-page.js');
    prefs.nodeIntegration = false;
    prefs.contextIsolation = true;
    prefs.sandbox = true;
    prefs.spellcheck = true;
    if (!/^(https?:|flux:|chrome-extension:|about:|data:|file:|blob:)/.test(params.src || 'about:blank')) params.src = 'about:blank';
  });
  if (process.argv.includes('--onboarding')) {
    win.webContents.once('did-finish-load', () => {
      setTimeout(() => { if (!win.isDestroyed()) win.webContents.send('cmd', 'onboarding'); }, 520);
    });
  }
  return win;
}

const hostOf = (wc) => (wc.hostWebContents && !wc.hostWebContents.isDestroyed() ? wc.hostWebContents : null);
function sendHost(wc, channel, payload) {
  const host = hostOf(wc);
  if (host) host.send(channel, payload);
}

const attachAuthUaSync = (targetWc) => {
  const syncAuthUa = (navUrl) => {
    try {
      const h = new URL(navUrl).hostname;
      targetWc.setUserAgent(isGoogleAuthHost(h) ? FIREFOX_UA : USER_AGENT);
    } catch { /* ignore */ }
  };
  targetWc.on('will-navigate', (_ev, navUrl) => syncAuthUa(navUrl));
  targetWc.on('did-start-navigation', (_ev, navUrl, _inPlace, isMainFrame) => { if (isMainFrame) syncAuthUa(navUrl); });
  targetWc.on('will-redirect', (_ev, navUrl, _inPlace, isMainFrame) => { if (isMainFrame) syncAuthUa(navUrl); });
};

app.on('web-contents-created', (_e, wc) => {
  if (wc.getType() !== 'webview') return;
  if (wc.session) configureSession(wc.session);
  attachAuthUaSync(wc);
  wc.setWindowOpenHandler(({ url, disposition, features }) => {
    // Only spawn a real modal-top OAuth popup window for genuine JS window.open(..., features) popups
    // that need window.opener.postMessage; regular target="_blank" links (including Sign-In links) stay inside the same browser!
    const hasPopupFeatures = Boolean(features && /width=|height=|popup|toolbar=no|menubar=no/i.test(features));
    const isJsAuthPopup = (disposition === 'new-window' && hasPopupFeatures)
      || (disposition === 'new-window' && /accounts\.google\.|appleid\.apple\.com|login\.microsoftonline\.com|login\.live\.com|auth0\.com|github\.com\/login\/oauth|\/oauth/i.test(url));
    if (isJsAuthPopup) {
      const parentWin = BrowserWindow.fromWebContents(hostOf(wc) || wc) || undefined;
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          parent: parentWin,
          width: 540,
          height: 700,
          autoHideMenuBar: true,
          title: 'Sign in — Fray',
          webPreferences: {
            session: wc.session,
            preload: path.join(__dirname, 'preload-page.js'),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
          },
        },
      };
    }
    sendHost(wc, 'tab:open', { url, background: disposition === 'background-tab', fromWcId: wc.id });
    return { action: 'deny' };
  });
  wc.on('context-menu', (_ev, params) => buildContextMenu(wc, params));
  wc.on('did-create-window', (child, details) => {
    const u = String(details?.url || '');
    const ua = /accounts\.google\.|accounts\.youtube\.com|myaccount\.google\.com/i.test(u) ? FIREFOX_UA : USER_AGENT;
    child.webContents.setUserAgent(ua);
    attachAuthUaSync(child.webContents);
    child.on('closed', () => {
      try {
        wc.session?.cookies?.flushStore?.().catch(() => {});
        wc.session?.flushStorageData?.();
      } catch { /* ignore */ }
    });
  });
});

// ───────────────────────── Context menu ─────────────────────────
function buildContextMenu(wc, p) {
  const act = (action, payload = {}) => () => sendHost(wc, 'ctx:action', { wcId: wc.id, action, ...payload });
  const t = [];
  const sel = (p.selectionText || '').trim();
  const short = sel.length > 28 ? `${sel.slice(0, 28)}…` : sel;
  if (p.isEditable) {
    for (const s of (p.dictionarySuggestions || []).slice(0, 4)) t.push({ label: s, click: () => wc.replaceMisspelling(s) });
    if (p.misspelledWord) t.push({ label: 'Add to Dictionary', click: () => wc.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, { type: 'separator' });
    t.push({ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' },
      { role: 'pasteAndMatchStyle' }, { role: 'selectAll' }, { type: 'separator' });
  }
  if (p.linkURL) {
    t.push(
      { label: 'Open Link in New Tab', click: act('open-tab', { url: p.linkURL }) },
      { label: 'Open Link in Background', click: act('open-bg', { url: p.linkURL }) },
      { label: 'Open in Glance', click: act('glance', { url: p.linkURL }) },
      { label: 'Pin in Floating Mini-Browser', click: act('float', { url: p.linkURL }) },
      { label: 'Open in Split View', click: act('open-split', { url: p.linkURL }) },
      { label: 'Open in Private Window', click: () => createWindow({ isPrivate: true, url: p.linkURL }) },
      ...(/^https?:/i.test(p.linkURL) ? [{ label: 'Open Link in System Browser', click: () => shell.openExternal(p.linkURL) }] : []),
      { type: 'separator' },
      { label: 'Copy Link', click: () => clipboard.writeText(p.linkURL) },
      { label: 'Ask Fray AI About Link', click: act('ai', { prompt: `What can you tell me about this link? ${p.linkURL}` }) },
      { type: 'separator' },
    );
  }
  if (p.mediaType === 'image' && p.srcURL) {
    t.push(
      { label: 'Open Image in New Tab', click: act('open-tab', { url: p.srcURL }) },
      { label: 'Copy Image', click: () => wc.copyImageAt(p.x, p.y) },
      { label: 'Copy Image Address', click: () => clipboard.writeText(p.srcURL) },
      { label: 'Save Image', click: () => wc.downloadURL(p.srcURL) },
      { type: 'separator' },
    );
  }
  if (p.mediaType === 'video') {
    t.push({ label: 'Picture in Picture', click: act('pip') }, { label: 'Save Video', enabled: !!p.srcURL && !p.srcURL.startsWith('blob:'), click: () => wc.downloadURL(p.srcURL) }, { type: 'separator' });
  }
  if (sel && !p.isEditable) {
    t.push(
      { role: 'copy' },
      { label: `Search for “${short}”`, click: act('search', { text: sel }) },
      { type: 'separator' },
      { label: 'Ask Fray AI', click: act('ai', { prompt: sel, withSelection: true }) },
      { label: 'Explain This', click: act('ai', { prompt: `Explain this clearly and simply:\n\n"${sel}"` }) },
      { label: 'Summarize Selection', click: act('ai', { prompt: `Summarize this in a few bullet points:\n\n"${sel}"` }) },
      { label: 'Translate to English', click: act('ai', { prompt: `Translate this to English (if it's already English, translate to Spanish). Only output the translation:\n\n"${sel}"` }) },
      { label: 'Add to Notes', click: act('note', { text: sel }) },
      { label: 'Ask Wali Agent About Selection', click: act('flux-agent', { text: sel, url: wc.getURL() }) },
      { label: 'Save Selection to AI Brain', click: act('brain-save', { text: sel, url: wc.getURL() }) },
      {
        label: 'Highlight on Page',
        submenu: [
          { label: 'Amber Highlight', click: act('highlight', { text: sel, color: 'amber' }) },
          { label: 'Mint Highlight', click: act('highlight', { text: sel, color: 'mint' }) },
          { label: 'Sky Highlight', click: act('highlight', { text: sel, color: 'sky' }) },
          { label: 'Rose Highlight', click: act('highlight', { text: sel, color: 'rose' }) },
        ],
      },
      { type: 'separator' },
    );
  }
  if (!p.isEditable && !sel && !p.linkURL && p.mediaType === 'none') {
    t.push(
      { label: 'Back', enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() },
      { label: 'Forward', enabled: wc.navigationHistory.canGoForward(), click: () => wc.navigationHistory.goForward() },
      { label: 'Reload', click: () => wc.reload() },
      { type: 'separator' },
      { label: 'Summarize Page with AI', click: act('summarize') },
      { label: 'Hand Off Page to Wali Agent', click: act('flux-agent-page') },
      { label: 'Save Page to AI Brain', click: act('brain-save-page') },
      { label: 'Translate Page', click: act('translate') },
      { label: 'Reader Mode', click: act('reader') },
      { label: 'Listen to Page (Read Aloud)', click: act('read-aloud') },
      { label: 'Pin in Floating Mini-Browser', click: act('float', { url: wc.getURL() }) },
      { label: 'Save to Reading List', click: act('read-later') },
      { label: 'Screenshot Page', click: act('screenshot') },
      { label: 'Boost This Site…', click: act('boost') },
      { label: 'Save Page As…', click: act('save') },
      { label: 'Print…', click: () => wc.print() },
      ...(/^https?:/i.test(wc.getURL()) ? [{ label: 'Open Page in System Browser', click: () => shell.openExternal(wc.getURL()) }] : []),
      { type: 'separator' },
      { label: 'View Page Source', click: act('open-tab', { url: `view-source:${wc.getURL()}` }) },
    );
  }
  t.push({ label: 'Inspect', click: () => { wc.inspectElement(p.x, p.y); } });
  Menu.buildFromTemplate(t).popup({ window: BrowserWindow.fromWebContents(hostOf(wc) || wc) });
}

// ───────────────────────── App menu (global shortcuts) ─────────────────────────
function cmd(name, arg) {
  return () => {
    const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows().find((w) => w.__flux);
    if (win && win.__flux) win.webContents.send('cmd', { name, arg });
    else if (name === 'new-tab' || name === 'new-window') createWindow();
  };
}
function buildAppMenu() {
  const tabNums = Array.from({ length: 9 }, (_, i) => ({
    label: i === 8 ? 'Last Tab' : `Tab ${i + 1}`, accelerator: `CmdOrCtrl+${i + 1}`, click: cmd('tab-index', i),
  }));
  const template = [
    ...(IS_MAC ? [{
      label: 'Fray',
      submenu: [
        { label: 'About Fray', click: cmd('open-url', 'flux://settings/#about') },
        { label: 'Check for Updates…', click: () => { updater.checkForUpdates({ silent: false }).catch(() => {}); cmd('open-url', 'flux://settings/#about')(); } },
        { label: 'Welcome to Fray…', accelerator: 'Shift+Alt+K', click: cmd('onboarding') },
        { type: 'separator' },
        { label: 'Settings…', accelerator: 'Cmd+,', click: cmd('settings') },
        { label: 'Make Fray Default Browser', click: () => { app.setAsDefaultProtocolClient('http'); app.setAsDefaultProtocolClient('https'); } },
        { type: 'separator' },
        { role: 'services' }, { type: 'separator' },
        { label: 'Hide Fray', role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' },
        { label: 'Quit Fray', role: 'quit' },
      ],
    }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'New Tab', accelerator: 'CmdOrCtrl+T', click: cmd('new-tab') },
        { label: 'New Tab Group…', accelerator: 'CmdOrCtrl+Alt+G', click: cmd('new-group') },
        { label: 'New Window', accelerator: 'CmdOrCtrl+N', click: () => createWindow() },
        { label: 'New Private Window', accelerator: 'CmdOrCtrl+Shift+N', click: () => createWindow({ isPrivate: true }) },
        { label: 'Open Location…', accelerator: 'CmdOrCtrl+L', click: cmd('location') },
        { type: 'separator' },
        { label: 'Close Tab', accelerator: 'CmdOrCtrl+W', click: cmd('close-tab') },
        { label: 'Reopen Closed Tab', accelerator: 'CmdOrCtrl+Shift+T', click: cmd('reopen-tab') },
        { label: 'Close Window', accelerator: 'CmdOrCtrl+Shift+W', role: 'close' },
        { type: 'separator' },
        { label: 'Save Page As…', click: cmd('save') },
        { label: 'Print…', accelerator: 'CmdOrCtrl+P', click: cmd('print') },
        ...(!IS_MAC ? [{ type: 'separator' }, { label: 'Settings', accelerator: 'Ctrl+,', click: cmd('settings') }, { role: 'quit' }] : []),
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' },
        { role: 'pasteAndMatchStyle' }, { role: 'delete' }, { role: 'selectAll' }, { type: 'separator' },
        { label: 'Find in Page…', accelerator: 'CmdOrCtrl+F', click: cmd('find') },
        { label: 'Find Next', accelerator: 'CmdOrCtrl+G', click: cmd('find-next') },
        { label: 'Find Previous', accelerator: 'CmdOrCtrl+Shift+G', click: cmd('find-prev') },
        { type: 'separator' },
        { label: 'Copy Page URL', accelerator: 'CmdOrCtrl+Shift+C', click: cmd('copy-url') },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Command Palette', accelerator: 'CmdOrCtrl+K', click: cmd('palette') },
        { label: 'Search Open Tabs', accelerator: 'CmdOrCtrl+Shift+A', click: cmd('tab-search') },
        { label: 'Keyboard Shortcuts', accelerator: 'CmdOrCtrl+/', click: cmd('shortcuts') },
        { label: 'Toggle Sidebar (Compact Mode)', accelerator: 'CmdOrCtrl+S', click: cmd('toggle-compact') },
        { label: 'Zen Focus Mode', accelerator: 'CmdOrCtrl+Shift+F', click: cmd('focus-mode') },
        { label: 'Toggle Bookmarks Bar', accelerator: 'CmdOrCtrl+B', click: cmd('toggle-bmbar') },
        { label: 'Web AI Sidebar', accelerator: 'CmdOrCtrl+E', click: cmd('panel', 'ai') },
        { label: 'Wali AI Agent', accelerator: 'CmdOrCtrl+Alt+B', click: cmd('panel', 'flux') },
        { label: 'Fray Studio (Themes, Mods & Limiter)', accelerator: 'CmdOrCtrl+Alt+S', click: cmd('panel', 'look') },
        { label: 'Panic Button (Mute & Hide Tabs)', accelerator: 'CmdOrCtrl+Shift+X', click: cmd('panic') },
        { label: 'Notes', accelerator: 'CmdOrCtrl+Shift+E', click: cmd('panel', 'notes') },
        { label: 'History', accelerator: 'CmdOrCtrl+Y', click: cmd('panel', 'history') },
        { label: 'Bookmarks', accelerator: 'CmdOrCtrl+Shift+B', click: cmd('panel', 'bookmarks') },
        { label: 'Downloads', accelerator: 'CmdOrCtrl+Shift+J', click: cmd('panel', 'downloads') },
        { type: 'separator' },
        { label: 'Split View', accelerator: 'CmdOrCtrl+\\', click: cmd('split') },
        { label: 'Reader Mode', accelerator: 'CmdOrCtrl+Alt+R', click: cmd('reader') },
        { label: 'Picture in Picture', accelerator: 'CmdOrCtrl+Shift+P', click: cmd('pip') },
        { label: 'Screenshot Page', accelerator: 'CmdOrCtrl+Shift+S', click: cmd('screenshot') },
        { type: 'separator' },
        { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: cmd('reload') },
        { label: 'Hard Reload', accelerator: 'CmdOrCtrl+Shift+R', click: cmd('hard-reload') },
        { type: 'separator' },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', click: cmd('zoom', 1) },
        { label: 'Zoom In ', accelerator: 'CmdOrCtrl+Plus', visible: false, click: cmd('zoom', 1) },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: cmd('zoom', -1) },
        { label: 'Actual Size', accelerator: 'CmdOrCtrl+0', click: cmd('zoom', 0) },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        { label: 'Page Developer Tools', accelerator: IS_MAC ? 'Cmd+Alt+I' : 'Ctrl+Shift+I', click: cmd('devtools') },
        { label: 'Fray Developer Tools', accelerator: IS_MAC ? 'Cmd+Alt+Shift+I' : 'Ctrl+Alt+Shift+I', click: () => BrowserWindow.getFocusedWindow()?.webContents.openDevTools({ mode: 'detach' }) },
      ],
    },
    {
      label: 'History',
      submenu: [
        { label: 'Back', accelerator: 'CmdOrCtrl+[', click: cmd('back') },
        { label: 'Forward', accelerator: 'CmdOrCtrl+]', click: cmd('forward') },
        { label: 'Home', accelerator: 'CmdOrCtrl+Shift+H', click: cmd('home') },
        { type: 'separator' },
        { label: 'Show All History', click: cmd('panel', 'history') },
        { label: 'Bookmark This Page', accelerator: 'CmdOrCtrl+D', click: cmd('bookmark') },
      ],
    },
    {
      label: 'Tabs',
      submenu: [
        { label: 'Next Tab', accelerator: 'Ctrl+Tab', click: cmd('next-tab') },
        { label: 'Previous Tab', accelerator: 'Ctrl+Shift+Tab', click: cmd('prev-tab') },
        { label: 'Next Tab ', accelerator: 'CmdOrCtrl+Alt+Right', visible: false, click: cmd('next-tab') },
        { label: 'Previous Tab ', accelerator: 'CmdOrCtrl+Alt+Left', visible: false, click: cmd('prev-tab') },
        { type: 'separator' },
        { label: 'Next Workspace', accelerator: 'Ctrl+Alt+Right', click: cmd('next-ws') },
        { label: 'Previous Workspace', accelerator: 'Ctrl+Alt+Left', click: cmd('prev-ws') },
        { type: 'separator' },
        { label: 'Pin / Unpin Tab', click: cmd('pin') },
        { label: 'Duplicate Tab', click: cmd('duplicate') },
        { label: 'Mute / Unmute Tab', accelerator: 'CmdOrCtrl+Shift+M', click: cmd('mute') },
        { type: 'separator' },
        ...tabNums,
      ],
    },
    { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'zoom' }, ...(IS_MAC ? [{ type: 'separator' }, { role: 'front' }] : [])] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ───────────────────────── AI ─────────────────────────
const aiJobs = new Map();
async function* readLines(res) {
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line) yield line;
    }
  }
  if (buf.trim()) yield buf.trim();
}

async function aiStream(sender, id, messages) {
  const winForBrain = BrowserWindow.fromWebContents(sender.hostWebContents || sender);
  const brainPid = winForBrain?.__profileId || 'default';
  const ai = settings(brainPid).ai;
  const ctrl = new AbortController();
  aiJobs.set(id, ctrl);
  const emit = (delta) => !sender.isDestroyed() && sender.send('ai:chunk', { id, delta });
  const brainSt = brain.getState(brainPid);
  const localModelCfg = (brainSt.models || []).find((m) => m.id === 'local');
  const lastUserTxt = [...(messages || [])].reverse().find((m) => m.role === 'user')?.content || '';
  const brainCtx = (brainSt.autoInjectLocal !== false && localModelCfg?.connected !== false)
    ? brain.buildContext(brainPid, { query: lastUserTxt, modelId: 'local', maxItems: 10 }).text
    : '';
  const system = [
    'You are Fray AI, an expert, sharp, proactive assistant built directly into the Fray macOS browser.',
    'Think carefully before answering. Give direct, well-structured, accurate answers without filler or fluff.',
    'Use clean Markdown (concise headings, bullet points, tables, **bold** key terms, fenced code blocks with language tags) when helpful.',
    'If the user shares webpage context, prioritize answering specifically from that page and highlight actionable takeaways.',
    ai.systemPrompt || '',
    brainCtx || '',
  ].filter(Boolean).join('\n\n').trim();
  try {
    let res;
    if (ai.provider === 'gemini') {
      if (!ai.geminiKey) throw new Error('NO_KEY');
      const model = ai.geminiModel || 'gemini-flash-latest';
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ai.geminiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        }),
      });
      if (!res.ok) throw new Error(`Gemini error ${res.status}: ${(await res.text()).slice(0, 300)}`);
      for await (const line of readLines(res)) {
        if (!line.startsWith('data:')) continue;
        try {
          const j = JSON.parse(line.slice(5));
          const txt = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
          if (txt) emit(txt);
        } catch { /* partial */ }
      }
    } else if (ai.provider === 'openai') {
      if (!ai.openaiKey && /openai\.com/.test(ai.openaiBase)) throw new Error('NO_KEY');
      const base = (ai.openaiBase || 'https://api.openai.com/v1').replace(/\/$/, '');
      res = await fetch(`${base}/chat/completions`, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', ...(ai.openaiKey ? { Authorization: `Bearer ${ai.openaiKey}` } : {}) },
        body: JSON.stringify({ model: ai.openaiModel || 'gpt-4o-mini', stream: true, messages: [{ role: 'system', content: system }, ...messages] }),
      });
      if (!res.ok) throw new Error(`AI error ${res.status}: ${(await res.text()).slice(0, 300)}`);
      for await (const line of readLines(res)) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') break;
        try { const d = JSON.parse(data).choices?.[0]?.delta?.content; if (d) emit(d); } catch { /* partial */ }
      }
    } else {
      const base = (ai.ollamaUrl || 'http://localhost:11434').replace(/\/$/, '');
      res = await fetch(`${base}/api/chat`, {
        method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: ai.ollamaModel || 'llama3.2', stream: true, messages: [{ role: 'system', content: system }, ...messages] }),
      }).catch(() => { throw new Error('Could not reach the local AI at ' + base + '. Is Ollama running?'); });
      if (!res.ok) throw new Error(`Local AI error ${res.status}: ${(await res.text()).slice(0, 300)}`);
      for await (const line of readLines(res)) {
        try { const j = JSON.parse(line); if (j.message?.content) emit(j.message.content); } catch { /* partial */ }
      }
    }
    if (!sender.isDestroyed()) sender.send('ai:done', { id });
  } catch (err) {
    if (!sender.isDestroyed()) sender.send('ai:done', { id, error: err.name === 'AbortError' ? null : String(err.message || err) });
  } finally {
    aiJobs.delete(id);
  }
}

// ───────────────────────── IPC ─────────────────────────
const isFluxPage = (e) => { try { const p = new URL(e.senderFrame.url).protocol; return p === 'flux:' || p === 'fray:'; } catch { return false; } };
const isShell = (e) => e.sender.getType() === 'window';
const PAGE_READ = ['settings', 'stats', 'history', 'todos', 'quicknote', 'permissions'];
const PAGE_WRITE = ['todos', 'quicknote', 'permissions'];

function registerIpc() {
  ipcMain.handle('store:get', (e, key) => {
    if (!isShell(e)) return null;
    const pid = senderProfileId(e);
    if (key === 'settings') return settings(pid);
    return storeGet(profileStoreKey(key, pid));
  });
  ipcMain.handle('store:set', (e, key, val) => {
    if (!isShell(e)) return false;
    const pid = senderProfileId(e);
    if (key === 'settings') { setSettings(val, pid); return true; }
    storeSet(profileStoreKey(key, pid), val);
    return true;
  });
  ipcMain.handle('settings:patch', (e, patch) => ((isShell(e) || isFluxPage(e)) ? setSettings(patch, senderProfileId(e)) : null));
  ipcMain.handle('settings:reset', (e) => {
    if (!isShell(e) && !isFluxPage(e)) return null;
    const pid = senderProfileId(e);
    const prev = settings(pid);
    const fresh = structuredClone(DEFAULT_SETTINGS);
    fresh.onboardingDone = true;
    fresh.__v2Defaults = true;
    fresh.__v2SilkBlueDefault = true;
    if (prev?.firebase?.apiKey) fresh.firebase = structuredClone(prev.firebase);
    if (pid === 'guest') guestSettingsMap.set('guest', fresh);
    else storeSet(profileStoreKey('settings', pid), fresh);
    broadcastProfile(pid, 'settings:changed', fresh);
    applyWindowLook(pid);
    return fresh;
  });

  // Smart AI Theme & Settings Controller — Surgical 65+ Setting Compiler + Hybrid LLM + 85+ World Themes
  ipcMain.handle('ai:generateTheme', async (e, promptInput) => {
    if (!isShell(e) && !isFluxPage(e)) return { ok: false };
    const pid = senderProfileId(e);
    const cur = settings(pid);
    const prev = structuredClone(cur);
    const res = await generateTheme(promptInput, cur);
    let next;
    if (res.reset) {
      const fresh = structuredClone(DEFAULT_SETTINGS);
      fresh.onboardingDone = true;
      fresh.__v2Defaults = true;
      fresh.__v2SilkBlueDefault = true;
      if (prev?.firebase?.apiKey) fresh.firebase = structuredClone(prev.firebase);
      if (pid === 'guest') guestSettingsMap.set('guest', fresh);
      else storeSet(profileStoreKey('settings', pid), fresh);
      broadcastProfile(pid, 'settings:changed', fresh);
      applyWindowLook(pid);
      next = fresh;
    } else {
      next = setSettings(res.patch, pid);
    }
    if (res.audioAction) {
      const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
      if (win && !win.isDestroyed()) {
        if (res.audioAction.type === 'play') win.webContents.send('cmd', { name: 'audio-play', arg: res.audioAction.id });
        else if (res.audioAction.type === 'stop') win.webContents.send('cmd', { name: 'audio-stop' });
        else if (res.audioAction.type === 'volume') win.webContents.send('cmd', { name: 'audio-volume', arg: res.audioAction.value });
      }
    }
    return { ok: true, summary: res.summary, engine: res.engine, settings: next, prev };
  });
  ipcMain.handle('page:get', (e, key) => {
    if (!isFluxPage(e) || !PAGE_READ.includes(key)) return null;
    const pid = senderProfileId(e);
    if (key === 'stats') return stats();
    if (key === 'settings') return settings(pid);
    return storeGet(profileStoreKey(key, pid));
  });
  ipcMain.handle('page:set', (e, key, val) => {
    if (isFluxPage(e) && PAGE_WRITE.includes(key)) storeSet(profileStoreKey(key, senderProfileId(e)), val);
  });
  ipcMain.handle('app:info', () => ({ version: app.getVersion(), engine: CHROME, platform: process.platform, dataDir: DATA_DIR }));
  ipcMain.handle('updater:status', () => updater.getStatus());
  ipcMain.handle('updater:check', () => updater.checkForUpdates({ silent: false }));
  ipcMain.handle('updater:download', () => updater.downloadUpdate());
  ipcMain.handle('updater:install', () => updater.installUpdate());

  ipcMain.handle('suggest', async (e, q) => {
    if (!q || !settings(senderProfileId(e)).suggestions) return [];
    try {
      const r = await fetch(`https://duckduckgo.com/ac/?q=${encodeURIComponent(q)}&type=list`, { signal: AbortSignal.timeout(2500) });
      const j = await r.json();
      return (Array.isArray(j) ? j[1] : []).slice(0, 6);
    } catch { return []; }
  });

  ipcMain.handle('news:fetch', async (e, topic = 'top') => {
    if (!isFluxPage(e)) return [];
    const feeds = {
      top: 'https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en',
      tech: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en',
      world: 'https://feeds.bbci.co.uk/news/world/rss.xml',
      sports: 'https://news.google.com/rss/headlines/section/topic/SPORTS?hl=en-US&gl=US&ceid=US:en',
    };
    const decode = (s) => String(s || '')
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
      .replace(/<[^>]+>/g, '').trim();
    const parseRss = (xml) => {
      const items = [];
      const blocks = xml.split(/<item\b[^>]*>/i).slice(1);
      for (const b of blocks) {
        const titleM = b.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const linkM = b.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
        const srcM = b.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
        const dateM = b.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i);
        if (!titleM || !linkM) continue;
        let title = decode(titleM[1]);
        let source = srcM ? decode(srcM[1]) : '';
        if (!source && title.includes(' - ')) {
          const parts = title.split(' - ');
          source = parts.pop();
          title = parts.join(' - ');
        }
        const url = decode(linkM[1]);
        if (!/^https?:\/\//i.test(url)) continue;
        items.push({ title, url, source: source || 'News', time: dateM ? Date.parse(decode(dateM[1])) || 0 : 0 });
        if (items.length >= 10) break;
      }
      return items;
    };
    try {
      const r = await fetch(feeds[topic] || feeds.top, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) });
      if (r.ok) {
        const list = parseRss(await r.text());
        if (list.length) return list;
      }
    } catch { /* fallback */ }
    try {
      const r = await fetch('https://feeds.bbci.co.uk/news/rss.xml', { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) });
      if (r.ok) return parseRss(await r.text());
    } catch { /* offline */ }
    return [];
  });

  ipcMain.on('ai:stream', (e, { id, messages }) => aiStream(e.sender, id, messages));
  ipcMain.on('ai:cancel', (_e, id) => aiJobs.get(id)?.abort());

  ipcMain.handle('reader:script', () => {
    try { return fs.readFileSync(require.resolve('@mozilla/readability/Readability.js'), 'utf8'); } catch { return ''; }
  });

  ipcMain.handle('tab:screenshot', async (_e, wcId) => {
    const wc = webContents.fromId(wcId);
    if (!wc) return null;
    const img = await wc.capturePage();
    clipboard.writeImage(img);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const file = path.join(app.getPath('downloads'), `Fray Screenshot ${stamp}.png`);
    fs.writeFileSync(file, img.toPNG());
    return file;
  });
  ipcMain.handle('tab:captureDataUrl', async (_e, wcId) => {
    const wc = webContents.fromId(wcId);
    if (!wc || wc.isDestroyed()) return null;
    const img = await wc.capturePage();
    return img.toDataURL();
  });
  ipcMain.handle('tab:savePngDataUrl', async (_e, { dataUrl, copyOnly = false } = {}) => {
    if (!dataUrl || !String(dataUrl).startsWith('data:image/png;base64,')) return { ok: false };
    const { nativeImage } = require('electron');
    const buf = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64');
    const img = nativeImage.createFromBuffer(buf);
    clipboard.writeImage(img);
    if (copyOnly) return { ok: true, copied: true };
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const file = path.join(app.getPath('downloads'), `Fray Capture ${stamp}.png`);
    fs.writeFileSync(file, buf);
    return { ok: true, file };
  });
  ipcMain.handle('site:clearHostCookies', async (e, host) => {
    if (!isShell(e) || !host) return false;
    try {
      const ses = session.fromPartition(userPartitionFor(e));
      const all = await ses.cookies.get({});
      const h = String(host).replace(/^www\./, '').toLowerCase();
      for (const c of all) {
        const cd = String(c.domain || '').replace(/^\./, '').toLowerCase();
        if (cd === h || cd.endsWith(`.${h}`)) {
          const scheme = c.secure ? 'https' : 'http';
          await ses.cookies.remove(`${scheme}://${cd}${c.path || '/'}`, c.name).catch(() => {});
        }
      }
      return true;
    } catch { return false; }
  });
  ipcMain.handle('tab:screenSnap', async (_e, { wcId, copy = false } = {}) => {
    const wc = webContents.fromId(wcId);
    if (!wc || wc.isDestroyed()) return null;
    try {
      const img = await wc.capturePage();
      if (copy) clipboard.writeImage(img);
      return img.resize({ width: 220 }).toDataURL();
    } catch { return null; }
  });
  ipcMain.handle('tab:save', async (e, wcId) => {
    const wc = webContents.fromId(wcId);
    if (!wc) return;
    const { filePath, canceled } = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), {
      defaultPath: path.join(app.getPath('downloads'), `${(wc.getTitle() || 'page').replace(/[/\\?%*:|"<>]/g, '-')}.html`),
    });
    if (!canceled && filePath) await wc.savePage(filePath, 'HTMLComplete');
  });
  ipcMain.handle('tab:devtools', (_e, wcId) => {
    const wc = webContents.fromId(wcId);
    if (wc && !wc.isDestroyed()) wc.openDevTools({ mode: 'detach' });
  });
  ipcMain.handle('tab:print', (_e, wcId) => webContents.fromId(wcId)?.print());
  ipcMain.handle('tab:hardReload', (_e, wcId) => webContents.fromId(wcId)?.reloadIgnoringCache());
  ipcMain.handle('tab:navHistory', (_e, wcId) => {
    const wc = webContents.fromId(wcId);
    if (!wc || wc.isDestroyed()) return { entries: [], active: 0 };
    try {
      const entries = wc.navigationHistory.getAllEntries().map((en, idx) => ({ idx, title: en.title || en.url, url: en.url }));
      return { entries, active: wc.navigationHistory.getActiveIndex() };
    } catch { return { entries: [], active: 0 }; }
  });
  ipcMain.handle('tab:navGo', (_e, { wcId, idx }) => {
    const wc = webContents.fromId(wcId);
    if (wc && !wc.isDestroyed()) try { wc.navigationHistory.goToIndex(idx); } catch { /* */ }
  });

  ipcMain.handle('menu:popup', (e, items) => new Promise((resolve) => {
    let picked = null;
    const build = (list) => list.map((it) => {
      if (it.type === 'separator') return { type: 'separator' };
      const o = { label: it.label, enabled: it.enabled !== false, accelerator: it.accelerator, registerAccelerator: false };
      if (it.type === 'checkbox') { o.type = 'checkbox'; o.checked = !!it.checked; }
      if (it.submenu) o.submenu = build(it.submenu);
      else o.click = () => { picked = it.id; };
      return o;
    });
    const menu = Menu.buildFromTemplate(build(items));
    menu.popup({ window: BrowserWindow.fromWebContents(e.sender), callback: () => setTimeout(() => resolve(picked), 0) });
  }));

  ipcMain.handle('open:external', (_e, url) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) return shell.openExternal(url);
    return false;
  });
  ipcMain.handle('window:new', (_e, opts) => { createWindow(opts || {}); });
  ipcMain.handle('data:clear', async (e, what) => {
    const ses = session.fromPartition(PARTITION);
    if (what.cache) await ses.clearCache();
    if (what.cookies) await ses.clearStorageData();
    if (what.history) { storeSet('history', []); }
    if (what.permissions) storeSet('permissions', {});
    return true;
  });
  ipcMain.handle('download:open', (_e, p) => shell.openPath(p));
  ipcMain.handle('download:show', (_e, p) => shell.showItemInFolder(p));
  ipcMain.handle('download:openFolder', () => shell.openPath(app.getPath('downloads')));
  ipcMain.handle('download:pause', (_e, id) => {
    const it = downloads.get(id);
    if (it && !it.isPaused()) {
      it.pause();
      broadcast('download:update', {
        id,
        name: path.basename(it.getSavePath() || it.getFilename()),
        path: it.getSavePath(),
        url: it.getURL(),
        mime: it.getMimeType() || '',
        state: 'paused',
        paused: true,
        canResume: it.canResume(),
        received: it.getReceivedBytes(),
        total: it.getTotalBytes(),
        speed: 0,
        eta: 0,
        started: (it.getStartTime() || Date.now() / 1000) * 1000,
        updatedAt: Date.now(),
      });
    }
    return true;
  });
  ipcMain.handle('download:resume', (_e, id) => {
    const it = downloads.get(id);
    if (it && it.canResume()) {
      it.resume();
      broadcast('download:update', {
        id,
        name: path.basename(it.getSavePath() || it.getFilename()),
        path: it.getSavePath(),
        url: it.getURL(),
        mime: it.getMimeType() || '',
        state: 'progressing',
        paused: false,
        canResume: true,
        received: it.getReceivedBytes(),
        total: it.getTotalBytes(),
        speed: 0,
        eta: 0,
        started: (it.getStartTime() || Date.now() / 1000) * 1000,
        updatedAt: Date.now(),
      });
    }
    return true;
  });
  ipcMain.handle('download:retry', (e, url) => {
    const u = String(url || '').trim();
    if (!/^https?:\/\//i.test(u)) return false;
    const win = BrowserWindow.fromWebContents(e.sender);
    if (win && !win.isDestroyed()) {
      const ses = session.fromPartition(win.__fluxPartition || PARTITION);
      ses.downloadURL(u);
      return true;
    }
    return false;
  });
  ipcMain.handle('download:cancel', (_e, id) => downloads.get(id)?.cancel());
  ipcMain.handle('default-browser', () => {
    app.setAsDefaultProtocolClient('http');
    app.setAsDefaultProtocolClient('https');
    return app.isDefaultProtocolClient('https');
  });
  ipcMain.handle('media:access', async () => {
    if (!IS_MAC) return true;
    await systemPreferences.askForMediaAccess('camera').catch(() => {});
    await systemPreferences.askForMediaAccess('microphone').catch(() => {});
    return true;
  });
  ipcMain.handle('dialog:pickAudio', async (e) => {
    if (!isShell(e) && !isFluxPage(e)) return [];
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Add Background Music to Fray',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Audio Files', extensions: ['mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'webm'] }],
    });
    if (canceled || !filePaths.length) return [];
    const out = [];
    for (let i = 0; i < filePaths.length; i++) {
      const p = filePaths[i];
      try {
        const ext = path.extname(p).toLowerCase() || '.mp3';
        const name = `audio-${Date.now()}-${i}${ext}`;
        fs.copyFileSync(p, path.join(DATA_DIR, name));
        out.push({ title: path.basename(p, path.extname(p)), src: `flux://userdata/${name}` });
      } catch {
        out.push({ title: path.basename(p, path.extname(p)), src: pathToFileURL(p).toString() });
      }
    }
    return out;
  });
  ipcMain.handle('dialog:pickSound', async (e, slot = 'click') => {
    if (!isShell(e) && !isFluxPage(e)) return null;
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const safeSlot = String(slot || 'click').replace(/[^a-z0-9_-]/gi, '').slice(0, 20) || 'click';
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: `Choose Custom Sound (${safeSlot})`,
      properties: ['openFile'],
      filters: [{ name: 'Audio Files', extensions: ['mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'webm'] }],
    });
    if (canceled || !filePaths.length) return null;
    const p = filePaths[0];
    try {
      const pid = senderProfileId(e);
      const ext = path.extname(p).toLowerCase() || '.wav';
      const prefix = `sfx-${pid}-${safeSlot}-`;
      for (const f of fs.readdirSync(DATA_DIR)) {
        if (f.startsWith(prefix)) try { fs.unlinkSync(path.join(DATA_DIR, f)); } catch { /* */ }
      }
      const name = `${prefix}${Date.now()}${ext}`;
      fs.copyFileSync(p, path.join(DATA_DIR, name));
      return { title: path.basename(p), src: `flux://userdata/${name}` };
    } catch {
      return { title: path.basename(p), src: pathToFileURL(p).toString() };
    }
  });
  ipcMain.handle('dialog:pickImage', async (e) => {
    if (!isShell(e) && !isFluxPage(e)) return null;
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Choose Custom Wallpaper',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif'] }],
    });
    if (canceled || !filePaths.length) return null;
    try {
      const pid = senderProfileId(e);
      const ext = path.extname(filePaths[0]).toLowerCase() || '.jpg';
      const prefix = `wallpaper-${pid}-`;
      const name = `${prefix}${Date.now()}${ext}`;
      for (const f of fs.readdirSync(DATA_DIR)) {
        if (f.startsWith(prefix)) try { fs.unlinkSync(path.join(DATA_DIR, f)); } catch { /* */ }
      }
      fs.copyFileSync(filePaths[0], path.join(DATA_DIR, name));
      return `flux://userdata/${name}`;
    } catch { return null; }
  });
  ipcMain.handle('dialog:pickVideo', async (e) => {
    if (!isShell(e) && !isFluxPage(e)) return null;
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Choose Live Video Wallpaper',
      properties: ['openFile'],
      filters: [{ name: 'Video Files', extensions: ['mp4', 'webm', 'mov', 'm4v'] }],
    });
    if (canceled || !filePaths.length) return null;
    try {
      const pid = senderProfileId(e);
      const ext = path.extname(filePaths[0]).toLowerCase() || '.mp4';
      const prefix = `wallpaper-vid-${pid}-`;
      const name = `${prefix}${Date.now()}${ext}`;
      for (const f of fs.readdirSync(DATA_DIR)) {
        if (f.startsWith(prefix)) try { fs.unlinkSync(path.join(DATA_DIR, f)); } catch { /* */ }
      }
      fs.copyFileSync(filePaths[0], path.join(DATA_DIR, name));
      return `flux://userdata/${name}`;
    } catch { return null; }
  });

  // ── Flux Limiter: Real Live Chromium CPU & RAM Metrics + Hot Tabs Killer ──
  ipcMain.handle('limiter:metrics', (e) => {
    if (!isShell(e) && !isFluxPage(e)) return null;
    const metrics = app.getAppMetrics() || [];
    const byPid = new Map();
    let totalRamKb = 0;
    let totalCpu = 0;
    for (const m of metrics) {
      const kb = m.memory?.workingSetSize || 0;
      const cpu = Number(m.cpu?.percentCPUUsage || 0);
      totalRamKb += kb;
      totalCpu += cpu;
      byPid.set(m.pid, { ramMb: Math.round(kb / 1024), cpuPct: Math.round(cpu * 10) / 10, type: m.type });
    }
    const byWcId = {};
    for (const wc of webContents.getAllWebContents()) {
      if (wc.isDestroyed() || wc.getType() !== 'webview') continue;
      try {
        const pid = wc.getOSProcessId();
        const pm = byPid.get(pid);
        if (pm) byWcId[wc.id] = { pid, ramMb: pm.ramMb, cpuPct: pm.cpuPct };
      } catch { /* ignore */ }
    }
    return {
      totalBrowserRamMb: Math.round(totalRamKb / 1024),
      totalBrowserCpu: Math.round(totalCpu * 10) / 10,
      systemTotalGb: Math.round((os.totalmem() / (1024 ** 3)) * 10) / 10,
      systemFreeGb: Math.round((os.freemem() / (1024 ** 3)) * 10) / 10,
      cpuCount: os.cpus().length || 1,
      byWcId,
    };
  });

  // ── Flux Mods (.fluxmod) Export / Import ──
  ipcMain.handle('mods:export', async (e, modObj) => {
    if (!isShell(e) && !isFluxPage(e)) return { ok: false };
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const safeName = String(modObj?.name || 'My-Fray-Mod').replace(/[^a-z0-9_-]+/gi, '-');
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Export Fray Mod (.fraymod)',
      defaultPath: path.join(app.getPath('downloads'), `${safeName}.fraymod`),
      filters: [{ name: 'Fray Mod Bundle', extensions: ['fraymod', 'fluxmod', 'json'] }],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    fs.writeFileSync(filePath, JSON.stringify({ fluxMod: 1, exportedAt: Date.now(), ...modObj }, null, 2), 'utf8');
    return { ok: true, path: filePath };
  });
  ipcMain.handle('mods:import', async (e) => {
    if (!isShell(e) && !isFluxPage(e)) return { ok: false };
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Import Fray Mod (.fraymod)',
      properties: ['openFile'],
      filters: [{ name: 'Fray Mod Bundle', extensions: ['fraymod', 'fluxmod', 'json'] }],
    });
    if (canceled || !filePaths.length) return { ok: false, canceled: true };
    try {
      const parsed = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
      if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'Invalid .fraymod file' };
      const mod = {
        id: crypto.randomBytes(4).toString('hex'),
        name: String(parsed.name || path.basename(filePaths[0], path.extname(filePaths[0]))).slice(0, 36),
        author: String(parsed.author || 'Custom').slice(0, 28),
        enabled: true,
        config: parsed.config || parsed,
      };
      return { ok: true, mod };
    } catch { return { ok: false, error: 'Could not read .fraymod file' }; }
  });
  ipcMain.handle('site:clearOrigin', async (e, origin) => {
    if (!isShell(e) || !origin) return false;
    try {
      const ses = session.fromPartition(PARTITION);
      await ses.clearStorageData({ origin });
      return true;
    } catch { return false; }
  });
  ipcMain.handle('site:perms', (e, host) => {
    if (!isShell(e) || !host) return {};
    const all = storeGet('permissions') || {};
    const out = {};
    for (const p of ['media', 'geolocation', 'notifications', 'clipboard-read']) {
      const k = `${host}|${p}`;
      if (k in all) out[p] = all[k];
    }
    return out;
  });
  ipcMain.handle('site:setPerm', (e, { host, permission, value }) => {
    if (!isShell(e) || !host || !permission) return false;
    const all = storeGet('permissions') || {};
    const k = `${host}|${permission}`;
    if (value === null || value === undefined) delete all[k];
    else all[k] = !!value;
    storeSet('permissions', all);
    return true;
  });
  ipcMain.handle('bookmarks:import', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Import Bookmarks HTML (Chrome, Safari, Brave, Firefox)',
      properties: ['openFile'],
      filters: [{ name: 'Bookmarks HTML', extensions: ['html', 'htm'] }],
    });
    if (canceled || !filePaths.length) return { count: 0 };
    try {
      const html = fs.readFileSync(filePaths[0], 'utf8');
      const existing = storeGet('bookmarks') || [];
      const seen = new Set(existing.map((b) => b.url));
      const added = [];
      const re = /<A\s+[^>]*HREF="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/A>/gi;
      let m;
      while ((m = re.exec(html)) !== null) {
        const url = m[1];
        const title = m[2].replace(/<[^>]+>/g, '').trim() || url;
        if (!seen.has(url)) {
          seen.add(url);
          added.push({ url, title, favicon: null, added: Date.now() });
        }
      }
      if (added.length) {
        const merged = [...added, ...existing];
        storeSet('bookmarks', merged);
        broadcast('bookmarks:updated', merged);
      }
      return { count: added.length };
    } catch { return { count: 0 }; }
  });
  ipcMain.handle('bookmarks:export', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Export Fray Bookmarks',
      defaultPath: path.join(app.getPath('downloads'), 'Fray Bookmarks.html'),
      filters: [{ name: 'HTML Bookmarks', extensions: ['html'] }],
    });
    if (canceled || !filePath) return { ok: false };
    const list = storeGet('bookmarks') || [];
    const lines = [
      '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
      '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
      '<TITLE>Fray Bookmarks</TITLE><H1>Fray Bookmarks</H1><DL><p>',
      ...list.map((b) => `  <DT><A HREF="${String(b.url).replace(/"/g, '&quot;')}">${String(b.title || b.url).replace(/</g, '&lt;')}</A>`),
      '</DL><p>',
    ];
    fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
    return { ok: true, count: list.length };
  });

  // ── Password & Autofill Vault IPC (shell & flux:// settings only) ──
  ipcMain.handle('vault:lockStatus', (e) => (isShell(e) || isFluxPage(e) ? vault.getLockStatus() : null));
  ipcMain.handle('vault:setPin', (e, { pin, currentPin } = {}) => (isShell(e) || isFluxPage(e) ? vault.setPin(pin, currentPin) : { ok: false }));
  ipcMain.handle('vault:removePin', (e, currentPin = '') => (isShell(e) || isFluxPage(e) ? vault.removePin(currentPin) : { ok: false }));
  ipcMain.handle('vault:setTouchId', (e, enabled) => (isShell(e) || isFluxPage(e) ? vault.setTouchId(enabled) : { ok: false }));
  ipcMain.handle('vault:unlockPin', (e, pin) => (isShell(e) || isFluxPage(e) ? vault.unlockWithPin(pin) : { ok: false }));
  ipcMain.handle('vault:unlockTouchId', (e) => (isShell(e) || isFluxPage(e) ? vault.unlockWithTouchId() : { ok: false }));
  ipcMain.handle('vault:lock', (e) => (isShell(e) || isFluxPage(e) ? vault.lock() : { ok: false }));
  ipcMain.handle('vault:list', (e) => (isShell(e) || isFluxPage(e) ? vault.list() : []));
  ipcMain.handle('vault:forHost', (e, url) => (isShell(e) ? vault.forHost(url) : []));
  ipcMain.handle('vault:isNever', (e, url) => (isShell(e) ? vault.isNever(url) : false));
  ipcMain.handle('vault:addNever', (e, url) => { if (isShell(e)) vault.addNever(url); });
  ipcMain.handle('vault:save', (e, item) => (isShell(e) || isFluxPage(e) ? vault.save(item) : null));
  ipcMain.handle('vault:remove', (e, id) => (isShell(e) || isFluxPage(e) ? vault.remove(id) : false));
  ipcMain.handle('vault:generate', () => vault.generate(20));
  ipcMain.handle('vault:audit', (e) => (isShell(e) || isFluxPage(e) ? vault.audit() : null));
  ipcMain.handle('vault:importCsv', async (e) => {
    if (!isShell(e) && !isFluxPage(e)) return { count: 0 };
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Import Passwords CSV (Chrome, Safari, Edge, Brave, Bitwarden)',
      properties: ['openFile'],
      filters: [{ name: 'CSV Passwords', extensions: ['csv'] }],
    });
    if (canceled || !filePaths.length) return { count: 0 };
    try { return vault.importCsvText(fs.readFileSync(filePaths[0], 'utf8')); }
    catch { return { count: 0 }; }
  });
  ipcMain.handle('vault:listAddresses', (e) => (isShell(e) || isFluxPage(e) ? vault.listAddresses() : []));
  ipcMain.handle('vault:saveAddress', (e, addr) => (isShell(e) || isFluxPage(e) ? vault.saveAddress(addr) : null));
  ipcMain.handle('vault:removeAddress', (e, id) => (isShell(e) || isFluxPage(e) ? vault.removeAddress(id) : false));
  ipcMain.handle('vault:listCards', (e) => (isShell(e) || isFluxPage(e) ? vault.listCards() : []));
  ipcMain.handle('vault:saveCard', (e, card) => (isShell(e) || isFluxPage(e) ? vault.saveCard(card) : null));
  ipcMain.handle('vault:removeCard', (e, id) => (isShell(e) || isFluxPage(e) ? vault.removeCard(id) : false));
  ipcMain.handle('vault:listTotps', (e) => (isShell(e) || isFluxPage(e) ? vault.listTotps() : []));
  ipcMain.handle('vault:saveTotp', (e, t) => (isShell(e) || isFluxPage(e) ? vault.saveTotp(t) : null));
  ipcMain.handle('vault:removeTotp', (e, id) => (isShell(e) || isFluxPage(e) ? vault.removeTotp(id) : false));

  // Trusted zero-clipboard PNG file upload into ANY Web AI (ChatGPT, Gemini, Claude, Perplexity, Grok)
  ipcMain.handle('ai:pasteScreen', async (e, { srcWcId, dstWcId, x, y } = {}) => {
    if (!isShell(e)) return { ok: false };
    const src = webContents.fromId(srcWcId);
    const dst = webContents.fromId(dstWcId);
    if (!src || src.isDestroyed() || !dst || dst.isDestroyed()) return { ok: false };
    let attached = false;
    try {
      const img = await src.capturePage();
      if (!img || img.isEmpty()) return { ok: false };
      const sz = img.getSize();
      const out = sz.width > 1400 ? img.resize({ width: 1400, quality: 'good' }) : img;
      const thumb = img.resize({ width: 320, quality: 'good' });
      const tmpPath = path.join(os.tmpdir(), `flux-screen-${Date.now()}.png`);
      fs.writeFileSync(tmpPath, out.toPNG());
      setTimeout(() => fs.unlink(tmpPath, () => {}), 20000);

      // Attach CDP briefly to perform a 100% genuine trusted file upload or OS file drop (never touches clipboard!)
      if (!dst.debugger.isAttached()) {
        dst.debugger.attach('1.3');
        attached = true;
      }
      await dst.debugger.sendCommand('DOM.enable');
      const { root } = await dst.debugger.sendCommand('DOM.getDocument', { depth: -1, pierce: true });
      const { nodeIds = [] } = await dst.debugger.sendCommand('DOM.querySelectorAll', {
        nodeId: root.nodeId,
        selector: 'input[type="file"]',
      });

      let chosenId = null;
      for (const nid of [...nodeIds].reverse()) {
        try {
          const { attributes = [] } = await dst.debugger.sendCommand('DOM.getAttributes', { nodeId: nid });
          let acc = '';
          for (let i = 0; i < attributes.length; i += 2) {
            if (attributes[i].toLowerCase() === 'accept') acc = String(attributes[i + 1] || '').toLowerCase();
          }
          if (!acc || acc.includes('image') || acc.includes('png') || acc.includes('*')) {
            chosenId = nid;
            break;
          }
        } catch { /* ignore */ }
      }

      let method = 'cdp-drop';
      if (chosenId) {
        await dst.debugger.sendCommand('DOM.setFileInputFiles', { nodeId: chosenId, files: [tmpPath] });
        method = 'cdp-file-input';
      } else {
        // Real OS-level drag & drop of the PNG file onto the AI composer (works on Gemini, Claude, Grok, Perplexity)
        const bounds = await dst.executeJavaScript(`({ w: window.innerWidth, h: window.innerHeight })`).catch(() => ({ w: 400, h: 600 }));
        const dx = Math.round(Number.isFinite(x) && x > 0 ? x : bounds.w * 0.5);
        const dy = Math.round(Number.isFinite(y) && y > 0 ? y : bounds.h * 0.72);
        const dragData = { items: [], files: [tmpPath], dragOperationsMask: 1 };
        await dst.debugger.sendCommand('Input.dispatchDragEvent', { type: 'dragEnter', x: dx, y: dy, data: dragData });
        await new Promise((r) => setTimeout(r, 40));
        await dst.debugger.sendCommand('Input.dispatchDragEvent', { type: 'dragOver', x: dx, y: dy, data: dragData });
        await new Promise((r) => setTimeout(r, 40));
        await dst.debugger.sendCommand('Input.dispatchDragEvent', { type: 'drop', x: dx, y: dy, data: dragData });
      }
      return { ok: true, method, dataUrl: thumb.toDataURL() };
    } catch {
      return { ok: false };
    } finally {
      if (attached && !dst.isDestroyed()) {
        try { dst.debugger.detach(); } catch { /* ignore */ }
      }
    }
  });

  // ── Multi-Profile IPC ──
  ipcMain.handle('profiles:list', (e) => ((isShell(e) || isFluxPage(e)) ? getProfiles() : []));
  ipcMain.handle('profiles:create', (e, { name, color, icon }) => {
    if (!isShell(e) && !isFluxPage(e)) return null;
    const list = getProfiles();
    const prof = {
      id: crypto.randomBytes(4).toString('hex'),
      name: String(name || 'Profile').trim().slice(0, 32) || 'Profile',
      color: color || '#0a84ff',
      icon: icon || 'briefcase',
    };
    const next = [...list, prof];
    storeSet('profiles', next);
    // Initialize this profile's own independent settings file
    const profSettings = structuredClone(DEFAULT_SETTINGS);
    profSettings.onboardingDone = true;
    profSettings.__v2Defaults = true;
    profSettings.__v2SilkBlueDefault = true;
    profSettings.accent = prof.color || '#0a84ff';
    const defFb = settings('default')?.firebase;
    if (defFb?.apiKey) profSettings.firebase = structuredClone(defFb);
    storeSet(profileStoreKey('settings', prof.id), profSettings);
    broadcast('profiles:changed', next);
    return prof;
  });
  ipcMain.handle('profiles:update', (e, { id, name, color, icon } = {}) => {
    if ((!isShell(e) && !isFluxPage(e)) || !id) return null;
    const list = getProfiles();
    const prof = list.find((p) => p.id === id);
    if (!prof) return null;
    if (name !== undefined) prof.name = String(name).trim().slice(0, 32) || prof.name;
    if (color !== undefined) prof.color = String(color);
    if (icon !== undefined) prof.icon = String(icon);
    saveProfilesList(list);
    return prof;
  });
  ipcMain.handle('profiles:delete', (e, id) => {
    if ((!isShell(e) && !isFluxPage(e)) || !id || id === 'default') return false;
    const next = getProfiles().filter((p) => p.id !== id);
    storeSet('profiles', next);
    const prefix = `p_${id}_`;
    for (const k of [...cache.keys()]) {
      if (k.startsWith(prefix)) {
        clearTimeout(timers.get(k));
        timers.delete(k);
        cache.delete(k);
      }
    }
    try {
      for (const f of fs.readdirSync(DATA_DIR)) {
        if (f.startsWith(prefix)) try { fs.unlinkSync(path.join(DATA_DIR, f)); } catch { /* */ }
      }
    } catch { /* */ }
    broadcast('profiles:changed', next);
    return true;
  });
  ipcMain.handle('profiles:open', (e, { profileId, isGuest = false } = {}) => {
    if (!isShell(e) && !isFluxPage(e)) return false;
    if (isGuest) { createWindow({ isGuest: true }); return true; }
    const existing = BrowserWindow.getAllWindows().find((w) => w.__flux && !w.__private && w.__profileId === profileId);
    if (existing) { existing.show(); existing.focus(); return true; }
    createWindow({ profileId: profileId || 'default' });
    return true;
  });

  // ── Flux Profile Auth IPC (Firebase Auth + Firestore + RFC 8252 PKCE OAuth) ──
  ipcMain.handle('auth:info', () => {
    if (!settings().firebase?.apiKey) authManager.tryAutoConnect({ checkClipboard: true });
    return authManager.getStatus();
  });
  ipcMain.handle('auth:autoConnect', (e) => ((isShell(e) || isFluxPage(e)) ? authManager.tryAutoConnect({ checkClipboard: true }) : { ok: false }));
  ipcMain.handle('auth:emailSignup', (e, payload) => ((isShell(e) || isFluxPage(e)) ? authManager.startEmailSignup(payload) : { ok: false }));
  ipcMain.handle('auth:emailVerify', (e, payload) => ((isShell(e) || isFluxPage(e)) ? authManager.verifyEmail(payload) : { ok: false }));
  ipcMain.handle('auth:resendVerify', (e, email) => ((isShell(e) || isFluxPage(e)) ? authManager.resendFirebaseVerification(email) : { ok: false }));
  ipcMain.handle('auth:resetPassword', (e, email) => ((isShell(e) || isFluxPage(e)) ? authManager.sendPasswordReset(email) : { ok: false }));
  ipcMain.handle('auth:emailSignin', (e, payload) => ((isShell(e) || isFluxPage(e)) ? authManager.signInEmail(payload) : { ok: false }));
  ipcMain.handle('auth:oauth', (e, providerId) => ((isShell(e) || isFluxPage(e)) ? authManager.startOAuth(providerId) : { ok: false }));
  ipcMain.handle('auth:openFirebase', () => authManager.openFirebaseWebsite());
  ipcMain.handle('sync:cloudPush', async (e) => {
    if (!isShell(e)) return { ok: false };
    const pid = senderProfileId(e);
    const s = settings(pid);
    return authManager.cloudSyncPush(pid, {
      v: 2,
      theme: s.theme,
      accent: s.accent,
      studio: s.studio,
      home: s.home,
      workspaceRules: s.workspaceRules || [],
      splitPresets: s.splitPresets || [],
      keybindings: s.keybindings || {},
      bookmarks: storeGet(profileStoreKey('bookmarks', pid)) || [],
      readingList: storeGet(profileStoreKey('readingList', pid)) || [],
      notes: storeGet(profileStoreKey('notes', pid)) || [],
      brain: brain.getState(pid),
    });
  });
  ipcMain.handle('sync:cloudPull', async (e) => {
    if (!isShell(e)) return { ok: false };
    const pid = senderProfileId(e);
    const r = await authManager.cloudSyncPull(pid);
    if (!r?.ok || !r.bundle) return r;
    const b = r.bundle;
    const patch = {};
    for (const k of ['theme', 'accent', 'studio', 'home', 'workspaceRules', 'splitPresets', 'keybindings']) {
      if (b[k] !== undefined) patch[k] = b[k];
    }
    if (Object.keys(patch).length) setSettings(patch, pid);
    if (Array.isArray(b.bookmarks)) { storeSet(profileStoreKey('bookmarks', pid), b.bookmarks); broadcastProfile(pid, 'bookmarks:updated', b.bookmarks); }
    if (Array.isArray(b.readingList)) storeSet(profileStoreKey('readingList', pid), b.readingList);
    if (Array.isArray(b.notes)) storeSet(profileStoreKey('notes', pid), b.notes);
    if (b.brain) { brain.replaceState(pid, b.brain); broadcast('brain:changed', brain.getState(pid)); }
    return { ok: true, bookmarks: (b.bookmarks || []).length, updatedAt: r.updatedAt };
  });

  // ── Encrypted Sync Backup & Restore (.fluxsync — AES-256-GCM + scrypt) ──
  ipcMain.handle('sync:export', async (e, passphrase) => {
    if (!isShell(e) && !isFluxPage(e)) return { ok: false };
    const pass = String(passphrase || '');
    if (pass.length < 4) return { ok: false, error: 'Use a passphrase of at least 4 characters.' };
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Export Encrypted Fray Sync Bundle',
      defaultPath: path.join(app.getPath('downloads'), `Fray-Backup-${new Date().toISOString().slice(0, 10)}.fraysync`),
      filters: [{ name: 'Fray Encrypted Sync', extensions: ['fraysync', 'fluxsync'] }],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    try {
      const pid = senderProfileId(e);
      const bundle = {
        v: 2,
        exportedAt: Date.now(),
        settings: settings(pid),
        bookmarks: storeGet(profileStoreKey('bookmarks', pid)) || [],
        readingList: storeGet(profileStoreKey('readingList', pid)) || [],
        notes: storeGet(profileStoreKey('notes', pid)) || [],
        highlights: storeGet(profileStoreKey('highlights', pid)) || [],
        sessions: storeGet(profileStoreKey('sessions', pid)) || [],
        brain: brain.getState(pid),
        profiles: getProfiles(),
      };
      const salt = crypto.randomBytes(16);
      const iv = crypto.randomBytes(12);
      const key = crypto.scryptSync(pass, salt, 32);
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
      const enc = Buffer.concat([cipher.update(JSON.stringify(bundle), 'utf8'), cipher.final()]);
      const tag = cipher.getAuthTag();
      fs.writeFileSync(filePath, JSON.stringify({
        fluxSync: 2,
        salt: salt.toString('base64'),
        iv: iv.toString('base64'),
        tag: tag.toString('base64'),
        data: enc.toString('base64'),
      }), 'utf8');
      return { ok: true, path: filePath };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  });
  ipcMain.handle('sync:import', async (e, passphrase) => {
    if (!isShell(e) && !isFluxPage(e)) return { ok: false };
    const pass = String(passphrase || '');
    if (!pass) return { ok: false, error: 'Enter the backup passphrase.' };
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Restore Encrypted Fray Sync Bundle',
      properties: ['openFile'],
      filters: [{ name: 'Fray Encrypted Sync', extensions: ['fraysync', 'fluxsync'] }],
    });
    if (canceled || !filePaths.length) return { ok: false, canceled: true };
    try {
      const raw = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
      const key = crypto.scryptSync(pass, Buffer.from(raw.salt, 'base64'), 32);
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(raw.iv, 'base64'));
      decipher.setAuthTag(Buffer.from(raw.tag, 'base64'));
      const plain = Buffer.concat([decipher.update(Buffer.from(raw.data, 'base64')), decipher.final()]).toString('utf8');
      const bundle = JSON.parse(plain);
      const pid = senderProfileId(e);
      if (bundle.settings) setSettings(bundle.settings, pid);
      if (Array.isArray(bundle.bookmarks)) { storeSet(profileStoreKey('bookmarks', pid), bundle.bookmarks); broadcastProfile(pid, 'bookmarks:updated', bundle.bookmarks); }
      if (Array.isArray(bundle.readingList)) storeSet(profileStoreKey('readingList', pid), bundle.readingList);
      if (Array.isArray(bundle.notes)) storeSet(profileStoreKey('notes', pid), bundle.notes);
      if (Array.isArray(bundle.highlights)) storeSet(profileStoreKey('highlights', pid), bundle.highlights);
      if (Array.isArray(bundle.sessions)) storeSet(profileStoreKey('sessions', pid), bundle.sessions);
      if (bundle.brain) { brain.replaceState(pid, bundle.brain); broadcast('brain:changed', brain.getState(pid)); }
      if (Array.isArray(bundle.profiles) && bundle.profiles.length) { storeSet('profiles', bundle.profiles); broadcast('profiles:changed', bundle.profiles); }
      return { ok: true, bookmarks: (bundle.bookmarks || []).length };
    } catch {
      return { ok: false, error: 'Incorrect passphrase or corrupted .fraysync file.' };
    }
  });

  // ── Flux AI Brain (Shared Memory for the local agent & every web AI) ──
  const emitBrain = (pid) => broadcast('brain:changed', brain.getState(pid));
  const brainOk = (e) => isShell(e) || isFluxPage(e);
  ipcMain.handle('brain:get', (e) => (brainOk(e) ? brain.getState(senderProfileId(e)) : null));
  const brainMut = (channel, fn) => ipcMain.handle(channel, (e, a) => {
    if (!brainOk(e)) return null;
    const pid = senderProfileId(e);
    const r = fn(pid, a);
    if (r) emitBrain(pid);
    return r;
  });
  brainMut('brain:add', (pid, p) => brain.addItem(pid, p));
  brainMut('brain:update', (pid, { id, patch }) => brain.updateItem(pid, id, patch));
  brainMut('brain:remove', (pid, id) => brain.removeItem(pid, id));
  brainMut('brain:togglePin', (pid, id) => brain.togglePin(pid, id));
  brainMut('brain:toggleModel', (pid, { modelId, patch }) => brain.toggleModel(pid, modelId, patch));
  brainMut('brain:addModel', (pid, p) => brain.addModel(pid, p));
  brainMut('brain:removeModel', (pid, id) => brain.removeModel(pid, id));
  brainMut('brain:setAutoLocal', (pid, on) => brain.setAutoInjectLocal(pid, on));
  ipcMain.handle('brain:buildContext', (e, opts) => {
    if (!brainOk(e)) return { text: '', count: 0, items: [] };
    return brain.buildContext(senderProfileId(e), opts || {});
  });
  ipcMain.handle('brain:export', async (e) => {
    if (!brainOk(e)) return { ok: false };
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Export Fray AI Brain',
      defaultPath: path.join(app.getPath('downloads'), `Fray-AI-Brain-${new Date().toISOString().slice(0, 10)}.json`),
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (canceled || !filePath) return { ok: false };
    fs.writeFileSync(filePath, brain.exportJson(senderProfileId(e)), 'utf8');
    return { ok: true, path: filePath };
  });
  ipcMain.handle('brain:import', async (e) => {
    if (!brainOk(e)) return { ok: false, count: 0 };
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Import Fray AI Brain (.json)', properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (canceled || !filePaths.length) return { ok: false, count: 0 };
    try {
      const pid = senderProfileId(e);
      const res = brain.importJson(pid, fs.readFileSync(filePaths[0], 'utf8'));
      if (res.count) emitBrain(pid);
      return res;
    } catch { return { ok: false, count: 0 }; }
  });

  // ── Flux Autonomous AI (Local Open-Source Engine, Model Hub & Real Account Session Vault) ──
  const userPartitionFor = (e) => {
    const pid = senderProfileId(e);
    return pid && pid !== 'default' ? `persist:flux-p-${pid}` : PARTITION;
  };
  const emitFluxState = (pid) => broadcast('flux:stateChanged', fluxAgent.getState(pid));
  ipcMain.handle('flux:getState', (e) => (isShell(e) ? fluxAgent.getState(senderProfileId(e)) : null));
  ipcMain.handle('flux:updateConfig', (e, patch) => {
    if (!isShell(e)) return null;
    const pid = senderProfileId(e);
    const next = fluxAgent.updateConfig(pid, patch);
    emitFluxState(pid);
    return next;
  });
  ipcMain.handle('flux:engineStatus', (e) => ((isShell(e) || isFluxPage(e)) ? fluxAgent.getEngineStatus(senderProfileId(e)) : null));
  ipcMain.handle('flux:startEngine', (e) => (isShell(e) ? fluxAgent.startEngine() : { ok: false }));
  ipcMain.handle('flux:installEngine', (e) => (
    isShell(e) ? fluxAgent.installEngine((p) => broadcast('flux:engineProgress', p)) : { ok: false }
  ));
  ipcMain.handle('flux:pullModel', (e, model) => (
    isShell(e) ? fluxAgent.pullModel(model, (p) => broadcast('ollama:progress', p), senderProfileId(e)) : { ok: false }
  ));
  ipcMain.handle('flux:deleteModel', (e, model) => (isShell(e) ? fluxAgent.deleteModel(model, senderProfileId(e)) : { ok: false }));
  ipcMain.on('flux:chat', (e, payload) => { if (isShell(e)) fluxAgent.runChatTurn(e.sender, { ...payload, pid: senderProfileId(e) }); });
  ipcMain.on('flux:cancel', (_e, id) => fluxAgent.cancelChat(id));
  ipcMain.handle('flux:accounts', (e) => (isShell(e) ? fluxAgent.discoverAccounts(senderProfileId(e), userPartitionFor(e)) : []));
  ipcMain.handle('flux:grantAccount', async (e, domain) => {
    if (!isShell(e)) return { ok: false };
    const pid = senderProfileId(e);
    const r = await fluxAgent.grantAccount(pid, userPartitionFor(e), domain);
    emitFluxState(pid);
    return r;
  });
  ipcMain.handle('flux:revokeAccount', async (e, domain) => {
    if (!isShell(e)) return { ok: false };
    const pid = senderProfileId(e);
    const r = await fluxAgent.revokeAccount(pid, domain);
    emitFluxState(pid);
    return r;
  });
  ipcMain.handle('flux:syncAccounts', async (e) => {
    if (!isShell(e)) return { ok: false };
    const pid = senderProfileId(e);
    const r = await fluxAgent.syncAllGranted(pid, userPartitionFor(e));
    emitFluxState(pid);
    return r;
  });
  ipcMain.handle('flux:clearBrowser', async (e) => {
    if (!isShell(e)) return { ok: false };
    const pid = senderProfileId(e);
    const r = await fluxAgent.clearAgentBrowser(pid);
    emitFluxState(pid);
    return r;
  });
  ipcMain.handle('flux:flushSession', async (e) => {
    if (!isShell(e)) return { ok: false };
    try {
      const ses = session.fromPartition(userPartitionFor(e));
      await ses.cookies.flushStore();
      ses.flushStorageData();
      return { ok: true };
    } catch { return { ok: false }; }
  });
  ipcMain.handle('flux:parallelSearch', (e, queries) => (
    isShell(e) ? fluxAgent.parallelSearch(queries, userPartitionFor(e), (p) => { if (!e.sender.isDestroyed()) e.sender.send('flux:subagentProgress', p); }) : []
  ));
  ipcMain.handle('flux:parallelFetch', (e, urls) => (
    isShell(e) ? fluxAgent.parallelFetch(urls, userPartitionFor(e), (p) => { if (!e.sender.isDestroyed()) e.sender.send('flux:subagentProgress', p); }) : []
  ));

  // ── Native macOS Apple Speech Recognition (WaliListen.app) & Natural Voice ──
  let waliListenSess = null;
  let waliSpeakProc = null;
  const cleanupWaliListen = (sess, killChild = false) => {
    if (!sess) return;
    if (sess.connectTimer) { clearTimeout(sess.connectTimer); sess.connectTimer = null; }
    if (sess.stopTimer) { clearTimeout(sess.stopTimer); sess.stopTimer = null; }
    if (killChild && sess.childPid) {
      try { process.kill(sess.childPid, 'SIGTERM'); } catch { /* ignore */ }
      sess.childPid = 0;
    }
    if (sess.socket) {
      try { sess.socket.destroy(); } catch { /* ignore */ }
      sess.socket = null;
    }
    if (sess.server) {
      try { sess.server.close(); } catch { /* ignore */ }
      sess.server = null;
    }
    if (waliListenSess === sess) waliListenSess = null;
  };
  const stopWaliListen = (cancel = false) => {
    const sess = waliListenSess;
    if (!sess) return;
    if (cancel) {
      sess.cancelled = true;
      cleanupWaliListen(sess, true);
      return;
    }
    if (sess.socket && !sess.socket.destroyed) {
      try { sess.socket.write('STOP\n'); } catch { /* ignore */ }
      if (!sess.stopTimer) {
        sess.stopTimer = setTimeout(() => cleanupWaliListen(sess, true), 900);
      }
    } else {
      cleanupWaliListen(sess, true);
    }
  };
  const stopWaliSpeak = () => {
    if (waliSpeakProc) {
      try { waliSpeakProc.kill('SIGTERM'); } catch { /* ignore */ }
      waliSpeakProc = null;
    }
  };

  ipcMain.handle('flux:voiceStart', (e) => {
    if (!isShell(e)) return { ok: false };
    stopWaliListen(true);
    stopWaliSpeak();
    const rawAppPath = path.join(__dirname, 'bin', 'WaliListen.app');
    const appPath = app.isPackaged ? rawAppPath.replace('app.asar', 'app.asar.unpacked') : rawAppPath;
    if (!IS_MAC || !fs.existsSync(appPath)) {
      return { ok: false, error: 'macOS Speech helper (WaliListen.app) is missing.' };
    }
    const netMod = require('net');
    const cryptoMod = require('crypto');
    const { spawn } = require('child_process');
    const token = cryptoMod.randomBytes(10).toString('hex');

    return new Promise((resolve) => {
      const sess = {
        server: null,
        socket: null,
        childPid: 0,
        connectTimer: null,
        stopTimer: null,
        cancelled: false,
        sentFinal: false,
        sentError: false,
        lastInterim: '',
      };
      waliListenSess = sess;

      const server = netMod.createServer((sock) => {
        if (sess.socket) { sock.destroy(); return; }
        sess.socket = sock;
        if (sess.connectTimer) { clearTimeout(sess.connectTimer); sess.connectTimer = null; }
        let buf = '';
        let authed = false;

        sock.on('data', (chunk) => {
          if (sess.cancelled) return;
          buf += chunk.toString('utf8');
          const lines = buf.split('\n');
          buf = lines.pop();
          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const msg = JSON.parse(line);
              if (!authed) {
                if (msg.token !== token) { sock.destroy(); return; }
                authed = true;
                if (msg.pid) sess.childPid = Number(msg.pid) || 0;
              }
              if (msg.interim !== undefined) sess.lastInterim = msg.interim;
              if (msg.final !== undefined) sess.sentFinal = true;
              if (msg.error) sess.sentError = true;
              if (!e.sender.isDestroyed()) e.sender.send('flux:voiceEvent', msg);
            } catch { /* ignore */ }
          }
        });

        sock.on('close', () => {
          const shouldSendFinal = !sess.cancelled && !sess.sentFinal && !sess.sentError;
          const fallbackText = sess.lastInterim || '';
          cleanupWaliListen(sess, false);
          if (shouldSendFinal && !e.sender.isDestroyed()) {
            e.sender.send('flux:voiceEvent', { final: fallbackText });
          }
        });

        sock.on('error', () => {});
      });

      sess.server = server;
      server.on('error', (err) => {
        cleanupWaliListen(sess, true);
        resolve({ ok: false, error: `Voice bridge error: ${err.message}` });
      });

      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        const port = addr && typeof addr === 'object' ? addr.port : 0;
        if (!port) {
          cleanupWaliListen(sess, true);
          resolve({ ok: false, error: 'Could not bind local voice port.' });
          return;
        }
        sess.connectTimer = setTimeout(() => {
          if (!sess.socket && !sess.cancelled) {
            cleanupWaliListen(sess, true);
            if (!e.sender.isDestroyed()) {
              e.sender.send('flux:voiceEvent', { error: 'Could not start macOS Speech helper. Check Privacy & Security settings.' });
            }
          }
        }, 7000);

        const launcher = spawn('/usr/bin/open', ['-n', '-g', appPath, '--args', String(port), token], {
          stdio: ['ignore', 'ignore', 'pipe'],
        });
        let openErr = '';
        launcher.stderr.on('data', (d) => { openErr += d.toString('utf8'); });
        launcher.on('close', (code) => {
          if (code !== 0 && !sess.socket && !sess.cancelled) {
            cleanupWaliListen(sess, true);
            if (!e.sender.isDestroyed()) {
              e.sender.send('flux:voiceEvent', { error: openErr.trim() || 'Could not launch WaliListen.app.' });
            }
          }
        });
        resolve({ ok: true });
      });
    });
  });

  ipcMain.handle('flux:voiceStop', (_e, opts) => {
    stopWaliListen(Boolean(opts?.cancel));
    return { ok: true };
  });

  ipcMain.handle('flux:speak', async (e, { text, turnId, voicePreset, voiceApiKey, voiceId }) => {
    if (!isShell(e)) return { ok: false };
    stopWaliSpeak();
    const clean = String(text || '').trim();
    if (!clean) return { ok: false };
    const pid = senderProfileId(e);
    const ag = fluxAgent.getState(pid) || {};
    const preset = voicePreset || ag.voicePreset || 'neural-us';
    const key = voiceApiKey || ag.voiceApiKey || '';
    const synth = await waliVoice.synthesizeSpeech({ text: clean, voicePreset: preset, voiceApiKey: key, voiceId: voiceId || ag.voiceId || '' });
    if (synth.ok && synth.chunks?.length) {
      return { ok: true, mode: 'audio', mime: synth.mime, chunks: synth.chunks, provider: synth.provider };
    }
    // Offline fallback: macOS Samantha voice OR Windows System.Speech native TTS
    if (IS_WIN) {
      const { spawn } = require('child_process');
      const psScript = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.Rate = 1; $s.Speak([Console]::In.ReadToEnd())`;
      const proc = spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
        stdio: ['pipe', 'ignore', 'ignore'],
        windowsHide: true,
      });
      waliSpeakProc = proc;
      try { proc.stdin.end(clean); } catch { /* ignore */ }
      proc.on('close', () => {
        if (waliSpeakProc === proc) waliSpeakProc = null;
        if (!e.sender.isDestroyed()) e.sender.send('flux:speakDone', { turnId });
      });
      proc.on('error', () => {
        if (waliSpeakProc === proc) waliSpeakProc = null;
        if (!e.sender.isDestroyed()) e.sender.send('flux:speakDone', { turnId, error: true });
      });
      return { ok: true, mode: 'say' };
    }
    if (!IS_MAC) return { ok: false };
    const { spawn } = require('child_process');
    const proc = spawn('/usr/bin/say', ['-v', 'Samantha', '-r', '186', clean], { stdio: 'ignore' });
    waliSpeakProc = proc;
    proc.on('close', () => {
      if (waliSpeakProc === proc) waliSpeakProc = null;
      if (!e.sender.isDestroyed()) e.sender.send('flux:speakDone', { turnId });
    });
    proc.on('error', () => {
      if (waliSpeakProc === proc) waliSpeakProc = null;
      if (!e.sender.isDestroyed()) e.sender.send('flux:speakDone', { turnId, error: true });
    });
    return { ok: true, mode: 'say' };
  });

  ipcMain.handle('flux:speakStop', () => {
    stopWaliSpeak();
    return { ok: true };
  });

  ipcMain.handle('flux:captureAgent', async (e, wcId) => {
    if (!isShell(e) || !wcId) return null;
    try {
      const wc = webContents.fromId(wcId);
      if (!wc || wc.isDestroyed()) return null;
      const img = await wc.capturePage();
      const resized = img.getSize().width > 1024 ? img.resize({ width: 1024 }) : img;
      return resized.toJPEG(78).toString('base64');
    } catch { return null; }
  });

  // ── Adblocker Filter List Sync IPC ──
  ipcMain.handle('shield:info', () => adblocker.info());
  ipcMain.handle('shield:sync', () => adblocker.syncCommunityLists());

  // ── Chrome Extensions IPC ──
  const emitExt = () => broadcast('ext:changed', extManager.list());
  ipcMain.handle('ext:list', () => extManager.list());
  ipcMain.handle('ext:installStore', async (e, idOrUrl) => {
    const isCws = (() => { try { return /chrome(?:webstore\.google|\.google)\.com$/i.test(new URL(e.senderFrame.url).hostname); } catch { return false; } })();
    if (!isShell(e) && !isFluxPage(e) && !isCws) return { ok: false, error: 'Unauthorized' };
    try {
      const meta = await extManager.installFromWebStore(idOrUrl);
      emitExt();
      return { ok: true, ext: meta };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  });
  ipcMain.handle('ext:loadUnpacked', async (e) => {
    if (!isShell(e) && !isFluxPage(e)) return { ok: false };
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Select Unpacked Chrome Extension Folder (containing manifest.json)',
      properties: ['openDirectory'],
    });
    if (canceled || !filePaths.length) return { ok: false, canceled: true };
    try {
      const meta = await extManager.loadDir(filePaths[0], true);
      emitExt();
      return { ok: true, ext: meta };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  });
  ipcMain.handle('ext:loadArchive', async (e) => {
    if (!isShell(e) && !isFluxPage(e)) return { ok: false };
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Select Extension Package (.crx or .zip)',
      properties: ['openFile'],
      filters: [{ name: 'Extension Package', extensions: ['crx', 'zip'] }],
    });
    if (canceled || !filePaths.length) return { ok: false, canceled: true };
    try {
      const meta = await extManager.installArchiveFile(filePaths[0]);
      emitExt();
      return { ok: true, ext: meta };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  });
  ipcMain.handle('ext:remove', async (e, extId) => {
    const isCws = (() => { try { return /chrome(?:webstore\.google|\.google)\.com$/i.test(new URL(e.senderFrame.url).hostname); } catch { return false; } })();
    if (!isShell(e) && !isFluxPage(e) && !isCws) return false;
    await extManager.remove(extId);
    emitExt();
    return true;
  });
  ipcMain.handle('ext:popup', (e, extId) => {
    const win = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender);
    return extManager.openPopup(extId, win, PARTITION);
  });

  // ── Local Open-Source AI (Ollama) Manager IPC ──
  const ollamaBase = () => (settings().ai.ollamaUrl || 'http://localhost:11434').replace(/\/$/, '');
  ipcMain.handle('ollama:status', async () => {
    try {
      const r = await fetch(`${ollamaBase()}/api/tags`, { signal: AbortSignal.timeout(2500) });
      if (!r.ok) return { running: false, models: [] };
      const j = await r.json();
      return {
        running: true,
        models: (j.models || []).map((m) => ({ name: m.name, size: m.size, modified: m.modified_at })),
      };
    } catch {
      return { running: false, models: [] };
    }
  });
  ipcMain.handle('ollama:pull', async (e, model) => {
    try {
      const res = await fetch(`${ollamaBase()}/api/pull`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: model, stream: true }),
      });
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      for await (const line of readLines(res)) {
        try {
          const j = JSON.parse(line);
          const pct = j.total ? Math.round((j.completed / j.total) * 100) : null;
          broadcast('ollama:progress', { model, status: j.status || '', pct });
        } catch { /* partial */ }
      }
      broadcast('ollama:progress', { model, status: 'done', pct: 100 });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  });
  ipcMain.handle('ollama:delete', async (_e, model) => {
    try {
      const res = await fetch(`${ollamaBase()}/api/delete`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: model }),
      });
      return { ok: res.ok };
    } catch { return { ok: false }; }
  });
}

// ───────────────────────── Lifecycle ─────────────────────────
const pendingUrls = [];
function openExternalUrl(url) {
  const win = BrowserWindow.getAllWindows().find((w) => w.__flux && !w.__private);
  if (win) { win.webContents.send('tab:open', { url }); win.show(); win.focus(); } else pendingUrls.push(url);
}

if (!IS_SMOKE_TEST && !app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    const url = argv.find((a) => /^https?:\/\//.test(a));
    if (url) openExternalUrl(url);
    else {
      const w = BrowserWindow.getAllWindows()[0];
      if (w) {
        if (w.isMinimized()) w.restore();
        w.show();
        w.focus();
      }
    }
  });
  app.on('open-url', (e, url) => { e.preventDefault(); if (app.isReady()) openExternalUrl(url); else pendingUrls.push(url); });

  app.whenReady().then(async () => {
    const appIconPath = path.join(ROOT, 'build', 'icon.png');
    if (IS_MAC && app.dock && fs.existsSync(appIconPath)) {
      try { app.dock.setIcon(nativeImage.createFromPath(appIconPath)); } catch { /* */ }
    }
    app.setAboutPanelOptions({ applicationName: 'Fray', applicationVersion: app.getVersion(), copyright: 'Fray Browser', iconPath: appIconPath });
    try { app.setAsDefaultProtocolClient('fray'); } catch { /* */ }
    configureSession(session.defaultSession);
    configureSession(session.fromPartition(PARTITION));
    configureSession(session.fromPartition(PRIVATE_PARTITION));
    configureSession(session.fromPartition(AGENT_PARTITION));
    app.on('session-created', configureSession);
    await extManager.restoreAll().catch(() => {});
    authManager.tryAutoConnect({ checkClipboard: true });
    registerIpc();
    buildAppMenu();
    applyWindowLook();
    nativeTheme.on('updated', () => {
      const focused = BrowserWindow.getFocusedWindow();
      const pid = focused?.__profileId || 'default';
      if (settings(pid)?.theme === 'system') applyWindowLook(pid);
    });
    const argUrl = process.argv.find((a) => /^https?:\/\//.test(a));
    if (argUrl) pendingUrls.push(argUrl);
    createWindow({ url: pendingUrls.shift() || null });
    updater.startAutoCheck();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on('window-all-closed', () => { if (!IS_MAC) app.quit(); });
  app.on('before-quit', () => {
    flushStore();
    try {
      const ses = session.fromPartition(PARTITION);
      ses.cookies.flushStore().catch(() => {});
      ses.flushStorageData();
    } catch { /* ignore */ }
  });
}
