/* Fray shell — Arc-style Command Palette, URL bar, AI ask, Tab & Split picker */
'use strict';
(() => {
  const $ = F.$;
  const wrap = $('#palette-wrap');
  const input = $('#pal-input');
  const modeEl = $('#pal-mode');
  const iconEl = $('.pal-icon');
  const listEl = $('#pal-results');

  let mode = 'new';     // new | location | commands | split
  let items = [];
  let sel = 0;
  let suggestions = [];
  let clipUrl = '';
  let reqId = 0;
  let siteSearch = null; // Chrome-style Tab-to-Search active site

  const SITE_SEARCHES = [
    { keys: ['youtube', 'youtube.com', 'yt'], name: 'YouTube', url: 'https://www.youtube.com/results?search_query=%s' },
    { keys: ['github', 'github.com', 'gh'], name: 'GitHub', url: 'https://github.com/search?q=%s' },
    { keys: ['wikipedia', 'wikipedia.org', 'wiki'], name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=%s' },
    { keys: ['reddit', 'reddit.com'], name: 'Reddit', url: 'https://www.reddit.com/search/?q=%s' },
    { keys: ['amazon', 'amazon.com'], name: 'Amazon', url: 'https://www.amazon.com/s?k=%s' },
    { keys: ['google', 'google.com'], name: 'Google', url: 'https://www.google.com/search?q=%s' },
    { keys: ['npm', 'npmjs.com'], name: 'npm', url: 'https://www.npmjs.com/search?q=%s' },
    { keys: ['mdn', 'developer.mozilla.org'], name: 'MDN Docs', url: 'https://developer.mozilla.org/en-US/search?q=%s' },
    { keys: ['stackoverflow', 'stackoverflow.com'], name: 'Stack Overflow', url: 'https://stackoverflow.com/search?q=%s' },
  ];
  const matchSiteSearch = (q) => {
    const lq = String(q || '').trim().toLowerCase();
    if (lq.length < 2 || /\s/.test(lq)) return null;
    return SITE_SEARCHES.find((s) => s.keys.some((k) => k === lq || (lq.length >= 3 && k.startsWith(lq)))) || null;
  };

  const COMMANDS = () => [
    { title: 'New Tab', hint: `${F.mod}T`, icon: 'plus', run: () => F.createTab('flux://home') },
    { title: 'New Private Window', hint: `${F.mod}⇧N`, icon: 'eyeoff', run: () => F.native.newWindow({ isPrivate: true }) },
    { title: 'Toggle Compact Mode (Hide Sidebar)', hint: `${F.mod}S`, icon: 'sidebar', run: () => F.runCommand('toggle-compact') },
    { title: 'Open Appearance & Studio Settings', hint: `⌥${F.mod}S`, icon: 'wand', run: () => F.runCommand('settings', 'look') },
    { title: 'AI Theme Designer — Describe Any Theme…', hint: 'AI Theme', icon: 'sparkles', run: () => F.openAiThemeModal?.() },
    { title: 'Open FX, Wallpapers & Shaders Settings', hint: 'Settings', icon: 'wand', run: () => F.runCommand('settings', 'fx') },
    { title: 'Open Sound & Resource Limiter Settings', hint: 'Settings', icon: 'cpu', run: () => F.runCommand('settings', 'system') },
    { title: 'Panic Button (Mute & Hide Tabs Instantly)', hint: `${F.mod}⇧X / F12`, icon: 'shield', run: () => F.togglePanic?.() },
    { title: 'Toggle Force Dark Mode on All Websites', hint: F.settings?.studio?.forceDark ? 'On' : 'Off', icon: 'moon', run: () => F.patchSettings({ studio: { forceDark: !F.settings?.studio?.forceDark } }) },
    { title: 'Exclude Current Site from Force Dark Mode', hint: 'Force Dark', icon: 'moon', run: () => F.toggleForceDarkSite?.() },
    { title: 'Export Current Setup as Shareable .fraymod', hint: 'Mods', icon: 'download', run: () => F.exportCurrentMod?.() },
    { title: 'Import Fray Mod Bundle (.fraymod)', hint: 'Mods', icon: 'wand', run: () => F.importModFile?.() },
    { title: 'Preview Startup Splash Animation', hint: 'Studio', icon: 'sparkles', run: () => F.playSplash?.(true) },
    { title: 'Open Wali Full-Screen AI Agent', hint: `⌥${F.mod}B`, icon: 'wali', run: () => F.wali?.toggle() },
    { title: 'Wali: Set Qwen / AI API Key', hint: 'Wali', icon: 'key', run: () => { F.wali?.open(); setTimeout(() => F.wali?.openKeyModal?.(), 50); } },
    { title: 'Open Web AI Sidebar (ChatGPT, Claude, Gemini, Grok)', hint: `${F.mod}E`, icon: 'sparkles', run: () => F.panels.toggle('ai') },
    { title: 'Manage Chrome Extensions', hint: 'Extensions', icon: 'puzzle', run: () => F.panels.open('extensions') },
    { title: 'Open Chrome Web Store', hint: 'Extensions', icon: 'globe', run: () => F.createTab('https://chromewebstore.google.com') },
    { title: 'Open Password Vault', hint: 'Vault', icon: 'key', run: () => F.panels.open('passwords') },
    { title: 'Generate Strong Password', hint: 'Vault', icon: 'lock', run: async () => { const pw = await F.native.vaultGenerate(); navigator.clipboard.writeText(pw); F.toast('Strong 20-char password copied', { icon: 'key' }); } },
    { title: 'Open Music & Ambient Soundscapes', hint: 'Audio', icon: 'music', run: () => F.panels.toggle('music') },
    { title: 'Summarize Current Page with AI', hint: 'AI', icon: 'sparkles', run: () => F.panels.askAi('Summarize this page clearly in bullet points.', { withPage: true }) },
    { title: 'AI Smart Group Tabs into Workspaces', hint: 'AI', icon: 'wand', run: () => F.aiGroupTabs() },
    { title: 'Auto-Group Tabs by Domain', hint: 'Tabs', icon: 'folder', run: () => F.autoGroupByDomain() },
    { title: 'Bookmark All Open Tabs in Workspace', hint: 'Bookmarks', icon: 'bookmark', run: () => F.bookmarkWorkspaceTabs?.() },
    { title: 'Open Current Page in System Browser', hint: 'External', icon: 'external', run: () => {
      const u = F.activeTab()?.url;
      if (!u || !/^https?:/.test(u)) return F.toast('Open a webpage first', { icon: 'globe' });
      F.native.openExternal(u);
      F.toast('Opened in system browser', { icon: 'external' });
    } },
    { title: 'Share Current Page via QR Code', hint: 'Share', icon: 'globe', run: () => F.showQrCode() },
    { title: 'Start 25-Minute Focus Timer', hint: 'Focus', icon: 'clock', run: () => { F.focusTimer?.start(25); F.panels.open('music'); } },
    { title: 'Split View with Another Tab', hint: `${F.mod}\\`, icon: 'split', run: () => F.palette.open('split') },
    { title: 'Toggle Bookmarks Bar', hint: `${F.mod}B`, icon: 'bookmark', run: () => F.runCommand('toggle-bmbar') },
    { title: 'Translate Current Page to English', hint: 'Translate', icon: 'globe', run: () => F.translatePage() },
    { title: 'Toggle Reader Mode', hint: `⌥${F.mod}R`, icon: 'reader', run: () => F.runCommand('reader') },
    { title: 'Picture in Picture', hint: `${F.mod}⇧P`, icon: 'pip', run: () => F.runCommand('pip') },
    { title: 'Screenshot Page', hint: `${F.mod}⇧S`, icon: 'camera', run: () => F.runCommand('screenshot') },
    { title: 'Annotate Screenshot (Arrow, Box, Blur & Copy)', hint: 'Capture', icon: 'edit', run: () => F.openScreenshotEditor?.() },
    { title: 'New Work Container Tab (Isolated Cookies)', hint: 'Container', icon: 'briefcase', run: () => F.createTab('flux://home', { container: 'work' }) },
    { title: 'New Shopping Container Tab (Isolated Cookies)', hint: 'Container', icon: 'shield', run: () => F.createTab('flux://home', { container: 'shopping' }) },
    { title: 'New Sandbox Container Tab (Isolated Cookies)', hint: 'Container', icon: 'flask', run: () => F.createTab('flux://home', { container: 'sandbox' }) },
    { title: 'Cloud Sync: Push Profile to Fray Cloud', hint: 'Sync', icon: 'cloud', run: () => F.cloudSyncPush?.() },
    { title: 'Cloud Sync: Pull Profile from Fray Cloud', hint: 'Sync', icon: 'cloud', run: () => F.cloudSyncPull?.() },
    { title: 'Custom Keyboard Shortcuts…', hint: 'Shortcuts', icon: 'command', run: () => F.openKeybindingsModal?.() },
    ...(F.settings?.splitPresets || []).map((p) => ({
      title: `Open Split Layout: ${p.name}`, hint: 'Split', icon: 'split', run: () => F.openSplitPreset?.(p),
    })),
    { title: 'Boost This Site (Custom CSS / Dark Mode)', hint: 'Boost', icon: 'zap', run: () => F.openBoost(F.activeTab()) },
    { title: 'Open Notes', hint: `${F.mod}⇧E`, icon: 'note', run: () => F.panels.open('notes') },
    { title: 'Open Bookmarks', hint: `${F.mod}⇧B`, icon: 'bookmark', run: () => F.panels.open('bookmarks') },
    { title: 'Save Page to Reading List', hint: 'Read Later', icon: 'book', run: () => F.saveToReadingList() },
    { title: 'Open Reading List', hint: 'Read Later', icon: 'book', run: () => F.panels.open('reading') },
    { title: 'Open Control Center', hint: 'Quick Controls', icon: 'sliders', run: () => F.toggleControlCenter() },
    { title: 'Site Information & Permissions', hint: 'Security', icon: 'lock', run: () => F.toggleSitePop() },
    { title: 'Mute / Unmute All Audio Tabs', hint: 'Audio', icon: 'mute', run: () => F.runCommand('mute-all') },
    { title: 'Copy All Open Tab URLs', hint: 'Tabs', icon: 'copy', run: () => {
      const urls = F.wsTabs().filter((t) => /^https?:/.test(t.url)).map((t) => t.url).join('\n');
      if (!urls) return F.toast('No web tabs open', { icon: 'globe' });
      navigator.clipboard.writeText(urls);
      F.toast('Copied all tab URLs', { icon: 'copy' });
    } },
    { title: 'Open History', hint: `${F.mod}Y`, icon: 'clock', run: () => F.panels.open('history') },
    { title: 'Open Downloads', hint: `${F.mod}⇧J`, icon: 'download', run: () => F.panels.open('downloads') },
    { title: 'Toggle Fray Shield (Ad & Tracker Blocker)', hint: F.settings.privacy.adblock ? 'On' : 'Off', icon: 'shield', run: () => F.toggleShield() },
    { title: 'Sleep All Inactive Tabs', hint: 'Memory', icon: 'moon', run: () => F.sleepInactive() },
    { title: 'Close Duplicate Tabs', hint: 'Clean', icon: 'copy', run: () => F.closeDuplicates() },
    { title: 'Clear Unpinned Tabs', hint: 'Clean', icon: 'broom', run: () => F.clearTabs() },
    { title: 'Reopen Closed Tab', hint: `${F.mod}⇧T`, icon: 'refresh', run: () => F.reopenClosed() },
    { title: 'New Workspace', hint: 'Workspace', icon: 'layers', run: () => F.editWorkspace() },
    { title: 'Toggle Dark / Light Theme', hint: 'Theme', icon: F.settings.theme === 'light' ? 'moon' : 'sun', run: () => F.patchSettings({ theme: F.settings.theme === 'light' ? 'dark' : 'light' }) },
    { title: 'Toggle Glass Effects', hint: 'Look', icon: 'sparkles', run: () => F.patchSettings({ glass: !F.settings.glass }) },
    { title: 'Toggle Sidebar Side (Left / Right)', hint: 'Layout', icon: 'sidebar', run: () => F.patchSettings({ sidebarRight: !F.settings.sidebarRight }) },
    { title: 'Switch Tab Layout (Vertical / Horizontal)', hint: 'Layout', icon: 'rows', run: () => F.runCommand('toggle-tab-layout') },
    { title: 'Morph Browser into Google Chrome', hint: 'Browser Look', icon: 'wand', run: () => F.applyBrowserMorph?.('chrome') },
    { title: 'Morph Browser into Opera (GX Rail)', hint: 'Browser Look', icon: 'wand', run: () => F.applyBrowserMorph?.('opera') },
    { title: 'Morph Browser into Microsoft Edge', hint: 'Browser Look', icon: 'wand', run: () => F.applyBrowserMorph?.('edge') },
    { title: 'Morph Browser into Apple Safari', hint: 'Browser Look', icon: 'wand', run: () => F.applyBrowserMorph?.('safari') },
    { title: 'Morph Browser back to Fray (Default)', hint: 'Browser Look', icon: 'sidebar', run: () => F.applyBrowserMorph?.('fray') },
    { title: 'Replay Welcome Introduction', hint: 'Tour', icon: 'home', run: () => F.openOnboarding?.() },
    { title: 'Reset Settings to Default', hint: 'Reset', icon: 'refresh', run: async () => {
      const fresh = await F.native.resetSettings?.();
      if (fresh) {
        F.settings = fresh;
        F.applySettings?.();
        F.toast('All settings reset to default', { icon: 'check' });
      }
    } },
    { title: 'Copy Current URL', hint: `${F.mod}⇧C`, icon: 'link', run: () => F.runCommand('copy-url') },
    { title: 'Search Open Tabs', hint: `${F.mod}⇧A`, icon: 'layers', run: () => F.palette.open('tabs') },
    { title: 'New Tab Group…', hint: `⌥${F.mod}G`, icon: 'folder', run: () => F.editGroup?.() },
    { title: 'Zen Focus Mode (Theater View)', hint: `${F.mod}⇧F`, icon: 'focus', run: () => F.toggleFocusMode?.() },
    { title: 'Spatial Tab Switcher (Recent Tabs)', hint: 'Ctrl+Tab', icon: 'layers', run: () => F.openMruSwitcher?.(1) },
    { title: 'Pin Tab as Floating Mini-Browser', hint: 'Float', icon: 'float', run: () => F.floatWin?.open(F.activeTab()?.url, F.activeTab()?.title) },
    { title: 'Listen to Page (Read Aloud TTS)', hint: 'Audio', icon: 'volume', run: () => F.toggleReadAloud?.() },
    { title: 'Cycle Video / Audio Playback Speed', hint: 'Media', icon: 'gauge', run: () => F.cyclePlaybackSpeed?.() },
    { title: 'Color Eyedropper (Pick Any Screen Color)', hint: 'Design', icon: 'droplet', run: () => F.pickColor?.() },
    { title: 'Designer X-Ray (Inspect Page Fonts & CSS)', hint: 'Design', icon: 'eye', run: () => F.toggleInspector?.() },
    { title: 'Web Highlights Library', hint: 'Notes', icon: 'highlight', run: () => F.openHighlightsModal?.() },
    { title: 'Save Workspace Session Snapshot…', hint: 'Sessions', icon: 'archive', run: () => F.saveSessionSnapshot?.() },
    { title: 'Saved Session Snapshots…', hint: 'Sessions', icon: 'archive', run: () => F.openSessionsModal?.() },
    { title: 'Tab Performance & Memory Monitor', hint: 'Memory', icon: 'cpu', run: () => F.showMemoryModal?.() },
    { title: 'Optimize Memory (Sleep Idle & Close Duplicates)', hint: 'Memory', icon: 'cpu', run: () => F.optimizeMemory?.() },
    { title: 'Toggle Quick Dark Mode on Current Page', hint: 'Filter', icon: 'moon', run: () => F.togglePageFilter?.('dark') },
    { title: 'Toggle Grayscale Focus on Current Page', hint: 'Filter', icon: 'eye', run: () => F.togglePageFilter?.('gray') },
    { title: 'Toggle Calm Motion (Freeze Page Animations)', hint: 'Filter', icon: 'wand', run: () => F.togglePageFilter?.('calm') },
    { title: 'Switch Browser Profile…', hint: 'Profiles', icon: 'layers', run: () => F.toggleProfilePop?.() },
    { title: 'New Browser Profile…', hint: 'Profiles', icon: 'plus', run: () => F.openNewProfileModal?.() },
    { title: 'Open Guest Window', hint: 'Profiles', icon: 'eyeoff', run: () => F.native.profilesOpen?.({ isGuest: true }) },
    { title: 'Live Media Controls Hub', hint: 'Media', icon: 'music', run: () => F.toggleMediaHub?.() },
    { title: 'Export Encrypted Sync Backup (.fraysync)…', hint: 'Sync', icon: 'lock', run: () => F.exportEncryptedSync?.() },
    { title: 'Restore Encrypted Sync Backup (.fraysync)…', hint: 'Sync', icon: 'lock', run: () => F.importEncryptedSync?.() },
    { title: 'Import Passwords from CSV (Chrome / Safari / Bitwarden)…', hint: 'Vault', icon: 'key', run: async () => { const r = await F.native.vaultImportCsv?.(); F.toast(r?.count ? `Imported ${r.count} logins` : 'No logins imported', { icon: 'key' }); F.panels.refresh(); } },
    { title: 'Import Bookmarks (Chrome / Safari / Brave / Firefox)', hint: 'Import', icon: 'bookmark', run: async () => { const r = await F.native.importBookmarks(); F.toast(r?.count ? `Imported ${r.count} bookmarks` : 'No new bookmarks imported', { icon: 'bookmark' }); } },
    { title: 'Keyboard Shortcuts Cheat Sheet', hint: `${F.mod}/`, icon: 'command', run: () => F.showShortcuts() },
    { title: 'Open Settings', hint: `${F.mod},`, icon: 'sliders', run: () => F.createTab('flux://settings') },
    { title: 'Open Homescreen', hint: `${F.mod}⇧H`, icon: 'home', run: () => F.createTab('flux://home') },
    { title: 'Toggle Page DevTools', hint: `⌥${F.mod}I`, icon: 'code', run: () => F.runCommand('devtools') },
  ];

  F.palette = {
    get isOpen() { return !wrap.hidden; },
    open(m = 'new') {
      mode = m;
      suggestions = [];
      siteSearch = null;
      wrap.hidden = false;
      const cur = F.activeTab();
      if (m === 'location') {
        input.value = F.displayUrl(cur?.url || '');
        input.placeholder = 'Search or enter address…';
      } else if (m === 'commands') {
        input.value = '>';
        input.placeholder = 'Type a command…';
      } else if (m === 'tabs') {
        input.value = '@';
        input.placeholder = 'Search open tabs…';
      } else if (m === 'split') {
        input.value = '';
        input.placeholder = 'Pick a tab or enter a URL to open in Split View…';
      } else {
        input.value = '';
        input.placeholder = 'Search web, enter URL, or type > commands, ? AI, @ tabs…';
      }
      sel = 0;
      clipUrl = '';
      rebuild();
      input.focus();
      if (m === 'location') input.select();
      if (m === 'new' || m === 'location') {
        navigator.clipboard.readText().then((txt) => {
          const t = (txt || '').trim();
          if (t && /^https?:\/\//i.test(t) && t !== cur?.url && F.palette.isOpen) {
            clipUrl = t;
            rebuild(false);
          }
        }).catch(() => {});
      }
    },
    close() {
      wrap.hidden = true;
      const wv = F.activeWv();
      if (wv) setTimeout(() => { try { wv.focus(); } catch { /* */ } }, 10);
    },
  };

  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) F.palette.close(); });

  const fetchSuggest = F.debounce(async (q) => {
    const id = ++reqId;
    if (!q || q.length < 2 || /^[>?@]/.test(q) || F.looksLikeUrl(q) || mode === 'split') {
      suggestions = [];
      return;
    }
    const list = await F.native.suggest(q);
    if (id === reqId && F.palette.isOpen) { suggestions = list || []; rebuild(false); }
  }, 140);

  input.addEventListener('input', () => { sel = 0; rebuild(); fetchSuggest(input.value.trim()); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !siteSearch && (mode === 'new' || mode === 'location')) {
      const hit = matchSiteSearch(input.value);
      if (hit) {
        e.preventDefault();
        siteSearch = hit;
        input.value = '';
        input.placeholder = `Search ${hit.name}…`;
        sel = 0;
        rebuild();
        return;
      }
    }
    if (e.key === 'Backspace' && siteSearch && !input.value) {
      e.preventDefault();
      siteSearch = null;
      input.placeholder = 'Search or enter address…';
      rebuild();
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); F.palette.close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); renderList(); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + Math.max(1, items.length)) % Math.max(1, items.length); renderList(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      const it = items[sel];
      F.palette.close();
      if (it?.run) it.run(e);
    }
  });

  function rebuild(resetSel = true) {
    const raw = input.value;
    const q = raw.trim();
    items = [];

    if (siteSearch) {
      modeEl.textContent = `SEARCH ${siteSearch.name.toUpperCase()}`;
      iconEl.innerHTML = F.icon('search');
      const openFn = (url) => (mode === 'location' ? F.navigate(url) : F.createTab(url));
      if (q) {
        items.push({ sec: `Search ${siteSearch.name}`, icon: 'search', title: `Search ${siteSearch.name} for “${q}”`, hint: 'Enter', run: () => openFn(siteSearch.url.replace('%s', encodeURIComponent(q))) });
      } else {
        items.push({ sec: `Search ${siteSearch.name}`, icon: 'search', title: `Type to search ${siteSearch.name}…`, sub: 'Press Backspace to cancel', hint: 'Tab Search', run: () => {} });
      }
    } else if (mode === 'split') {
      modeEl.textContent = 'SPLIT VIEW';
      iconEl.innerHTML = F.icon('split');
      const cur = F.activeTab();
      if (!q && clipUrl) {
        items.push({ sec: 'Clipboard', icon: 'link', title: F.hostname(clipUrl) || clipUrl, sub: clipUrl, hint: 'Paste & Go', run: () => openFn(clipUrl) });
      }
      if (q) {
        items.push({ sec: 'Open in Split View', icon: F.looksLikeUrl(q) ? 'globe' : 'search', title: F.looksLikeUrl(q) ? `Split with ${q}` : `Search “${q}” in Split View`, hint: 'Enter', run: () => F.splitWithNew(F.toUrl(q)) });
      }
      const tabs = F.tabs.filter((t) => !t.essential && t.id !== cur?.id && (!q || (t.title + ' ' + t.url).toLowerCase().includes(q.toLowerCase())));
      tabs.forEach((t) => items.push({
        sec: 'Open Tabs', fav: { url: t.url, favicon: t.favicon }, title: t.title, sub: F.hostname(t.url), hint: 'Split',
        run: () => { if (cur) F.splitTabs([...(cur.split ? F.splits[cur.split].tabs : [cur.id]), t.id]); else F.activate(t.id); },
      }));
      items.push({ sec: 'Quick', icon: 'home', title: 'Split with Homescreen', hint: 'New', run: () => F.splitWithNew('flux://home') });
    } else if (raw.startsWith('>')) {
      modeEl.textContent = 'COMMANDS';
      iconEl.innerHTML = F.icon('terminal');
      const cq = raw.slice(1).trim().toLowerCase();
      COMMANDS()
        .filter((c) => !cq || c.title.toLowerCase().includes(cq) || (c.hint || '').toLowerCase().includes(cq))
        .forEach((c) => items.push({ sec: 'Commands', icon: c.icon, title: c.title, hint: c.hint, run: c.run }));
    } else if (raw.startsWith('?')) {
      modeEl.textContent = 'FRAY AI';
      iconEl.innerHTML = F.icon('sparkles');
      const aq = raw.slice(1).trim();
      if (aq) {
        items.push({ sec: 'Ask Fray AI', icon: 'sparkles', title: aq, hint: 'Send to AI', run: () => F.panels.askAi(aq) });
        items.push({ sec: 'Ask Fray AI', icon: 'globe', title: `${aq} (about current page)`, hint: 'With page', run: () => F.panels.askAi(aq, { withPage: true }) });
      } else {
        items.push({ sec: 'Ask Fray AI', icon: 'sparkles', title: 'Summarize current page', hint: 'AI', run: () => F.panels.askAi('Summarize this page clearly in bullet points.', { withPage: true }) });
        items.push({ sec: 'Ask Fray AI', icon: 'wand', title: 'Organize & group my open tabs', hint: 'AI', run: () => F.aiGroupTabs() });
      }
    } else if (raw.startsWith('@')) {
      modeEl.textContent = 'TABS';
      iconEl.innerHTML = F.icon('layers');
      const tq = raw.slice(1).trim().toLowerCase();
      F.tabs
        .filter((t) => !tq || (t.title + ' ' + t.url).toLowerCase().includes(tq))
        .forEach((t) => {
          const ws = F.workspaces.find((w) => w.id === t.ws);
          items.push({ sec: 'Switch to Tab', fav: { url: t.url, favicon: t.favicon }, title: t.title, sub: F.hostname(t.url), hint: ws ? ws.name : 'Essential', run: () => F.activate(t.id) });
        });
    } else {
      modeEl.textContent = mode === 'location' ? 'GO TO' : '';
      const isUrl = F.looksLikeUrl(q);
      iconEl.innerHTML = F.icon(isUrl ? 'globe' : 'search');
      const openFn = (url) => (mode === 'location' ? F.navigate(url) : F.createTab(url));

      if (!q && clipUrl) {
        items.push({ sec: 'Clipboard', icon: 'link', title: F.hostname(clipUrl) || clipUrl, sub: clipUrl, hint: 'Paste & Go', run: () => openFn(clipUrl) });
      }
      if (q) {
        // Instant Brain memory capture ("remember <anything>")
        const rem = q.match(/^remember\s+(.+)$/i);
        if (rem && rem[1].trim().length >= 2) {
          const memText = rem[1].trim();
          items.push({ sec: 'Fray Brain', icon: 'brain', title: `Remember: “${memText}”`, sub: 'Shared with Fray and every connected AI', hint: 'Save Memory', run: () => F.panels.saveToBrain?.({ content: memText, category: 'fact', sourceModel: 'manual' }) });
        }
        // Instant Fray Autonomous AI mission ("flux <anything>")
        const fxm = q.match(/^flux\s+(.+)$/i);
        if (fxm && fxm[1].trim().length >= 2) {
          const mission = fxm[1].trim();
          items.push({
            sec: 'Fray Autonomous AI',
            icon: 'flux',
            title: `Fray: “${mission}”`,
            sub: 'Run autonomously in Fray\'s local open-source AI browser',
            hint: 'Run Mission',
            run: () => F.fluxAgent?.run(mission),
          });
        }
        // Instant Chrome-style Omnibox Calculator
        if (/^[\d\s+\-*/().%^]+$/.test(q) && /[+\-*/%^]/.test(q)) {
          try {
            const val = Function(`"use strict"; return (${q.replace(/\^/g, '**')});`)();
            if (typeof val === 'number' && Number.isFinite(val)) {
              const res = String(Math.round(val * 1e10) / 1e10);
              items.push({ sec: 'Calculator', icon: 'cpu', title: `= ${res}`, sub: q, hint: 'Copy result', run: () => { navigator.clipboard.writeText(res); F.toast(`Copied ${res}`, { icon: 'copy' }); } });
            }
          } catch { /* */ }
        }
        // Instant Unit Converter (e.g. "100 km to mi", "72 f to c", "180 lb to kg")
        const um = q.match(/^(-?\d+(?:\.\d+)?)\s*(km|mi|m|ft|cm|in|kg|lb|g|oz|l|ml|gal|c|f|gb|mb|kb|tb)\s+(?:to|in)\s+(km|mi|m|ft|cm|in|kg|lb|g|oz|l|ml|gal|c|f|gb|mb|kb|tb)$/i);
        if (um) {
          const n = parseFloat(um[1]); const from = um[2].toLowerCase(); const to = um[3].toLowerCase();
          const conv = (() => {
            if (from === 'c' && to === 'f') return (n * 9) / 5 + 32;
            if (from === 'f' && to === 'c') return ((n - 32) * 5) / 9;
            const groups = [
              { km: 1000, m: 1, cm: 0.01, mi: 1609.344, ft: 0.3048, in: 0.0254 },
              { kg: 1000, g: 1, lb: 453.59237, oz: 28.349523 },
              { l: 1000, ml: 1, gal: 3785.4118 },
              { kb: 1, mb: 1024, gb: 1048576, tb: 1073741824 },
            ];
            for (const g of groups) { if (from in g && to in g) return (n * g[from]) / g[to]; }
            return null;
          })();
          if (conv !== null && Number.isFinite(conv)) {
            const out = `${Math.round(conv * 10000) / 10000} ${to.toUpperCase()}`;
            items.push({ sec: 'Unit Converter', icon: 'sliders', title: `= ${out}`, sub: `${n} ${from.toUpperCase()} → ${to.toUpperCase()}`, hint: 'Copy', run: () => { navigator.clipboard.writeText(out); F.toast(`Copied ${out}`, { icon: 'copy' }); } });
          }
        }
        // Instant Hex Color Inspector (e.g. "#0a84ff")
        const cm = q.match(/^#([0-9a-f]{6})$/i);
        if (cm) {
          const hex = `#${cm[1].toLowerCase()}`;
          const r = parseInt(cm[1].slice(0, 2), 16);
          const g = parseInt(cm[1].slice(2, 4), 16);
          const b = parseInt(cm[1].slice(4, 6), 16);
          const rgb = `rgb(${r}, ${g}, ${b})`;
          items.push({ sec: 'Color', icon: 'wand', title: `${hex} · ${rgb}`, sub: 'Copy RGB color', hint: 'Copy', run: () => { navigator.clipboard.writeText(rgb); F.toast(`Copied ${rgb}`, { icon: 'copy' }); } });
        }
        // Instant World Clock (e.g. "time tokyo", "time london", "time nyc")
        const tm = q.match(/^time\s+([a-z\s]+)$/i);
        if (tm) {
          const ZONES = {
            tokyo: ['Tokyo', 'Asia/Tokyo'], london: ['London', 'Europe/London'], nyc: ['New York', 'America/New_York'],
            'new york': ['New York', 'America/New_York'], la: ['Los Angeles', 'America/Los_Angeles'],
            sf: ['San Francisco', 'America/Los_Angeles'], seattle: ['Seattle', 'America/Los_Angeles'],
            chicago: ['Chicago', 'America/Chicago'], paris: ['Paris', 'Europe/Paris'], berlin: ['Berlin', 'Europe/Berlin'],
            dubai: ['Dubai', 'Asia/Dubai'], singapore: ['Singapore', 'Asia/Singapore'], sydney: ['Sydney', 'Australia/Sydney'],
            seoul: ['Seoul', 'Asia/Seoul'], india: ['India (IST)', 'Asia/Kolkata'], utc: ['UTC', 'UTC'],
          };
          const key = tm[1].trim().toLowerCase();
          const hit = Object.entries(ZONES).find(([k]) => k.startsWith(key));
          if (hit) {
            const [city, tz] = hit[1];
            const nowStr = new Date().toLocaleTimeString([], { timeZone: tz, hour: '2-digit', minute: '2-digit', weekday: 'short' });
            items.push({ sec: 'World Clock', icon: 'clock', title: `${city} · ${nowStr}`, sub: tz, hint: 'Copy', run: () => { navigator.clipboard.writeText(`${city}: ${nowStr}`); F.toast(`Copied ${city} time`, { icon: 'clock' }); } });
          }
        }
        // Instant UUID / Password / Base64 tools
        if (/^uuid$/i.test(q)) {
          const id = crypto.randomUUID ? crypto.randomUUID() : `${F.uid()}-${F.uid()}-${F.uid()}`;
          items.push({ sec: 'Developer Utility', icon: 'code', title: id, sub: 'Random UUID v4', hint: 'Copy', run: () => { navigator.clipboard.writeText(id); F.toast('UUID copied', { icon: 'copy' }); } });
        }
        if (/^pass(?:word)?$/i.test(q)) {
          items.push({ sec: 'Security Utility', icon: 'key', title: 'Generate Strong 20-Char Password', sub: 'Copies straight to clipboard', hint: 'Generate', run: async () => { const pw = await F.native.vaultGenerate(); navigator.clipboard.writeText(pw); F.toast('Strong password copied', { icon: 'key' }); } });
        }
        const b64m = q.match(/^(b64|unb64)\s+(.+)$/i);
        if (b64m) {
          try {
            const out = b64m[1].toLowerCase() === 'b64' ? btoa(unescape(encodeURIComponent(b64m[2]))) : decodeURIComponent(escape(atob(b64m[2].trim())));
            items.push({ sec: 'Base64', icon: 'code', title: out, sub: b64m[1].toLowerCase() === 'b64' ? 'Encoded Base64' : 'Decoded text', hint: 'Copy', run: () => { navigator.clipboard.writeText(out); F.toast('Copied result', { icon: 'copy' }); } });
          } catch { /* invalid base64 */ }
        }
        const siteHit = matchSiteSearch(q);
        if (siteHit) {
          items.push({ sec: 'Tab to Search', icon: 'search', title: `Search ${siteHit.name}`, sub: `Press Tab to search directly inside ${siteHit.name}`, hint: 'Tab', run: () => { siteSearch = siteHit; input.value = ''; input.placeholder = `Search ${siteHit.name}…`; rebuild(); } });
        }
        const bang = F.matchBang(q);
        if (bang) {
          items.push({ sec: 'Quick Bang', icon: 'zap', title: `Search ${bang.name} for “${bang.query}”`, sub: `!${bang.key}`, hint: 'Enter', run: () => openFn(bang.target) });
        } else if (isUrl) {
          items.push({ sec: 'Go to', icon: 'globe', title: q, sub: F.toUrl(q), hint: 'Open', run: () => openFn(F.toUrl(q)) });
        } else {
          const eng = F.ENGINES[F.settings.searchEngine]?.name || 'Search';
          items.push({ sec: 'Search', icon: 'search', title: q, sub: `Search with ${eng}`, hint: 'Enter', run: () => openFn(F.searchUrl(q)) });
          items.push({ sec: 'Search', icon: 'sparkles', title: `Ask Fray Assistant: “${q}”`, hint: 'AI', run: () => F.panels.askAi(q) });
        }

        // Open tabs match
        const lq = q.toLowerCase();
        F.tabs.filter((t) => (t.title + ' ' + t.url).toLowerCase().includes(lq)).slice(0, 4).forEach((t) => {
          items.push({ sec: 'Open Tabs', fav: { url: t.url, favicon: t.favicon }, title: t.title, sub: F.hostname(t.url), hint: 'Switch', run: () => F.activate(t.id) });
        });

        // Bookmarks match
        F.data.bookmarks.filter((b) => (b.title + ' ' + b.url).toLowerCase().includes(lq)).slice(0, 4).forEach((b) => {
          items.push({ sec: 'Bookmarks', fav: { url: b.url, favicon: b.favicon }, title: b.title || b.url, sub: F.hostname(b.url), hint: 'Bookmark', run: () => openFn(b.url) });
        });

        // History match
        const seen = new Set();
        [...F.data.history].reverse().filter((h) => {
          if (seen.has(h.url)) return false;
          if ((h.title + ' ' + h.url).toLowerCase().includes(lq)) { seen.add(h.url); return true; }
          return false;
        }).slice(0, 4).forEach((h) => {
          items.push({ sec: 'History', fav: { url: h.url, favicon: h.favicon }, title: h.title || h.url, sub: F.hostname(h.url), hint: F.timeAgo(h.time), run: () => openFn(h.url) });
        });

        // Search suggestions
        suggestions.filter((s) => s.toLowerCase() !== lq).slice(0, 4).forEach((s) => {
          items.push({ sec: 'Suggestions', icon: 'search', title: s, hint: 'Search', run: () => openFn(F.searchUrl(s)) });
        });

        // Commands match
        COMMANDS().filter((c) => c.title.toLowerCase().includes(lq)).slice(0, 3).forEach((c) => {
          items.push({ sec: 'Commands', icon: c.icon, title: c.title, hint: c.hint, run: c.run });
        });
      } else {
        // Empty input: quick actions + recent tabs + top commands
        if (mode === 'new') {
          items.push({ sec: 'Quick', icon: 'home', title: 'Open Homescreen', hint: 'fray://home', run: () => F.createTab('flux://home') });
        }
        items.push(
          { sec: 'Quick', icon: 'sparkles', title: 'Ask Fray AI…', hint: '?', run: () => F.panels.open('ai') },
          { sec: 'Quick', icon: 'split', title: 'Open Split View…', hint: `${F.mod}\\`, run: () => F.palette.open('split') },
          { sec: 'Quick', icon: 'sliders', title: 'Fray Settings', hint: `${F.mod},`, run: () => F.createTab('flux://settings') },
        );
        // Recent bookmarks / shortcuts
        const quick = F.data.bookmarks.length ? F.data.bookmarks.slice(0, 5) : (F.settings.home?.shortcuts || []).slice(0, 5);
        quick.forEach((b) => {
          items.push({ sec: F.data.bookmarks.length ? 'Bookmarks' : 'Shortcuts', fav: { url: b.url, favicon: b.favicon }, title: b.title, sub: F.hostname(b.url), hint: 'Open', run: () => openFn(b.url) });
        });
      }
    }

    if (resetSel) sel = 0;
    else sel = F.clamp(sel, 0, Math.max(0, items.length - 1));
    renderList();
  }

  function renderList() {
    listEl.innerHTML = '';
    if (!items.length) {
      listEl.append(F.h('div.pv-empty', { text: 'No matching results.' }));
      return;
    }
    let lastSec = '';
    items.forEach((it, i) => {
      if (it.sec && it.sec !== lastSec) {
        lastSec = it.sec;
        listEl.append(F.h('div.pal-sec', { text: it.sec }));
      }
      const piIcon = F.h('div.pi-icon');
      if (it.fav) piIcon.append(F.favEl(it.fav.url, it.fav.favicon));
      else piIcon.innerHTML = F.icon(it.icon || 'globe');
      const row = F.h('div.pal-item', {
        onmouseenter: () => { sel = i; listEl.querySelectorAll('.pal-item').forEach((n, idx) => n.classList.toggle('sel', idx === sel)); },
        onmousedown: (e) => { e.preventDefault(); F.palette.close(); it.run?.(); },
      },
        piIcon,
        F.h('div.pi-text', {}, F.h('b', { text: it.title }), it.sub ? F.h('span.pi-sub', { text: it.sub }) : ''),
        it.hint ? F.h('span.pi-hint', { text: it.hint }) : '',
      );
      row.classList.toggle('sel', i === sel);
      listEl.append(row);
    });
    const activeNode = listEl.querySelector('.pal-item.sel');
    if (activeNode) activeNode.scrollIntoView({ block: 'nearest' });
  }

  F.openAiThemeModal = () => F.modal((box, close) => {
    const inputEl = F.h('input', {
      type: 'text',
      placeholder: 'e.g. "cyberpunk purple neon matrix with CRT scanlines and analog clock"',
    });
    const run = async (val) => {
      const q = String(val ?? inputEl.value ?? '').trim();
      if (!q) { inputEl.focus(); return; }
      close(null);
      const res = await F.native.aiGenerateTheme?.(q);
      if (res?.ok) {
        if (res.settings) { F.settings = res.settings; F.applySettings?.(); }
        F.toast(`AI Theme: ${res.summary}`, {
          icon: 'sparkles',
          ms: 5200,
          action: 'Undo',
          onAction: () => { if (res.prev) F.patchSettings(res.prev); },
        });
      } else {
        F.toast(res?.error || 'Could not generate theme', { icon: 'sparkles' });
      }
    };
    inputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
    const examples = [
      'Apple Liquid Glass',
      'Spider-Man',
      'Pink sidebar and black background',
      'Dark blue with gold accents',
      'Frutiger Aero 2007',
      'Iron Man Jarvis HUD',
      'Make the tab bar horizontal',
    ];
    const chipWrap = F.h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;' },
      ...examples.map((ex) => F.h('button.btn', {
        text: ex,
        style: 'height:26px;font-size:11.5px;padding:0 10px;',
        onclick: () => run(ex),
      })),
    );
    box.append(
      F.h('h3', { text: 'AI Theme Designer' }),
      F.h('p.sub', { text: 'Describe any mood, colors, wallpaper, layout, clock, or shader — Fray transforms the entire browser.' }),
      inputEl,
      chipWrap,
      F.h('div.modal-actions', {},
        F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }),
        F.h('button.btn.primary', { text: 'Generate Theme', onclick: () => run() }),
      ),
    );
  });
})();
