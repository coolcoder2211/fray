// Flux — preload injected into every web page (webview guest)
const { contextBridge, ipcRenderer, webFrame } = require('electron');

// Make web pages see a clean standard browser environment.
// On Google Auth hosts we send a Firefox UA, so keep JS properties consistent with Firefox (no Chromium userAgentData mismatch).
const isGoogleAuth = /^(accounts\.google\.[a-z.]+|accounts\.youtube\.com|myaccount\.google\.com|ogs\.google\.com)$/i.test(location.hostname || '');
const isOtherAuth = /(^|\.)(appleid\.apple\.com|login\.microsoftonline\.com|login\.live\.com|auth0\.com|okta\.com)$/i.test(location.hostname || '');
if (location.protocol === 'https:' || location.protocol === 'http:') {
  try {
    if (isGoogleAuth) {
      webFrame.executeJavaScript(`(() => {
        try { Object.defineProperty(navigator, 'webdriver', { get: () => false, configurable: true }); } catch {}
        try { Object.defineProperty(navigator, 'userAgentData', { get: () => undefined, configurable: true }); } catch {}
        try { Object.defineProperty(navigator, 'vendor', { get: () => '', configurable: true }); } catch {}
      })();`).catch(() => {});
    } else if (!isOtherAuth) {
      webFrame.executeJavaScript(`(() => {
        try { Object.defineProperty(navigator, 'webdriver', { get: () => false, configurable: true }); } catch {}
        try {
          const ua = navigator.userAgentData;
          if (ua) {
            const major = (navigator.userAgent.match(/Chrome\\/(\\d+)/) || [])[1] || '134';
            const brands = [{ brand: 'Chromium', version: major }, { brand: 'Google Chrome', version: major }, { brand: 'Not_A Brand', version: '24' }];
            Object.defineProperty(NavigatorUAData.prototype, 'brands', { get: () => brands, configurable: true });
          }
        } catch {}
        try { if (!window.chrome) window.chrome = {}; } catch {}
        // Fray Security Hardening: block Battery API fingerprinting, normalize hardware clues, and guard local IP WebRTC leaks
        try { if (navigator.getBattery) Object.defineProperty(Navigator.prototype, 'getBattery', { value: undefined, configurable: true }); } catch {}
        try { if ('deviceMemory' in navigator) Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 8, configurable: true }); } catch {}
        try { if ('hardwareConcurrency' in navigator) Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8, configurable: true }); } catch {}
        try {
          const OrigRTC = window.RTCPeerConnection;
          if (OrigRTC) {
            const PatchedRTC = function (cfg, ...rest) {
              const safeCfg = cfg && typeof cfg === 'object' ? { ...cfg, iceTransportPolicy: cfg.iceTransportPolicy || 'all' } : cfg;
              const pc = new OrigRTC(safeCfg, ...rest);
              const origAdd = pc.addEventListener.bind(pc);
              pc.addEventListener = function (type, listener, opts) {
                if (type === 'icecandidate' && typeof listener === 'function') {
                  return origAdd(type, function (ev) {
                    const cand = ev?.candidate?.candidate || '';
                    if (cand && /typ host\b/i.test(cand) && /(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\.local)/i.test(cand)) return;
                    return listener.call(this, ev);
                  }, opts);
                }
                return origAdd(type, listener, opts);
              };
              return pc;
            };
            PatchedRTC.prototype = OrigRTC.prototype;
            window.RTCPeerConnection = PatchedRTC;
          }
        } catch {}
      })();`).catch(() => {});
    }
  } catch { /* ignore */ }
}

// Glance: Alt/Option + click a link to preview it in a floating window.
window.addEventListener('click', (e) => {
  if (!e.altKey || e.button !== 0) return;
  const a = e.target && e.target.closest && e.target.closest('a[href]');
  if (a && /^https?:/i.test(a.href)) {
    e.preventDefault();
    e.stopImmediatePropagation();
    ipcRenderer.sendToHost('glance', a.href);
  }
}, true);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { ipcRenderer.sendToHost('escape'); return; }
  if (e.key === 'F12' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    ipcRenderer.sendToHost('panic');
    return;
  }
  if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
    const k = e.key === ' ' ? 'space' : e.key === 'Enter' ? 'enter' : e.key === 'Backspace' ? 'back' : e.key.length === 1 ? 'char' : null;
    if (k) ipcRenderer.sendToHost('key-sfx', k);
  }
}, true);

// Mouse back / forward buttons + Right-click drag Mouse Gestures
let gStart = null;
window.addEventListener('mousedown', (e) => {
  ipcRenderer.sendToHost('focus');
  if (e.button === 2) gStart = { x: e.clientX, y: e.clientY, t: Date.now() };
}, true);
window.addEventListener('mouseup', (e) => {
  if (e.button === 3) ipcRenderer.sendToHost('nav', 'back');
  if (e.button === 4) ipcRenderer.sendToHost('nav', 'forward');
  if (e.button === 2 && gStart) {
    const dx = e.clientX - gStart.x;
    const dy = e.clientY - gStart.y;
    const dt = Date.now() - gStart.t;
    gStart = null;
    if (dt < 1200 && Math.hypot(dx, dy) > 58) {
      let dir = '';
      if (Math.abs(dx) > Math.abs(dy) * 1.4) dir = dx < 0 ? 'left' : 'right';
      else if (Math.abs(dy) > Math.abs(dx) * 1.4) dir = dy < 0 ? 'up' : 'down';
      else if (dx > 35 && dy > 35) dir = 'down-right';
      if (dir) ipcRenderer.sendToHost('gesture', dir);
    }
  }
}, true);

window.addEventListener('focus', () => ipcRenderer.sendToHost('focus'), true);

// Password manager: automatically detect & capture passwords across standard forms, SPAs, modals & 2-step logins
if (location.protocol === 'https:' || location.protocol === 'http:') {
  let lastSentKey = '';
  let pwDebounce = 0;

  const isUserField = (el) => {
    if (!el || el.tagName !== 'INPUT') return false;
    const t = (el.type || '').toLowerCase();
    if (['password', 'hidden', 'submit', 'button', 'checkbox', 'radio', 'file', 'search'].includes(t)) return false;
    if (t === 'email') return true;
    const sig = `${el.name || ''} ${el.id || ''} ${el.autocomplete || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`;
    return /email|user|login|account|identifier|phone|handle|member/i.test(sig);
  };

  const rememberUser = (el) => {
    try {
      if (!isUserField(el)) return;
      const v = (el.value || '').trim();
      if (v.length >= 2 && v.length <= 160) sessionStorage.setItem('__flux_last_user', v);
    } catch { /* ignore */ }
  };

  const findUsername = (pwEl, root) => {
    const scope = pwEl?.form || root || document;
    const allInputs = [...scope.querySelectorAll('input'), ...document.querySelectorAll('input')];
    const visible = allInputs.filter((i) => i !== pwEl && i.offsetParent !== null && (i.value || '').trim().length >= 2);
    const matched = visible.find(isUserField) || visible.find((i) => (i.type || 'text').toLowerCase() === 'text');
    if (matched) return matched.value.trim();
    try {
      const remembered = sessionStorage.getItem('__flux_last_user');
      if (remembered) return remembered;
    } catch { /* ignore */ }
    return location.hostname.replace(/^www\./, '');
  };

  const captureCreds = (root, specificPw = null) => {
    try {
      const pwEl = specificPw
        || (root && root.querySelector ? root.querySelector('input[type="password"]') : null)
        || [...document.querySelectorAll('input[type="password"]')].find((i) => i.value && i.value.length >= 4)
        || document.querySelector('input[type="password"]');
      if (!pwEl || !pwEl.value || pwEl.value.length < 4) return;
      const username = findUsername(pwEl, root);
      if (!username) return;
      const key = `${username}\0${pwEl.value}`;
      if (key === lastSentKey) return;
      lastSentKey = key;
      ipcRenderer.sendToHost('creds-submit', { url: location.href, username, password: pwEl.value });
    } catch { /* */ }
  };

  window.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'INPUT') return;
    if (isUserField(el)) rememberUser(el);
    if ((el.type || '').toLowerCase() === 'password') {
      clearTimeout(pwDebounce);
      if (el.value && el.value.length >= 4) {
        pwDebounce = setTimeout(() => captureCreds(el.form || document, el), 1600);
      }
    }
  }, true);

  window.addEventListener('change', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'INPUT') return;
    if (isUserField(el)) rememberUser(el);
    if ((el.type || '').toLowerCase() === 'password' && el.value && el.value.length >= 4) {
      captureCreds(el.form || document, el);
    }
  }, true);

  window.addEventListener('blur', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'INPUT') return;
    if (isUserField(el)) rememberUser(el);
    if ((el.type || '').toLowerCase() === 'password' && el.value && el.value.length >= 4) {
      captureCreds(el.form || document, el);
    }
  }, true);

  window.addEventListener('submit', (e) => captureCreds(e.target), true);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target && e.target.type === 'password') captureCreds(e.target.form || document, e.target);
  }, true);
  window.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('button, input[type="submit"], [role="button"]');
    if (btn) captureCreds(btn.form || document);
  }, true);

  // Notify host when user focuses a password or login input so Flux can offer one-click Autofill widget
  window.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'INPUT') return;
    const t = (el.type || '').toLowerCase();
    if (t === 'password' || isUserField(el)) {
      ipcRenderer.sendToHost('login-field-focus', { url: location.href, isPassword: t === 'password' });
    }
  }, true);
}

// Chrome Web Store native "Add to Flux" page bridge (replaces Chrome's disabled "Add to Chrome" button & hides red warning)
if (/^chrome(?:webstore\.google|\.google)\.com$/i.test(location.hostname)) {
  const getCwsId = () => {
    const m = location.pathname.match(/\/detail\/(?:[^/]+\/)?([a-p]{32})(?:\/|$)/i);
    return m ? m[1].toLowerCase() : null;
  };
  let installedSet = new Set();
  const refreshInstalled = async () => {
    try {
      const list = (await ipcRenderer.invoke('ext:list')) || [];
      installedSet = new Set();
      for (const x of list) {
        if (x.id) installedSet.add(x.id);
        if (x.storeId) installedSet.add(x.storeId);
      }
    } catch { /* */ }
  };
  ipcRenderer.on('ext:changed', (_e, list) => {
    installedSet = new Set();
    for (const x of list || []) {
      if (x.id) installedSet.add(x.id);
      if (x.storeId) installedSet.add(x.storeId);
    }
    patchCwsPage();
  });

  function patchCwsPage() {
    const cwsId = getCwsId();
    // Hide Google's "Item currently unavailable" / "Switch to Chrome" misleading banner
    for (const el of document.querySelectorAll('[role="alert"], [role="status"], div, section')) {
      if (el.dataset.fluxChecked) continue;
      const txt = (el.textContent || '').trim();
      if (txt.length > 15 && txt.length < 220 && /Item currently unavailable|Switch to Chrome|install Chrome to add/i.test(txt) && !el.querySelector('h1')) {
        if (el.children.length <= 5) {
          el.style.display = 'none';
          el.dataset.fluxChecked = '1';
        }
      }
    }
    if (!cwsId) return;

    const isInstalled = installedSet.has(cwsId);
    // Find Chrome Web Store's disabled "Add to Chrome" button and replace with working Flux button
    const buttons = [...document.querySelectorAll('button, [role="button"]')];
    for (const b of buttons) {
      if (b.dataset.fluxCwsBtn) {
        if (b.dataset.fluxCwsId === cwsId && !b.dataset.fluxBusy) {
          b.textContent = isInstalled ? 'Remove from Fray' : 'Add to Fray';
          b.style.background = isInstalled ? '#27272a' : '#0a84ff';
          b.style.color = '#ffffff';
        }
        continue;
      }
      if (b.dataset.fluxReplaced) continue;
      const label = (b.textContent || '').trim();
      if (/^Add to Chrome$/i.test(label) || /^Available on Chrome$/i.test(label)) {
        b.dataset.fluxReplaced = '1';
        const clone = document.createElement('button');
        clone.type = 'button';
        clone.dataset.fluxCwsBtn = '1';
        clone.dataset.fluxCwsId = cwsId;
        clone.textContent = isInstalled ? 'Remove from Fray' : 'Add to Fray';
        Object.assign(clone.style, {
          height: '44px',
          padding: '0 24px',
          borderRadius: '999px',
          border: '0',
          background: isInstalled ? '#27272a' : '#0a84ff',
          color: '#ffffff',
          fontSize: '14px',
          fontWeight: '600',
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
          cursor: 'pointer',
          boxShadow: '0 4px 14px rgba(10, 132, 255, 0.28)',
          transition: 'filter 0.15s, transform 0.12s',
        });
        clone.onmouseenter = () => { clone.style.filter = 'brightness(1.08)'; };
        clone.onmouseleave = () => { clone.style.filter = ''; };
        clone.onclick = async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (clone.dataset.fluxBusy) return;
          clone.dataset.fluxBusy = '1';
          const currentlyIn = installedSet.has(cwsId);
          if (currentlyIn) {
            clone.textContent = 'Removing…';
            await ipcRenderer.invoke('ext:remove', cwsId);
            installedSet.delete(cwsId);
            delete clone.dataset.fluxBusy;
            clone.textContent = 'Add to Fray';
            clone.style.background = '#0a84ff';
            ipcRenderer.sendToHost('cws-toast', 'Extension removed from Fray');
          } else {
            clone.textContent = 'Installing…';
            const res = await ipcRenderer.invoke('ext:installStore', cwsId);
            delete clone.dataset.fluxBusy;
            if (res?.ok) {
              installedSet.add(cwsId);
              if (res.ext?.id) installedSet.add(res.ext.id);
              clone.textContent = 'Remove from Fray';
              clone.style.background = '#27272a';
              ipcRenderer.sendToHost('cws-installed', res.ext);
            } else {
              clone.textContent = 'Add to Fray';
              ipcRenderer.sendToHost('cws-toast', res?.error || 'Could not install extension');
            }
          }
        };
        b.style.display = 'none';
        b.parentElement?.insertBefore(clone, b);
      }
    }
  }

  window.addEventListener('DOMContentLoaded', async () => {
    await refreshInstalled();
    patchCwsPage();
    let timer = 0;
    const obs = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(patchCwsPage, 160);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    let lastHref = location.href;
    setInterval(() => {
      if (location.href !== lastHref) {
        lastHref = location.href;
        refreshInstalled().then(patchCwsPage);
      }
    }, 600);
  });
}

// Internal fray:// and flux:// pages get a small, privileged bridge.
if (location.protocol === 'flux:' || location.protocol === 'fray:') {
  const listeners = new Set();
  ipcRenderer.on('settings:changed', (_e, s) => listeners.forEach((cb) => cb(s)));
  contextBridge.exposeInMainWorld('flux', {
    getSettings: () => ipcRenderer.invoke('page:get', 'settings'),
    patchSettings: (patch) => ipcRenderer.invoke('settings:patch', patch),
    resetSettings: () => ipcRenderer.invoke('settings:reset'),
    aiGenerateTheme: (prompt) => ipcRenderer.invoke('ai:generateTheme', prompt),
    get: (key) => ipcRenderer.invoke('page:get', key),
    set: (key, val) => ipcRenderer.invoke('page:set', key, val),
    info: () => ipcRenderer.invoke('app:info'),
    suggest: (q) => ipcRenderer.invoke('suggest', q),
    news: (topic = 'top') => ipcRenderer.invoke('news:fetch', topic),
    clearData: (what) => ipcRenderer.invoke('data:clear', what),
    pickAudio: () => ipcRenderer.invoke('dialog:pickAudio'),
    pickSound: (slot) => ipcRenderer.invoke('dialog:pickSound', slot),
    pickImage: () => ipcRenderer.invoke('dialog:pickImage'),
    pickVideo: () => ipcRenderer.invoke('dialog:pickVideo'),
    makeDefault: () => ipcRenderer.invoke('default-browser'),
    importBookmarks: () => ipcRenderer.invoke('bookmarks:import'),
    exportBookmarks: () => ipcRenderer.invoke('bookmarks:export'),
    shieldInfo: () => ipcRenderer.invoke('shield:info'),
    shieldSync: () => ipcRenderer.invoke('shield:sync'),
    ollamaStatus: () => ipcRenderer.invoke('ollama:status'),
    ollamaPull: (model) => ipcRenderer.invoke('ollama:pull', model),
    ollamaDelete: (model) => ipcRenderer.invoke('ollama:delete', model),
    onOllamaProgress: (cb) => {
      const fn = (_e, p) => cb(p);
      ipcRenderer.on('ollama:progress', fn);
      return () => ipcRenderer.removeListener('ollama:progress', fn);
    },
    vaultLockStatus: () => ipcRenderer.invoke('vault:lockStatus'),
    vaultSetPin: (opts) => ipcRenderer.invoke('vault:setPin', opts),
    vaultRemovePin: (cur) => ipcRenderer.invoke('vault:removePin', cur),
    vaultSetTouchId: (on) => ipcRenderer.invoke('vault:setTouchId', on),
    vaultUnlockPin: (pin) => ipcRenderer.invoke('vault:unlockPin', pin),
    vaultUnlockTouchId: () => ipcRenderer.invoke('vault:unlockTouchId'),
    vaultLock: () => ipcRenderer.invoke('vault:lock'),
    vaultAudit: () => ipcRenderer.invoke('vault:audit'),
    vaultList: () => ipcRenderer.invoke('vault:list'),
    vaultSave: (item) => ipcRenderer.invoke('vault:save', item),
    vaultRemove: (id) => ipcRenderer.invoke('vault:remove', id),
    vaultGenerate: () => ipcRenderer.invoke('vault:generate'),
    vaultImportCsv: () => ipcRenderer.invoke('vault:importCsv'),
    vaultListAddresses: () => ipcRenderer.invoke('vault:listAddresses'),
    vaultSaveAddress: (a) => ipcRenderer.invoke('vault:saveAddress', a),
    vaultRemoveAddress: (id) => ipcRenderer.invoke('vault:removeAddress', id),
    vaultListCards: () => ipcRenderer.invoke('vault:listCards'),
    vaultSaveCard: (c) => ipcRenderer.invoke('vault:saveCard', c),
    vaultRemoveCard: (id) => ipcRenderer.invoke('vault:removeCard', id),
    profilesList: () => ipcRenderer.invoke('profiles:list'),
    profilesCreate: (p) => ipcRenderer.invoke('profiles:create', p),
    profilesUpdate: (p) => ipcRenderer.invoke('profiles:update', p),
    profilesDelete: (id) => ipcRenderer.invoke('profiles:delete', id),
    profilesOpen: (opts) => ipcRenderer.invoke('profiles:open', opts),
    syncExport: (pass) => ipcRenderer.invoke('sync:export', pass),
    syncImport: (pass) => ipcRenderer.invoke('sync:import', pass),
    authInfo: () => ipcRenderer.invoke('auth:info'),
    authAutoConnect: () => ipcRenderer.invoke('auth:autoConnect'),
    authEmailSignup: (p) => ipcRenderer.invoke('auth:emailSignup', p),
    authEmailVerify: (p) => ipcRenderer.invoke('auth:emailVerify', p),
    authResendVerify: (email) => ipcRenderer.invoke('auth:resendVerify', email),
    authResetPassword: (email) => ipcRenderer.invoke('auth:resetPassword', email),
    authEmailSignin: (p) => ipcRenderer.invoke('auth:emailSignin', p),
    authOAuth: (provider) => ipcRenderer.invoke('auth:oauth', provider),
    authOpenFirebase: () => ipcRenderer.invoke('auth:openFirebase'),
    extList: () => ipcRenderer.invoke('ext:list'),
    extInstallStore: (idOrUrl) => ipcRenderer.invoke('ext:installStore', idOrUrl),
    extLoadUnpacked: () => ipcRenderer.invoke('ext:loadUnpacked'),
    extLoadArchive: () => ipcRenderer.invoke('ext:loadArchive'),
    extRemove: (id) => ipcRenderer.invoke('ext:remove', id),
    updaterStatus: () => ipcRenderer.invoke('updater:status'),
    updaterCheck: () => ipcRenderer.invoke('updater:check'),
    updaterDownload: () => ipcRenderer.invoke('updater:download'),
    updaterInstall: () => ipcRenderer.invoke('updater:install'),
    onUpdater: (cb) => {
      const fn = (_e, st) => cb(st);
      ipcRenderer.on('updater:status', fn);
      return () => ipcRenderer.removeListener('updater:status', fn);
    },
    extPopup: (id) => ipcRenderer.invoke('ext:popup', id),
    onExtensions: (cb) => {
      const fn = (_e, list) => cb(list);
      ipcRenderer.on('ext:changed', fn);
      return () => ipcRenderer.removeListener('ext:changed', fn);
    },
    onSettings: (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    command: (name, arg) => ipcRenderer.sendToHost('flux-cmd', { name, arg }),
  });
}
