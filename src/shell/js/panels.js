/* Fray shell — side panels: AI assistant, Notes, History, Bookmarks, Downloads, Web Panels */
'use strict';
(() => {
  const $ = F.$;
  const panelEl = $('#panel');
  const tabsEl = $('#panel-tabs');
  const bodyEl = $('#panel-body');

  const BUILTIN = [
    { id: 'ai', icon: 'sparkles', tip: 'Web AI Sidebar' },
    { id: 'extensions', icon: 'puzzle', tip: 'Chrome Extensions' },
    { id: 'passwords', icon: 'key', tip: 'Passwords' },
    { id: 'music', icon: 'music', tip: 'Music' },
    { id: 'notes', icon: 'note', tip: 'Notes' },
    { id: 'bookmarks', icon: 'bookmark', tip: 'Bookmarks' },
    { id: 'history', icon: 'clock', tip: 'History' },
    { id: 'downloads', icon: 'download', tip: 'Downloads' },
  ];

  const state = {
    open: false,
    active: null,
    last: 'ai',
    // AI
    aiMsgs: [],       // { id, role: 'user'|'assistant', content, ctx?, streaming?, error? }
    aiStreamId: null,
    // Notes
    editingNote: null,
    // Downloads
    downloads: [],    // { id, name, path, url, state, received, total, started }
    // Search queries & sub-tabs
    bmQuery: '',
    bmTab: 'bookmarks', // 'bookmarks' | 'reading'
    pwTab: 'logins',    // 'logins' | 'addresses' | 'cards'
    brainTab: 'memories', // 'memories' | 'models'
    brainComposing: false,
    brainQuery: '',
    brainCat: 'all',
    studioTab: 'theme', // 'theme' | 'chrome' | 'fx' | 'sound' | 'system'
    limiterTimer: 0,
    histQuery: '',
    // Persistent web panel webviews & AI service webviews
    webviews: new Map(),
    aiViews: new Map(),
  };

  const AI_SERVICES = [
    { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com', qUrl: 'https://chatgpt.com/?q=%s' },
    { id: 'claude', name: 'Claude', url: 'https://claude.ai' },
    { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com' },
    { id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai', qUrl: 'https://www.perplexity.ai/search?q=%s' },
    { id: 'grok', name: 'Grok', url: 'https://grok.com' },
    { id: 'deepseek', name: 'DeepSeek', url: 'https://chat.deepseek.com' },
  ];
  const allAiServices = () => [
    ...AI_SERVICES,
    ...(F.settings?.ai?.customServices || []).map((c) => ({ id: `custom:${c.id}`, name: c.name, url: c.url, custom: true, rawId: c.id })),
  ];

  function syncPanelFootBtns() {
    $('#btn-ai')?.classList.toggle('on', state.open && state.active === 'ai');
    $('#btn-panel')?.classList.toggle('on', state.open && state.active !== 'ai' && state.active !== 'music');
  }

  let closeTimer = 0;
  F.panels = {
    get active() { return state.open ? state.active : null; },
    get last() { return state.last; },
    open(id) {
      if (id === 'reading') { state.bmTab = 'reading'; id = 'bookmarks'; }
      if (id === 'flux' || id === 'wali') { F.wali?.open('agent'); return; }
      if (id === 'brain') { F.wali?.open('memory'); return; }
      if (id === 'look' || id === 'studio' || (id && id.startsWith('studio:'))) {
        const sub = id.startsWith('studio:') ? id.slice(7) : 'appearance';
        const sec = sub === 'fx' ? 'fx' : sub === 'sound' ? 'audio' : (sub === 'system' || sub === 'limiter') ? 'system' : 'appearance';
        F.runCommand('settings', sec);
        return;
      }
      clearTimeout(closeTimer);
      const wasOpen = state.open;
      state.open = true;
      state.active = id || state.last || 'ai';
      state.last = state.active;
      panelEl.hidden = false;
      if (!wasOpen) {
        panelEl.classList.add('closing');
        requestAnimationFrame(() => {
          panelEl.classList.remove('closing');
          document.body.classList.add('panel-open');
          setTimeout(() => F.layout(), 40);
        });
      } else {
        document.body.classList.add('panel-open');
      }
      renderTabs();
      renderBody();
      syncPanelFootBtns();
      F.layout();
    },
    close() {
      if (!state.open) return;
      clearInterval(state.limiterTimer);
      state.limiterTimer = 0;
      state.open = false;
      panelEl.classList.add('closing');
      document.body.classList.remove('panel-open');
      syncPanelFootBtns();
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        if (!state.open) { panelEl.hidden = true; panelEl.classList.remove('closing'); F.layout(); }
      }, 280);
      F.layout();
    },
    toggle(id) {
      if (id === 'flux' || id === 'wali') { F.wali?.toggle(); return; }
      if (state.open && state.active === id) this.close();
      else this.open(id);
    },
    refresh() {
      if (!state.open) return;
      renderTabs();
      const activeEl = document.activeElement;
      if (activeEl && bodyEl.contains(activeEl) && /^(INPUT|TEXTAREA|SELECT)$/.test(activeEl.tagName)) return;
      if (state.active !== 'ai' && state.active !== 'flux' && !state.active?.startsWith('wp:')) renderBody();
    },
    askAi(prompt, { withPage = false, withSelection = false } = {}) {
      this.open('ai');
      const svcId = F.settings?.ai?.sidebarService || 'chatgpt';
      if (svcId === 'local') {
        setTimeout(() => sendAi(prompt, { forcePage: withPage, isSelection: withSelection }), 40);
        return;
      }
      const svc = allAiServices().find((s) => s.id === svcId) || AI_SERVICES[0];
      const wv = state.aiViews.get(svc.id);
      if (prompt) {
        navigator.clipboard.writeText(prompt);
        if (svc.qUrl && wv && !withPage) {
          wv.loadURL(svc.qUrl.replace('%s', encodeURIComponent(prompt))).catch(() => {});
        } else {
          F.toast(`Prompt copied — paste into ${svc.name} (⌘V)`, { icon: 'sparkles' });
        }
      }
    },
    addNoteText(text, sourceUrl) {
      const n = { id: F.uid(), title: F.hostname(sourceUrl) || 'Clipped note', body: text, url: sourceUrl || '', updated: Date.now() };
      F.data.notes.unshift(n);
      F.save('notes');
      state.editingNote = n.id;
      this.open('notes');
      F.toast('Added to Notes', { icon: 'note' });
    },
    async saveToBrain(payload = {}) {
      const it = await F.native.brainAdd?.(payload);
      if (!it) return null;
      F.data.brain = await F.native.brainGet?.() || F.data.brain;
      if (state.open && state.active === 'flux') F.fluxAgent?.render?.(bodyEl);
      F.toast(`Saved to Fray Brain: ${it.title.slice(0, 36)}`, { icon: 'brain', action: 'View', onAction: () => F.panels.open('brain') });
      return it;
    },
    async saveCurrentPageToBrain() {
      const t = F.activeTab();
      if (!t || !/^https?:/.test(t.url)) return F.toast('Open a webpage first', { icon: 'globe' });
      const txt = await F.extractPageText(t);
      const excerpt = (txt || '').replace(/\s+/g, ' ').trim().slice(0, 1800);
      return this.saveToBrain({
        title: t.title || F.hostname(t.url) || 'Webpage',
        content: `URL: ${t.url}\n\n${excerpt}`,
        category: 'research',
        tags: [F.hostname(t.url).split('.')[0]].filter(Boolean),
        sourceModel: 'web',
        sourceUrl: t.url,
      });
    },
    async injectBrainToActiveAi(itemIds = null) {
      this.open('ai');
      const svcId = F.settings?.ai?.sidebarService || 'chatgpt';
      const ctx = await F.native.brainBuildContext?.({ modelId: svcId, query: F.activeTab()?.title || '', itemIds });
      if (!ctx?.text) return F.toast('Your Brain is empty — save a memory first', { icon: 'brain', action: 'Open Brain', onAction: () => F.panels.open('brain') });
      navigator.clipboard.writeText(`${ctx.text}\n\n`);
      const svc = allAiServices().find((s) => s.id === svcId) || AI_SERVICES[0];
      const ok = await insertTextIntoWebAi(state.aiViews.get(svc.id), `${ctx.text}\n\n`);
      F.toast(ok ? `Synced ${ctx.count} Brain memories into ${svc.name}` : `Brain context copied — paste into ${svc.name} (⌘V)`, { icon: 'brain' });
    },
    refreshBrainStrip() {},
    renderBrainInto(target) { renderBrain(target); },
    onDownload(item) {
      const i = state.downloads.findIndex((d) => d.id === item.id);
      if (i >= 0) state.downloads[i] = item; else state.downloads.unshift(item);
      if (state.open && state.active === 'downloads') renderBody();
      if (item.state === 'completed') {
        F.toast(`Downloaded ${item.name}`, { icon: 'download', action: 'Show', onAction: () => F.native.showDownload(item.path) });
      }
    },
  };

  F.setIcon($('#panel-close'), 'x');
  $('#panel-close').onclick = () => F.panels.close();

  // Panel resizer
  $('#panel-resizer').addEventListener('mousedown', (e) => {
    e.preventDefault();
    document.body.classList.add('resizing', 'col');
    const right = !document.body.classList.contains('sb-right');
    const move = (ev) => {
      const w = F.clamp(right ? innerWidth - ev.clientX : ev.clientX, 280, 680);
      document.documentElement.style.setProperty('--panel-w', `${w}px`);
    };
    const up = () => {
      document.body.classList.remove('resizing', 'col');
      removeEventListener('mousemove', move); removeEventListener('mouseup', up);
    };
    addEventListener('mousemove', move); addEventListener('mouseup', up);
  });

  function renderTabs() {
    tabsEl.innerHTML = '';
    for (const b of BUILTIN) {
      const btn = F.h('button', { html: F.icon(b.icon), dataset: { tip: b.tip }, onclick: () => F.panels.open(b.id) });
      btn.classList.toggle('active', state.active === b.id);
      tabsEl.append(btn);
    }
    const wps = F.settings?.webPanels || [];
    for (const wp of wps) {
      const id = `wp:${wp.id}`;
      const host = F.hostname(wp.url);
      const btn = F.h('button', { dataset: { tip: host || wp.url }, onclick: () => F.panels.open(id) },
        F.favEl(wp.url, `https://www.google.com/s2/favicons?sz=32&domain=${encodeURIComponent(host)}`, 'fav'));
      btn.classList.toggle('active', state.active === id);
      btn.oncontextmenu = async (e) => {
        e.preventDefault();
        const pick = await F.native.menu([
          { id: 'reload', label: 'Reload Web Panel' },
          { id: 'tab', label: 'Open in Main Tab' },
          { type: 'separator' },
          { id: 'remove', label: 'Remove Web Panel' },
        ]);
        if (pick === 'reload') state.webviews.get(id)?.reload();
        if (pick === 'tab') F.createTab(wp.url);
        if (pick === 'remove') {
          state.webviews.get(id)?.remove();
          state.webviews.delete(id);
          F.patchSettings({ webPanels: wps.filter((x) => x.id !== wp.id) });
          if (state.active === id) F.panels.open('ai'); else renderTabs();
        }
      };
      tabsEl.append(btn);
    }
    const addWp = F.h('button', { html: F.icon('plus'), dataset: { tip: 'Add web panel' }, onclick: async () => {
      const u = await F.prompt('Add Web Panel', { sub: 'Pin any web app (like Spotify, Slack, WhatsApp, or Discord) to the side panel.', placeholder: 'https://...', ok: 'Add' });
      if (!u) return;
      const wp = { id: F.uid(), url: F.toUrl(u) };
      const next = [...(F.settings.webPanels || []), wp];
      await F.patchSettings({ webPanels: next });
      F.panels.open(`wp:${wp.id}`);
    } });
    tabsEl.append(addWp);
  }

  let lastRenderKey = '';
  function renderBody() {
    clearInterval(state.limiterTimer);
    state.limiterTimer = 0;
    const renderKey = `${state.active}:${state.studioTab}:${state.bmTab}:${state.pwTab}`;
    const prevScroll = renderKey === lastRenderKey ? (bodyEl.querySelector('.pv-scroll')?.scrollTop || 0) : 0;
    lastRenderKey = renderKey;
    // Keep persistent web panel, AI webviews, and Fray Autonomous AI browser alive while hidden
    if (state.active !== 'flux') F.fluxAgent?.hide?.();
    for (const [id, wv] of state.webviews) {
      wv.style.display = state.active === id ? 'flex' : 'none';
    }
    const activeAiSvc = F.settings?.ai?.sidebarService || 'chatgpt';
    for (const [id, wv] of state.aiViews) {
      wv.style.display = (state.active === 'ai' && activeAiSvc === id) ? 'flex' : 'none';
    }
    bodyEl.querySelectorAll('.pv').forEach((el) => el.remove());
    bodyEl.querySelectorAll('.ai-web-bar,.ai-screen-bar,.ai-brain-strip,.ai-ctx-bar').forEach((el) => el.remove());

    if (state.active?.startsWith('wp:')) {
      const wpId = state.active.slice(3);
      const wp = (F.settings.webPanels || []).find((x) => x.id === wpId);
      if (!wp) return F.panels.open('ai');
      let wv = state.webviews.get(state.active);
      if (!wv) {
        wv = document.createElement('webview');
        wv.setAttribute('partition', F.partition);
        wv.setAttribute('allowpopups', '');
        wv.src = wp.url;
        wv.style.cssText = 'flex:1;width:100%;height:100%;display:flex;border:0;';
        bodyEl.append(wv);
        state.webviews.set(state.active, wv);
      } else {
        wv.style.display = 'flex';
      }
      return;
    }

    if (state.active === 'flux') F.fluxAgent?.render?.(bodyEl);
    else if (state.active === 'ai') renderAi();
    else if (state.active === 'extensions') renderExtensions();
    else if (state.active === 'passwords') renderPasswords();
    else if (state.active === 'music') renderMusic();
    else if (state.active === 'notes') renderNotes();
    else if (state.active === 'bookmarks') renderBookmarks();
    else if (state.active === 'history') renderHistory();
    else if (state.active === 'downloads') renderDownloads();

    if (prevScroll > 0) {
      const sc = bodyEl.querySelector('.pv-scroll');
      if (sc) sc.scrollTop = prevScroll;
    }
  }

  // ═══════════════════ CHROME EXTENSIONS (Clean 1-Click Gallery + Smart Search) ═══════════════════
  const EXT_GALLERY = [
    ['ddkjiahejlhfcafbddmgiahcphecmpfh', 'uBlock Origin Lite', 'Lightweight content blocker'],
    ['eimadpbcbfnmbkopoojfekhnkhdbieeh', 'Dark Reader', 'Dark mode for every website'],
    ['mnjggcdmjocbbbhaepdhchncahnbgone', 'SponsorBlock', 'Skip YouTube sponsors automatically'],
    ['nngceckbapebfimnlniiiahkandclblb', 'Bitwarden', 'Open-source password manager'],
    ['dbepggeogbaibhgnhhndojpepiihcmeb', 'Vimium', 'Keyboard-first web navigation'],
    ['fmkadmapgofadopljbjfkapdkoienihi', 'React DevTools', 'Inspect React component trees'],
    ['bcjindcccaagfpapjjmafapmmgkkhgoa', 'JSON Formatter', 'Clean collapsible JSON viewer'],
    ['gebbhagfogifgggkldgodflihgfeippi', 'Return YouTube Dislike', 'Restore dislike counts on YouTube'],
  ];

  function renderExtensions() {
    const pv = F.h('div.pv');
    const head = F.h('div.pv-head', {},
      F.h('h3', { html: `${F.icon('puzzle')}<span>Extensions</span>` }),
      F.h('button.btn.sm.primary', { text: 'Web Store', onclick: () => F.createTab('https://chromewebstore.google.com') }),
    );
    const scroll = F.h('div.pv-scroll');

    // Smart Omni-bar: paste a Web Store link/ID to install instantly, OR type any name to search the Web Store
    const urlIn = F.h('input.pv-search', {
      placeholder: 'Search Chrome Web Store or paste link…',
      style: { margin: '0', flex: '1', minWidth: '0' },
    });
    const goBtn = F.h('button.btn.sm.primary', { text: 'Go', style: { height: '35px' } });
    const isStoreRef = (v) => /^[a-p]{32}$/i.test(v) || /chrome(?:webstore\.google|\.google)\.com\/.*\/([a-p]{32})/i.test(v);
    const runSmart = async () => {
      const v = urlIn.value.trim();
      if (!v) return F.createTab('https://chromewebstore.google.com');
      if (isStoreRef(v)) {
        goBtn.disabled = true; goBtn.textContent = '…';
        const res = await F.native.extInstallStore(v);
        goBtn.disabled = false; goBtn.textContent = 'Go';
        if (res?.ok) { urlIn.value = ''; F.toast(`Installed ${res.ext.name}`, { icon: 'puzzle' }); renderBody(); }
        else F.toast(res?.error || 'Could not install extension', { icon: 'puzzle' });
      } else {
        F.createTab(`https://chromewebstore.google.com/search/${encodeURIComponent(v)}`);
      }
    };
    urlIn.oninput = () => { goBtn.textContent = isStoreRef(urlIn.value.trim()) ? 'Install' : 'Search'; };
    goBtn.onclick = runSmart;
    urlIn.onkeydown = (e) => { if (e.key === 'Enter') runSmart(); };
    scroll.append(F.h('div', { style: { display: 'flex', gap: '6px', marginBottom: '12px' } }, urlIn, goBtn));

    const exts = F.data.extensions || [];
    const installedIds = new Set();
    exts.forEach((x) => { if (x.id) installedIds.add(x.id); if (x.storeId) installedIds.add(x.storeId); });

    if (exts.length) {
      scroll.append(F.h('div.sec-label', { text: `Installed (${exts.length})` }));
      const card = F.h('div.sec-card');
      const pinnedSet = new Set(F.settings?.pinnedExtensions || []);
      for (const x of exts) {
        const isPinned = pinnedSet.has(x.id) || (x.storeId && pinnedSet.has(x.storeId));
        const ic = x.icon ? F.h('img.fav', { src: x.icon }) : F.h('span', { html: F.icon('puzzle') });
        const row = F.h('div.sec-row.click', {
          onclick: () => { if (x.popup) F.native.extPopup(x.id); else if (x.options) F.createTab(x.options); },
        },
          F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1' } },
            F.h('div.r-ic', {}, ic),
            F.h('div.r-main', {}, F.h('div.r-title', { text: x.name }), F.h('div.r-sub', { text: `v${x.version}${isPinned ? ' · Pinned to bar' : ''}` })),
          ),
          F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '3px', flex: 'none' } },
            F.h(`button.ib.xs${isPinned ? '.on' : ''}`, {
              html: F.icon('pin'),
              dataset: { tip: isPinned ? 'Unpin from toolbar' : 'Pin to toolbar' },
              onclick: (e) => {
                e.stopPropagation();
                const cur = F.settings.pinnedExtensions || [];
                const next = isPinned ? cur.filter((k) => k !== x.id && k !== x.storeId) : [...cur, x.id];
                F.patchSettings({ pinnedExtensions: next });
              },
            }),
            F.h('button.ib.xs', {
              html: F.icon('more'),
              dataset: { tip: 'Extension actions' },
              onclick: async (e) => {
                e.stopPropagation();
                const pick = await F.native.menu([
                  ...(x.popup ? [{ id: 'pop', label: 'Open Popup' }, { id: 'tab', label: 'Open in Full Tab' }] : []),
                  ...(x.options ? [{ id: 'opt', label: 'Extension Options' }] : []),
                  { id: 'pin', label: isPinned ? 'Unpin from Toolbar' : 'Pin to Toolbar' },
                  { type: 'separator' },
                  { id: 'rm', label: 'Remove Extension' },
                ]);
                if (pick === 'pop') F.native.extPopup(x.id);
                else if (pick === 'tab') F.createTab(x.popup);
                else if (pick === 'opt') F.createTab(x.options);
                else if (pick === 'pin') {
                  const cur = F.settings.pinnedExtensions || [];
                  const next = isPinned ? cur.filter((k) => k !== x.id && k !== x.storeId) : [...cur, x.id];
                  F.patchSettings({ pinnedExtensions: next });
                } else if (pick === 'rm') { await F.native.extRemove(x.id); renderBody(); }
              },
            }),
          ),
        );
        card.append(row);
      }
      scroll.append(card);
    }

    // 1-Click Popular Extensions Gallery
    scroll.append(F.h('div.sec-label', { text: 'One-Click Popular Extensions' }));
    const galCard = F.h('div.sec-card');
    for (const [id, name, desc] of EXT_GALLERY) {
      const has = installedIds.has(id);
      const btn = F.h(`button.btn.xs${has ? '' : '.primary'}`, {
        text: has ? 'Installed' : 'Add',
        disabled: has,
        onclick: async () => {
          btn.disabled = true; btn.textContent = 'Adding…';
          const res = await F.native.extInstallStore(id);
          if (res?.ok) { F.toast(`Installed ${res.ext.name}`, { icon: 'puzzle' }); renderBody(); }
          else { btn.disabled = false; btn.textContent = 'Add'; F.toast(res?.error || 'Install failed', { icon: 'puzzle' }); }
        },
      });
      galCard.append(F.h('div.sec-row', {},
        F.h('div.r-main', {}, F.h('div.r-title', { text: name }), F.h('div.r-sub', { text: desc })),
        btn,
      ));
    }
    scroll.append(galCard);

    // Compact Developer / Local Load Row
    scroll.append(
      F.h('div.sec-label', { text: 'Local & Developer Packages' }),
      F.h('div', { style: { display: 'flex', gap: '6px' } },
        F.h('button.btn.sm', { text: 'Load Unpacked…', style: { flex: '1' }, onclick: async () => {
          const r = await F.native.extLoadUnpacked();
          if (r?.ok) { F.toast(`Loaded ${r.ext.name}`, { icon: 'puzzle' }); renderBody(); }
          else if (r?.error) F.toast(r.error, { icon: 'puzzle' });
        } }),
        F.h('button.btn.sm', { text: 'Install .CRX / .ZIP…', style: { flex: '1' }, onclick: async () => {
          const r = await F.native.extLoadArchive();
          if (r?.ok) { F.toast(`Installed ${r.ext.name}`, { icon: 'puzzle' }); renderBody(); }
          else if (r?.error) F.toast(r.error, { icon: 'puzzle' });
        } }),
      ),
    );

    pv.append(head, scroll);
    bodyEl.append(pv);
  }

  // ═══════════════════ PASSWORD & AUTOFILL VAULT (Logins · Addresses · Cards) ═══════════════════
  async function renderPasswords() {
    const pv = F.h('div.pv');
    const curTab = state.pwTab || 'logins';
    const addLabel = curTab === 'addresses' ? 'Add Address' : curTab === 'cards' ? 'Add Card' : curTab === 'totp' ? 'Add 2FA' : 'Add';
    const head = F.h('div.pv-head', {},
      F.h('h3', { html: `${F.icon('key')}<span>Autofill Vault</span>` }),
      curTab === 'logins' ? F.h('button.btn.sm', { text: 'CSV', dataset: { tip: 'Import passwords CSV from Chrome / Safari / Bitwarden' }, onclick: async () => {
        const r = await F.native.vaultImportCsv?.();
        F.toast(r?.count ? `Imported ${r.count} logins` : 'No logins imported', { icon: 'key' });
        if (r?.count) renderBody();
      } }) : '',
      curTab === 'logins' ? F.h('button.btn.sm', { text: 'Gen', dataset: { tip: 'Generate strong 20-char password' }, onclick: async () => {
        const pw = await F.native.vaultGenerate();
        navigator.clipboard.writeText(pw);
        F.toast('Strong 20-char password copied', { icon: 'key' });
      } }) : '',
      F.h('button.btn.sm.primary', { text: addLabel, onclick: () => {
        if (curTab === 'addresses') openAddAddress();
        else if (curTab === 'cards') openAddCard();
        else if (curTab === 'totp') openAddTotp();
        else openAddLogin();
      } }),
    );

    const seg = F.h('div.pv-seg.four', {},
      [['logins', 'Logins'], ['totp', '2FA'], ['addresses', 'Addresses'], ['cards', 'Cards']].map(([id, lbl]) => F.h(`button${curTab === id ? '.on' : ''}`, {
        text: lbl,
        onclick: () => { state.pwTab = id; renderBody(); },
      })),
    );
    const search = F.h('input.pv-search', { placeholder: curTab === 'totp' ? 'Search 2FA accounts…' : curTab === 'addresses' ? 'Search addresses…' : curTab === 'cards' ? 'Search payment cards…' : 'Search saved logins…' });
    const listEl = F.h('div.pv-scroll');
    pv.append(head, seg, search, listEl);
    bodyEl.append(pv);

    if (curTab === 'totp') {
      const drawTotps = async () => {
        if (!pv.isConnected) return;
        const totps = (await F.native.vaultListTotps?.()) || [];
        if (!pv.isConnected) return;
        listEl.innerHTML = '';
        const q = search.value.trim().toLowerCase();
        const filtered = totps.filter((t) => !q || `${t.issuer} ${t.account}`.toLowerCase().includes(q));
        if (!filtered.length) {
          listEl.append(F.h('div.pv-empty', {},
            F.h('div.em-ic', { html: F.icon('lock') }),
            F.h('strong', { text: 'Built-in 2FA Authenticator' }),
            F.h('span', { text: 'Add any Base32 TOTP secret or otpauth:// URI for live 6-digit codes, encrypted in macOS Keychain.' }),
          ));
          return;
        }
        for (const t of filtered) {
          const fmt = `${t.code.slice(0, 3)} ${t.code.slice(3)}`;
          listEl.append(F.h('div.row', { style: { cursor: 'pointer' }, onclick: () => { navigator.clipboard.writeText(t.code); F.toast(`Copied ${t.issuer} 2FA code (${fmt})`, { icon: 'lock' }); } },
            F.h('div.r-ic', { html: F.icon('lock') }),
            F.h('div.r-main', {},
              F.h('div.r-title', { text: t.issuer }),
              F.h('div.r-sub', { text: t.account || `Refreshes in ${t.remaining}s` }),
            ),
            F.h('div', { style: { textAlign: 'right', flex: 'none' } },
              F.h('div', { text: fmt, style: { fontFamily: '"SF Mono", ui-monospace, monospace', fontSize: '14px', fontWeight: '650', color: 'var(--accent)', letterSpacing: '0.06em' } }),
              F.h('div', { text: `${t.remaining}s`, style: { fontSize: '10px', color: 'var(--fg-faint)', fontVariantNumeric: 'tabular-nums' } }),
            ),
            F.h('button.ib.xs.r-act', { html: F.icon('trash'), dataset: { tip: 'Delete' }, onclick: async (e) => { e.stopPropagation(); await F.native.vaultRemoveTotp?.(t.id); drawTotps(); } }),
          ));
        }
      };
      search.oninput = drawTotps;
      drawTotps();
      state.limiterTimer = setInterval(drawTotps, 1000);
      return;
    }

    if (curTab === 'addresses') {
      const addrs = (await F.native.vaultListAddresses?.()) || [];
      const draw = () => {
        listEl.innerHTML = '';
        const q = search.value.trim().toLowerCase();
        const filtered = addrs.filter((a) => !q || `${a.label} ${a.name} ${a.street} ${a.city} ${a.email}`.toLowerCase().includes(q));
        if (!filtered.length) {
          listEl.append(F.h('div.pv-empty', {},
            F.h('div.em-ic', { html: F.icon('home') }),
            F.h('strong', { text: 'No saved addresses' }),
            F.h('span', { text: 'Save your name, email, phone, and address for one-click form autofill.' }),
          ));
          return;
        }
        for (const a of filtered) {
          listEl.append(F.h('div.row', {},
            F.h('div.r-ic', { html: F.icon('home') }),
            F.h('div.r-main', {}, F.h('div.r-title', { text: a.label || a.name }), F.h('div.r-sub', { text: [a.street, a.city, a.zip].filter(Boolean).join(', ') || a.email })),
            F.h('button.btn.xs', { text: 'Fill', onclick: () => F.autofillAddress?.(a) }),
            F.h('button.ib.xs.r-act', { html: F.icon('trash'), dataset: { tip: 'Delete' }, onclick: async () => { await F.native.vaultRemoveAddress?.(a.id); renderBody(); } }),
          ));
        }
      };
      search.oninput = draw;
      draw();
      return;
    }

    if (curTab === 'cards') {
      const cards = (await F.native.vaultListCards?.()) || [];
      const draw = () => {
        listEl.innerHTML = '';
        const q = search.value.trim().toLowerCase();
        const filtered = cards.filter((c) => !q || `${c.label} ${c.holder} ${c.last4}`.toLowerCase().includes(q));
        if (!filtered.length) {
          listEl.append(F.h('div.pv-empty', {},
            F.h('div.em-ic', { html: F.icon('lock') }),
            F.h('strong', { text: 'No saved cards' }),
            F.h('span', { text: 'Card numbers are hardware-encrypted locally using macOS Keychain.' }),
          ));
          return;
        }
        for (const c of filtered) {
          listEl.append(F.h('div.row', {},
            F.h('div.r-ic', { html: F.icon('lock') }),
            F.h('div.r-main', {}, F.h('div.r-title', { text: `${c.label} · •••• ${c.last4}` }), F.h('div.r-sub', { text: `${c.holder || 'Cardholder'}${c.exp ? ` · Exp ${c.exp}` : ''}` })),
            F.h('button.btn.xs', { text: 'Fill', onclick: () => F.autofillCard?.(c) }),
            F.h('button.ib.xs.r-act', { html: F.icon('trash'), dataset: { tip: 'Delete' }, onclick: async () => { await F.native.vaultRemoveCard?.(c.id); renderBody(); } }),
          ));
        }
      };
      search.oninput = draw;
      draw();
      return;
    }

    const [items, audit, lockSt] = await Promise.all([
      F.native.vaultList().then((x) => x || []),
      F.native.vaultAudit().then((x) => x || { total: 0, weak: 0, reused: 0 }),
      F.native.vaultLockStatus ? F.native.vaultLockStatus() : Promise.resolve({ hasPin: false, touchIdAvailable: false, touchIdEnabled: false, locked: false, unlocked: true }),
    ]);

    const openSetPinModal = () => F.modal((box, close) => {
      const curIn = lockSt?.hasPin && lockSt?.locked ? F.h('input', { type: 'password', placeholder: 'Current PIN' }) : null;
      const pinIn = F.h('input', { type: 'password', placeholder: 'New custom PIN (4+ digits or chars)' });
      const pinIn2 = F.h('input', { type: 'password', placeholder: 'Confirm custom PIN' });
      const errEl = F.h('div', { style: { fontSize: '12px', color: '#ff453a', minHeight: '16px' } });
      const save = async () => {
        const p1 = pinIn.value.trim();
        const p2 = pinIn2.value.trim();
        if (p1.length < 4) { errEl.textContent = 'PIN must be at least 4 characters or digits.'; return; }
        if (p1 !== p2) { errEl.textContent = 'PINs do not match.'; return; }
        const r = await F.native.vaultSetPin?.({ pin: p1, currentPin: curIn?.value || '' });
        if (!r?.ok) { errEl.textContent = r?.error || 'Could not save PIN.'; return; }
        F.toast('Custom Vault PIN saved & unlocked', { icon: 'lock' });
        close();
        renderBody();
      };
      pinIn2.onkeydown = (e) => { if (e.key === 'Enter') save(); };
      box.append(
        F.h('h3', { text: lockSt?.hasPin ? 'Change Custom Vault PIN' : 'Set Custom Vault PIN' }),
        F.h('p', { text: 'Enter this PIN (or use Touch ID fingerprint) anytime to decrypt and view your saved passwords in plain text.' }),
        curIn || '',
        pinIn,
        pinIn2,
        errEl,
        F.h('div.m-acts', {},
          lockSt?.hasPin ? F.h('button.btn', { text: 'Remove PIN', onclick: async () => {
            const r = await F.native.vaultRemovePin?.(curIn?.value || '');
            if (r?.ok) { F.toast('Custom PIN removed', { icon: 'lock' }); close(); renderBody(); }
            else errEl.textContent = r?.error || 'Enter current PIN first.';
          } }) : '',
          F.h('button.btn', { text: 'Cancel', onclick: close }),
          F.h('button.btn.primary', { text: 'Save PIN', onclick: save }),
        ),
      );
      setTimeout(() => (curIn || pinIn).focus(), 30);
    });

    const curHost = F.hostname(F.activeTab()?.url);
    const pwStrength = (pw) => {
      const s = String(pw || '');
      let sc = 0;
      if (s.length >= 8) sc++;
      if (s.length >= 12) sc++;
      if (/[A-Z]/.test(s) && /[a-z]/.test(s)) sc++;
      if (/\d/.test(s)) sc++;
      if (/[^A-Za-z0-9]/.test(s)) sc++;
      if (sc >= 4) return { label: 'Strong', cls: 'strong', pct: 100 };
      if (sc >= 2) return { label: 'Fair', cls: 'fair', pct: 60 };
      return { label: 'Weak', cls: 'weak', pct: 28 };
    };

    const draw = () => {
      listEl.innerHTML = '';

      // 1) Centered Lock Gate when Vault is Locked (Touch ID + Custom PIN)
      if (lockSt?.locked) {
        const pinInput = F.h('input.pw-pin-in', {
          type: 'password',
          placeholder: 'Enter Custom PIN',
        });
        const errHint = F.h('div.pw-lock-err');
        const doPinUnlock = async () => {
          const r = await F.native.vaultUnlockPin?.(pinInput.value);
          if (r?.ok) { F.toast('Vault unlocked — passwords decrypted', { icon: 'unlock' }); renderBody(); }
          else { errHint.textContent = r?.error || 'Incorrect PIN'; pinInput.select(); pinInput.focus(); }
        };
        pinInput.onkeydown = (e) => { if (e.key === 'Enter') doPinUnlock(); else errHint.textContent = ''; };

        listEl.append(
          F.h('div.pw-lock-gate', {},
            F.h('div.pw-lock-orb', { html: F.icon('lock') }),
            F.h('h4', { text: 'Passwords Locked' }),
            F.h('p', { text: `${items.length} saved ${items.length === 1 ? 'login' : 'logins'} encrypted on disk. Unlock with Fingerprint or your Custom PIN.` }),
            lockSt.touchIdAvailable && lockSt.touchIdEnabled ? F.h('button.btn.primary.pw-touch-btn', {
              html: `${F.icon('unlock')}<span>Unlock with Fingerprint (Touch ID)</span>`,
              onclick: async () => {
                const r = await F.native.vaultUnlockTouchId?.();
                if (r?.ok) { F.toast('Unlocked with Touch ID', { icon: 'unlock' }); renderBody(); }
                else if (r?.error) errHint.textContent = r.error;
              },
            }) : '',
            lockSt.hasPin
              ? F.h('div.pw-pin-row', {},
                  pinInput,
                  F.h('button.btn.primary', { text: 'Unlock', onclick: doPinUnlock }),
                )
              : F.h('button.btn.pw-pin-setup', { text: 'Set Custom PIN Instead', onclick: openSetPinModal }),
            errHint,
          ),
        );
        if (lockSt.hasPin) setTimeout(() => pinInput.focus(), 40);
        return;
      }

      // 2) Unlocked Compact Status Strip
      const healthText = audit && audit.total
        ? ((audit.weak || audit.reused) ? `${audit.total} logins · ${audit.weak} weak` : `${audit.total} logins decrypted`)
        : 'Unlocked & ready';
      listEl.append(
        F.h('div.pw-status-bar', {},
          F.h('span.pw-status-dot'),
          F.h('span.pw-status-txt', { text: healthText }),
          F.h('button.pw-chip-btn', { text: lockSt?.hasPin ? 'Change PIN' : 'Set PIN', onclick: openSetPinModal }),
          lockSt?.protected ? F.h('button.pw-chip-btn.lock', {
            html: `${F.icon('lock')}<span>Lock</span>`,
            onclick: async () => { await F.native.vaultLock?.(); F.toast('Vault locked & encrypted', { icon: 'lock' }); renderBody(); },
          }) : '',
        ),
      );

      const q = search.value.trim().toLowerCase();
      const filtered = items.filter((it) => !q || `${it.host} ${it.username}`.toLowerCase().includes(q));
      if (!filtered.length) {
        listEl.append(F.h('div.pv-empty', {},
          F.h('div.em-ic', { html: F.icon('key') }),
          F.h('strong', { text: q ? 'No matching logins' : 'No saved passwords yet' }),
          F.h('span', { text: q ? 'Try another website or username.' : 'Sign into any site, click Add above, or import a Chrome CSV.' }),
          !q ? F.h('button.btn.sm.primary', { text: '+ Add First Login', style: { marginTop: '6px' }, onclick: () => openAddLogin() }) : '',
        ));
        return;
      }

      const matching = curHost ? filtered.filter((it) => it.host === curHost) : [];
      const others = curHost ? filtered.filter((it) => it.host !== curHost) : filtered;

      const buildCard = (it, isMatch) => {
        let masked = false;
        const str = pwStrength(it.password);
        const pwValEl = F.h('code.pw-secret-val', { text: it.password });
        const toggleMask = () => {
          masked = !masked;
          pwValEl.textContent = masked ? '•'.repeat(Math.min(16, Math.max(8, it.password.length))) : it.password;
        };

        return F.h(`div.pw-card${isMatch ? '.match' : ''}`, {},
          F.h('div.pw-card-top', {},
            F.h('div.pw-fav', {}, F.favEl(it.url, `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(it.host)}`)),
            F.h('div.pw-card-meta', {},
              F.h('button.pw-site-btn', {
                text: it.host,
                dataset: { tip: `Open ${it.host}` },
                onclick: () => F.createTab(it.url || `https://${it.host}`),
              }),
              F.h('span', { className: `pw-str-tag ${str.cls}`, text: str.label }),
            ),
            isMatch ? F.h('button.btn.xs.primary', { text: 'Autofill', onclick: () => F.autofillCred(F.activeTab(), it) }) : '',
          ),
          F.h('div.pw-cred-rows', {},
            F.h('button.pw-cred-pill', {
              dataset: { tip: 'Click to copy username' },
              onclick: () => { navigator.clipboard.writeText(it.username); F.toast('Username copied', { icon: 'copy' }); },
            },
              F.h('span.pw-cred-lbl', { text: 'User' }),
              F.h('span.pw-cred-val', { text: it.username }),
              F.h('span.pw-cred-ic', { html: F.icon('copy') }),
            ),
            F.h('div.pw-cred-pill.pw-pass-pill', {},
              F.h('button.pw-pass-copy', {
                dataset: { tip: 'Click to copy password' },
                onclick: () => { navigator.clipboard.writeText(it.password); F.toast('Password copied', { icon: 'key' }); },
              },
                F.h('span.pw-cred-lbl', { text: 'Pass' }),
                pwValEl,
                F.h('span.pw-cred-ic', { html: F.icon('copy') }),
              ),
              F.h('button.ib.xs', {
                html: F.icon('eye'),
                dataset: { tip: 'Hide / Show' },
                onclick: toggleMask,
              }),
            ),
          ),
          F.h('div.pw-card-foot', {},
            F.h('button.pw-foot-btn', { text: 'Edit', onclick: () => openAddLogin(it) }),
            F.h('button.pw-foot-btn', { text: 'Open Site', onclick: () => F.createTab(it.url || `https://${it.host}`) }),
            F.h('button.pw-foot-btn.danger', { text: 'Delete', onclick: async () => { await F.native.vaultRemove(it.id); F.toast(`Deleted ${it.host}`, { icon: 'trash' }); renderBody(); } }),
          ),
        );
      };

      if (matching.length) {
        listEl.append(F.h('div.pw-sec-lbl', { text: `For ${curHost}` }));
        matching.forEach((it) => listEl.append(buildCard(it, true)));
      }
      if (others.length) {
        if (matching.length) listEl.append(F.h('div.pw-sec-lbl', { text: `All Saved (${others.length})` }));
        others.forEach((it) => listEl.append(buildCard(it, false)));
      }
    };
    search.oninput = draw;
    draw();
  }

  function openAddAddress() {
    F.modal((box, close) => {
      const label = F.h('input', { type: 'text', placeholder: 'e.g. Home, Office' });
      const name = F.h('input', { type: 'text', placeholder: 'Full name' });
      const email = F.h('input', { type: 'text', placeholder: 'you@example.com' });
      const phone = F.h('input', { type: 'text', placeholder: '+1 555-0100' });
      const street = F.h('input', { type: 'text', placeholder: '123 Main St' });
      const city = F.h('input', { type: 'text', placeholder: 'City' });
      const zip = F.h('input', { type: 'text', placeholder: 'ZIP / Postal code' });
      const save = async () => {
        if (!name.value.trim() && !street.value.trim() && !email.value.trim()) return;
        await F.native.vaultSaveAddress?.({ label: label.value.trim() || name.value.trim() || 'Address', name: name.value, email: email.value, phone: phone.value, street: street.value, city: city.value, zip: zip.value });
        close(true);
        if (state.open && state.active === 'passwords') renderBody();
        F.toast('Address saved', { icon: 'home' });
      };
      box.append(
        F.h('h3', { text: 'Save Address' }),
        F.h('p.sub', { text: 'Autofill shipping and contact forms with one click.' }),
        F.h('label', { text: 'Label' }), label,
        F.h('label', { text: 'Full Name' }), name,
        F.h('label', { text: 'Email' }), email,
        F.h('label', { text: 'Phone' }), phone,
        F.h('label', { text: 'Street Address' }), street,
        F.h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' } },
          F.h('div', {}, F.h('label', { text: 'City' }), city),
          F.h('div', {}, F.h('label', { text: 'ZIP / Postal' }), zip),
        ),
        F.h('div.modal-actions', {}, F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }), F.h('button.btn.primary', { text: 'Save', onclick: save })),
      );
    });
  }

  function openAddCard() {
    F.modal((box, close) => {
      const label = F.h('input', { type: 'text', placeholder: 'e.g. Personal Visa' });
      const holder = F.h('input', { type: 'text', placeholder: 'Name on card' });
      const number = F.h('input', { type: 'text', placeholder: 'Card number' });
      const exp = F.h('input', { type: 'text', placeholder: 'MM/YY' });
      const cvc = F.h('input', { type: 'text', placeholder: 'CVC' });
      const save = async () => {
        const res = await F.native.vaultSaveCard?.({ label: label.value, holder: holder.value, number: number.value, exp: exp.value, cvc: cvc.value });
        if (!res) return F.toast('Enter a valid card number (12+ digits)', { icon: 'lock' });
        close(true);
        if (state.open && state.active === 'passwords') renderBody();
        F.toast('Card saved in Keychain', { icon: 'lock' });
      };
      box.append(
        F.h('h3', { text: 'Save Payment Card' }),
        F.h('p.sub', { text: 'Hardware-encrypted locally using macOS Keychain.' }),
        F.h('label', { text: 'Nickname' }), label,
        F.h('label', { text: 'Cardholder Name' }), holder,
        F.h('label', { text: 'Card Number' }), number,
        F.h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' } },
          F.h('div', {}, F.h('label', { text: 'Expiration' }), exp),
          F.h('div', {}, F.h('label', { text: 'Security Code' }), cvc),
        ),
        F.h('div.modal-actions', {}, F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }), F.h('button.btn.primary', { text: 'Save', onclick: save })),
      );
    });
  }

  function openAddTotp() {
    F.modal((box, close) => {
      const issuer = F.h('input', { type: 'text', placeholder: 'e.g. GitHub, Google, Discord' });
      const account = F.h('input', { type: 'text', placeholder: 'you@example.com (optional)' });
      const secret = F.h('input', { type: 'text', placeholder: 'Base32 secret key or otpauth://totp/... URI' });
      const save = async () => {
        const res = await F.native.vaultSaveTotp?.({ issuer: issuer.value, account: account.value, secret: secret.value });
        if (!res) return F.toast('Enter a valid Base32 secret key (8+ characters)', { icon: 'lock' });
        close(true);
        if (state.open && state.active === 'passwords') renderBody();
        F.toast(`Saved 2FA code for ${res.issuer}`, { icon: 'lock' });
      };
      box.append(
        F.h('h3', { text: 'Add 2FA Authenticator' }),
        F.h('p.sub', { text: 'Secret key is hardware-encrypted in macOS Keychain.' }),
        F.h('label', { text: 'Service / Issuer' }), issuer,
        F.h('label', { text: 'Account (optional)' }), account,
        F.h('label', { text: 'Secret Key or otpauth:// URI' }), secret,
        F.h('div.modal-actions', {}, F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }), F.h('button.btn.primary', { text: 'Save', onclick: save })),
      );
    });
  }

  function openAddLogin(existing = null) {
    F.modal((box, close) => {
      const active = F.activeTab();
      const hostIn = F.h('input', { type: 'text', value: existing?.host || F.hostname(active?.url) || '', placeholder: 'example.com' });
      const userIn = F.h('input', { type: 'text', value: existing?.username || '', placeholder: 'you@example.com' });
      const pwIn = F.h('input', { type: 'text', value: existing?.password || '', placeholder: 'Password' });
      const meterFill = F.h('i');
      const meterLbl = F.h('span');
      const updateMeter = () => {
        const s = pwIn.value;
        let sc = 0;
        if (s.length >= 8) sc++;
        if (s.length >= 12) sc++;
        if (/[A-Z]/.test(s) && /[a-z]/.test(s)) sc++;
        if (/\d/.test(s)) sc++;
        if (/[^A-Za-z0-9]/.test(s)) sc++;
        const stateCls = !s ? '' : sc >= 4 ? 'strong' : sc >= 2 ? 'fair' : 'weak';
        meterFill.className = stateCls;
        meterFill.style.width = !s ? '0%' : sc >= 4 ? '100%' : sc >= 2 ? '60%' : '28%';
        meterLbl.textContent = !s ? 'Enter or generate a password' : sc >= 4 ? 'Strong password' : sc >= 2 ? 'Fair — add symbols or length' : 'Weak password';
      };
      pwIn.oninput = updateMeter;
      updateMeter();

      const genBtn = F.h('button.btn.sm', {
        text: 'Generate',
        onclick: async () => { pwIn.value = await F.native.vaultGenerate(); updateMeter(); },
      });
      const save = async () => {
        if (!hostIn.value.trim() || !userIn.value.trim() || !pwIn.value) return F.toast('Fill in website, username, and password', { icon: 'key' });
        if (existing && (existing.host !== hostIn.value.trim() || existing.username !== userIn.value.trim())) {
          await F.native.vaultRemove(existing.id);
        }
        await F.native.vaultSave({ host: hostIn.value.trim(), username: userIn.value.trim(), password: pwIn.value });
        F.checkAutofill(active);
        close(true);
        if (state.open && state.active === 'passwords') renderBody();
        F.toast(existing ? 'Login updated' : 'Login saved securely', { icon: 'key' });
      };
      pwIn.onkeydown = (e) => { if (e.key === 'Enter') save(); };
      box.append(
        F.h('h3', { text: existing ? `Edit ${existing.host}` : 'Save New Login' }),
        F.h('p.sub', { text: 'Encrypted at rest on disk — unlocked anytime with your PIN or Fingerprint.' }),
        F.h('label', { text: 'Website' }), hostIn,
        F.h('label', { text: 'Username or Email' }), userIn,
        F.h('label', { text: 'Password' }),
        F.h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, pwIn, genBtn),
        F.h('div.pw-meter-wrap', {}, F.h('div.pw-meter-bar', {}, meterFill), meterLbl),
        F.h('div.modal-actions', {}, F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }), F.h('button.btn.primary', { text: existing ? 'Update' : 'Save', onclick: save })),
      );
      setTimeout(() => (existing ? pwIn : (hostIn.value ? userIn : hostIn)).focus(), 30);
    });
  }

  // ═══════════════════ FRAY STUDIO (TOTAL CUSTOMIZATION SUITE: THEME · CHROME · FX · SOUND · SYSTEM) ═══════════════════
  function renderLook() {
    const pv = F.h('div.pv');
    const s = F.settings;
    const st = s.studio || {};
    const hm = s.home || {};
    const a = s.audio || {};
    const lim = s.limiter || {};
    const panic = s.panic || {};
    const tab = state.studioTab === 'limiter' ? 'system' : (state.studioTab || 'theme');

    const head = F.h('div.pv-head', {},
      F.h('h3', { html: `${F.icon('wand')}<span>Fray Studio</span>` }),
      F.h('button.btn.xs.primary', {
        text: 'Shuffle',
        dataset: { tip: 'Randomize entire browser look in 1 click' },
        onclick: () => F.randomizeStudio?.(),
      }),
      F.h('button.ib.xs', {
        html: F.icon('refresh'),
        dataset: { tip: 'Reset visual customizations' },
        onclick: () => F.resetStudio?.(),
      }),
      F.h(`button.btn.sm${F.isPanicActive?.() ? '.primary' : ''}`, {
        text: F.isPanicActive?.() ? 'Restore' : 'Panic',
        dataset: { tip: 'Panic Button (⌘⇧X / F12)' },
        onclick: () => { F.togglePanic?.(); renderBody(); },
      }),
    );

    const seg = F.h('div.pv-seg.five', {},
      [
        ['theme', 'Theme'],
        ['chrome', 'Chrome'],
        ['fx', 'FX'],
        ['sound', 'Sound'],
        ['system', 'System'],
      ].map(([id, lbl]) => F.h(`button${tab === id ? '.on' : ''}`, {
        text: lbl,
        onclick: () => { state.studioTab = id; renderBody(); },
      })),
    );

    const scroll = F.h('div.pv-scroll');

    const mkToggle = (label, checked, onChange, sub = '') => {
      const cb = F.h('input.sb-switch', { type: 'checkbox', checked: !!checked, onchange: () => onChange(cb.checked) });
      return F.h('label.sec-row.click', {},
        sub ? F.h('div', {}, F.h('span', { text: label }), F.h('small', { text: sub })) : F.h('span', { text: label }),
        cb,
      );
    };

    const mkSeg = (opts, cur, onPick) => {
      const wrap = F.h('div.seg-ctrl');
      opts.forEach(([v, lbl]) => {
        wrap.append(F.h(`button${cur === v ? '.on' : ''}`, { text: lbl, onclick: () => onPick(v) }));
      });
      return wrap;
    };

    const mkSlider = (label, { min, max, step = 1, val, fmt = (v) => String(v), onLive, onCommit, sub = '' }) => {
      const sl = F.h('input.flux-range', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(val) });
      const out = F.h('span.studio-val', { text: fmt(val) });
      sl.oninput = () => {
        const n = step < 1 ? parseFloat(sl.value) : parseInt(sl.value, 10);
        out.textContent = fmt(n);
        onLive?.(n);
      };
      sl.onchange = () => {
        const n = step < 1 ? parseFloat(sl.value) : parseInt(sl.value, 10);
        onCommit?.(n);
      };
      return F.h('div.sec-row', {},
        sub ? F.h('div', {}, F.h('span', { text: label }), F.h('small', { text: sub })) : F.h('span', { text: label }),
        F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, sl, out),
      );
    };

    const mkColorOverride = (label, sub, enabled, hex, onToggle, onLive, onSave) => {
      const inp = F.h('input.studio-color-swatch', {
        type: 'color', value: hex,
        oninput: () => onLive?.(inp.value),
        onchange: () => onSave(inp.value),
      });
      const cb = F.h('input.sb-switch', { type: 'checkbox', checked: !!enabled, onchange: () => onToggle(cb.checked) });
      return F.h('div.sec-row', {},
        F.h('div', {}, F.h('span', { text: label }), F.h('small', { text: sub })),
        F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, inp, cb),
      );
    };

    if (tab === 'theme') {
      // 0) Browser Morph — 1-Click Look Like Any Browser (Google Chrome, Opera, Edge, Safari, Fray)
      const activeMorph = (s.tabLayout === 'horizontal' && st.browserMorph) ? st.browserMorph : 'fray';
      const morphGrid = F.h('div.morph-grid', {},
        (F.BROWSER_MORPHS || []).map((m, idx) => F.h(`button.morph-card${activeMorph === m.id ? '.sel' : ''}${idx === 0 ? '.wide' : ''}`, {
          style: { '--m-accent': m.accent, '--m-swatch': m.swatch },
          onclick: () => F.applyBrowserMorph?.(m.id),
        },
          F.h('div.morph-card-top', {},
            F.h('span.morph-card-ic', { html: m.icon }),
            F.h('div.morph-card-title', {},
              F.h('strong', { text: m.name }),
              F.h('span', { text: m.badge }),
            ),
          ),
          F.h('small', { text: m.tagline }),
        )),
      );

      // 1) 12 Curated 1-Click Skins
      const themeGrid = F.h('div.studio-themes');
      for (const preset of F.STUDIO_THEMES || []) {
        const active = (st.preset || 'obsidian') === preset.id && s.accent === preset.accent && !st.customBgOn;
        themeGrid.append(F.h(`button.studio-theme-card${active ? '.sel' : ''}`, {
          onclick: () => F.applyThemePreset(preset.id),
        },
          F.h('span.studio-swatch-bar', { style: { background: preset.swatch } },
            F.h('i', { style: { background: preset.accent } }),
            F.h('i', { style: { background: preset.accent2 } }),
          ),
          F.h('div.studio-theme-meta', {},
            F.h('strong', { text: preset.name }),
            F.h('small', { text: preset.desc }),
          ),
        ));
      }

      // 2) Primary, Secondary & Surface Colors
      const accents = ['#0a84ff', '#ff2d55', '#a855f7', '#22c55e', '#06b6d4', '#f59e0b', '#f43f5e', '#e4e4e7'];
      const accRow = F.h('div.color-row');
      accents.forEach((c) => {
        const b = F.h('button', { style: { background: c }, onclick: () => F.patchSettings({ accent: c }) });
        b.classList.toggle('sel', s.accent === c);
        accRow.append(b);
      });
      const acc1In = F.h('input.studio-color-swatch', {
        type: 'color', value: s.accent || '#0a84ff',
        oninput: () => document.documentElement.style.setProperty('--accent', acc1In.value),
        onchange: () => F.patchSettings({ accent: acc1In.value }),
      });
      const acc2In = F.h('input.studio-color-swatch', {
        type: 'color', value: st.accent2 || '#64d2ff',
        oninput: () => document.documentElement.style.setProperty('--accent-2', acc2In.value),
        onchange: () => F.patchSettings({ studio: { accent2: acc2In.value } }),
      });

      // 3) Sidebar Gradients + Angle
      const GRADS = [
        ['ocean', 'Ocean', 'linear-gradient(155deg,#2c66bc,#101726)'],
        ['workspace', 'Workspace', 'linear-gradient(155deg,#4f5b6b,#13151b)'],
        ['titanium', 'Silver', 'linear-gradient(155deg,#5a6577,#14161c)'],
        ['ember', 'Ember', 'linear-gradient(155deg,#a35d3b,#181210)'],
        ['forest', 'Pine', 'linear-gradient(155deg,#2a7859,#0e1815)'],
        ['rose', 'Rose', 'linear-gradient(155deg,#994b66,#181116)'],
        ['coastal', 'Coastal', 'linear-gradient(155deg,#287d8d,#0d171c)'],
        ['custom', 'Custom', `linear-gradient(${s.sidebarGradAngle ?? 155}deg,${s.sidebarGradA || '#2c62b2'},${s.sidebarGradB || '#1c4c70'})`],
        ['matte', 'Matte', 'linear-gradient(180deg,#202024,#0e0e10)'],
      ];
      const activeGrad = s.sidebarGradient || 'ocean';
      const gradGrid = F.h('div.grad-row');
      GRADS.forEach(([id, label, bg]) => {
        const b = F.h('button.grad-swatch', { text: label, style: { background: bg }, onclick: () => F.patchSettings({ sidebarGradient: id, studio: { customBgOn: false } }) });
        b.classList.toggle('sel', activeGrad === id && !st.customBgOn);
        gradGrid.append(b);
      });
      const cA = F.h('input.studio-color-swatch', {
        type: 'color', value: s.sidebarGradA || '#2c62b2',
        oninput: () => document.documentElement.style.setProperty('--grad-a', cA.value),
        onchange: () => F.patchSettings({ sidebarGradient: 'custom', sidebarGradA: cA.value, studio: { customBgOn: false } }),
      });
      const cB = F.h('input.studio-color-swatch', {
        type: 'color', value: s.sidebarGradB || '#1c4c70',
        oninput: () => document.documentElement.style.setProperty('--grad-b', cB.value),
        onchange: () => F.patchSettings({ sidebarGradient: 'custom', sidebarGradB: cB.value, studio: { customBgOn: false } }),
      });

      const savedLooks = st.savedLooks || [];
      const savedLooksSec = F.h('div', {},
        F.h('div.sec-label', {},
          F.h('span', { text: `My Saved Looks (${savedLooks.length})` }),
          F.h('button.btn.xs.primary', { text: '+ Save Current', onclick: () => F.saveCurrentLook?.() }),
        ),
        savedLooks.length ? F.h('div.studio-chips', { style: { marginBottom: '10px' } },
          savedLooks.map((lk) => F.h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '2px' } },
            F.h('button.studio-chip', {
              text: lk.name,
              style: { borderLeft: `4px solid ${lk.config?.accent || 'var(--accent)'}` },
              onclick: async () => { await F.applyModConfig?.(lk.config); F.toast(`Loaded "${lk.name}"`, { icon: 'star' }); },
            }),
            F.h('button.ib.xs', {
              html: F.icon('x'), dataset: { tip: 'Delete look' },
              onclick: () => F.patchSettings({ studio: { savedLooks: savedLooks.filter((x) => x.id !== lk.id) } }),
            }),
          )),
        ) : F.h('div', { style: { fontSize: '11.4px', color: 'var(--fg-faint)', marginBottom: '10px' }, text: 'Save your favorite setups as 1-click snapshots or hit Shuffle above for wild remixes.' }),
      );

      scroll.append(
        F.h('div.sec-label', { text: 'Browser Morph — Look Like Any Browser' }),
        morphGrid,
        savedLooksSec,
        F.h('div.sec-label', { text: `Full Browser Skins (${(F.STUDIO_THEMES || []).length})` }),
        themeGrid,
        F.h('div.sec-label', { text: 'Colors & Glow' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', {},
            F.h('span', { text: 'Mode' }),
            mkSeg([['dark', 'Dark'], ['light', 'Light'], ['system', 'Auto']], s.theme || 'dark', (v) => F.patchSettings({ theme: v })),
          ),
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '9px' } },
            accRow,
            F.h('div.studio-colors-row', {},
              F.h('span', { text: 'Primary' }), acc1In,
              F.h('span', { text: 'Secondary', style: { marginLeft: '8px' } }), acc2In,
            ),
          ),
          mkSlider('Ambient rim glow', {
            min: 0, max: 100, step: 5, val: st.glow ?? 0, fmt: (v) => `${v}%`,
            onLive: (g) => {
              document.documentElement.style.setProperty('--glow-alpha', (g / 100 * 0.48).toFixed(3));
              document.body.classList.toggle('glow-on', g > 5);
            },
            onCommit: (g) => F.patchSettings({ studio: { glow: g } }),
          }),
        ),
        F.h('div.sec-label', { text: 'Chrome Surface Material & Color Grading' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Surface texture / material' }),
            F.h('div.studio-chips', {},
              (F.CHROME_MATERIALS || []).map((m) => F.h(`button.studio-chip${(st.chromeMaterial || 'default') === m.id ? '.on' : ''}`, {
                text: m.name,
                onclick: () => F.patchSettings({ studio: { chromeMaterial: m.id } }),
              })),
            ),
          ),
          mkSlider('Glass blur strength', {
            min: 0, max: 40, step: 2, val: st.chromeBlur ?? 20, fmt: (v) => `${v}px`,
            onLive: (v) => document.documentElement.style.setProperty('--chrome-blur', `${v}px`),
            onCommit: (v) => F.patchSettings({ studio: { chromeBlur: v } }),
          }),
          mkSlider('Chrome saturation', {
            min: 40, max: 200, step: 5, val: st.chromeSat ?? 100, fmt: (v) => `${v}%`,
            onCommit: (v) => F.patchSettings({ studio: { chromeSat: v } }),
          }),
          mkSlider('Chrome hue shift', {
            min: 0, max: 360, step: 10, val: st.chromeHue ?? 0, fmt: (v) => `${v}°`,
            onCommit: (v) => F.patchSettings({ studio: { chromeHue: v } }),
          }),
        ),
        F.h('div.sec-label', { text: 'Custom Surface Overrides' }),
        F.h('div.sec-card', {},
          mkColorOverride('Window background', 'Override the entire shell backdrop color', st.customBgOn, st.customBg || '#0c0d12',
            (on) => F.patchSettings({ studio: { customBgOn: on } }),
            (v) => { document.documentElement.style.setProperty('--custom-bg', v); document.documentElement.style.setProperty('--shell-bg', v); },
            (v) => F.patchSettings({ studio: { customBgOn: true, customBg: v } })),
          mkColorOverride('Text & icons', 'Override primary typography color across Fray', st.customFgOn, st.customFg || '#f4f4f6',
            (on) => F.patchSettings({ studio: { customFgOn: on } }),
            (v) => document.documentElement.style.setProperty('--custom-fg', v),
            (v) => F.patchSettings({ studio: { customFgOn: true, customFg: v } })),
          mkColorOverride('Cards & popovers', 'Override surface tint for panels, tabs & menus', st.customSurfaceOn, st.customSurface || '#181922',
            (on) => F.patchSettings({ studio: { customSurfaceOn: on } }),
            (v) => document.documentElement.style.setProperty('--custom-surface', v),
            (v) => F.patchSettings({ studio: { customSurfaceOn: true, customSurface: v } })),
        ),
        F.h('div.sec-label', { text: 'Sidebar Gradient & Glass' }),
        gradGrid,
        activeGrad === 'custom' ? F.h('div.sec-card', {},
          F.h('div.grad-pickers', {},
            F.h('span', { text: 'Top', style: { fontSize: '12px', color: 'var(--fg-dim)' } }), cA,
            F.h('span', { text: 'Bottom', style: { fontSize: '12px', color: 'var(--fg-dim)', marginLeft: '6px' } }), cB,
          ),
          mkSlider('Gradient angle', {
            min: 0, max: 360, step: 5, val: s.sidebarGradAngle ?? 155, fmt: (v) => `${v}°`,
            onCommit: (v) => F.patchSettings({ sidebarGradient: 'custom', sidebarGradAngle: v }),
          }),
        ) : '',
        F.h('div.sec-card', {},
          mkSlider('Gradient strength', {
            min: 0.2, max: 1, step: 0.05, val: s.sidebarGradStrength ?? 0.9, fmt: (v) => `${Math.round(v * 100)}%`,
            onLive: (v) => document.documentElement.style.setProperty('--grad-opacity', String(v)),
            onCommit: (v) => F.patchSettings({ sidebarGradStrength: v }),
          }),
          mkToggle('Subtle gradient grain', s.sidebarGrain !== false, (v) => F.patchSettings({ sidebarGrain: v })),
          mkToggle('Translucent macOS glass', !!s.glass, (v) => F.patchSettings({ glass: v })),
        ),
      );
    } else if (tab === 'chrome') {
      // Total Browser UI / Chrome Customization!
      const fontChips = F.h('div.studio-chips');
      for (const f of F.FONTS || []) {
        fontChips.append(F.h(`button.studio-chip${(st.uiFont || 'system') === f.id ? '.on' : ''}`, {
          text: f.name,
          style: f.stack ? { fontFamily: f.stack } : {},
          onclick: () => F.patchSettings({ studio: { uiFont: f.id } }),
        }));
      }
      const customFontIn = F.h('input.studio-mini-in', {
        value: st.customFont || '',
        placeholder: 'Any installed Mac font (e.g. JetBrains Mono, Futura)…',
        style: { width: '100%' },
      });
      customFontIn.onchange = () => F.patchSettings({ studio: { uiFont: 'custom', customFont: customFontIn.value.trim() } });

      const splashTextIn = F.h('input.studio-mini-in', {
        value: st.splashText || 'FRAY',
        placeholder: 'FRAY',
        style: { width: '110px', textAlign: 'center', letterSpacing: '0.12em' },
      });
      splashTextIn.onchange = () => F.patchSettings({ studio: { splashText: splashTextIn.value.trim() || 'FRAY' } });

      const brandBadgeIn = F.h('input.studio-mini-in', {
        value: st.brandBadge || '',
        placeholder: 'e.g. HASAN OS, CYBERDECK…',
        style: { width: '150px' },
      });
      brandBadgeIn.onchange = () => F.patchSettings({ studio: { brandBadge: brandBadgeIn.value.trim() } });

      scroll.append(
        F.h('div.sec-label', { text: 'Window, Frame & Animated Borders' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Animated page frame border FX' }),
            F.h('div.studio-chips', {},
              (F.BORDER_FX || []).map((b) => F.h(`button.studio-chip${(st.borderFx || 'none') === b.id ? '.on' : ''}`, {
                text: b.name,
                onclick: () => F.patchSettings({ studio: { borderFx: b.id } }),
              })),
            ),
          ),
          F.h('div.sec-row', {},
            F.h('div', {}, F.h('span', { text: 'Custom OS / brand watermark' }), F.h('small', { text: 'Floating corner badge with your custom label' })),
            brandBadgeIn,
          ),
          F.h('div.sec-row', {}, F.h('span', { text: 'Tab bar layout' }), mkSeg([['vertical', 'Vertical'], ['horizontal', 'Horizontal']], s.tabLayout || 'vertical', (v) => F.patchSettings({ tabLayout: v }))),
          F.h('div.sec-row', {}, F.h('span', { text: 'Sidebar side' }), mkSeg([[false, 'Left'], [true, 'Right']], !!s.sidebarRight, (v) => F.patchSettings({ sidebarRight: v }))),
          mkSlider('Sidebar width', {
            min: 196, max: 360, step: 4, val: s.sidebarWidth || 256, fmt: (v) => `${v}px`,
            onLive: (v) => { document.documentElement.style.setProperty('--sb-w', `${v}px`); F.layout(); },
            onCommit: (v) => F.patchSettings({ sidebarWidth: v }),
          }),
          mkSlider('Frame padding', {
            min: 0, max: 18, step: 1, val: st.frameGap ?? 8, fmt: (v) => `${v}px`,
            onLive: (v) => { document.documentElement.style.setProperty('--gap', `${v}px`); F.layout(); },
            onCommit: (v) => F.patchSettings({ studio: { frameGap: v } }),
          }),
          mkSlider('Page frame corners', {
            min: 0, max: 24, step: 1, val: s.pageRadius ?? 12, fmt: (v) => `${v}px`,
            onLive: (v) => document.documentElement.style.setProperty('--radius', `${v}px`),
            onCommit: (v) => F.patchSettings({ pageRadius: v }),
          }),
          mkSlider('UI element corners', {
            min: 0, max: 18, step: 1, val: st.uiRadius ?? 10, fmt: (v) => `${v}px`,
            onLive: (v) => { document.documentElement.style.setProperty('--ui-rad', `${v}px`); document.body.classList.toggle('ui-sharp', v <= 5); },
            onCommit: (v) => F.patchSettings({ studio: { uiRadius: v } }),
          }),
          mkToggle('Floating page frame', s.floatingContent !== false, (v) => F.patchSettings({ floatingContent: v })),
          mkToggle('Auto-hide sidebar (compact)', !!s.compact, (v) => F.patchSettings({ compact: v })),
          mkToggle('Bookmarks bar', !!s.bookmarksBar, (v) => F.patchSettings({ bookmarksBar: v })),
        ),
        F.h('div.sec-label', { text: 'Tabs & Address Bar' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Active tab style' }),
            F.h('div.studio-chips', {},
              [['pill', 'Pill'], ['underline', 'Underline'], ['glowbar', 'Glow Bar'], ['minimal', 'Minimal'], ['outline', 'Outline'], ['glass-pill', 'Glass'], ['neon', 'Neon'], ['floating', '3D Float'], ['bracket', '[Bracket]']].map(([id, lbl]) =>
                F.h(`button.studio-chip${(st.tabStyle || 'pill') === id ? '.on' : ''}`, {
                  text: lbl,
                  onclick: () => F.patchSettings({ studio: { tabStyle: id } }),
                }),
              ),
            ),
          ),
          F.h('div.sec-row', {}, F.h('span', { text: 'Tab density' }), mkSeg([['compact', 'Slim'], ['default', 'Normal'], ['cozy', 'Cozy']], s.sidebarDensity || 'default', (v) => F.patchSettings({ sidebarDensity: v }))),
          F.h('div.sec-row', {}, F.h('span', { text: 'New tabs open at' }), mkSeg([[true, 'Top'], [false, 'Bottom']], s.tabs?.newTabTop !== false, (v) => F.patchSettings({ tabs: { newTabTop: v } }))),
          F.h('div.sec-row', {}, F.h('span', { text: 'Tab close button' }), mkSeg([['hover', 'Hover'], ['always', 'Always']], st.tabClose || 'hover', (v) => F.patchSettings({ studio: { tabClose: v } }))),
          mkToggle('Show tab favicons', st.showFavicons !== false, (v) => F.patchSettings({ studio: { showFavicons: v } })),
          mkToggle('Show tab titles', st.showTabTitles !== false, (v) => F.patchSettings({ studio: { showTabTitles: v } }), 'Turn off for a minimalist icon-only tab rail'),
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Address bar style' }),
            F.h('div.studio-chips', {},
              [['glass', 'Glass'], ['solid', 'Solid'], ['underline', 'Underline'], ['outline', 'Outline'], ['pill', 'Capsule'], ['neon', 'Neon'], ['terminal', 'Terminal']].map(([id, lbl]) =>
                F.h(`button.studio-chip${(st.urlBarStyle || 'glass') === id ? '.on' : ''}`, {
                  text: lbl,
                  onclick: () => F.patchSettings({ studio: { urlBarStyle: id } }),
                }),
              ),
            ),
          ),
          F.h('div.sec-row', {}, F.h('span', { text: 'URL alignment' }), mkSeg([['left', 'Left'], ['center', 'Center']], st.urlAlign || 'left', (v) => F.patchSettings({ studio: { urlAlign: v } }))),
          F.h('div.sec-row', {}, F.h('span', { text: 'URL display' }), mkSeg([[false, 'Clean'], [true, 'Full URL']], !!st.urlFull, (v) => F.patchSettings({ studio: { urlFull: v } }))),
        ),
        F.h('div.sec-label', { text: 'Show / Hide Toolbar Elements' }),
        F.h('div.sec-card', {},
          mkToggle('Navigation buttons (← → ↻ ⌂)', st.showNav !== false, (v) => F.patchSettings({ studio: { showNav: v } })),
          mkToggle('Favorites dock', st.showEssentials !== false, (v) => F.patchSettings({ studio: { showEssentials: v } })),
          mkToggle('Workspace switcher & header', st.showWorkspaces !== false, (v) => F.patchSettings({ studio: { showWorkspaces: v } })),
          mkToggle('Web AI button', st.showAiBtn !== false, (v) => F.patchSettings({ studio: { showAiBtn: v } })),
          mkToggle('Fray Autonomous AI button', st.showBrainBtn !== false, (v) => F.patchSettings({ studio: { showBrainBtn: v } })),
          mkToggle('Music player button', st.showMusicBtn !== false, (v) => F.patchSettings({ studio: { showMusicBtn: v } })),
          mkToggle('Extensions toolbar buttons', st.showExtBtn !== false, (v) => F.patchSettings({ studio: { showExtBtn: v } })),
          mkToggle('Shield badge in URL bar', st.showShieldBtn !== false, (v) => F.patchSettings({ studio: { showShieldBtn: v } })),
          mkToggle('Profile switcher button', st.showProfileBtn !== false, (v) => F.patchSettings({ studio: { showProfileBtn: v } })),
        ),
        F.h('div.sec-label', { text: 'Typography, Motion, Cursor & Splash' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Interface font' }),
            fontChips,
            st.uiFont === 'custom' ? customFontIn : '',
          ),
          mkSlider('UI text scale', {
            min: 85, max: 120, step: 5, val: st.uiScale ?? 100, fmt: (v) => `${v}%`,
            onLive: (v) => document.documentElement.style.setProperty('--ui-scale', (v / 100).toFixed(3)),
            onCommit: (v) => F.patchSettings({ studio: { uiScale: v } }),
          }),
          mkSlider('Letter spacing', {
            min: -2, max: 6, step: 1, val: st.letterSpacing ?? 0, fmt: (v) => `${v > 0 ? '+' : ''}${v}`,
            onLive: (v) => document.documentElement.style.setProperty('--ui-ls', `${(v * 0.01).toFixed(2)}em`),
            onCommit: (v) => F.patchSettings({ studio: { letterSpacing: v } }),
          }),
          F.h('div.sec-row', {}, F.h('span', { text: 'Animation speed' }), mkSeg([['instant', 'Off'], ['snappy', 'Fast'], ['smooth', 'Smooth'], ['relaxed', 'Slow']], st.animSpeed || 'smooth', (v) => F.patchSettings({ studio: { animSpeed: v } }))),
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Custom cursor style' }),
            F.h('div.studio-chips', {},
              (F.CURSORS || []).map((c) => F.h(`button.studio-chip${(st.cursor || 'native') === c.id ? '.on' : ''}`, {
                text: c.name,
                onclick: () => F.patchSettings({ studio: { cursor: c.id } }),
              })),
            ),
          ),
          st.cursor && st.cursor !== 'native' ? F.h('div.sec-row', {}, F.h('span', { text: 'Cursor size' }), mkSeg([['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']], st.cursorSize || 'md', (v) => F.patchSettings({ studio: { cursorSize: v } }))) : '',
          F.h('div.sec-row', {},
            F.h('div', {}, F.h('span', { text: 'Startup splash' }), F.h('small', { text: 'Animated reveal on launch' })),
            F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
              F.h('button.btn.xs', { text: 'Preview', onclick: () => F.playSplash?.(true) }),
              F.h('input.sb-switch', {
                type: 'checkbox', checked: !!st.splash,
                onchange: (e) => F.patchSettings({ studio: { splash: e.target.checked } }),
              }),
            ),
          ),
          F.h('div.sec-row', {}, F.h('span', { text: 'Splash wordmark' }), splashTextIn),
          mkToggle('Mouse gestures (right-click drag)', !!st.mouseGestures, (v) => F.patchSettings({ studio: { mouseGestures: v } }), 'Drag left/right to navigate, down-right to close tab'),
          F.h('div.sec-row', {},
            F.h('span', { text: 'Keyboard shortcuts' }),
            F.h('button.btn.sm', { text: 'Customize…', onclick: () => F.openKeybindingsModal?.() }),
          ),
        ),
      );
    } else if (tab === 'fx') {
      // 1) Homescreen Wallpapers, Video & Widgets
      const anims = [
        ['silk', 'Silk', 'linear-gradient(155deg,#242429,#0d0d0f)'],
        ['aurora', 'Aurora', 'linear-gradient(155deg,#0f3443,#34e89e)'],
        ['cybernet', 'Neural', 'linear-gradient(155deg,#13233d,#080a10)'],
        ['warp', 'Warp 3D', 'radial-gradient(circle at 50% 50%,#2563eb,#060814)'],
        ['lava', 'Lava', 'linear-gradient(145deg,#ec4899,#6366f1)'],
        ['hex', 'Hex Grid', 'linear-gradient(155deg,#162436,#08090e)'],
        ['radar', 'Radar', 'radial-gradient(circle at 50% 50%,#10b981,#060a0d)'],
        ['waves', 'Waves', 'linear-gradient(155deg,#2d1532,#0e0f1c)'],
        ['grid', 'Grid', 'linear-gradient(160deg,#122536,#0a0c12)'],
        ['matrix', 'Matrix', 'linear-gradient(160deg,#0e2919,#070b08)'],
        ['atmo', 'Atmo', 'linear-gradient(155deg,#232b42,#18272e,#211a26)'],
        ['stars', 'Stars', 'radial-gradient(circle at 30% 30%,#2d344c,#090a0f)'],
        ['tide', 'Tide', 'linear-gradient(160deg,#182438,#0a0d12)'],
        ['drift', 'Drift', 'linear-gradient(160deg,#252732,#0b0c10)'],
      ];
      const statics = [
        ['obsidian', 'Obsidian', 'linear-gradient(160deg,#1c1c20,#0d0d0f)'],
        ['mist', 'Mist', 'linear-gradient(160deg,#282e3b,#11141a)'],
        ['dusk', 'Dusk', 'linear-gradient(160deg,#30212c,#14131c)'],
        ['slate', 'Slate', 'linear-gradient(160deg,#162436,#0b1017)'],
        ['sand', 'Sand', 'linear-gradient(160deg,#2b241d,#110f0d)'],
        ['pine', 'Pine', 'linear-gradient(160deg,#14261e,#090f0c)'],
      ];
      const hasVideo = !!st.videoWallpaperUrl;
      const mkWpGrid = (list) => {
        const g = F.h('div.wp-mini-grid');
        list.forEach(([id, label, bg]) => {
          const b = F.h('button.wp-mini', {
            text: label, style: { background: bg },
            onclick: () => F.patchSettings({ home: { wallpaper: id, wallpaperUrl: '' }, studio: { videoWallpaperUrl: '' } }),
          });
          b.classList.toggle('sel', !hasVideo && hm.wallpaper === id);
          g.append(b);
        });
        return g;
      };
      const wpUrlIn = F.h('input.pv-search', {
        value: (hm.wallpaperUrl || '').startsWith('flux://userdata/') ? '' : (hm.wallpaperUrl || ''),
        placeholder: 'Image URL…',
        style: { margin: '0', flex: '1', minWidth: '0', height: '32px' },
      });
      const saveWpUrl = () => {
        const u = wpUrlIn.value.trim();
        F.patchSettings({ home: { wallpaper: u ? 'custom' : 'silk', wallpaperUrl: u }, studio: { videoWallpaperUrl: '' } });
      };
      wpUrlIn.onchange = saveWpUrl;
      wpUrlIn.onkeydown = (e) => { if (e.key === 'Enter') saveWpUrl(); };

      const greetIn = F.h('input.studio-mini-in', {
        value: hm.customGreeting || '',
        placeholder: 'Custom homescreen greeting (optional)…',
        style: { width: '100%' },
      });
      greetIn.onchange = () => F.patchSettings({ home: { customGreeting: greetIn.value.trim() } });

      // 2) Force Dark Pages
      const curHost = F.hostname(F.activeTab()?.url);
      const excl = st.forceDarkExclude || [];
      const curExcluded = curHost && excl.includes(curHost);
      const darkCard = F.h('div.sec-card', {},
        mkToggle('Force Dark Pages', !!st.forceDark, (v) => F.patchSettings({ studio: { forceDark: v } }), 'Auto-darkens light websites while preserving photos & video'),
        st.forceDark ? mkSlider('Force Dark contrast', {
          min: 80, max: 130, step: 5, val: st.forceDarkContrast ?? 100, fmt: (v) => `${v}%`,
          onCommit: (v) => F.patchSettings({ studio: { forceDarkContrast: v } }),
        }) : '',
        curHost ? F.h('div.sec-row', {},
          F.h('div', {},
            F.h('span', { text: curHost }),
            F.h('small', { text: curExcluded ? 'Excluded from Force Dark' : 'Force Dark active on this site' }),
          ),
          F.h('button.btn.sm', {
            text: curExcluded ? 'Re-enable' : 'Exclude Site',
            onclick: () => F.toggleForceDarkSite(curHost),
          }),
        ) : '',
      );
      const exclChips = excl.length ? F.h('div.studio-chips', { style: { marginBottom: '10px' } },
        excl.map((host) => F.h('button.studio-chip', {
          text: `${host} ×`, dataset: { tip: 'Remove exclusion' },
          onclick: () => F.toggleForceDarkSite(host),
        })),
      ) : null;

      // 3) Live Web Shaders & Page Rendering
      const curShader = st.shader || 'none';
      const shaderGrid = F.h('div.studio-shader-grid');
      for (const sh of F.SHADERS || []) {
        shaderGrid.append(F.h(`button.studio-shader-card${curShader === sh.id ? '.on' : ''}`, {
          onclick: () => F.patchSettings({ studio: { shader: sh.id } }),
        },
          F.h('strong', { text: sh.name }),
          F.h('small', { text: sh.desc }),
        ));
      }

      // 4) Live Custom Shell & Page CSS Editors
      const shellCssEl = F.h('textarea.studio-css-editor', {
        value: st.customShellCss || '',
        placeholder: '/* Style any element in Fray */\n#sidebar { }\n.tab.active { }',
        spellcheck: false,
      });
      const pageCssEl = F.h('textarea.studio-css-editor', {
        value: st.customPageCss || '',
        placeholder: '/* Global CSS injected into every website */\n::selection { background: #0a84ff; color: #fff; }',
        spellcheck: false,
      });

      // 5) Fray Mods (.fluxmod)
      const mods = st.mods || [];
      const modsHead = F.h('div.sec-label', {},
        F.h('span', { text: 'Fray Mods (.fluxmod)' }),
        F.h('div', { style: { display: 'flex', gap: '5px' } },
          F.h('button.btn.xs', { text: 'Export', onclick: () => F.exportCurrentMod?.() }),
          F.h('button.btn.xs.primary', { text: 'Import…', onclick: () => F.importModFile?.() }),
        ),
      );
      const STARTER_MODS = [
        { name: 'Cyberpunk Studio', desc: 'Neon magenta, grid wallpaper, glow tabs', config: { theme: 'dark', accent: '#ff2e93', home: { wallpaper: 'grid' }, studio: { skin: 'cyberpunk', tabStyle: 'glowbar', shader: 'crt' } } },
        { name: 'Zen Minimalist', desc: 'Clean slate, silk backdrop, underline tabs', config: { theme: 'dark', accent: '#71717a', home: { wallpaper: 'silk' }, studio: { skin: 'minimal', tabStyle: 'underline', shader: 'none' } } },
        { name: 'Midnight Writer', desc: 'Deep indigo, editorial serif, calm stars', config: { theme: 'dark', accent: '#6366f1', home: { wallpaper: 'stars' }, studio: { skin: 'midnight', uiFont: 'editorial', tabStyle: 'pill', shader: 'none' } } },
        { name: 'Retro Terminal', desc: 'Matrix rain, emerald green, mono font', config: { theme: 'dark', accent: '#10b981', home: { wallpaper: 'matrix' }, studio: { skin: 'matrix', uiFont: 'mono', tabStyle: 'outline', shader: 'scanlines' } } },
      ];
      const starterGrid = F.h('div.st-pack-grid', {},
        STARTER_MODS.map((m) => F.h('button.st-pack-card', {
          onclick: async () => { await F.applyModConfig?.(m.config); F.toast(`Applied "${m.name}" pack`, { icon: 'wand' }); },
        },
          F.h('strong', { text: m.name }),
          F.h('small', { text: m.desc }),
        )),
      );
      const modsBox = F.h('div', {}, starterGrid);
      if (!mods.length) {
        modsBox.append(F.h('div.sec-card', {},
          F.h('div.sec-row', {},
            F.h('small', { text: 'Package your entire Fray setup (colors, layout, tab/URL styles, typography, wallpaper, shaders, sounds & CSS) into a shareable .fluxmod bundle.' }),
          ),
        ));
      } else {
        for (const m of mods) {
          modsBox.append(F.h('div.mod-card', {},
            F.h('div.mod-meta', {},
              F.h('strong', { text: m.name || 'Fray Mod' }),
              F.h('small', { text: `by ${m.author || 'Fray User'}${m.config?.accent ? ` · ${m.config.accent}` : ''}` }),
            ),
            F.h('div.mod-acts', {},
              F.h('button.btn.xs', {
                text: 'Apply',
                onclick: async () => { await F.applyModConfig?.(m.config); F.toast(`Applied "${m.name}"`, { icon: 'wand' }); },
              }),
              F.h('button.ib.xs', {
                html: F.icon('trash'), dataset: { tip: 'Remove mod' },
                onclick: () => F.patchSettings({ studio: { mods: mods.filter((x) => x.id !== m.id) } }),
              }),
            ),
          ));
        }
      }

      scroll.append(
        F.h('div.sec-label', { text: 'Live Browser Particle Overlay & Mouse Trails' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Ambient browser particles' }),
            F.h('div.studio-chips', {},
              (F.SHELL_FX || []).map((fx) => F.h(`button.studio-chip${(st.shellFx || 'none') === fx.id ? '.on' : ''}`, {
                text: fx.name,
                onclick: () => F.patchSettings({ studio: { shellFx: fx.id } }),
              })),
            ),
          ),
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Interactive cursor trail FX' }),
            F.h('div.studio-chips', {},
              (F.CURSOR_TRAILS || []).map((tr) => F.h(`button.studio-chip${(st.cursorTrail || 'none') === tr.id ? '.on' : ''}`, {
                text: tr.name,
                onclick: () => F.patchSettings({ studio: { cursorTrail: tr.id } }),
              })),
            ),
          ),
        ),
        F.h('div.sec-label', { text: 'Homescreen Backdrops & Live Video' }),
        mkWpGrid(anims),
        mkWpGrid(statics),
        F.h('div', { style: { display: 'flex', gap: '6px', marginBottom: '8px' } },
          wpUrlIn,
          F.h('button.btn.sm', {
            text: 'Image…', style: { height: '32px' },
            onclick: async () => {
              const picked = await F.native.pickImage?.();
              if (picked) {
                await F.patchSettings({ home: { wallpaper: 'custom', wallpaperUrl: picked }, studio: { videoWallpaperUrl: '' } });
                F.toast('Wallpaper applied', { icon: 'wand' });
              }
            },
          }),
        ),
        F.h('div.sec-card', {},
          F.h('div.sec-row', {},
            F.h('div', {},
              F.h('span', { text: 'Live Video Wallpaper' }),
              F.h('small', { text: hasVideo ? 'Looping MP4 / WebM active' : 'Loop any MP4 or WebM on New Tab' }),
            ),
            F.h('div', { style: { display: 'flex', gap: '5px', flex: 'none' } },
              F.h('button.btn.sm', {
                text: hasVideo ? 'Change' : 'Choose…',
                onclick: async () => {
                  const picked = await F.native.pickVideo?.();
                  if (picked) { await F.patchSettings({ studio: { videoWallpaperUrl: picked } }); F.toast('Live video wallpaper active', { icon: 'film' }); }
                },
              }),
              hasVideo ? F.h('button.btn.sm', { text: 'Clear', onclick: () => F.patchSettings({ studio: { videoWallpaperUrl: '' } }) }) : '',
            ),
          ),
          mkSlider('Backdrop dimming', { min: 0, max: 0.8, step: 0.05, val: hm.dim ?? 0.15, fmt: (v) => `${Math.round(v * 100)}%`, onCommit: (v) => F.patchSettings({ home: { dim: v } }) }),
          mkSlider('Backdrop blur', { min: 0, max: 24, step: 1, val: hm.blur ?? 0, fmt: (v) => `${v}px`, onCommit: (v) => F.patchSettings({ home: { blur: v } }) }),
        ),
        F.h('div.sec-label', { text: 'Homescreen Style & Widgets' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', {}, F.h('span', { text: 'Search bar style' }), mkSeg([['glass', 'Glass'], ['pill', 'Pill'], ['minimal', 'Line'], ['outline', 'Box']], hm.searchStyle || 'glass', (v) => F.patchSettings({ home: { searchStyle: v } }))),
          F.h('div.sec-row', {}, F.h('span', { text: 'Shortcuts style' }), mkSeg([['squircle', 'Card'], ['circle', 'Circle'], ['minimal', 'Clean']], hm.shortcutStyle || 'squircle', (v) => F.patchSettings({ home: { shortcutStyle: v } }))),
          F.h('div.sec-row', {}, F.h('span', { text: 'Clock style' }), mkSeg([['thin', 'Thin'], ['medium', 'Bold'], ['mono', 'Mono']], hm.clockStyle || 'thin', (v) => F.patchSettings({ home: { clockStyle: v } }))),
          mkSlider('Clock size', { min: 70, max: 145, step: 5, val: hm.clockScale ?? 100, fmt: (v) => `${v}%`, onCommit: (v) => F.patchSettings({ home: { clockScale: v } }) }),
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '6px' } },
            F.h('span', { text: 'Custom greeting text' }),
            greetIn,
          ),
          mkToggle('24-hour clock', !!hm.clock24, (v) => F.patchSettings({ home: { clock24: v } })),
          mkToggle('Show seconds', !!hm.showSeconds, (v) => F.patchSettings({ home: { showSeconds: v } })),
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Visible homescreen widgets' }),
            F.h('div.studio-chips', {},
              [['clock', 'Clock'], ['search', 'Search'], ['shortcuts', 'Shortcuts'], ['calendar', 'Calendar'], ['weather', 'Weather'], ['news', 'News'], ['stats', 'Shield']].map(([k, lbl]) => {
                const on = (k === 'calendar' || k === 'news') ? hm.widgets?.[k] !== false : !!hm.widgets?.[k];
                return F.h(`button.studio-chip${on ? '.on' : ''}`, {
                  text: lbl,
                  onclick: () => F.patchSettings({ home: { widgets: { [k]: !on } } }),
                });
              }),
            ),
          ),
        ),
        F.h('div.sec-label', { text: 'Force Dark & Web Page Rendering' }),
        darkCard,
        exclChips || '',
        F.h('div.sec-card', {},
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Global website font override' }),
            F.h('div.studio-chips', {},
              (F.PAGE_FONTS || []).map((pf) => F.h(`button.studio-chip${(st.pageFont || 'default') === pf.id ? '.on' : ''}`, {
                text: pf.name,
                onclick: () => F.patchSettings({ studio: { pageFont: pf.id } }),
              })),
            ),
          ),
          mkSlider('Default web page zoom', {
            min: 75, max: 150, step: 5, val: st.defaultZoom ?? 100, fmt: (v) => `${v}%`,
            onCommit: (v) => F.patchSettings({ studio: { defaultZoom: v } }),
          }),
        ),
        F.h('div.sec-label', { text: 'Live GPU Web Shaders' }),
        shaderGrid,
        curShader !== 'none' ? F.h('div.sec-card', {},
          mkSlider('Shader intensity', {
            min: 0.15, max: 1, step: 0.05, val: st.shaderIntensity ?? 0.65, fmt: (v) => `${Math.round(v * 100)}%`,
            onCommit: (v) => F.patchSettings({ studio: { shaderIntensity: v } }),
          }),
        ) : '',
        F.h('div.sec-label', { text: 'Live Custom CSS (Full Control)' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
              F.h('span', { text: 'Browser UI (Shell) CSS' }),
              F.h('div', { style: { display: 'flex', gap: '4px' } },
                st.customShellCss ? F.h('button.btn.xs', { text: 'Clear', onclick: () => F.patchSettings({ studio: { customShellCss: '' } }) }) : '',
                F.h('button.btn.xs.primary', {
                  text: 'Apply',
                  onclick: async () => { await F.patchSettings({ studio: { customShellCss: shellCssEl.value } }); F.toast('Shell CSS applied', { icon: 'code' }); },
                }),
              ),
            ),
            shellCssEl,
          ),
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } },
              F.h('span', { text: 'Global Web Pages CSS' }),
              F.h('div', { style: { display: 'flex', gap: '4px' } },
                st.customPageCss ? F.h('button.btn.xs', { text: 'Clear', onclick: () => F.patchSettings({ studio: { customPageCss: '' } }) }) : '',
                F.h('button.btn.xs.primary', {
                  text: 'Apply',
                  onclick: async () => { await F.patchSettings({ studio: { customPageCss: pageCssEl.value } }); F.toast('Global Page CSS applied', { icon: 'code' }); },
                }),
              ),
            ),
            pageCssEl,
          ),
        ),
        modsHead,
        modsBox,
      );
    } else if (tab === 'sound') {
      const curPack = a.soundPack || (a.uiSounds ? 'minimal' : 'off');
      const packList = F.h('div.sec-card');
      for (const pk of F.audio.SOUND_PACKS || []) {
        const on = curPack === pk.id;
        packList.append(F.h(`div.sec-row.click${on ? '.on' : ''}`, {
          onclick: async () => {
            const onPack = pk.id !== 'off';
            await F.patchSettings({ audio: { soundPack: pk.id, uiSounds: onPack, ...(onPack ? { keySounds: true, tabSounds: true } : { keySounds: false, tabSounds: false, hoverSounds: false }) } });
            if (onPack) setTimeout(() => F.audio.key?.('char'), 20);
          },
        },
          F.h('div', {}, F.h('span', { text: pk.name }), F.h('small', { text: pk.desc })),
          on ? F.h('span', { text: 'Active', style: { fontSize: '11px', color: 'var(--accent)', fontWeight: '600' } }) : '',
        ));
      }

      const sfxVol = F.h('input.flux-range', {
        type: 'range', min: '0.1', max: '1', step: '0.05', value: String(a.sfxVolume ?? 0.55),
      });
      sfxVol.onchange = async () => {
        await F.patchSettings({ audio: { sfxVolume: parseFloat(sfxVol.value) } });
        F.audio.key?.('char');
      };

      const musicVol = F.h('input.flux-range', {
        type: 'range', min: '0', max: '1', step: '0.02', value: String(a.volume ?? 0.35),
      });
      musicVol.oninput = () => F.audio.setVolume(musicVol.value, false);
      musicVol.onchange = () => F.audio.setVolume(musicVol.value, true);

      const quickMusicCard = F.h('div.sec-card');
      for (const p of (F.audio.PRESETS || []).slice(0, 4)) {
        const on = F.audio.isPlaying && F.audio.current === p.id;
        quickMusicCard.append(F.h(`div.sec-row.click${on ? '.on' : ''}`, {
          onclick: () => { F.audio.toggle(p.id); renderBody(); },
        },
          F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px' } },
            F.h('span', { html: F.icon(on ? 'pause' : 'play'), style: { color: on ? 'var(--accent)' : 'var(--fg-dim)', display: 'grid' } }),
            F.h('div', {}, F.h('span', { text: p.title }), F.h('small', { text: p.desc })),
          ),
          on ? F.h('span', { text: F.audio.isDucked ? 'Ducked' : 'Playing', style: { fontSize: '11px', color: 'var(--accent)', fontWeight: '580' } }) : '',
        ));
      }

      const customSfxCard = F.h('div.sec-card');
      const csMap = a.customSounds || {};
      const csNames = a.customSoundNames || {};
      for (const slot of F.audio.CUSTOM_SLOTS || []) {
        const hasSrc = !!csMap[slot.id];
        customSfxCard.append(F.h('div.sec-row', {},
          F.h('div', { style: { minWidth: 0 } },
            F.h('span', { text: slot.label }),
            F.h('small', { text: hasSrc ? (csNames[slot.id] || 'Custom audio set') : slot.desc }),
          ),
          F.h('div', { style: { display: 'flex', gap: '4px', flexShrink: '0' } },
            hasSrc ? F.h('button.btn.xs', { text: 'Test', onclick: () => F.audio.testCustomSound(slot.id) }) : '',
            F.h('button.btn.xs', { text: hasSrc ? 'Change' : 'Upload…', onclick: () => F.audio.setCustomSound(slot.id) }),
            hasSrc ? F.h('button.ib.xs', { html: F.icon('x'), dataset: { tip: 'Clear' }, onclick: () => F.audio.clearCustomSound(slot.id) }) : '',
          ),
        ));
      }

      scroll.append(
        F.h('div.sec-label', { text: 'Interactive Sound Packs' }),
        packList,
        F.h('div.sec-label', { text: 'Trigger & Mix' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', {}, F.h('span', { text: 'Sound effects volume' }), sfxVol),
          mkToggle('Keyboard typing sounds', !!a.keySounds, (v) => F.patchSettings({ audio: { keySounds: v } }), 'Plays across Fray UI and web pages'),
          mkToggle('Tab open, close & switch', !!a.tabSounds, (v) => F.patchSettings({ audio: { tabSounds: v } })),
          mkToggle('Subtle button hover ticks', !!a.hoverSounds, (v) => F.patchSettings({ audio: { hoverSounds: v } })),
          F.h('div.sec-row', {},
            F.h('span', { text: 'Preview sound pack' }),
            F.h('button.btn.xs', { text: 'Play Chime', onclick: () => F.audio.ui?.('startup') }),
          ),
        ),
        F.h('div.sec-label', { text: 'Your Custom UI Sound Effects' }),
        customSfxCard,
        F.h('div.sec-label', {},
          F.h('span', { text: 'Adaptive Background Music' }),
          F.h('div', { style: { display: 'flex', gap: '4px' } },
            F.h('button.btn.xs', { text: 'Add File…', onclick: () => F.audio.addLocalFiles() }),
            F.h('button.btn.xs', { text: 'Full Player', onclick: () => F.panels.open('music') }),
          ),
        ),
        F.h('div.sec-card', {},
          mkToggle('Auto-duck during tab audio', a.adaptiveMusic !== false, (v) => {
            F.patchSettings({ audio: { adaptiveMusic: v } });
            setTimeout(() => F.audio.syncAdaptive?.(), 30);
          }, 'Fades background music whenever a video or call plays'),
          F.h('div.sec-row', {}, F.h('span', { text: 'Music volume' }), musicVol),
        ),
        quickMusicCard,
      );
    } else if (tab === 'system') {
      const ramValEl = F.h('strong', { text: '—' });
      const cpuValEl = F.h('strong', { text: '—' });
      const freeValEl = F.h('strong', { text: '—' });
      const ramBarFill = F.h('i', { style: { width: '0%' } });
      const statsWrap = F.h('div.limiter-stats', {},
        F.h('div.limiter-stat', {}, ramValEl, F.h('small', { text: 'Browser RAM' }), F.h('div.limiter-bar', {}, ramBarFill)),
        F.h('div.limiter-stat', {}, cpuValEl, F.h('small', { text: 'CPU Usage' })),
        F.h('div.limiter-stat', {}, freeValEl, F.h('small', { text: 'System Free' })),
      );

      const ramCap = lim.ramLimitMb || 2048;
      const netPresets = [[512, '512 KB/s'], [2048, '2 MB/s'], [10240, '10 MB/s'], [51200, '50 MB/s']];
      const netKbps = lim.netKbps || 10240;

      const hotList = F.h('div.sec-card', {},
        F.h('div.sec-row', {}, F.h('small', { text: 'Measuring live tab processes…' })),
      );

      const refreshMetrics = async () => {
        if (!pv.isConnected) return;
        const m = await F.native.limiterMetrics?.();
        if (!m || !pv.isConnected) return;
        ramValEl.textContent = m.totalBrowserRamMb >= 1024
          ? `${(m.totalBrowserRamMb / 1024).toFixed(2)} GB`
          : `${m.totalBrowserRamMb} MB`;
        cpuValEl.textContent = `${m.totalBrowserCpu}%`;
        freeValEl.textContent = `${m.systemFreeGb} GB`;
        const cap = F.settings?.limiter?.ramLimitMb || 2048;
        const pct = F.clamp(Math.round((m.totalBrowserRamMb / cap) * 100), 4, 100);
        ramBarFill.style.width = `${pct}%`;
        ramBarFill.classList.toggle('warn', !!F.settings?.limiter?.ramEnabled && pct >= 85);

        const byWc = m.byWcId || {};
        const awake = (F.tabs || []).filter((t) => !t.sleeping).map((t) => {
          const wv = F.viewOf(t);
          let wcId = null;
          try { wcId = wv?.getWebContentsId?.(); } catch { /* */ }
          const proc = wcId ? byWc[wcId] : null;
          return { tab: t, ramMb: proc?.ramMb || 0, cpu: proc?.cpuPct || 0 };
        }).sort((a, b) => (b.ramMb - a.ramMb) || (b.cpu - a.cpu));

        hotList.innerHTML = '';
        if (!awake.length) {
          hotList.append(F.h('div.sec-row', {}, F.h('small', { text: 'No active web tabs running.' })));
        } else {
          for (const item of awake.slice(0, 10)) {
            const t = item.tab;
            const isActive = t.id === F.activeId;
            hotList.append(F.h('div.hot-tab-row', {},
              F.favEl(t.url, t.favicon, 'fav'),
              F.h('div.hot-tab-meta', { onclick: () => F.activate(t.id) },
                F.h('div.r-title', { text: t.title || F.hostname(t.url) || 'Tab' }),
                F.h('small', { text: `${item.ramMb ? `${item.ramMb} MB` : 'Light'} · ${item.cpu}% CPU${isActive ? ' · Active' : ''}` }),
              ),
              F.h('div.hot-tab-acts', {},
                !isActive ? F.h('button.btn.xs', {
                  text: 'Sleep',
                  onclick: () => { F.sleepTab(t); F.changed(); setTimeout(refreshMetrics, 150); },
                }) : '',
                F.h('button.ib.xs', {
                  html: F.icon('x'), dataset: { tip: 'Kill tab' },
                  onclick: () => { F.closeTab(t.id); setTimeout(refreshMetrics, 150); },
                }),
              ),
            ));
          }
        }
      };

      const panicUrlIn = F.h('input.pv-search', {
        value: panic.url || 'https://en.wikipedia.org/wiki/Main_Page',
        placeholder: 'Safe tab URL…',
        style: { margin: '0', width: '100%', height: '32px' },
      });
      panicUrlIn.onchange = () => F.patchSettings({ panic: { url: panicUrlIn.value.trim() || 'https://en.wikipedia.org/wiki/Main_Page' } });

      const curEng = (s.searchEngine && s.searchEngine !== 'flux') ? s.searchEngine : 'google';
      const engChips = F.h('div.studio-chips', {},
        [['google', 'Google'], ['duckduckgo', 'DuckDuckGo'], ['brave', 'Brave'], ['startpage', 'Startpage'], ['ecosia', 'Ecosia'], ['bing', 'Bing']].map(([id, lbl]) =>
          F.h(`button.studio-chip${curEng === id ? '.on' : ''}`, {
            text: lbl,
            onclick: () => F.patchSettings({ searchEngine: id }),
          }),
        ),
      );

      scroll.append(
        F.h('div.sec-label', { text: 'Live Resource Telemetry' }),
        statsWrap,
        F.h('div.sec-label', { text: 'RAM, CPU & Network Limiter' }),
        F.h('div.sec-card', {},
          mkToggle('RAM Limiter', !!lim.ramEnabled, (v) => F.patchSettings({ limiter: { ramEnabled: v } }), 'Auto-sleeps idle tabs above memory cap'),
          mkSlider('RAM cap', {
            min: 512, max: 8192, step: 128, val: ramCap,
            fmt: (v) => (v >= 1024 ? `${(v / 1024).toFixed(1)} GB` : `${v} MB`),
            onCommit: (v) => F.patchSettings({ limiter: { ramLimitMb: v } }),
          }),
          F.h('div.sec-row', {},
            F.h('div', {},
              F.h('span', { text: 'CPU Saver' }),
              F.h('small', { text: lim.cpuMode === 'strict' ? 'Sleeps idle tabs after 2 min' : lim.cpuMode === 'eco' ? 'Sleeps idle tabs after 6 min' : 'No automatic idle sleep' }),
            ),
            mkSeg([['off', 'Off'], ['eco', 'Eco'], ['strict', 'Strict']], lim.cpuMode || 'off', (v) => F.patchSettings({ limiter: { cpuMode: v } })),
          ),
          mkToggle('Network Bandwidth Limiter', !!lim.netEnabled, (v) => F.patchSettings({ limiter: { netEnabled: v } }), 'Caps download & upload throughput across tabs'),
          lim.netEnabled ? F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            F.h('span', { text: 'Throughput ceiling' }),
            F.h('div.studio-chips', {},
              netPresets.map(([kb, lbl]) => F.h(`button.studio-chip${netKbps === kb ? '.on' : ''}`, {
                text: lbl,
                onclick: () => F.patchSettings({ limiter: { netKbps: kb } }),
              })),
            ),
          ) : '',
        ),
        F.h('div.sec-label', {},
          F.h('span', { text: 'Hot Tabs Killer' }),
          F.h('button.btn.xs', { text: 'Sleep Idle', onclick: () => { F.sleepInactive(); setTimeout(refreshMetrics, 200); } }),
        ),
        hotList,
        F.h('div.sec-label', { text: 'Panic Button (⌘⇧X / F12)' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '6px' } },
            F.h('span', { text: 'Safe destination URL' }),
            panicUrlIn,
          ),
          mkToggle('Mute & pause all audio/video', panic.muteAll !== false, (v) => F.patchSettings({ panic: { muteAll: v } })),
          F.h('div.sec-row', {},
            F.h('small', { text: 'Press once to hide & mute everything. Press again to restore.' }),
            F.h(`button.btn.sm${F.isPanicActive?.() ? '.primary' : ''}`, {
              text: F.isPanicActive?.() ? 'Restore' : 'Trigger',
              onclick: () => { F.togglePanic?.(); renderBody(); },
            }),
          ),
        ),
        F.h('div.sec-label', { text: 'Privacy, Containers & Cloud Sync' }),
        F.h('div.sec-card', {},
          mkToggle('Fingerprint Shield', s.privacy?.fingerprintShield !== false, (v) => F.patchSettings({ privacy: { fingerprintShield: v } }), 'Adds subtle canvas readback jitter to block tracking'),
          mkToggle('Cookie Auto-Destruct on Tab Close', !!s.privacy?.cookieAutoDestruct, (v) => F.patchSettings({ privacy: { cookieAutoDestruct: v } }), 'Clears site cookies when its last tab closes'),
          F.h('div.sec-row', {},
            F.h('div', {}, F.h('span', { text: 'Fray Cloud Sync' }), F.h('small', { text: 'Sync bookmarks, workspaces & settings via Firebase' })),
            F.h('div', { style: { display: 'flex', gap: '5px', flex: 'none' } },
              F.h('button.btn.xs', { text: 'Push', onclick: () => F.cloudSyncPush?.() }),
              F.h('button.btn.xs', { text: 'Pull', onclick: () => F.cloudSyncPull?.() }),
            ),
          ),
        ),
        (() => {
          const rules = Array.isArray(s.workspaceRules) ? s.workspaceRules : [];
          const domIn = F.h('input.pv-search', { placeholder: 'Domain (e.g. github.com)', style: { margin: '0', flex: '1', height: '30px' } });
          const wsSel = F.h('select.st-sel', { style: { height: '30px', maxWidth: '115px' } },
            F.workspaces.map((w) => F.h('option', { value: w.id, text: w.name })),
          );
          const addRule = () => {
            const dom = domIn.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
            if (!dom || !wsSel.value) return;
            const next = [...rules.filter((r) => r.domain !== dom), { domain: dom, wsId: wsSel.value }];
            F.setSetting('workspaceRules', next);
            renderBody();
          };
          domIn.onkeydown = (e) => { if (e.key === 'Enter') addRule(); };
          const card = F.h('div.sec-card', {},
            F.h('div.sec-row', { style: { gap: '6px' } }, domIn, wsSel, F.h('button.btn.xs.primary', { text: 'Add', onclick: addRule })),
          );
          for (const r of rules) {
            const w = F.workspaces.find((x) => x.id === r.wsId);
            card.append(F.h('div.sec-row', {},
              F.h('span', { text: `${r.domain} → ${w?.name || 'Workspace'}` }),
              F.h('button.ib.xs', { html: F.icon('x'), onclick: () => { F.setSetting('workspaceRules', rules.filter((x) => x.domain !== r.domain)); renderBody(); } }),
            ));
          }
          return F.h('div', {}, F.h('div.sec-label', { text: 'Smart Workspace Auto-Routing' }), card);
        })(),
        (() => {
          const presets = Array.isArray(s.splitPresets) ? s.splitPresets : [];
          if (!presets.length) return '';
          const card = F.h('div.sec-card', {},
            presets.map((p) => F.h('div.sec-row', {},
              F.h('div', {}, F.h('span', { text: p.name }), F.h('small', { text: `${p.urls?.length || 0} panes · ${p.layout || 'cols'}` })),
              F.h('div', { style: { display: 'flex', gap: '4px', flex: 'none' } },
                F.h('button.btn.xs', { text: 'Open', onclick: () => F.openSplitPreset?.(p) }),
                F.h('button.ib.xs', { html: F.icon('trash'), onclick: () => { F.setSetting('splitPresets', presets.filter((x) => x.id !== p.id)); renderBody(); } }),
              ),
            )),
          );
          return F.h('div', {}, F.h('div.sec-label', { text: 'Saved Split-View Presets' }), card);
        })(),
        F.h('div.sec-label', { text: 'Default Search Engine' }),
        F.h('div.sec-card', {},
          F.h('div.sec-row', { style: { flexDirection: 'column', alignItems: 'stretch', gap: '7px' } },
            engChips,
          ),
        ),
      );

      refreshMetrics();
      state.limiterTimer = setInterval(refreshMetrics, 2500);
    }

    pv.append(head, seg, scroll);
    bodyEl.append(pv);
  }

  // ═══════════════════ FOCUS TIMER (POMODORO) ═══════════════════
  const timerState = { remaining: 25 * 60, total: 25 * 60, running: false, endAt: 0, interval: 0 };
  function fmtTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function updateTimerUi() {
    const clockEl = $('#focus-timer-clock');
    if (clockEl) clockEl.textContent = fmtTimer(timerState.remaining);
    const mBtn = $('#btn-music');
    if (mBtn) {
      let badge = mBtn.querySelector('.foot-timer-badge');
      if (timerState.running) {
        if (!badge) { badge = F.h('span.foot-timer-badge'); mBtn.append(badge); }
        badge.textContent = `${Math.max(1, Math.ceil(timerState.remaining / 60))}m`;
      } else if (badge) badge.remove();
    }
  }
  F.focusTimer = {
    start(mins) {
      if (typeof mins === 'number') { timerState.total = mins * 60; timerState.remaining = mins * 60; }
      if (timerState.remaining <= 0) timerState.remaining = timerState.total;
      if (timerState.running) return;
      timerState.running = true;
      timerState.endAt = Date.now() + timerState.remaining * 1000;
      clearInterval(timerState.interval);
      timerState.interval = setInterval(() => {
        timerState.remaining = Math.max(0, Math.ceil((timerState.endAt - Date.now()) / 1000));
        updateTimerUi();
        if (timerState.remaining <= 0) {
          clearInterval(timerState.interval);
          timerState.running = false;
          timerState.endAt = 0;
          updateTimerUi();
          F.audio.chime?.();
          F.toast('Focus session complete', { icon: 'clock' });
          if (state.open && state.active === 'music') renderBody();
        }
      }, 250);
      updateTimerUi();
      if (state.open && state.active === 'music') renderBody();
    },
    pause() {
      if (timerState.running && timerState.endAt) {
        timerState.remaining = Math.max(0, Math.ceil((timerState.endAt - Date.now()) / 1000));
      }
      timerState.running = false;
      timerState.endAt = 0;
      clearInterval(timerState.interval);
      updateTimerUi();
      if (state.open && state.active === 'music') renderBody();
    },
    reset(mins) {
      this.pause();
      if (typeof mins === 'number') timerState.total = mins * 60;
      timerState.remaining = timerState.total;
      updateTimerUi();
      if (state.open && state.active === 'music') renderBody();
    },
  };

  // ═══════════════════ MUSIC & SOUNDSCAPES ═══════════════════
  F.on('audio', () => {
    if (state.open && (state.active === 'music' || (state.active === 'look' && state.studioTab === 'sound'))) renderBody();
  });
  function renderMusic() {
    const pv = F.h('div.pv');
    const a = F.settings.audio || { active: 'off', volume: 0.35, uiSounds: false, tracks: [] };
    const head = F.h('div.pv-head', {},
      F.h('h3', { html: `${F.icon('music')}<span>Music & Focus</span>` }),
      F.audio.isPlaying ? F.h('button.btn.sm', { text: 'Stop', onclick: () => F.audio.stop() }) : '',
    );

    const scroll = F.h('div.pv-scroll');

    const volSlider = F.h('input.flux-range', { type: 'range', min: '0', max: '1', step: '0.02', value: String(a.volume ?? 0.35) });
    volSlider.oninput = () => F.audio.setVolume(volSlider.value, false);
    volSlider.onchange = () => F.audio.setVolume(volSlider.value, true);
    const duckCb = F.h('input.sb-switch', { type: 'checkbox', checked: a.adaptiveMusic !== false });
    duckCb.onchange = () => { F.patchSettings({ audio: { adaptiveMusic: duckCb.checked } }); setTimeout(() => F.audio.syncAdaptive?.(), 30); };
    const packName = (F.audio.SOUND_PACKS || []).find((x) => x.id === (a.soundPack || (a.uiSounds ? 'minimal' : 'off')))?.name || 'Silent';

    const timerCard = F.h('div.sec-card', {},
      F.h('div.timer-card', {},
        F.h('div', {},
          F.h('div.timer-clock#focus-timer-clock', { text: fmtTimer(timerState.remaining) }),
          F.h('small', { text: timerState.running ? 'Focus session active' : 'Pomodoro focus timer', style: { fontSize: '11px', color: 'var(--fg-faint)' } }),
        ),
        F.h('div', { style: { display: 'flex', gap: '5px' } },
          F.h(`button.btn.sm${timerState.running ? '' : '.primary'}`, {
            text: timerState.running ? 'Pause' : 'Start',
            onclick: () => (timerState.running ? F.focusTimer.pause() : F.focusTimer.start()),
          }),
          F.h('button.btn.sm', { text: 'Reset', onclick: () => F.focusTimer.reset() }),
        ),
      ),
      F.h('div.timer-presets', {},
        [5, 15, 25, 45].map((m) => F.h('button.btn.sm', {
          text: `${m}m`,
          onclick: () => F.focusTimer.reset(m),
        })),
      ),
    );

    scroll.append(
      F.h('div.sec-label', { text: 'Focus Timer' }),
      timerCard,
      F.h('div.sec-card', {},
        F.h('div.sec-row', {}, F.h('span', { text: 'Volume' }), volSlider),
        F.h('label.sec-row.click', {},
          F.h('div', {}, F.h('span', { text: 'Adaptive ducking' }), F.h('small', { text: 'Auto-pauses when tabs play video or audio' })),
          duckCb,
        ),
        F.h('div.sec-row.click', { onclick: () => F.panels.open('studio:sound') },
          F.h('div', {}, F.h('span', { text: 'Sound Packs' }), F.h('small', { text: `Active: ${packName}` })),
          F.h('button.btn.xs', { text: 'Configure' }),
        ),
      ),
    );

    scroll.append(F.h('div.sec-label', { text: 'Ambient Soundscapes' }));
    const presetCard = F.h('div.sec-card');
    for (const p of F.audio.PRESETS) {
      const on = F.audio.isPlaying && F.audio.current === p.id;
      const row = F.h('div.sec-row.click', { onclick: () => F.audio.toggle(p.id) },
        F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 } },
          F.h('span', { html: F.icon(on ? 'pause' : 'play'), style: { color: on ? 'var(--accent)' : 'var(--fg-dim)', display: 'grid' } }),
          F.h('div', {}, F.h('span', { text: p.title }), F.h('small', { text: p.desc })),
        ),
        on ? F.h('span', { text: 'Playing', style: { fontSize: '11px', color: 'var(--accent)', fontWeight: '550' } }) : '',
      );
      row.classList.toggle('on', on);
      presetCard.append(row);
    }
    scroll.append(presetCard);

    scroll.append(
      F.h('div.sec-label', {},
        F.h('span', { text: 'Custom Music' }),
        F.h('div', { style: { display: 'flex', gap: '4px' } },
          F.h('button.btn.sm', { text: 'Add File', onclick: () => F.audio.addLocalFiles() }),
          F.h('button.btn.sm', { text: 'Add URL', onclick: () => F.audio.addStreamUrl() }),
        ),
      ),
    );

    const tracks = a.tracks || [];
    if (!tracks.length) {
      scroll.append(F.h('div.sec-card', {},
        F.h('div.sec-row', {}, F.h('small', { text: 'Import local MP3, WAV, M4A, or FLAC files, or paste a radio stream URL to play in the background.' })),
      ));
    } else {
      const customCard = F.h('div.sec-card');
      for (const tr of tracks) {
        const key = `custom:${tr.id}`;
        const on = F.audio.isPlaying && F.audio.current === key;
        const row = F.h('div.sec-row.click', { onclick: () => F.audio.toggle(key) },
          F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1' } },
            F.h('span', { html: F.icon(on ? 'pause' : 'play'), style: { color: on ? 'var(--accent)' : 'var(--fg-dim)', display: 'grid' } }),
            F.h('div', { style: { minWidth: 0 } }, F.h('div.r-title', { text: tr.title }), F.h('small', { text: (tr.src.startsWith('file:') || tr.src.startsWith('flux://userdata/')) ? 'Local audio' : F.hostname(tr.src) || 'Stream' })),
          ),
          F.h('button.ib.xs', { html: F.icon('x'), dataset: { tip: 'Remove' }, onclick: (e) => { e.stopPropagation(); F.audio.removeTrack(tr.id); } }),
        );
        row.classList.toggle('on', on);
        customCard.append(row);
      }
      scroll.append(customCard);
    }

    pv.append(head, scroll);
    bodyEl.append(pv);
  }

  // ═══════════════════ UNIVERSAL AI SIDEBAR (ANY AI + USER SIGN-IN) ═══════════════════
  function renderAi() {
    const svcId = F.settings?.ai?.sidebarService || 'chatgpt';
    const list = allAiServices();

    // Top service switcher bar
    const bar = F.h('div.ai-web-bar');
    const pills = F.h('div.ai-pills');
    const selectSvc = async (id) => {
      await F.patchSettings({ ai: { sidebarService: id } });
      renderBody();
    };

    for (const s of list) {
      const b = F.h('button.ai-pill', { text: s.name, onclick: () => selectSvc(s.id) });
      b.classList.toggle('on', svcId === s.id);
      if (s.custom) {
        b.oncontextmenu = async (e) => {
          e.preventDefault();
          const pick = await F.native.menu([{ id: 'rm', label: `Remove ${s.name}` }]);
          if (pick === 'rm') {
            state.aiViews.get(s.id)?.remove();
            state.aiViews.delete(s.id);
            const next = (F.settings.ai.customServices || []).filter((c) => c.id !== s.rawId);
            await F.patchSettings({ ai: { customServices: next, sidebarService: svcId === s.id ? 'chatgpt' : svcId } });
            renderBody();
          }
        };
      }
      pills.append(b);
    }

    const openAddCustomAi = async () => {
      const url = await F.prompt('Add Custom AI to Sidebar', { sub: 'Enter any AI web app URL (e.g. poe.com, copilot.microsoft.com, huggingface.co/chat).', placeholder: 'https://…', ok: 'Next' });
      if (!url || !url.trim()) return;
      const full = F.toUrl(url.trim());
      const name = await F.prompt('AI Name', { value: F.hostname(full).split('.')[0] || 'Custom AI', ok: 'Add' });
      const item = { id: F.uid(), name: (name || 'Custom AI').trim(), url: full };
      const next = [...(F.settings.ai.customServices || []), item];
      await F.patchSettings({ ai: { customServices: next, sidebarService: `custom:${item.id}` } });
      renderBody();
    };

    const curSvc = list.find((x) => x.id === svcId) || AI_SERVICES[0];
    const moreBtn = F.h('button.ib.xs', {
      html: F.icon('more'),
      dataset: { tip: 'AI options' },
      onclick: async () => {
        const pick = await F.native.menu([
          { id: 'reload', label: `Reload ${curSvc.name}` },
          { id: 'tab', label: `Open ${curSvc.name} in Main Tab` },
          { id: 'ext', label: `Open ${curSvc.name} in System Browser` },
          { type: 'separator' },
          { id: 'add', label: 'Add Custom AI Website…' },
        ]);
        if (pick === 'reload') state.aiViews.get(curSvc.id)?.reload();
        else if (pick === 'tab') F.createTab(state.aiViews.get(curSvc.id)?.getURL?.() || curSvc.url);
        else if (pick === 'ext') { F.native.openExternal(state.aiViews.get(curSvc.id)?.getURL?.() || curSvc.url); F.toast('Opened in system browser', { icon: 'external' }); }
        else if (pick === 'add') openAddCustomAi();
      },
    });
    bar.append(pills, moreBtn);
    bodyEl.prepend(bar);

    // Live Always-On Screen Broadcast strip
    const ctxBar = F.h('div.ai-ctx-bar#ai-ctx-bar');
    bar.after(ctxBar);

    let wv = state.aiViews.get(curSvc.id);
    if (!wv) {
      wv = document.createElement('webview');
      wv.setAttribute('partition', F.partition);
      wv.setAttribute('allowpopups', '');
      wv.src = curSvc.url;
      wv.style.cssText = 'flex:1;width:100%;height:100%;display:flex;border:0;';
      bodyEl.append(wv);
      state.aiViews.set(curSvc.id, wv);
    } else {
      wv.style.display = 'flex';
    }
    updateAiCtxBar(ctxBar, curSvc.id);
    return;
  }

  async function updateAiCtxBar(barEl = $('#ai-ctx-bar'), svcId = F.settings?.ai?.sidebarService || 'chatgpt') {
    if (!barEl || !barEl.isConnected) return;
    const t = F.activeTab();
    const wcId = t ? F.wcIdOf(t) : null;
    const label = t ? (F.hostname(t.url) || t.title || 'Home') : 'Screen';
    const snap = wcId ? await F.native.screenSnap(wcId, false) : null;
    if (!barEl.isConnected) return;

    barEl.innerHTML = '';

    const thumbBtn = F.h('button.ai-ctx-thumb', {
      dataset: { tip: `Preview (${label}) — click to broadcast screenshot to AI` },
      onclick: () => broadcastScreenToActiveAi({ silent: false }),
    }, snap ? F.h('img', { src: snap, alt: '' }) : F.h('span', { html: F.icon('camera') }));

    const siteTag = F.h('span.ai-ctx-site', { text: label, title: t?.url || label });

    const pageBtn = F.h('button.ai-ctx-btn', {
      text: '+ Text',
      dataset: { tip: 'Insert current webpage text into AI prompt' },
      onclick: async () => {
        const cur = F.activeTab();
        if (!cur) return;
        const txt = await F.extractPageText(cur);
        const payload = `Here is what is on my screen right now:\nTitle: ${cur.title}\nURL: ${cur.url}\n\n${txt.slice(0, 6000)}\n\n`;
        navigator.clipboard.writeText(payload);
        const ok = await insertTextIntoWebAi(state.aiViews.get(svcId), payload);
        F.toast(ok ? 'Page text inserted into chat' : 'Page text copied — press ⌘V', { icon: 'check' });
      },
    });

    const sendBtn = F.h('button.ai-ctx-btn.primary', {
      text: 'Broadcast',
      dataset: { tip: 'Push live screenshot of your active screen to AI' },
      onclick: () => broadcastScreenToActiveAi({ silent: false }),
    });

    barEl.append(thumbBtn, siteTag, F.h('div.ai-ctx-acts', {}, pageBtn, sendBtn));
  }

  let lastBroadcastKey = '';
  let broadcastTimer = 0;

  async function focusWebAiComposer(wv) {
    if (!wv) return null;
    try {
      return await wv.executeJavaScript(`(() => {
        const sels = [
          '#prompt-textarea',
          'textarea[data-testid]',
          'div.ProseMirror[contenteditable="true"]',
          'rich-textarea [contenteditable="true"]',
          '.ql-editor[contenteditable="true"]',
          '[contenteditable="true"][role="textbox"]',
          'textarea[placeholder]',
          'div[contenteditable="true"]',
          'textarea'
        ];
        const queryAllDeep = (root, sel) => {
          const out = [...root.querySelectorAll(sel)];
          for (const el of root.querySelectorAll('*')) {
            if (el.shadowRoot) out.push(...queryAllDeep(el.shadowRoot, sel));
          }
          return out;
        };
        let el = null;
        for (const s of sels) {
          const found = queryAllDeep(document, s).find((n) => {
            const r = n.getBoundingClientRect();
            return r.width > 20 && r.height > 12;
          });
          if (found) { el = found; break; }
        }
        if (!el) return null;
        el.scrollIntoView?.({ block: 'nearest' });
        el.focus();
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + Math.min(r.width * 0.5, 80)), y: Math.round(r.top + r.height * 0.5) };
      })()`);
    } catch { return null; }
  }

  async function broadcastScreenToActiveAi({ silent = false } = {}) {
    if (!state.open || state.active !== 'ai') return;
    const t = F.activeTab();
    const wcId = t ? F.wcIdOf(t) : null;
    if (!t || !wcId) return;
    const svcId = F.settings?.ai?.sidebarService || 'chatgpt';
    const list = allAiServices();
    const curSvc = list.find((x) => x.id === svcId) || AI_SERVICES[0];
    const wv = state.aiViews.get(curSvc.id);
    if (!wv) return;
    let dstWcId = null;
    try { dstWcId = wv.getWebContentsId(); } catch { return; }
    if (!dstWcId) return;

    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    try { wv.focus(); } catch { /* */ }
    const pt = await focusWebAiComposer(wv);
    if (!pt && silent) return;
    await new Promise((r) => setTimeout(r, 70));

    const res = await F.native.aiPasteScreen?.({ srcWcId: wcId, dstWcId, x: pt?.x, y: pt?.y });
    if (res?.dataUrl) {
      const thumb = $('#ai-ctx-bar .ai-ctx-thumb');
      if (thumb) thumb.innerHTML = `<img src="${res.dataUrl}" alt="">`;
    }
    if (!silent) {
      if (res?.ok) F.toast(`Uploaded live screen to ${curSvc.name}`, { icon: 'camera' });
      else F.toast(`Could not upload screen to ${curSvc.name}`, { icon: 'camera' });
    }
  }

  // Auto-update the AI context thumbnail when switching tabs
  F.on('active', () => {
    if (state.open && state.active === 'ai') {
      const barEl = $('#ai-ctx-bar');
      if (barEl) setTimeout(() => updateAiCtxBar(barEl, F.settings?.ai?.sidebarService || 'chatgpt'), 180);
    }
  });

  function chip(label, onclick) {
    return F.h('button.chip', { text: label, onclick });
  }

  function aiMsgEl(m) {
    if (m.role === 'user') {
      const el = F.h('div.msg.user');
      if (m.ctx) el.append(F.h('span.ctx', { text: `Reading ${m.ctx}` }));
      el.append(document.createTextNode(m.content));
      return el;
    }
    const el = F.h('div.msg.bot', { dataset: { mid: m.id } });
    const who = F.h('div.who', { html: `${F.icon('sparkles')}<span>Fray AI</span>` });
    const body = F.h('div.bot-body');
    if (m.error === 'NO_KEY') {
      body.innerHTML = `<p class="err">No API key set for <b>${F.esc(F.settings.ai.provider)}</b> yet.</p>`;
      body.append(F.h('button.btn.sm.primary', { text: 'Configure AI in Settings', onclick: () => F.createTab('flux://settings/#ai') }));
    } else if (m.error) {
      body.innerHTML = `<p class="err">${F.esc(m.error)}</p>`;
    } else {
      body.innerHTML = F.md(m.content) + (m.streaming ? '<span class="cursor"></span>' : '');
      body.querySelectorAll('a[data-link]').forEach((a) => {
        a.onclick = (e) => { e.preventDefault(); F.createTab(a.getAttribute('href')); };
      });
    }
    el.append(who, body);
    if (!m.streaming && !m.error && m.content) {
      el.append(F.h('div.msg-actions', {},
        F.h('button.ib.xs', { html: F.icon('flux'), dataset: { tip: 'Continue in Fray Autonomous AI' }, onclick: () => F.fluxAgent?.run(`Continue or act on this:\n\n${m.content}`) }),
        F.h('button.ib.xs', { html: F.icon('copy'), dataset: { tip: 'Copy' }, onclick: () => { navigator.clipboard.writeText(m.content); F.toast('Copied', { icon: 'copy' }); } }),
        F.h('button.ib.xs', { html: F.icon('note'), dataset: { tip: 'Save to Notes' }, onclick: () => F.panels.addNoteText(m.content, F.activeTab()?.url) }),
      ));
    }
    return el;
  }

  async function sendAi(prompt, { forcePage = false } = {}) {
    if (state.aiStreamId) F.native.aiCancel(state.aiStreamId);
    const active = F.activeTab();
    const usePage = (forcePage || F.settings.ai.pageContext) && active && /^https?:/.test(active.url);
    let pageText = '';
    if (usePage) {
      pageText = await F.extractPageText(active);
    }
    const userMsg = { id: F.uid(), role: 'user', content: prompt, ctx: usePage ? F.hostname(active.url) : null };
    const botId = F.uid();
    const botMsg = { id: botId, role: 'assistant', content: '', streaming: true };
    state.aiMsgs.push(userMsg, botMsg);
    state.aiStreamId = botId;
    if (state.open && state.active === 'ai') renderBody();

    // Build payload
    const history = state.aiMsgs.slice(0, -1).map((m, idx, arr) => {
      let content = m.content;
      if (idx === arr.length - 1 && pageText) {
        content = `Current webpage:\nTitle: ${active.title}\nURL: ${active.url}\n\nContent:\n${pageText.slice(0, 14000)}\n\nUser request:\n${m.content}`;
      }
      return { role: m.role, content };
    });
    F.native.aiStream(botId, history);
  }

  F.native.onAiChunk(({ id, delta }) => {
    const m = state.aiMsgs.find((x) => x.id === id);
    if (!m) return;
    m.content += delta;
    const node = bodyEl.querySelector(`[data-mid="${id}"] .bot-body`);
    if (node) {
      node.innerHTML = F.md(m.content) + '<span class="cursor"></span>';
      const box = $('#ai-msgs');
      if (box) box.scrollTop = box.scrollHeight;
    }
  });
  F.native.onAiDone(({ id, error }) => {
    const m = state.aiMsgs.find((x) => x.id === id);
    if (m) { m.streaming = false; if (error) m.error = error; }
    if (state.aiStreamId === id) state.aiStreamId = null;
    if (state.open && state.active === 'ai') renderBody();
  });

  // ═══════════════════ WEB AI HELPER ═══════════════════
  async function insertTextIntoWebAi(wv, payload) {
    if (!wv) return false;
    try {
      return await wv.executeJavaScript(`(() => {
        const el = document.querySelector('#prompt-textarea, textarea[data-testid], div.ProseMirror[contenteditable="true"], rich-textarea [contenteditable="true"], .ql-editor[contenteditable="true"], [contenteditable="true"][role="textbox"], textarea, div[contenteditable="true"]');
        if (!el) return false;
        el.focus();
        if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
          const proto = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
          const cur = el.value || '';
          proto?.set ? proto.set.call(el, ${JSON.stringify(payload)} + cur) : (el.value = ${JSON.stringify(payload)} + cur);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          document.execCommand('insertText', false, ${JSON.stringify(payload)});
        }
        return true;
      })()`);
    } catch { return false; }
  }

  const BRAIN_CATS = [['fact', 'Fact'], ['project', 'Project'], ['instruction', 'AI Rule'], ['snippet', 'Snippet'], ['research', 'Research']];

  function openEditBrainModal(it) {
    F.modal((box, close) => {
      let cat = it.category || 'fact';
      const titleIn = F.h('input', { type: 'text', value: it.title || '', placeholder: 'Memory title…' });
      const contentIn = F.h('textarea', { style: { minHeight: '120px' } });
      contentIn.value = it.content || '';
      const tagsIn = F.h('input', { type: 'text', value: (it.tags || []).join(', '), placeholder: 'tags, separated, by, comma' });
      const catRow = F.h('div.brain-filter-bar');
      for (const [id, label] of BRAIN_CATS) {
        const b = F.h(`button.brain-cat-btn${cat === id ? '.on' : ''}`, {
          text: label,
          onclick: () => { cat = id; catRow.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); },
        });
        catRow.append(b);
      }
      box.append(
        F.h('h3', { text: 'Edit Memory' }),
        F.h('label', { text: 'Title' }), titleIn,
        F.h('label', { text: 'Category' }), catRow,
        F.h('label', { text: 'Content' }), contentIn,
        F.h('label', { text: 'Tags' }), tagsIn,
        F.h('div.modal-actions', {},
          F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }),
          F.h('button.btn.primary', { text: 'Save Changes', onclick: async () => {
            await F.native.brainUpdate?.(it.id, { title: titleIn.value.trim(), content: contentIn.value.trim(), category: cat, tags: tagsIn.value });
            close(true);
            F.toast('Memory updated', { icon: 'brain' });
          } }),
        ),
      );
    });
  }

  // Shared Brain memory view (rendered inside the Fray panel's Memory tab)
  function renderBrain(target) {
    const pv = F.h('div.pv');
    const br = F.data.brain || { models: [], items: [], autoInjectLocal: true };
    const models = br.models || [];
    const items = br.items || [];
    const connCount = models.filter((m) => m.connected).length;
    const isModels = state.brainTab === 'models';
    const rerender = () => F.fluxAgent?.render?.(bodyEl);

    const head = F.h('div.pv-head', {},
      F.h('h3', { html: `${F.icon('brain')}<span>Shared Brain</span>` }),
      !isModels ? F.h(`button.btn.sm${state.brainComposing ? '' : '.primary'}`, {
        text: state.brainComposing ? 'Close' : '+ New',
        onclick: () => { state.brainComposing = !state.brainComposing; rerender(); },
      }) : '',
      F.h('button.ib.xs', {
        html: F.icon('more'), dataset: { tip: 'Brain options' },
        onclick: async () => {
          const pick = await F.native.menu([
            { id: 'page', label: 'Save Current Page to Brain' },
            { id: 'inject', label: 'Inject Brain into Web AI Sidebar' },
            { type: 'separator' },
            { id: 'import', label: 'Import Brain (.json)…' },
            { id: 'export', label: 'Export Brain (.json)…' },
          ]);
          if (pick === 'page') F.panels.saveCurrentPageToBrain();
          else if (pick === 'inject') F.panels.injectBrainToActiveAi();
          else if (pick === 'import') {
            const r = await F.native.brainImport?.();
            F.toast(r?.count ? `Imported ${r.count} memories` : 'No new memories imported', { icon: 'brain' });
          } else if (pick === 'export') {
            const r = await F.native.brainExport?.();
            if (r?.ok) F.toast('Exported Brain', { icon: 'download' });
          }
        },
      }),
    );
    const seg = F.h('div.pv-seg', {},
      F.h(`button${!isModels ? '.on' : ''}`, { onclick: () => { state.brainTab = 'memories'; rerender(); } },
        F.h('span', { text: 'Memories' }), items.length ? F.h('span.cnt', { text: String(items.length) }) : ''),
      F.h(`button${isModels ? '.on' : ''}`, { onclick: () => { state.brainTab = 'models'; rerender(); } },
        F.h('span', { text: 'Connected AIs' }), F.h('span.cnt', { text: `${connCount}/${models.length}` })),
    );
    const scroll = F.h('div.pv-scroll');

    if (isModels) {
      const card = F.h('div.sec-card');
      for (const m of models) {
        const sw = F.h('input.sb-switch', { type: 'checkbox', checked: !!m.connected });
        sw.onchange = () => F.native.brainToggleModel?.(m.id, { connected: sw.checked });
        card.append(F.h('div.sec-row', {},
          F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flex: '1', minWidth: '0' } },
            F.h('span.bm-dot', { style: { background: m.color || '#0a84ff' } }),
            F.h('div', { style: { minWidth: '0' } },
              F.h('div.r-title', { text: m.name }),
              F.h('small', { text: m.connected ? (m.lastSynced ? `Synced ${F.timeAgo(m.lastSynced)}` : 'Reads & writes shared memory') : 'Disconnected' })),
          ),
          sw,
        ));
      }
      const autoCb = F.h('input.sb-switch', { type: 'checkbox', checked: br.autoInjectLocal !== false });
      autoCb.onchange = () => F.native.brainSetAutoLocal?.(autoCb.checked);
      scroll.append(card, F.h('div.sec-label', { text: 'Sync Behavior' }),
        F.h('div.sec-card', {}, F.h('label.sec-row.click', {},
          F.h('div', {}, F.h('span', { text: 'Auto-inject into Fray & Local AI' }), F.h('small', { text: 'Relevant memories are added to every Fray mission automatically.' })),
          autoCb)));
      pv.append(head, seg, scroll);
      target.append(pv);
      return;
    }

    if (state.brainComposing) {
      let newCat = 'fact';
      const titleIn = F.h('input', { type: 'text', placeholder: 'Title (optional)…' });
      const bodyIn = F.h('textarea', { placeholder: 'Save a fact, rule, project note, or snippet for every AI…' });
      const tagsIn = F.h('input', { type: 'text', placeholder: '#tags (optional)' });
      const catRow = F.h('div.brain-filter-bar');
      for (const [id, label] of BRAIN_CATS) {
        const b = F.h(`button.brain-cat-btn${newCat === id ? '.on' : ''}`, {
          text: label,
          onclick: () => { newCat = id; catRow.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); },
        });
        catRow.append(b);
      }
      const saveNew = async () => {
        const text = bodyIn.value.trim();
        if (!text) return bodyIn.focus();
        state.brainComposing = false;
        await F.panels.saveToBrain({ title: titleIn.value.trim(), content: text, category: newCat, tags: tagsIn.value, sourceModel: 'manual' });
      };
      bodyIn.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') saveNew(); });
      scroll.append(F.h('div.brain-compose', {}, titleIn, bodyIn, catRow,
        F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px' } }, tagsIn,
          F.h('button.btn.xs', { text: '+ Page', onclick: () => { state.brainComposing = false; F.panels.saveCurrentPageToBrain(); } }),
          F.h('button.btn.xs.primary', { text: 'Save', onclick: saveNew }))));
      setTimeout(() => bodyIn.focus(), 20);
    }

    const searchIn = F.h('input.pv-search', { value: state.brainQuery, placeholder: `Search ${items.length} memor${items.length === 1 ? 'y' : 'ies'}…`, style: { margin: '0 0 8px' } });
    const filterRow = F.h('div.brain-filter-bar', { style: { marginBottom: '10px' } });
    const listWrap = F.h('div');
    const drawList = () => {
      listWrap.innerHTML = '';
      const q = (state.brainQuery || '').trim().toLowerCase();
      const filtered = items.filter((it) => {
        if (state.brainCat === 'pinned' && !it.pinned) return false;
        if (state.brainCat !== 'all' && state.brainCat !== 'pinned' && it.category !== state.brainCat) return false;
        return !q || `${it.title} ${it.content} ${(it.tags || []).join(' ')} ${it.sourceModel}`.toLowerCase().includes(q);
      });
      if (!filtered.length) {
        listWrap.append(F.h('div.pv-empty', {},
          F.h('div.em-ic', { html: F.icon('brain') }),
          F.h('strong', { text: items.length ? 'No matching memories' : 'One shared memory for every AI' }),
          F.h('span', { text: 'Fray and your web AIs read these. Click + New, type "remember …" in ⌘K, or tell Fray to remember something.' })));
        return;
      }
      for (const it of filtered) {
        listWrap.append(F.h(`div.brain-card${it.pinned ? '.pinned' : ''}`, {},
          F.h('div.brain-card-head', {},
            F.h('div.brain-card-title', { text: it.title }),
            F.h('div.brain-card-acts', {},
              F.h('button.ib.xs', { html: F.icon('sparkles'), dataset: { tip: 'Send to web AI sidebar' }, onclick: () => F.panels.injectBrainToActiveAi([it.id]) }),
              F.h(`button.ib.xs${it.pinned ? '.on' : ''}`, { html: F.icon('pin'), dataset: { tip: it.pinned ? 'Unpin' : 'Pin (always used)' }, onclick: () => F.native.brainTogglePin?.(it.id) }),
              F.h('button.ib.xs', { html: F.icon('edit'), dataset: { tip: 'Edit' }, onclick: () => openEditBrainModal(it) }),
              F.h('button.ib.xs', { html: F.icon('trash'), dataset: { tip: 'Delete' }, onclick: () => F.native.brainRemove?.(it.id) }),
            )),
          F.h('div.brain-card-body', { text: it.content }),
          F.h('div.brain-card-foot', {},
            F.h('span.brain-badge.cat', { text: it.category || 'fact' }),
            it.sourceModel && it.sourceModel !== 'manual' ? F.h('span.brain-badge', { text: it.sourceModel }) : '',
            ...(it.tags || []).slice(0, 3).map((tg) => F.h('span.brain-badge.tag', { text: `#${tg}` })),
            F.h('span', { text: F.timeAgo(it.updatedAt || it.createdAt), style: { marginLeft: 'auto', fontSize: '10.5px', color: 'var(--fg-faint)' } })),
        ));
      }
    };
    for (const [id, label] of [['all', 'All'], ['pinned', 'Pinned'], ...BRAIN_CATS]) {
      const fb = F.h(`button.brain-cat-btn${state.brainCat === id ? '.on' : ''}`, {
        text: label,
        onclick: () => { state.brainCat = id; filterRow.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === fb)); drawList(); },
      });
      filterRow.append(fb);
    }
    searchIn.oninput = () => { state.brainQuery = searchIn.value; drawList(); };
    drawList();
    scroll.append(searchIn, filterRow, listWrap);
    pv.append(head, seg, scroll);
    target.append(pv);
  }

  async function extractLastReplyFromWebAi(wv) {
    if (!wv) return '';
    try {
      return await wv.executeJavaScript(`(() => {
        const sel = (window.getSelection?.()?.toString() || '').trim();
        if (sel.length > 6) return sel.slice(0, 6000);
        for (const s of ['[data-message-author-role="assistant"]', '.font-claude-message', 'message-content, .model-response-text', '.prose, article']) {
          const nodes = [...document.querySelectorAll(s)].filter((n) => (n.innerText || '').trim().length > 12);
          if (nodes.length) return nodes[nodes.length - 1].innerText.trim().slice(0, 6000);
        }
        return '';
      })()`);
    } catch { return ''; }
  }

  // ═══════════════════ NOTES ═══════════════════
  function renderNotes() {
    const pv = F.h('div.pv');
    if (state.editingNote) {
      const note = F.data.notes.find((n) => n.id === state.editingNote);
      if (!note) { state.editingNote = null; return renderNotes(); }
      const head = F.h('div.pv-head', {},
        F.h('button.ib.xs', { html: F.icon('back'), dataset: { tip: 'All notes' }, onclick: () => { state.editingNote = null; renderBody(); } }),
        F.h('h3', { text: 'Edit Note' }),
        F.h('button.ib.xs', { html: F.icon('sparkles'), dataset: { tip: 'Ask AI to polish' }, onclick: () => F.panels.askAi(`Improve and organize these notes:\n\n${note.title}\n${note.body}`) }),
        F.h('button.ib.xs', { html: F.icon('trash'), dataset: { tip: 'Delete note' }, onclick: () => {
          F.data.notes = F.data.notes.filter((n) => n.id !== note.id);
          F.save('notes');
          state.editingNote = null;
          renderBody();
        } }),
      );
      const titleIn = F.h('input', { value: note.title, placeholder: 'Note title…' });
      const bodyIn = F.h('textarea', { placeholder: 'Write anything…' });
      bodyIn.value = note.body;
      const save = F.debounce(() => { note.title = titleIn.value; note.body = bodyIn.value; note.updated = Date.now(); F.save('notes'); }, 300);
      titleIn.addEventListener('input', save);
      bodyIn.addEventListener('input', save);
      const edit = F.h('div.note-edit', {}, titleIn, bodyIn);
      pv.append(head, edit);
      bodyEl.append(pv);
      return;
    }

    const head = F.h('div.pv-head', {},
      F.h('h3', { html: `${F.icon('note')}<span>Notes</span>` }),
      F.h('button.btn.sm.primary', { html: `${F.icon('plus')}<span>New</span>`, onclick: () => {
        const n = { id: F.uid(), title: '', body: '', updated: Date.now() };
        F.data.notes.unshift(n);
        F.save('notes');
        state.editingNote = n.id;
        renderBody();
      } }),
    );
    const list = F.h('div.pv-scroll');
    if (!F.data.notes.length) {
      list.append(F.h('div.pv-empty', {},
        F.h('div.em-ic', { html: F.icon('note') }),
        F.h('strong', { text: 'No notes yet' }),
        F.h('span', { text: 'Click New or right-click highlighted text on any webpage to clip it here.' }),
      ));
    } else {
      for (const n of F.data.notes) {
        list.append(F.h('div.note-card', { onclick: () => { state.editingNote = n.id; renderBody(); } },
          F.h('h5', { text: n.title || 'Untitled note' }),
          F.h('p', { text: n.body || 'Empty note' }),
          F.h('small', { text: F.timeAgo(n.updated) }),
        ));
      }
    }
    pv.append(head, list);
    bodyEl.append(pv);
  }

  // ═══════════════════ BOOKMARKS & READING LIST ═══════════════════
  function renderBookmarks() {
    const pv = F.h('div.pv');
    const isReading = state.bmTab === 'reading';
    const rl = F.data.readingList || (F.data.readingList = []);
    const unread = rl.filter((x) => !x.read).length;

    const head = F.h('div.pv-head', {},
      F.h('h3', { html: `${F.icon(isReading ? 'book' : 'bookmark')}<span>${isReading ? 'Reading List' : 'Bookmarks'}</span>` }),
      F.h('button.btn.sm', {
        html: `${F.icon('plus')}<span>${isReading ? 'Save page' : 'This page'}</span>`,
        onclick: () => {
          if (isReading) F.saveToReadingList();
          else F.runCommand('bookmark');
          renderBody();
        },
      }),
    );

    const seg = F.h('div.pv-seg', {},
      F.h('button', { className: isReading ? '' : 'on', text: 'Bookmarks', onclick: () => { state.bmTab = 'bookmarks'; renderBody(); } }),
      F.h('button', {
        className: isReading ? 'on' : '',
        html: `<span>Reading List</span>${unread ? `<span class="cnt">${unread}</span>` : ''}`,
        onclick: () => { state.bmTab = 'reading'; renderBody(); },
      }),
    );

    const search = F.h('input.pv-search', { value: state.bmQuery, placeholder: isReading ? 'Filter reading list…' : 'Filter bookmarks…' });
    const list = F.h('div.pv-scroll');
    const fill = () => {
      list.innerHTML = '';
      const q = state.bmQuery.trim().toLowerCase();
      if (isReading) {
        const items = rl.filter((b) => !q || (b.title + ' ' + b.url).toLowerCase().includes(q));
        if (!items.length) {
          list.append(F.h('div.pv-empty', {},
            F.h('div.em-ic', { html: F.icon('book') }),
            F.h('strong', { text: q ? 'No matching articles' : 'Reading List is empty' }),
            F.h('span', { text: q ? 'Try another search term.' : 'Save articles to read distraction-free later. Right-click any page or click Save page above.' }),
          ));
          return;
        }
        const sorted = [...items.filter((x) => !x.read), ...items.filter((x) => x.read)];
        for (const it of sorted) {
          const row = F.h(`div.row.rl-item${it.read ? '.done' : ''}`, {
            onclick: (e) => {
              it.read = true;
              F.save('readingList');
              F.createTab(it.url, { background: e.metaKey || e.ctrlKey });
              fill();
            },
          },
            F.h('div.r-ic', {}, F.favEl(it.url, it.favicon)),
            F.h('div.r-main', {}, F.h('div.r-title', { text: it.title || it.url }), F.h('div.r-sub', { text: `${F.hostname(it.url) || it.url} · ${F.timeAgo(it.added)}` })),
            F.h('button.ib.xs.r-act', {
              html: F.icon('check'),
              dataset: { tip: it.read ? 'Mark unread' : 'Mark read' },
              onclick: (e) => { e.stopPropagation(); it.read = !it.read; F.save('readingList'); renderBody(); },
            }),
            F.h('button.ib.xs.r-act', {
              html: F.icon('x'),
              dataset: { tip: 'Remove' },
              onclick: (e) => {
                e.stopPropagation();
                F.data.readingList = rl.filter((x) => x.id !== it.id);
                F.save('readingList');
                renderBody();
              },
            }),
          );
          list.append(row);
        }
        return;
      }

      const items = F.data.bookmarks.filter((b) => !q || (b.title + ' ' + b.url).toLowerCase().includes(q));
      if (!items.length) {
        list.append(F.h('div.pv-empty', {},
          F.h('div.em-ic', { html: F.icon('bookmark') }),
          F.h('strong', { text: q ? 'No matching bookmarks' : 'No bookmarks yet' }),
          F.h('span', { text: q ? 'Try another search term.' : 'Press ⌘D on any page or import bookmarks in Settings.' }),
        ));
        return;
      }
      for (const b of items) {
        const row = F.h('div.row', {
          onclick: (e) => F.createTab(b.url, { background: e.metaKey || e.ctrlKey }),
          onauxclick: (e) => { if (e.button === 1) F.createTab(b.url, { background: true }); },
        },
          F.h('div.r-ic', {}, F.favEl(b.url, b.favicon)),
          F.h('div.r-main', {}, F.h('div.r-title', { text: b.title || b.url }), F.h('div.r-sub', { text: F.hostname(b.url) || b.url })),
          F.h('button.ib.xs.r-act', { html: F.icon('x'), dataset: { tip: 'Remove' }, onclick: (e) => {
            e.stopPropagation();
            F.data.bookmarks = F.data.bookmarks.filter((x) => x.url !== b.url);
            F.save('bookmarks'); F.emit('render'); fill();
          } }),
        );
        list.append(row);
      }
    };
    search.addEventListener('input', () => { state.bmQuery = search.value; fill(); });
    fill();
    pv.append(head, seg, search, list);
    bodyEl.append(pv);
  }

  // ═══════════════════ HISTORY (+ RECENTLY CLOSED) ═══════════════════
  function renderHistory() {
    const pv = F.h('div.pv');
    const head = F.h('div.pv-head', {},
      F.h('h3', { html: `${F.icon('clock')}<span>History</span>` }),
      F.h('button.ib.xs', { html: F.icon('trash'), dataset: { tip: 'Clear history' }, onclick: () => {
        F.data.history = []; F.save('history'); renderBody(); F.toast('History cleared', { icon: 'trash' });
      } }),
    );
    const search = F.h('input.pv-search', { value: state.histQuery, placeholder: 'Search history…' });
    const list = F.h('div.pv-scroll');
    const fill = () => {
      list.innerHTML = '';
      const q = state.histQuery.trim().toLowerCase();
      if (!q && F.data.closed.length) {
        list.append(F.h('div.group-label', { text: 'Recently Closed' }));
        for (const c of [...F.data.closed].reverse().slice(0, 5)) {
          list.append(F.h('div.row', { onclick: () => { F.data.closed = F.data.closed.filter((x) => x !== c); F.createTab(c.url, { title: c.title, favicon: c.favicon }); renderBody(); } },
            F.h('div.r-ic', {}, F.favEl(c.url, c.favicon)),
            F.h('div.r-main', {}, F.h('div.r-title', { text: c.title || c.url }), F.h('div.r-sub', { text: F.hostname(c.url) || c.url })),
          ));
        }
      }
      const items = [...F.data.history].reverse().filter((h) => !q || (h.title + ' ' + h.url).toLowerCase().includes(q)).slice(0, 200);
      if (!items.length && !(!q && F.data.closed.length)) {
        list.append(F.h('div.pv-empty', {},
          F.h('div.em-ic', { html: F.icon('clock') }),
          F.h('strong', { text: q ? 'No matching history' : 'No history yet' }),
          F.h('span', { text: q ? 'Try different keywords.' : 'Pages you visit will appear here.' }),
        ));
        return;
      }
      let lastDay = '';
      for (const h of items) {
        const day = new Date(h.time).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
        if (day !== lastDay) { lastDay = day; list.append(F.h('div.group-label', { text: day })); }
        list.append(F.h('div.row', {
          onclick: (e) => F.createTab(h.url, { background: e.metaKey || e.ctrlKey }),
          onauxclick: (e) => { if (e.button === 1) F.createTab(h.url, { background: true }); },
        },
          F.h('div.r-ic', {}, F.favEl(h.url, h.favicon)),
          F.h('div.r-main', {}, F.h('div.r-title', { text: h.title || h.url }), F.h('div.r-sub', { text: `${F.hostname(h.url)} · ${F.timeAgo(h.time)}` })),
        ));
      }
    };
    search.addEventListener('input', () => { state.histQuery = search.value; fill(); });
    fill();
    pv.append(head, search, list);
    bodyEl.append(pv);
  }

  // ═══════════════════ DOWNLOADS ═══════════════════
  function renderDownloads() {
    const pv = F.h('div.pv');
    const items = (typeof F.getDownloads === 'function' && F.getDownloads().length) ? F.getDownloads() : state.downloads;
    const head = F.h('div.pv-head', {},
      F.h('h3', { html: `${F.icon('download')}<span>Downloads</span>` }),
      F.h('div', { style: { display: 'flex', gap: '4px' } },
        F.h('button.ib.xs', { html: F.icon('folder'), dataset: { tip: 'Open Downloads folder' }, onclick: () => F.native.openDownloadsFolder?.() }),
        F.h('button.ib.xs', {
          html: F.icon('trash'),
          dataset: { tip: 'Clear finished' },
          onclick: () => {
            state.downloads = state.downloads.filter((d) => d.state === 'progressing' || d.state === 'paused');
            try {
              const key = `fray_downloads_v1_${F.profileId || 'default'}`;
              const kept = items.filter((d) => d.state === 'progressing' || d.state === 'paused');
              localStorage.setItem(key, JSON.stringify(kept));
              if (typeof F.getDownloads === 'function') {
                const live = F.getDownloads();
                live.length = 0;
                live.push(...kept);
              }
            } catch { /* ignore */ }
            renderBody();
          },
        }),
      ),
    );
    const list = F.h('div.pv-scroll');
    if (!items.length) {
      list.append(F.h('div.pv-empty', {},
        F.h('div.em-ic', { html: F.icon('download') }),
        F.h('strong', { text: 'No downloads' }),
        F.h('span', { text: 'Files you download will appear here.' }),
      ));
    } else {
      for (const d of items) {
        const pct = d.total ? Math.round((d.received / d.total) * 100) : 0;
        const isProg = d.state === 'progressing';
        const isPaused = d.state === 'paused';
        const sub = isProg
          ? `${F.bytes(d.received)}${d.total ? ` / ${F.bytes(d.total)} (${pct}%)` : ''}${d.speed ? ` · ${F.bytes(d.speed)}/s` : ''}`
          : isPaused ? `Paused · ${F.bytes(d.received)}${d.total ? ` / ${F.bytes(d.total)}` : ''}`
          : d.state === 'completed' ? `${F.bytes(d.total || d.received)} · Completed`
          : d.state;
        const row = F.h('div.row', { onclick: () => { if (d.state === 'completed') F.native.openDownload(d.path); } },
          F.h('div.r-ic', { html: F.icon('download') }),
          F.h('div.r-main', {},
            F.h('div.r-title', { text: d.name }),
            F.h('div.r-sub', { text: sub }),
            (isProg || isPaused) ? F.h('div.progress', {}, F.h('i', { style: { width: `${pct}%` } })) : '',
          ),
          isProg
            ? F.h('div', { style: { display: 'flex', gap: '2px' } },
                F.h('button.ib.xs', { html: F.icon('pause'), dataset: { tip: 'Pause' }, onclick: (e) => { e.stopPropagation(); F.native.pauseDownload?.(d.id); } }),
                F.h('button.ib.xs', { html: F.icon('x'), dataset: { tip: 'Cancel' }, onclick: (e) => { e.stopPropagation(); F.native.cancelDownload(d.id); } }),
              )
            : isPaused
              ? F.h('div', { style: { display: 'flex', gap: '2px' } },
                  F.h('button.ib.xs', { html: F.icon('play'), dataset: { tip: 'Resume' }, onclick: (e) => { e.stopPropagation(); F.native.resumeDownload?.(d.id); } }),
                  F.h('button.ib.xs', { html: F.icon('x'), dataset: { tip: 'Cancel' }, onclick: (e) => { e.stopPropagation(); F.native.cancelDownload(d.id); } }),
                )
              : d.state === 'completed'
                ? F.h('button.ib.xs.r-act', { html: F.icon('folder'), dataset: { tip: 'Show in Finder' }, onclick: (e) => { e.stopPropagation(); F.native.showDownload(d.path); } })
                : (d.url ? F.h('button.ib.xs.r-act', { html: F.icon('reload'), dataset: { tip: 'Retry' }, onclick: (e) => { e.stopPropagation(); F.native.retryDownload?.(d.url); } }) : ''),
        );
        list.append(row);
      }
    }
    pv.append(head, list);
    bodyEl.append(pv);
  }
})();
