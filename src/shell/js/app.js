/* Flux shell — bootstrap, settings sync, command router & IPC */
'use strict';
(() => {
  const $ = F.$;
  const N = F.native;

  // Sidebar & window gradient presets (calibrated for both Dark & Light modes)
  const SIDEBAR_GRADIENTS = {
    ocean: {
      label: 'Midnight Ocean',
      dark: 'radial-gradient(130% 85% at 0% 0%, rgba(44, 102, 188, 0.36), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(28, 86, 126, 0.28), transparent 62%), linear-gradient(162deg, #101726 0%, #0d1119 52%, #0b0e14 100%)',
      light: 'radial-gradient(130% 85% at 0% 0%, rgba(56, 130, 246, 0.17), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(45, 168, 178, 0.14), transparent 62%), linear-gradient(162deg, #e8effa 0%, #eef2f7 55%, #e6edf5 100%)',
    },
    workspace: {
      label: 'Workspace Tint',
      dark: 'radial-gradient(135% 90% at 0% 0%, color-mix(in srgb, var(--ws) 36%, transparent), transparent 60%), radial-gradient(100% 80% at 100% 100%, color-mix(in srgb, var(--accent) 20%, transparent), transparent 64%), linear-gradient(165deg, #13151b 0%, #0d0e13 100%)',
      light: 'radial-gradient(135% 90% at 0% 0%, color-mix(in srgb, var(--ws) 20%, transparent), transparent 60%), radial-gradient(100% 80% at 100% 100%, color-mix(in srgb, var(--accent) 13%, transparent), transparent 64%), linear-gradient(165deg, #eef1f6 0%, #e7ebf2 100%)',
    },
    titanium: {
      label: 'Nordic Silver',
      dark: 'radial-gradient(115% 80% at 10% 0%, rgba(186, 200, 224, 0.18), transparent 58%), radial-gradient(90% 70% at 95% 100%, rgba(112, 128, 152, 0.16), transparent 62%), linear-gradient(165deg, #181a22 0%, #101116 55%, #0c0d11 100%)',
      light: 'radial-gradient(115% 80% at 10% 0%, rgba(148, 163, 184, 0.22), transparent 58%), radial-gradient(90% 70% at 95% 100%, rgba(203, 213, 225, 0.36), transparent 62%), linear-gradient(165deg, #f3f5f9 0%, #e9edf4 100%)',
    },
    ember: {
      label: 'Warm Ember',
      dark: 'radial-gradient(125% 85% at 0% 0%, rgba(196, 114, 72, 0.32), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(138, 72, 64, 0.24), transparent 62%), linear-gradient(160deg, #1b1411 0%, #110e0e 55%, #0d0b0c 100%)',
      light: 'radial-gradient(125% 85% at 0% 0%, rgba(217, 136, 94, 0.20), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(201, 123, 99, 0.15), transparent 62%), linear-gradient(160deg, #f8f1eb 0%, #f3ece7 100%)',
    },
    forest: {
      label: 'Deep Pine',
      dark: 'radial-gradient(125% 85% at 0% 0%, rgba(46, 144, 106, 0.30), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(30, 98, 100, 0.24), transparent 62%), linear-gradient(160deg, #0e1915 0%, #0b1110 55%, #090d0c 100%)',
      light: 'radial-gradient(125% 85% at 0% 0%, rgba(62, 166, 122, 0.18), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(56, 163, 165, 0.14), transparent 62%), linear-gradient(160deg, #eaf5f0 0%, #e8f1ef 100%)',
    },
    rose: {
      label: 'Dusk Rose',
      dark: 'radial-gradient(125% 85% at 0% 0%, rgba(182, 88, 118, 0.30), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(108, 84, 136, 0.22), transparent 62%), linear-gradient(160deg, #1a1117 0%, #110e12 55%, #0d0c10 100%)',
      light: 'radial-gradient(125% 85% at 0% 0%, rgba(196, 108, 138, 0.17), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(141, 123, 158, 0.14), transparent 62%), linear-gradient(160deg, #f7eef2 0%, #f1ecf4 100%)',
    },
    coastal: {
      label: 'Arctic Coastal',
      dark: 'radial-gradient(125% 85% at 0% 0%, rgba(44, 152, 170, 0.30), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(54, 102, 168, 0.24), transparent 62%), linear-gradient(160deg, #0d171c 0%, #0b1016 55%, #090d12 100%)',
      light: 'radial-gradient(125% 85% at 0% 0%, rgba(56, 163, 178, 0.18), transparent 58%), radial-gradient(95% 75% at 100% 100%, rgba(59, 130, 246, 0.13), transparent 62%), linear-gradient(160deg, #eaf4f7 0%, #e9eff8 100%)',
    },
    matte: {
      label: 'Obsidian Matte',
      dark: 'linear-gradient(180deg, #131316 0%, #0d0d10 100%)',
      light: 'linear-gradient(180deg, #f1f3f6 0%, #e8ebf0 100%)',
    },
  };
  F.SIDEBAR_GRADIENTS = SIDEBAR_GRADIENTS;

  const sysLight = matchMedia('(prefers-color-scheme: light)');
  function applySettings(s) {
    F.settings = s;
    const isLight = s.theme === 'light' || (s.theme === 'system' && sysLight.matches);
    document.body.classList.toggle('light', isLight);
    document.body.classList.toggle('glass', !!s.glass && F.isMac);
    document.body.classList.toggle('grain', s.sidebarGrain !== false);
    document.body.classList.toggle('tabs-horiz', s.tabLayout === 'horizontal');
    document.body.classList.toggle('density-compact', s.sidebarDensity === 'compact');
    document.body.classList.toggle('density-cozy', s.sidebarDensity === 'cozy');
    document.documentElement.style.setProperty('--grad-opacity', String(s.sidebarGradStrength ?? 0.9));
    document.documentElement.style.setProperty('--radius', `${s.pageRadius ?? 12}px`);
    document.body.classList.toggle('sb-right', !!s.sidebarRight);
    document.body.classList.toggle('compact', !!s.compact);
    document.body.classList.toggle('floating', s.floatingContent !== false);
    document.body.classList.toggle('bmbar-on', !!s.bookmarksBar);
    document.body.classList.toggle('mac', F.isMac);
    document.body.classList.toggle('win', F.isWin);
    document.body.classList.toggle('private', F.isPrivate);
    document.documentElement.style.setProperty('--accent', s.accent || '#0a84ff');
    const wp = s.home?.wallpaper || 'silk';
    const shellBg = isLight ? '#eceef3' : '#0d0e12';
    document.documentElement.style.setProperty('--shell-bg', shellBg);

    const gradKey = s.sidebarGradient || 'ocean';
    const gradA = s.sidebarGradA || '#2c62b2';
    const gradB = s.sidebarGradB || '#1c4c70';
    const gradAngle = Number(s.sidebarGradAngle ?? 155);
    document.documentElement.style.setProperty('--grad-a', gradA);
    document.documentElement.style.setProperty('--grad-b', gradB);
    document.documentElement.style.setProperty('--grad-angle', `${gradAngle}deg`);

    if (gradKey === 'custom') {
      const customGrad = isLight
        ? `radial-gradient(130% 85% at 0% 0%, color-mix(in srgb, var(--grad-a) 44%, transparent), transparent 62%), radial-gradient(100% 80% at 100% 100%, color-mix(in srgb, var(--grad-b) 36%, transparent), transparent 66%), linear-gradient(${gradAngle}deg, color-mix(in srgb, var(--grad-a) 26%, #f4f6fa) 0%, color-mix(in srgb, var(--grad-b) 22%, #edf0f5) 100%)`
        : `radial-gradient(130% 85% at 0% 0%, color-mix(in srgb, var(--grad-a) 62%, transparent), transparent 62%), radial-gradient(100% 80% at 100% 100%, color-mix(in srgb, var(--grad-b) 50%, transparent), transparent 66%), linear-gradient(${gradAngle}deg, color-mix(in srgb, var(--grad-a) 38%, #0c0d11) 0%, color-mix(in srgb, var(--grad-b) 34%, #090a0e) 100%)`;
      document.documentElement.style.setProperty('--shell-grad', customGrad);
    } else if (wp === 'custom' && s.home?.wallpaperUrl) {
      document.documentElement.style.setProperty('--shell-grad', `url("${s.home.wallpaperUrl}")`);
    } else {
      const preset = SIDEBAR_GRADIENTS[gradKey] || SIDEBAR_GRADIENTS.ocean;
      document.documentElement.style.setProperty('--shell-grad', isLight ? preset.light : preset.dark);
    }
    if (s.sidebarWidth) document.documentElement.style.setProperty('--sb-w', `${s.sidebarWidth}px`);
    F.applyStudio?.(s);
    F.layout();
    F.emit('render');
    F.panels.refresh();
  }
  sysLight.addEventListener('change', () => F.settings && applySettings(F.settings));

  // Glance buttons
  F.setIcon($('#glance-close'), 'x');
  F.setIcon($('#glance-expand'), 'maximize');
  F.setIcon($('#glance-split'), 'split');
  $('.glance-backdrop').onclick = () => F.glance.close();
  $('#glance-close').onclick = () => F.glance.close();
  $('#glance-expand').onclick = () => F.glance.expand();
  $('#glance-split').onclick = () => F.glance.split();

  // Smart Link Intelligence Bubble (hovering links)
  let hoverTimer;
  F.on('hover-url', (url) => {
    const el = $('#status-bubble');
    clearTimeout(hoverTimer);
    if (!url) { el.classList.remove('show'); return; }
    const { url: clean, cleaned } = F.cleanUrl(url);
    const isHttp = url.startsWith('http://');
    const isWeb = /^https?:/.test(url);
    const curHost = F.hostname(F.activeTab()?.url);
    const dstHost = F.hostname(url);
    const isExt = isWeb && curHost && dstHost && curHost !== dstHost;
    el.innerHTML = '';
    el.append(
      F.h('span.sb-dot', { className: isHttp ? 'warn' : isWeb ? 'ok' : '' }),
      F.h('span.sb-url', { text: clean }),
      cleaned ? F.h('span.sb-tag', { text: 'Trackers stripped' }) : '',
      isExt ? F.h('span.sb-tag', { text: F.isMac ? '⌥Click Glance' : 'Alt+Click Glance' }) : '',
    );
    el.classList.add('show');
    hoverTimer = setTimeout(() => el.classList.remove('show'), 5000);
  });

  // Normalize macOS shortcut symbols (⌘/⌥/⇧) in tooltips & titles automatically on Windows/Linux
  if (!F.isMac) {
    const fixTips = (root = document) => {
      root.querySelectorAll?.('[data-tip],[title]').forEach((el) => {
        if (el.dataset?.tip && /[⌘⌥⇧]/.test(el.dataset.tip)) el.dataset.tip = F.fmtKeys(el.dataset.tip);
        const t = el.getAttribute?.('title');
        if (t && /[⌘⌥⇧]/.test(t)) el.setAttribute('title', F.fmtKeys(t));
      });
    };
    fixTips(document);
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'attributes' && m.target) fixTips({ querySelectorAll: () => [m.target] });
        else if (m.addedNodes?.length) m.addedNodes.forEach((n) => { if (n.nodeType === 1) { fixTips(n); fixTips({ querySelectorAll: () => [n] }); } });
      }
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-tip', 'title'] });
  }

  // Escape hierarchy
  F.on('escape', () => {
    if (F.palette.isOpen) F.palette.close();
    else if (F.glance.isOpen) F.glance.close();
    else if (F.find.isOpen) F.find.close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') F.emit('escape');
    else if (e.shiftKey && e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyK') {
      e.preventDefault();
      F.openOnboarding?.();
    }
  });

  // Central command router (triggered by menu shortcuts, flux:// pages, buttons)
  F.runCommand = async (name, arg, fromTab) => {
    const t = fromTab || F.activeTab();
    const wv = t ? F.viewOf(t) : null;
    const wcId = t ? F.wcIdOf(t) : null;
    switch (name) {
      case 'new-tab': return F.createTab('flux://home');
      case 'new-group': return F.editGroup?.();
      case 'new-private': return N.newWindow({ isPrivate: true });
      case 'open-url': return F.createTab(arg);
      case 'open-external': return arg && N.openExternal(arg);
      case 'open-bg': return F.createTab(arg, { background: true, afterId: t?.id });
      case 'open-split': return F.splitWithNew(arg);
      case 'glance': if (arg) F.glance.open(arg); return;
      case 'navigate': return F.navigate(arg, t);
      case 'location': return F.palette.open('location');
      case 'palette': return F.palette.open('commands');
      case 'tab-search': return F.palette.open('tabs');
      case 'shortcuts': return F.showShortcuts();
      case 'settings': {
        const hash = arg ? `#${String(arg).replace(/^#/, '')}` : '';
        const target = `flux://settings/${hash}`;
        const existing = F.tabs.find((x) => x.url.startsWith('flux://settings'));
        if (existing) { F.activate(existing.id); if (hash) F.navigate(target, existing); }
        else F.createTab(target);
        return;
      }
      case 'home': return F.navigate('flux://home', t);
      case 'control-center': return F.toggleControlCenter?.();
      case 'site-info': return F.toggleSitePop?.();
      case 'read-later': return F.saveToReadingList?.(t);
      case 'mute-all': {
        const playing = F.tabs.filter((x) => x.playing && !x.muted);
        if (playing.length) {
          playing.forEach((x) => F.toggleMute(x));
          F.toast(`Muted ${playing.length} tab${playing.length > 1 ? 's' : ''}`, { icon: 'mute' });
        } else {
          const muted = F.tabs.filter((x) => x.muted);
          muted.forEach((x) => F.toggleMute(x));
          F.toast(muted.length ? `Unmuted ${muted.length} tab${muted.length > 1 ? 's' : ''}` : 'No audio tabs to mute', { icon: 'volume' });
        }
        return;
      }
      case 'close-tab': return t && F.closeTab(t.id);
      case 'reopen-tab': return F.reopenClosed();
      case 'back': if (wv && t.canBack) wv.goBack(); return;
      case 'forward': if (wv && t.canFwd) wv.goForward(); return;
      case 'reload': if (wv) wv.reload(); return;
      case 'hard-reload': if (wcId) N.hardReload(wcId); return;
      case 'stop': if (wv) wv.stop(); return;
      case 'toggle-compact': return F.patchSettings({ compact: !F.settings.compact });
      case 'focus-mode': return F.toggleFocusMode?.();
      case 'float-tab': return F.floatWin?.open(arg || t?.url, t?.title);
      case 'read-aloud': return F.toggleReadAloud?.(t);
      case 'eyedropper': return F.pickColor?.();
      case 'xray': return F.toggleInspector?.(t);
      case 'sessions': return F.openSessionsModal?.();
      case 'highlights': return F.openHighlightsModal?.();
      case 'memory': return F.showMemoryModal?.();
      case 'profile-auth': return F.openProfileAuthModal?.(arg || 'signup');
      case 'flux':
      case 'brain': return F.panels.toggle('ai');
      case 'studio': return F.runCommand('settings', 'look');
      case 'morph': return F.applyBrowserMorph?.(arg || 'fray');
      case 'panic': return F.togglePanic?.();
      case 'toggle-tab-layout': {
        const next = F.settings.tabLayout === 'horizontal' ? 'vertical' : 'horizontal';
        await F.patchSettings({ tabLayout: next, ...(next === 'vertical' ? { studio: { browserMorph: 'fray' } } : {}) });
        F.toast(next === 'horizontal' ? 'Switched to Horizontal Top Tabs' : 'Switched to Vertical Sidebar Tabs', { icon: next === 'horizontal' ? 'rows' : 'sidebar' });
        return;
      }
      case 'onboarding': return F.openOnboarding?.();
      case 'toggle-bmbar': return F.patchSettings({ bookmarksBar: !F.settings.bookmarksBar });
      case 'translate': return F.translatePage(t);
      case 'panel': return F.panels.toggle(arg);
      case 'ai-ask': return F.panels.askAi(arg);
      case 'split': return F.palette.open('split');
      case 'reader': return F.toggleReader(t);
      case 'pip': return F.pip(t);
      case 'find': return F.find.open();
      case 'find-next': return F.find.isOpen ? F.find.go(true, true) : F.find.open();
      case 'find-prev': return F.find.isOpen ? F.find.go(false, true) : F.find.open();
      case 'devtools': if (wcId) N.devtools(wcId); else F.toast('No active page to inspect', { icon: 'code' }); return;
      case 'print': if (wcId) N.print(wcId); else F.toast('Nothing to print on this screen', { icon: 'printer' }); return;
      case 'save': if (wcId) N.savePage(wcId); else F.toast('No page to save', { icon: 'download' }); return;
      case 'screenshot': {
        if (!wcId) return;
        const file = await N.screenshot(wcId);
        if (file) F.toast('Screenshot copied & saved', { icon: 'camera', action: 'Show', onAction: () => N.showDownload(file) });
        return;
      }
      case 'screenshot-edit': return F.openScreenshotEditor?.(t);
      case 'youtube-summary': return F.summarizeYouTube?.(t);
      case 'cloud-push': return F.cloudSyncPush?.();
      case 'cloud-pull': return F.cloudSyncPull?.();
      case 'keybindings': return F.openKeybindingsModal?.();
      case 'copy-url': {
        if (!t?.url || F.isHome(t.url)) return F.toast('No page URL to copy', { icon: 'link' });
        const useClean = F.settings?.privacy?.cleanCopy !== false;
        const { url: out, cleaned } = useClean ? F.cleanUrl(t.url) : { url: t.url, cleaned: false };
        navigator.clipboard.writeText(out);
        F.toast(cleaned ? 'Clean link copied (trackers stripped)' : 'URL copied to clipboard', { icon: 'link' });
        return;
      }
      case 'bookmark': {
        if (!t || !/^https?:/.test(t.url)) return F.toast('Open a webpage to bookmark it', { icon: 'bookmark' });
        const idx = F.data.bookmarks.findIndex((b) => b.url === t.url);
        if (idx >= 0) { F.data.bookmarks.splice(idx, 1); F.toast('Bookmark removed', { icon: 'bookmark' }); }
        else { F.data.bookmarks.unshift({ url: t.url, title: t.title, favicon: t.favicon, added: Date.now() }); F.toast('Bookmarked!', { icon: 'star' }); }
        F.save('bookmarks');
        F.emit('render');
        F.panels.refresh();
        return;
      }
      case 'zoom': {
        if (!wv || !t) return;
        const cur = wv.getZoomLevel ? wv.getZoomLevel() : (t.zoom || 0);
        const next = arg === 0 ? 0 : F.clamp(cur + arg * 0.5, -3, 4);
        t.zoom = next;
        wv.setZoomLevel(next);
        const host = F.hostname(t.url);
        if (host && /^https?:/.test(t.url)) {
          if (next === 0) delete F.data.zooms[host];
          else F.data.zooms[host] = next;
          F.save('zooms');
        }
        F.emit('render');
        F.toast(`Zoom ${Math.round(Math.pow(1.2, next) * 100)}%`, { icon: 'search' });
        return;
      }
      case 'next-tab':
      case 'prev-tab': {
        const order = F.visibleOrder();
        if (order.length < 2) return;
        const i = order.findIndex((x) => x.id === t?.id);
        const dir = name === 'next-tab' ? 1 : -1;
        F.activate(order[(i + dir + order.length) % order.length].id);
        return;
      }
      case 'tab-index': {
        const order = F.visibleOrder();
        if (!order.length) return;
        const pick = arg === 8 ? order[order.length - 1] : order[arg];
        if (pick) F.activate(pick.id);
        return;
      }
      case 'next-ws': return F.cycleWorkspace(1);
      case 'prev-ws': return F.cycleWorkspace(-1);
      case 'pin': return F.togglePin(t);
      case 'duplicate': return F.duplicate(t);
      case 'mute': return t && F.toggleMute(t);
      case 'audio-play': return F.audio?.play?.(arg);
      case 'audio-stop': return F.audio?.stop?.();
      case 'audio-toggle': return F.audio?.toggle?.(arg);
      case 'audio-volume': return F.audio?.setVolume?.(Number(arg), true);
      case 'audio-test-sfx': return F.audio?.testCustomSound?.(arg || 'click');
      default:
    }
  };

  // IPC listeners from main process
  addEventListener('keydown', (e) => {
    const kb = F.settings?.keybindings;
    if (!kb || !Object.keys(kb).length) return;
    if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    const combo = F.formatKeyEvent?.(e);
    if (!combo) return;
    const match = Object.entries(kb).find(([, v]) => v === combo);
    if (match) { e.preventDefault(); F.runCommand(match[0]); }
  });
  N.onCmd(({ name, arg }) => F.runCommand(name, arg));
  N.onSettings((s) => applySettings(s));
  N.onFullscreen((fs) => { document.body.classList.toggle('fullscreen', fs); F.layout(); });
  N.onDownload((item) => { F.panels.onDownload(item); F.updateDownloadPill?.(item); });
  N.onBookmarks?.((list) => { F.data.bookmarks = list || []; F.emit('render'); F.panels.refresh(); });
  N.onExtensions?.((list) => { F.data.extensions = list || []; F.emit('render'); F.panels.refresh(); });
  N.onProfiles?.((list) => { F.data.profiles = list || []; F.emit('render'); });
  N.onBrain?.((st) => {
    F.data.brain = st || { models: [], items: [], autoInjectLocal: true };
    if (F.panels.active === 'flux') F.fluxAgent?.refreshMemory?.();
  });
  N.onAuthAutoConnected?.((info) => {
    if (info?.projectId) F.toast(`Auto-connected Firebase (${info.projectId})`, { icon: 'flame' });
  });

  let notifiedUpdateVer = '';
  N.onUpdater?.((st) => {
    if (st?.status === 'available' && st.latestVersion && st.latestVersion !== notifiedUpdateVer) {
      notifiedUpdateVer = st.latestVersion;
      F.toast(`Fray v${st.latestVersion} is available`, {
        icon: 'download',
        action: 'Update',
        ms: 7000,
        onAction: () => F.createTab('flux://settings/#about'),
      });
    } else if (st?.status === 'downloaded' && st.downloadedPath) {
      F.toast(`Fray v${st.latestVersion} ready to install`, {
        icon: 'download',
        action: 'Install',
        ms: 8000,
        onAction: () => N.updaterInstall?.(),
      });
    }
  });

  N.onTabOpen(({ url, background, fromWcId }) => {
    // Keep ALL links & Sign-In redirects from Wali Browser strictly inside Wali Browser!
    if (fromWcId && F.wali?.isWaliWc?.(fromWcId)) {
      F.wali.openInWaliBrowser(url);
      return;
    }
    const parent = F.tabById(F.wcToTab.get(fromWcId));
    F.createTab(url, { background, afterId: parent?.id, ws: parent?.ws || F.activeWs });
  });

  N.onBlocked(({ wcId }) => {
    const tab = F.tabById(F.wcToTab.get(wcId));
    if (tab) { tab.blocked = (tab.blocked || 0) + 1; F.emit('nav'); }
  });

  N.onCtx(({ wcId, action, url, text, prompt, withSelection, color }) => {
    const tab = F.tabById(F.wcToTab.get(wcId)) || F.activeTab();
    if (action === 'open-tab') F.createTab(url, { afterId: tab?.id });
    else if (action === 'open-bg') F.createTab(url, { background: true, afterId: tab?.id });
    else if (action === 'glance') F.glance.open(url);
    else if (action === 'float') F.floatWin?.open(url || tab?.url, tab?.title);
    else if (action === 'open-split') F.splitWithNew(url);
    else if (action === 'search') F.createTab(F.searchUrl(text), { afterId: tab?.id });
    else if (action === 'ai') F.panels.askAi(prompt, { withSelection });
    else if (action === 'summarize') F.panels.askAi('Summarize this page clearly in bullet points.', { withPage: true });
    else if (action === 'translate') F.translatePage(tab);
    else if (action === 'note') F.panels.addNoteText(text, tab?.url);
    else if (action === 'flux-agent') F.fluxAgent?.run(`Help me with this selected text from ${url || tab?.url || 'my page'}:\n\n"${text}"`, { forceReadUserTab: true });
    else if (action === 'brain-save') F.panels.saveToBrain({ content: text, category: 'research', sourceModel: 'web', sourceUrl: url || tab?.url || '' });
    else if (action === 'brain-save-page') F.panels.saveCurrentPageToBrain();
    else if (action === 'flux-agent-page') F.fluxAgent?.handOffPage();
    else if (action === 'highlight') F.highlightSelection?.(text, color || 'amber', tab);
    else if (action === 'reader') F.toggleReader(tab);
    else if (action === 'read-aloud') F.toggleReadAloud?.(tab);
    else if (action === 'read-later') F.saveToReadingList?.(tab);
    else if (action === 'pip') F.pip(tab);
    else if (action === 'screenshot') F.runCommand('screenshot', null, tab);
    else if (action === 'boost') F.openBoost(tab);
    else if (action === 'save') F.runCommand('save', null, tab);
  });

  // Boot!
  (async () => {
    await F.load();
    applySettings(F.settings);
    F.restore();
    if (F.settings?.studio?.splash) F.playSplash();
    if (!F.settings?.onboardingDone && !F.isPrivate) {
      setTimeout(() => F.openOnboarding?.(), 160);
    }
  })();
})();
