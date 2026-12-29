/* Fray shell — tabs, workspaces, split view, webviews & layout */
'use strict';
(() => {
  const HOME = 'flux://home';
  F.tabs = [];
  F.views = new Map();      // tabId -> { pane, wv, ready }
  F.wcToTab = new Map();    // webContentsId -> tabId
  F.workspaces = [];
  F.activeWs = null;
  F.splits = {};            // splitId -> { id, tabs: [], layout: 'cols'|'rows'|'grid', sizes: [] }
  F.groups = {};            // groupId -> { id, name, color, collapsed, ws }
  F.htmlFsTab = null;

  const viewsEl = () => F.$('#views');
  F.tabById = (id) => F.tabs.find((t) => t.id === id);
  F.ws = () => F.workspaces.find((w) => w.id === F.activeWs) || F.workspaces[0];
  F.essentials = () => F.tabs.filter((t) => t.essential);
  F.wsTabs = (wsId = F.activeWs) => F.tabs.filter((t) => !t.essential && t.ws === wsId);
  F.activeTab = () => F.tabById(F.ws()?.activeTab);
  F.visibleOrder = () => [...F.essentials(), ...F.wsTabs().filter((t) => t.pinned), ...F.wsTabs().filter((t) => !t.pinned)];
  F.viewOf = (tab) => F.views.get(tab?.id)?.wv;
  F.activeWv = () => { const v = F.views.get(F.activeTab()?.id); return v && v.ready ? v.wv : null; };
  F.wcIdOf = (tab) => { const v = F.views.get(tab?.id); try { return v && v.ready ? v.wv.getWebContentsId() : null; } catch { return null; } };
  F.isHome = (url) => !url || /^(?:flux|fray):\/\/home\/?$/.test(url);

  let renderRaf = 0;
  const render = () => {
    if (renderRaf) return;
    renderRaf = requestAnimationFrame(() => {
      renderRaf = 0;
      F.emit('render');
    });
  };
  const saveSession = F.debounce(() => {
    if (!F.isPrimary || F.isPrivate) return;
    F.data.session = {
      workspaces: F.workspaces, activeWs: F.activeWs, splits: F.splits, groups: F.groups,
      tabs: F.tabs.map(({ id, url, title, favicon, ws, essential, pinned, pinnedUrl, split, group }) => ({ id, url, title, favicon, ws, essential, pinned, pinnedUrl, split, group })),
    };
    F.save('session');
  }, 800);
  F.saveSession = saveSession;
  F.changed = () => { render(); saveSession(); };

  // ───────────── Workspaces ─────────────
  F.createWorkspace = ({ name = 'Workspace', icon = 'layers', color = '#71717a' } = {}, switchTo = true) => {
    const ws = { id: F.uid(), name, icon, color, activeTab: null };
    F.workspaces.push(ws);
    if (switchTo) F.switchWorkspace(ws.id);
    F.changed();
    return ws;
  };
  F.switchWorkspace = (id) => {
    if (!F.workspaces.some((w) => w.id === id)) return;
    const prev = F.activeTab();
    F.activeWs = id;
    const ws = F.ws();
    if (!F.tabById(ws.activeTab)) ws.activeTab = F.wsTabs(id).at(-1)?.id || null;
    document.documentElement.style.setProperty('--ws', ws.color);
    document.body.style.setProperty('--ws', ws.color);
    F.onTabHidden(prev);
    if (ws.activeTab) F.activate(ws.activeTab, { keepWs: true });
    else F.createTab(HOME);
  };
  F.cycleWorkspace = (dir) => {
    const i = F.workspaces.findIndex((w) => w.id === F.activeWs);
    F.switchWorkspace(F.workspaces[(i + dir + F.workspaces.length) % F.workspaces.length].id);
  };
  F.deleteWorkspace = (id) => {
    if (F.workspaces.length < 2) return F.toast('You need at least one workspace', { icon: 'layers' });
    F.tabs.filter((t) => t.ws === id && !t.essential).forEach((t) => F.closeTab(t.id, { silent: true }));
    F.workspaces = F.workspaces.filter((w) => w.id !== id);
    if (F.activeWs === id) F.switchWorkspace(F.workspaces[0].id);
    F.changed();
  };

  // ───────────── Tab Groups (Zen & Chrome style) ─────────────
  const GROUP_COLORS = ['#0a84ff', '#38a3a5', '#52b788', '#d4a373', '#c97b63', '#b56576', '#8d7b9e', '#8e8e93'];
  F.GROUP_COLORS = GROUP_COLORS;
  F.GROUP_ICONS = ['folder', 'briefcase', 'code', 'book', 'compass', 'flame', 'star', 'music', 'layers', 'sparkles', 'globe', 'cpu', 'heart', 'inbox', 'flask', 'film'];
  F.pruneEmptyGroups = () => {
    for (const id of Object.keys(F.groups)) {
      if (!F.tabs.some((t) => !t.essential && !t.pinned && t.group === id)) delete F.groups[id];
    }
  };
  F.createGroup = (tabs, { name = 'Group', color, icon = 'folder' } = {}) => {
    const id = F.uid();
    let list = (Array.isArray(tabs) ? tabs : [tabs]).filter((t) => t && !t.essential && !t.pinned);
    const ws = list[0]?.ws || F.activeWs;
    F.groups[id] = { id, name, icon: icon || 'folder', color: color || GROUP_COLORS[Object.keys(F.groups).length % GROUP_COLORS.length], collapsed: false, ws };
    if (list.length) {
      list.forEach((t) => { t.group = id; });
    } else {
      F.createTab(HOME, { group: id, ws });
    }
    F.changed();
    return F.groups[id];
  };
  F.toggleGroup = (id) => {
    const g = F.groups[id];
    if (!g) return;
    g.collapsed = !g.collapsed;
    F.changed();
  };
  F.ungroup = (id) => {
    F.tabs.forEach((t) => { if (t.group === id) t.group = null; });
    delete F.groups[id];
    F.changed();
  };
  F.closeGroup = (id) => {
    const members = F.tabs.filter((t) => t.group === id);
    members.forEach((t) => F.closeTab(t.id, { silent: true }));
    delete F.groups[id];
    F.changed();
  };

  // ───────────── Containers & Workspace Auto-Routing ─────────────
  F.CONTAINERS = {
    work: { id: 'work', name: 'Work', color: '#0a84ff' },
    shopping: { id: 'shopping', name: 'Shopping', color: '#f59e0b' },
    sandbox: { id: 'sandbox', name: 'Sandbox', color: '#a855f7' },
  };
  F.matchWorkspaceRule = (url) => {
    const rules = F.settings?.workspaceRules;
    if (!Array.isArray(rules) || !rules.length || !/^https?:/.test(url || '')) return null;
    const host = F.hostname(url).toLowerCase();
    if (!host) return null;
    for (const r of rules) {
      const dom = String(r.domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (!dom || !r.wsId) continue;
      if (host === dom || host.endsWith('.' + dom)) {
        if (F.workspaces.some((w) => w.id === r.wsId)) return r;
      }
    }
    return null;
  };

  // ───────────── Tabs ─────────────
  F.createTab = (url = HOME, opts = {}) => {
    let targetWs = opts.essential ? null : (opts.ws || F.activeWs);
    if (!opts.ws && !opts.essential && /^https?:/.test(url || '')) {
      const rule = F.matchWorkspaceRule(url);
      if (rule && rule.wsId !== targetWs) {
        targetWs = rule.wsId;
        const w = F.workspaces.find((x) => x.id === targetWs);
        if (w) F.toast(`Auto-routed to ${w.name}`, { icon: 'layers' });
      }
    }
    const tab = {
      id: F.uid(), url: url || HOME, title: opts.title || (String(url || '').startsWith('flux://wali') ? 'Wali' : F.isHome(url) ? 'Homescreen' : F.hostname(url) || 'New Tab'),
      favicon: opts.favicon || null, ws: targetWs, essential: !!opts.essential,
      pinned: !!opts.pinned, pinnedUrl: opts.pinned ? url : null, split: null, group: opts.group || null,
      container: opts.container && F.CONTAINERS[opts.container] ? opts.container : null,
      savedScrollY: 0,
      loading: false, sleeping: true, playing: false, muted: false, blocked: 0, zoom: 0, lastActive: Date.now(), canBack: false, canFwd: false,
    };
    if (opts.afterId) {
      const i = F.tabs.findIndex((t) => t.id === opts.afterId);
      F.tabs.splice(i + 1, 0, tab);
    } else if (opts.group) {
      let lastInGroup = -1;
      for (let i = F.tabs.length - 1; i >= 0; i--) {
        if (F.tabs[i].group === opts.group) { lastInGroup = i; break; }
      }
      if (lastInGroup >= 0) F.tabs.splice(lastInGroup + 1, 0, tab);
      else F.tabs.push(tab);
    } else if (F.settings.tabs.newTabTop && F.settings.tabLayout !== 'horizontal' && !opts.essential && !opts.pinned) {
      const first = F.tabs.findIndex((t) => t.ws === tab.ws && !t.essential && !t.pinned);
      if (first < 0) F.tabs.push(tab); else F.tabs.splice(first, 0, tab);
    } else F.tabs.push(tab);
    if (!opts.background) F.activate(tab.id);
    else { F.ensureView(tab); F.changed(); }
    F.audio?.ui?.('open');
    return tab;
  };

  F.activate = (id, { keepWs = false } = {}) => {
    const tab = F.tabById(id);
    if (!tab) return;
    if (String(tab.url || '').startsWith('flux://wali')) F.wali?.showStage?.();
    else if (F.wali?.isOpen) F.wali.hideStage?.();
    if (!keepWs && !tab.essential && tab.ws !== F.activeWs) { F.ws().activeTab = F.ws().activeTab; F.activeWs = tab.ws; document.body.style.setProperty('--ws', F.ws().color); }
    const ws = F.ws();
    const prev = F.tabById(ws.activeTab);
    ws.activeTab = tab.id;
    tab.lastActive = Date.now();
    F.selected.clear();
    F.ensureView(tab);
    if (tab.split) F.splits[tab.split]?.tabs.forEach((tid) => F.ensureView(F.tabById(tid)));
    if (prev && prev.id !== tab.id) {
      const sameSplit = prev.split && prev.split === tab.split;
      if (!sameSplit) F.onTabHidden(prev);
    }
    F.onTabShown(tab);
    F.layout();
    F.changed();
    F.emit('active', tab);
  };

  F.onTabHidden = (tab) => {
    if (!tab) return;
    tab.lastActive = Date.now();
    const v = F.views.get(tab.id);
    if (v?.ready && /^https?:/.test(tab.url || '')) {
      v.wv.executeJavaScript('Math.round(window.scrollY || 0)').then((y) => {
        if (typeof y === 'number' && y >= 0) tab.savedScrollY = y;
      }).catch(() => {});
    }
    if (tab.playing && F.settings.tabs.autoPip) F.pip(tab, 'enter');
  };
  F.onTabShown = (tab) => {
    if (tab?.pipActive) F.pip(tab, 'exit');
    const v = F.views.get(tab?.id);
    if (v?.ready) {
      F.applyStudioToWebview?.(tab, v.wv);
      if (!document.querySelector('#palette-wrap:not([hidden])')) setTimeout(() => { try { v.wv.focus(); } catch { /* */ } }, 0);
    }
  };

  F.closeTab = (id, { silent = false } = {}) => {
    const tab = F.tabById(id);
    if (!tab) return;
    if (tab.pinned && !silent && !tab.forceClose) {
      // Pinned tabs unload & reset instead of closing (like Zen).
      F.sleepTab(tab);
      if (tab.pinnedUrl) tab.url = tab.pinnedUrl;
      const others = F.visibleOrder().filter((t) => t.id !== id && !t.pinned);
      if (F.ws().activeTab === id) { F.ws().activeTab = null; if (others.length) F.activate(others.at(-1).id); }
      F.layout(); F.changed();
      return;
    }
    if (!F.isPrivate && !F.isHome(tab.url)) {
      F.data.closed.push({ url: tab.url, title: tab.title, favicon: tab.favicon, ws: tab.ws, essential: tab.essential });
      if (F.data.closed.length > 30) F.data.closed.shift();
    }
    if (tab.split) F.removeFromSplit(tab.id, false);
    const order = tab.essential ? F.essentials() : F.wsTabs(tab.ws);
    const idx = order.findIndex((t) => t.id === id);
    F.destroyView(tab);
    F.tabs = F.tabs.filter((t) => t.id !== id);
    if (F.settings?.privacy?.cookieAutoDestruct && /^https?:/.test(tab.url || '')) {
      const host = F.hostname(tab.url);
      const allow = F.settings.privacy.allowlist || [];
      if (host && !allow.includes(host) && !F.tabs.some((t) => F.hostname(t.url) === host)) {
        F.native.clearHostCookies?.(host).catch(() => {});
      }
    }
    F.pruneEmptyGroups();
    for (const ws of F.workspaces) {
      if (ws.activeTab !== id) continue;
      const rest = order.filter((t) => t.id !== id);
      const next = rest[idx] || rest[idx - 1] || (tab.essential ? F.wsTabs(ws.id).at(-1) : null);
      ws.activeTab = next ? next.id : null;
    }
    if (F.mediaTab === id) F.mediaTab = null;
    const a = F.activeTab();
    if (!silent) F.audio?.ui?.('close');
    if (a) F.activate(a.id);
    else if (!silent) F.createTab(HOME);
    else { F.layout(); F.changed(); }
  };

  F.reopenClosed = () => {
    const c = F.data.closed.pop();
    if (!c) return F.toast('No recently closed tabs', { icon: 'clock' });
    F.createTab(c.url, { title: c.title, favicon: c.favicon, ws: F.workspaces.some((w) => w.id === c.ws) ? c.ws : F.activeWs, essential: c.essential });
  };

  F.duplicate = (tab) => tab && F.createTab(tab.url, { afterId: tab.id, title: tab.title, favicon: tab.favicon, ws: tab.ws });
  F.togglePin = (tab) => {
    if (!tab) return;
    if (tab.essential) { tab.essential = false; tab.ws = F.activeWs; }
    tab.pinned = !tab.pinned;
    tab.pinnedUrl = tab.pinned ? tab.url : null;
    if (tab.pinned) { tab.group = null; F.pruneEmptyGroups(); }
    F.changed();
  };
  F.toggleEssential = (tab) => {
    if (!tab) return;
    if (tab.split) F.removeFromSplit(tab.id);
    tab.essential = !tab.essential;
    tab.pinned = false;
    tab.ws = tab.essential ? null : F.activeWs;
    if (tab.essential) { tab.group = null; F.pruneEmptyGroups(); }
    F.changed();
  };
  F.moveToWorkspace = (tab, wsId) => {
    if (!tab || tab.ws === wsId) return;
    if (tab.split) F.removeFromSplit(tab.id);
    const from = F.workspaces.find((w) => w.id === tab.ws);
    tab.essential = false; tab.ws = wsId; tab.group = null;
    F.pruneEmptyGroups();
    if (from && from.activeTab === tab.id) { from.activeTab = F.wsTabs(from.id).at(-1)?.id || null; if (from.id === F.activeWs) F.switchWorkspace(from.id); }
    F.layout(); F.changed();
  };
  F.clearTabs = () => {
    const victims = F.wsTabs().filter((t) => !t.pinned);
    if (!victims.length) return;
    victims.forEach((t) => F.closeTab(t.id, { silent: true }));
    if (!F.activeTab()) F.createTab(HOME);
    F.toast(`Cleared ${victims.length} tab${victims.length > 1 ? 's' : ''}`, { icon: 'broom', action: 'Undo', onAction: () => victims.forEach(() => F.reopenClosed()) });
  };
  F.closeDuplicates = () => {
    const seen = new Set(); let n = 0;
    for (const t of [...F.wsTabs()]) { if (seen.has(t.url) && !t.pinned) { F.closeTab(t.id, { silent: true }); n++; } else seen.add(t.url); }
    F.toast(n ? `Closed ${n} duplicate tab${n > 1 ? 's' : ''}` : 'No duplicates found', { icon: 'copy' });
  };
  F.autoGroupByDomain = () => {
    const candidates = F.wsTabs().filter((t) => !t.pinned && !t.split && /^https?:/.test(t.url));
    const byHost = new Map();
    for (const t of candidates) {
      const h = F.hostname(t.url);
      if (!h) continue;
      (byHost.get(h) || byHost.set(h, []).get(h)).push(t);
    }
    let created = 0;
    for (const [host, list] of byHost) {
      if (list.length < 2) continue;
      const pretty = host.split('.')[0].replace(/^./, (c) => c.toUpperCase());
      const existing = Object.values(F.groups).find((g) => g.ws === F.activeWs && g.name.toLowerCase() === pretty.toLowerCase());
      if (existing) {
        list.forEach((t) => { t.group = existing.id; });
      } else {
        F.createGroup(list, { name: pretty });
      }
      created++;
    }
    F.changed();
    F.toast(created ? `Grouped tabs across ${created} domain${created > 1 ? 's' : ''}` : 'Need 2+ tabs on the same site to auto-group', { icon: 'folder' });
  };

  F.navigate = (input, tab = F.activeTab()) => {
    const url = F.toUrl(input);
    if (!tab) return F.createTab(url);
    tab.url = url;
    const v = F.views.get(tab.id);
    if (v?.ready) v.wv.loadURL(url).catch(() => {});
    else if (v) v.wv.src = url;
    else F.ensureView(tab);
    F.changed();
  };
  F.openUrl = (url, { background = false, newTab = true } = {}) => (newTab ? F.createTab(url, { background, afterId: background ? F.activeTab()?.id : undefined }) : F.navigate(url));

  // ───────────── Sleeping ─────────────
  F.sleepTab = (tab) => {
    if (!tab || tab.sleeping) return;
    F.destroyView(tab);
    tab.sleeping = true; tab.playing = false; tab.loading = false;
  };
  setInterval(() => {
    const mins = F.settings?.tabs.sleepMinutes;
    if (!mins) return;
    const visible = new Set(F.visibleIds());
    const now = Date.now();
    let n = 0;
    for (const t of F.tabs) {
      if (t.sleeping || visible.has(t.id) || t.playing || t.pipActive) continue;
      if (now - t.lastActive > mins * 60000) { F.sleepTab(t); n++; }
    }
    if (n) F.changed();
  }, 30000);
  F.sleepInactive = () => {
    const visible = new Set(F.visibleIds()); let n = 0;
    F.tabs.forEach((t) => { if (!visible.has(t.id) && !t.sleeping && !t.playing) { F.sleepTab(t); n++; } });
    F.changed(); F.toast(`Put ${n} tab${n === 1 ? '' : 's'} to sleep`, { icon: 'moon' });
  };

  // ───────────── Webviews ─────────────
  F.ensureView = (tab) => {
    if (!tab || String(tab.url || '').startsWith('flux://wali') || F.views.has(tab.id)) return;
    tab.sleeping = false;
    const pane = F.h('div.pane.hidden', { dataset: { tab: tab.id } });
    const progress = F.h('div.pane-progress');
    const wv = document.createElement('webview');
    wv.setAttribute('partition', tab.container ? `persist:flux-c-${tab.container}` : F.partition);
    wv.setAttribute('allowpopups', '');
    wv.setAttribute('webpreferences', 'spellcheck=yes');
    wv.src = tab.url || HOME;
    pane.append(wv, progress);
    viewsEl().append(pane);
    const v = { pane, wv, progress, ready: false };
    F.views.set(tab.id, v);
    wireWebview(tab, v);
  };
  F.destroyView = (tab) => {
    const v = F.views.get(tab.id);
    if (!v) return;
    try { F.wcToTab.delete(v.wv.getWebContentsId()); } catch { /* not attached */ }
    v.pane.remove();
    F.views.delete(tab.id);
  };

  const recordHistory = (tab, url) => {
    if (F.isPrivate || !F.settings.privacy.saveHistory || !/^https?:/.test(url)) return;
    const h = F.data.history;
    const last = h[h.length - 1];
    if (last && last.url === url && Date.now() - last.time < 30 * 60000) { last.time = Date.now(); return; }
    h.push({ url, title: tab.title, favicon: tab.favicon, time: Date.now() });
    if (h.length > 5000) h.splice(0, h.length - 5000);
    F.save('history');
  };
  const updateHistoryMeta = (tab) => {
    const last = F.data.history[F.data.history.length - 1];
    if (last && last.url === tab.url) { last.title = tab.title; if (tab.favicon) last.favicon = tab.favicon; F.save('history'); }
  };

  function wireWebview(tab, v) {
    const { wv } = v;
    const isVisible = () => F.visibleIds().includes(tab.id);
    const setProgress = (p) => {
      v.progress.style.opacity = p >= 100 ? '0' : '1';
      v.progress.style.width = `${p}%`;
      if (p >= 100) setTimeout(() => { v.progress.style.width = '0'; }, 400);
    };
    const navState = () => {
      try { tab.canBack = wv.canGoBack(); tab.canFwd = wv.canGoForward(); } catch { /* */ }
    };
    wv.addEventListener('dom-ready', () => {
      if (!v.ready) {
        v.ready = true;
        F.wcToTab.set(wv.getWebContentsId(), tab.id);
        if (tab.muted) wv.setAudioMuted(true);
      }
      F.applyBoost(tab, wv);
      F.applyCosmeticShield?.(tab, wv);
      F.applyHighlights?.(tab, wv);
      F.applyPageFilters?.(tab, wv);
      F.applyStudioToWebview?.(tab, wv);
      F.checkAutofill?.(tab);
      const savedZoom = F.data.zooms?.[F.hostname(tab.url)];
      if (typeof savedZoom === 'number' && savedZoom !== 0) {
        tab.zoom = savedZoom;
        try { wv.setZoomLevel(savedZoom); } catch { /* */ }
      }
      if (tab.savedScrollY > 20 && /^https?:/.test(tab.url || '')) {
        const y = Math.round(tab.savedScrollY);
        tab.savedScrollY = 0;
        setTimeout(() => wv.executeJavaScript(`window.scrollTo(0, ${y})`).catch(() => {}), 80);
      }
      navState();
      if (isVisible() && tab.id === F.activeTab()?.id && !document.querySelector('#palette-wrap:not([hidden])') && !document.querySelector('#panel :focus')) {
        if (!document.activeElement || document.activeElement === document.body) wv.focus();
      }
    });
    wv.addEventListener('did-start-loading', () => { tab.loading = true; setProgress(25); render(); });
    wv.addEventListener('did-stop-loading', () => { tab.loading = false; setProgress(100); navState(); render(); });
    wv.addEventListener('did-start-navigation', (e) => {
      if (e.isMainFrame && !e.isInPlace && !e.isSameDocument) {
        tab.blocked = 0;
        tab.reader = false;
        if (tab.playing || F.mediaTab === tab.id) {
          tab.playing = false;
          if (F.mediaTab === tab.id) F.mediaTab = null;
          F.audio?.syncAdaptive?.();
        }
        setProgress(15);
      }
    });
    wv.addEventListener('load-commit', (e) => { if (e.isMainFrame) setProgress(60); });
    wv.addEventListener('did-navigate', (e) => {
      tab.url = e.url; navState(); recordHistory(tab, e.url);
      if (!F.isHome(e.url) && !e.url.startsWith('flux://')) tab.favicon = tab.favicon && F.hostname(tab.prevUrl) === F.hostname(e.url) ? tab.favicon : null;
      tab.prevUrl = e.url;
      F.changed();
    });
    wv.addEventListener('did-navigate-in-page', (e) => {
      if (!e.isMainFrame) return;
      tab.url = e.url; navState(); recordHistory(tab, e.url); F.changed();
    });
    wv.addEventListener('page-title-updated', (e) => { tab.title = e.title; updateHistoryMeta(tab); F.changed(); });
    wv.addEventListener('page-favicon-updated', (e) => {
      const fav = e.favicons?.[0];
      if (fav && !tab.url.startsWith('flux://')) { tab.favicon = fav; updateHistoryMeta(tab); F.changed(); }
    });
    let mediaCheckTimer = 0;
    const syncRealAudio = async () => {
      if (tab.sleeping || !wv.isConnected) return;
      let audible = false;
      try {
        if (typeof wv.isCurrentlyAudible === 'function' && wv.isCurrentlyAudible()) audible = true;
      } catch { /* ignore */ }
      if (!audible) {
        try {
          audible = await wv.executeJavaScript(`(() => {
            const list = [...document.querySelectorAll('audio, video')];
            for (const m of list) {
              if (m.paused || m.ended || m.muted || m.volume === 0) continue;
              if (m.tagName === 'AUDIO') return true;
              const hasAudioTrack = (typeof m.webkitAudioDecodedByteCount === 'number' && m.webkitAudioDecodedByteCount > 0)
                || (m.audioTracks && m.audioTracks.length > 0)
                || Boolean(m.mozHasAudio);
              if (hasAudioTrack) return true;
            }
            return false;
          })()`).catch(() => false);
        } catch { audible = false; }
      }
      if (audible) {
        if (!tab.playing || F.mediaTab !== tab.id) {
          tab.playing = true;
          F.mediaTab = tab.id;
          F.audio?.syncAdaptive?.();
          F.changed();
        }
      } else if (tab.playing) {
        tab.playing = false;
        if (F.mediaTab === tab.id) F.mediaTab = null;
        F.audio?.syncAdaptive?.();
        render();
      }
    };
    wv.addEventListener('media-started-playing', () => {
      clearTimeout(mediaCheckTimer);
      syncRealAudio();
      mediaCheckTimer = setTimeout(syncRealAudio, 420);
    });
    wv.addEventListener('media-paused', () => {
      clearTimeout(mediaCheckTimer);
      tab.playing = false;
      if (F.mediaTab === tab.id) F.mediaTab = null;
      F.audio?.syncAdaptive?.();
      render();
    });
    wv.addEventListener('update-target-url', (e) => F.emit('hover-url', e.url, tab));
    wv.addEventListener('found-in-page', (e) => F.emit('found', e.result, tab));
    wv.addEventListener('enter-html-full-screen', () => { F.htmlFsTab = tab.id; document.body.classList.add('html-fs'); F.layout(); });
    wv.addEventListener('leave-html-full-screen', () => { F.htmlFsTab = null; document.body.classList.remove('html-fs'); F.layout(); });
    wv.addEventListener('did-fail-load', (e) => {
      if (!e.isMainFrame || e.errorCode === -3 || e.errorCode === 0) return;
      const q = new URLSearchParams({ code: e.errorCode, desc: e.errorDescription || '', url: e.validatedURL || tab.url });
      wv.loadURL(`flux://error/?${q}`).catch(() => {});
    });
    wv.addEventListener('render-process-gone', () => {
      const q = new URLSearchParams({ code: 'crash', desc: 'This page crashed', url: tab.url });
      setTimeout(() => wv.loadURL(`flux://error/?${q}`).catch(() => {}), 50);
    });
    wv.addEventListener('ipc-message', (e) => {
      const [arg] = e.args || [];
      if (e.channel === 'glance') { if (F.settings.tabs.glance) F.glance.open(arg); else F.createTab(arg); }
      else if (e.channel === 'escape') F.emit('escape');
      else if (e.channel === 'key-sfx') F.audio?.key?.(arg);
      else if (e.channel === 'panic') F.togglePanic?.();
      else if (e.channel === 'nav') { if (arg === 'back' && wv.canGoBack()) wv.goBack(); if (arg === 'forward' && wv.canGoForward()) wv.goForward(); }
      else if (e.channel === 'focus') { if (tab.split && F.ws().activeTab !== tab.id) { F.ws().activeTab = tab.id; F.layout(); F.changed(); F.emit('active', tab); } F.emit('page-focus'); }
      else if (e.channel === 'creds-submit') F.onCredsSubmit?.(arg, tab);
      else if (e.channel === 'login-field-focus') F.onLoginFieldFocus?.(tab);
      else if (e.channel === 'cws-installed') {
        F.toast(`Installed ${arg?.name || 'extension'}`, {
          icon: 'puzzle',
          action: arg?.popup ? 'Open' : undefined,
          onAction: arg?.popup ? () => F.native.extPopup(arg.id) : undefined,
        });
      }
      else if (e.channel === 'cws-toast') F.toast(String(arg || ''), { icon: 'puzzle' });
      else if (e.channel === 'gesture') {
        if (!F.settings?.studio?.mouseGestures) return;
        if (arg === 'left' && wv.canGoBack()) { wv.goBack(); F.toast('Back', { icon: 'back' }); }
        else if (arg === 'right' && wv.canGoForward()) { wv.goForward(); F.toast('Forward', { icon: 'forward' }); }
        else if (arg === 'down-right') { F.closeTab(tab.id); }
        else if (arg === 'up') { wv.executeJavaScript('window.scrollTo({ top: 0, behavior: "smooth" })').catch(() => {}); }
        else if (arg === 'down') { wv.executeJavaScript('window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })').catch(() => {}); }
      }
      else if (e.channel === 'flux-cmd') F.runCommand(arg.name, arg.arg, tab);
    });
  }

  // ───────────── Split view ─────────────
  F.selected = new Set();
  F.splitTabs = (ids, layout) => {
    ids = [...new Set(ids)].map(F.tabById).filter((t) => t && !t.essential).slice(0, 4).map((t) => t.id);
    if (ids.length < 2) return F.toast('Pick at least 2 tabs to split', { icon: 'split' });
    ids.forEach((id) => { const t = F.tabById(id); if (t.split) F.removeFromSplit(id, false); });
    const id = F.uid();
    F.splits[id] = { id, tabs: ids, layout: layout || (ids.length > 2 ? 'grid' : 'cols'), sizes: ids.map(() => 1 / ids.length) };
    // Keep the split group adjacent in the tab list.
    const first = F.tabs.findIndex((t) => ids.includes(t.id));
    const members = ids.map(F.tabById);
    members.forEach((t) => { t.split = id; t.ws = F.activeWs; t.pinned = false; });
    F.tabs = F.tabs.filter((t) => !ids.includes(t.id));
    F.tabs.splice(Math.min(first, F.tabs.length), 0, ...members);
    F.selected.clear();
    F.activate(ids[0]);
  };
  F.splitWithNew = (url) => {
    const cur = F.activeTab();
    if (!cur || cur.essential) { F.createTab(url); return; }
    const t = F.createTab(url, { background: true, afterId: cur.id });
    if (cur.split && F.splits[cur.split].tabs.length < 4) {
      const s = F.splits[cur.split];
      s.tabs.push(t.id); t.split = s.id; s.sizes = s.tabs.map(() => 1 / s.tabs.length);
      if (s.tabs.length > 2) s.layout = 'grid';
      F.activate(t.id);
    } else F.splitTabs([cur.id, t.id]);
  };
  F.removeFromSplit = (tabId, relayout = true) => {
    const t = F.tabById(tabId);
    const s = t && F.splits[t.split];
    t && (t.split = null);
    if (!s) return;
    s.tabs = s.tabs.filter((id) => id !== tabId);
    s.sizes = s.tabs.map(() => 1 / s.tabs.length);
    if (s.tabs.length < 2) { s.tabs.forEach((id) => { const m = F.tabById(id); if (m) m.split = null; }); delete F.splits[s.id]; }
    else if (s.tabs.length === 2 && s.layout === 'grid') s.layout = 'cols';
    if (relayout) { F.layout(); F.changed(); }
  };
  F.unsplit = (splitId) => {
    const s = F.splits[splitId];
    if (!s) return;
    s.tabs.forEach((id) => { const t = F.tabById(id); if (t) t.split = null; });
    delete F.splits[splitId];
    F.layout(); F.changed();
  };
  F.setSplitLayout = (splitId, layout) => { const s = F.splits[splitId]; if (!s) return; s.layout = layout; s.sizes = s.tabs.map(() => 1 / s.tabs.length); F.layout(); F.changed(); };

  // ───────────── Layout ─────────────
  F.visibleIds = () => {
    const a = F.activeTab();
    if (!a) return [];
    if (F.htmlFsTab && F.tabById(F.htmlFsTab)) return [F.htmlFsTab];
    if (a.split && F.splits[a.split]) return F.splits[a.split].tabs.filter((id) => F.tabById(id));
    return [a.id];
  };

  const GAP = 8;
  F.layout = () => {
    const root = viewsEl();
    const W = root.clientWidth; const H = root.clientHeight;
    const ids = F.visibleIds();
    const active = F.activeTab();
    root.querySelectorAll('.gutter').forEach((g) => g.remove());
    const rects = new Map();
    const split = !F.htmlFsTab && active?.split ? F.splits[active.split] : null;
    if (split && ids.length > 1) {
      const n = ids.length;
      if (split.layout === 'cols' || split.layout === 'rows') {
        const horiz = split.layout === 'cols';
        const total = (horiz ? W : H) - GAP * (n - 1);
        let pos = 0;
        ids.forEach((id, i) => {
          const size = Math.round(total * (split.sizes[i] ?? 1 / n));
          rects.set(id, horiz ? { x: pos, y: 0, w: size, h: H } : { x: 0, y: pos, w: W, h: size });
          pos += size + GAP;
          if (i < n - 1) addGutter(root, split, i, horiz, horiz ? { x: pos - GAP, y: 0, w: GAP, h: H } : { x: 0, y: pos - GAP, w: W, h: GAP }, total);
        });
      } else {
        const hw = (W - GAP) / 2; const hh = (H - GAP) / 2;
        const cells = n === 3
          ? [{ x: 0, y: 0, w: hw, h: H }, { x: hw + GAP, y: 0, w: hw, h: hh }, { x: hw + GAP, y: hh + GAP, w: hw, h: hh }]
          : [{ x: 0, y: 0, w: hw, h: hh }, { x: hw + GAP, y: 0, w: hw, h: hh }, { x: 0, y: hh + GAP, w: hw, h: hh }, { x: hw + GAP, y: hh + GAP, w: hw, h: hh }];
        ids.forEach((id, i) => rects.set(id, cells[i]));
      }
    } else if (ids[0]) rects.set(ids[0], { x: 0, y: 0, w: W, h: H });

    for (const [id, v] of F.views) {
      const r = rects.get(id);
      v.pane.classList.toggle('hidden', !r);
      v.pane.classList.toggle('focused-split', !!(r && split && ids.length > 1 && id === active?.id));
      if (r) Object.assign(v.pane.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    }
    F.$('#empty-state').hidden = !!active;
    F.emit('layout', split);
  };

  function addGutter(root, split, i, horiz, r, total) {
    const g = F.h(`div.gutter.${horiz ? 'v' : 'h'}`);
    Object.assign(g.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    g.addEventListener('mousedown', (e) => {
      e.preventDefault();
      document.body.classList.add('resizing', horiz ? 'col' : 'row');
      const start = horiz ? e.clientX : e.clientY;
      const a0 = split.sizes[i]; const b0 = split.sizes[i + 1];
      const move = (ev) => {
        const d = ((horiz ? ev.clientX : ev.clientY) - start) / total;
        const min = 0.12;
        const a = F.clamp(a0 + d, min, a0 + b0 - min);
        split.sizes[i] = a; split.sizes[i + 1] = a0 + b0 - a;
        F.layout();
      };
      const up = () => { document.body.classList.remove('resizing', 'col', 'row'); removeEventListener('mousemove', move); removeEventListener('mouseup', up); saveSession(); };
      addEventListener('mousemove', move); addEventListener('mouseup', up);
    });
    g.addEventListener('dblclick', () => { split.sizes = split.tabs.map(() => 1 / split.tabs.length); F.layout(); });
    root.append(g);
  }
  new ResizeObserver(() => F.layout()).observe(document.getElementById('views'));

  // ───────────── Glance ─────────────
  F.glance = {
    wv: null, url: null,
    open(url) {
      const box = F.$('#glance-view');
      box.innerHTML = '';
      const wv = document.createElement('webview');
      wv.setAttribute('partition', F.partition);
      wv.setAttribute('allowpopups', '');
      wv.src = url;
      wv.addEventListener('did-navigate', (e) => { this.url = e.url; F.$('#glance-url').textContent = e.url; });
      wv.addEventListener('ipc-message', (e) => { if (e.channel === 'escape') this.close(); });
      box.append(wv);
      this.wv = wv; this.url = url;
      F.$('#glance-url').textContent = url;
      F.$('#glance').hidden = false;
      setTimeout(() => wv.focus(), 100);
    },
    close() { F.$('#glance').hidden = true; F.$('#glance-view').innerHTML = ''; this.wv = null; },
    get isOpen() { return !F.$('#glance').hidden; },
    expand() { const u = this.url; this.close(); F.createTab(u); },
    split() { const u = this.url; this.close(); F.splitWithNew(u); },
  };

  // ───────────── Session restore ─────────────
  F.restore = () => {
    const s = F.session;
    if (s && F.settings.tabs.restoreSession && s.workspaces?.length) {
      F.workspaces = s.workspaces.map((w, i) => ({ ...w, icon: F.WS_ICONS.includes(w.icon) ? w.icon : (i === 0 ? 'home' : 'layers') }));
      F.splits = s.splits || {};
      F.groups = s.groups || {};
      F.tabs = (s.tabs || []).map((t) => ({ ...t, loading: false, sleeping: true, playing: false, muted: false, blocked: 0, zoom: 0, lastActive: Date.now() }));
      for (const sp of Object.values(F.splits)) sp.tabs = sp.tabs.filter((id) => F.tabById(id));
      for (const [id, sp] of Object.entries(F.splits)) if (sp.tabs.length < 2) { sp.tabs.forEach((tid) => { F.tabById(tid).split = null; }); delete F.splits[id]; }
      F.tabs.forEach((t) => { if (t.split && !F.splits[t.split]) t.split = null; });
      F.activeWs = F.workspaces.some((w) => w.id === s.activeWs) ? s.activeWs : F.workspaces[0].id;
    } else {
      const saved = s?.workspaces?.length ? s.workspaces.map((w) => ({ ...w, activeTab: null })) : null;
      F.workspaces = saved || [{ id: F.uid(), name: F.isPrivate ? 'Private' : 'Home', icon: F.isPrivate ? 'shield' : 'home', color: F.isPrivate ? '#52525b' : '#71717a', activeTab: null }];
      F.activeWs = F.workspaces[0].id;
      if (s?.tabs && F.settings.tabs.restoreSession === false) {
        F.tabs = s.tabs.filter((t) => t.essential || t.pinned).map((t) => ({ ...t, url: t.pinnedUrl || t.url, split: null, loading: false, sleeping: true, playing: false, muted: false, blocked: 0, lastActive: Date.now() }));
      }
    }
    document.body.style.setProperty('--ws', F.ws().color);
    if (F.startUrl) F.createTab(F.startUrl);
    else if (F.ws().activeTab && F.tabById(F.ws().activeTab)) F.activate(F.ws().activeTab, { keepWs: true });
    else F.createTab(HOME);
  };
})();
