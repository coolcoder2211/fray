/* Flux shell — sidebar rendering & interactions */
'use strict';
(() => {
  const $ = F.$;
  let raf = 0;
  let navRaf = 0;
  F.on('render', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; renderAll(); }); });
  F.on('nav', () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; renderNav(); }); });
  F.on('active', () => F.emit('render'));

  function renderAll() {
    renderNav();
    renderBookmarksBar();
    renderEssentials();
    renderTabs();
    renderWorkspaces();
    renderMiniPlayer();
    renderSplitBar();
    document.title = F.activeTab()?.title ? `${F.activeTab().title} — Fray` : 'Fray';
  }

  let lastBmKey = '';
  function renderBookmarksBar() {
    const bar = $('#bmbar');
    if (!bar) return;
    const show = !!F.settings?.bookmarksBar && !F.htmlFsTab;
    bar.hidden = !show;
    if (!show) { lastBmKey = 'hidden'; return; }
    const list = (F.data.bookmarks.length ? F.data.bookmarks : (F.settings.home?.shortcuts || [])).slice(0, 24);
    const key = list.map((b) => `${b.url}|${b.title || ''}|${b.favicon || ''}`).join('\n');
    if (key === lastBmKey) return;
    lastBmKey = key;
    bar.innerHTML = '';
    for (const b of list) {
      const chip = F.h('button.bm-chip', { dataset: { tip: b.url } },
        F.favEl(b.url, b.favicon || `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(F.hostname(b.url))}`),
        F.h('span', { text: b.title || F.hostname(b.url) || b.url }),
      );
      chip.onclick = (e) => {
        if (e.metaKey || e.ctrlKey) F.createTab(b.url, { background: true });
        else F.navigate(b.url);
      };
      chip.onauxclick = (e) => { if (e.button === 1) F.createTab(b.url, { background: true }); };
      chip.oncontextmenu = async (e) => {
        e.preventDefault();
        const pick = await F.native.menu([
          { id: 'tab', label: 'Open in New Tab' },
          { id: 'split', label: 'Open in Split View' },
          ...(F.data.bookmarks.some((x) => x.url === b.url) ? [{ type: 'separator' }, { id: 'rm', label: 'Remove Bookmark' }] : []),
          { type: 'separator' },
          { id: 'hide', label: 'Hide Bookmarks Bar (⌘B)' },
        ]);
        if (pick === 'tab') F.createTab(b.url);
        else if (pick === 'split') F.splitWithNew(b.url);
        else if (pick === 'rm') { F.data.bookmarks = F.data.bookmarks.filter((x) => x.url !== b.url); F.save('bookmarks'); F.emit('render'); }
        else if (pick === 'hide') F.patchSettings({ bookmarksBar: false });
      };
      bar.append(chip);
    }
    const addBtn = F.h('button.bm-action', { dataset: { tip: 'Bookmark current page (⌘D)' }, html: `${F.icon('plus')}` });
    addBtn.onclick = () => F.runCommand('bookmark');
    const allBtn = F.h('button.bm-action', { dataset: { tip: 'All Bookmarks (⌘⇧B)' }, html: `${F.icon('bookmark')}<span>Bookmarks</span>` });
    allBtn.onclick = () => F.panels.open('bookmarks');
    bar.append(F.h('span.bm-spacer'), addBtn, F.h('span.bm-sep'), allBtn);
  }

  // ───────── nav + url bar ─────────
  function renderNav() {
    const t = F.activeTab();
    $('#btn-back').disabled = !t?.canBack;
    $('#btn-forward').disabled = !t?.canFwd;
    F.setIcon($('#btn-reload'), t?.loading ? 'x' : 'reload');
    $('#urlbar').classList.toggle('loading', !!t?.loading);
    const url = t?.url || '';
    const txt = $('#url-text');
    const host = F.hostname(url);
    if (!t || F.isHome(url)) txt.innerHTML = '<span style="opacity:.7">Search or enter address</span>';
    else if (url.startsWith('flux://')) txt.innerHTML = `<b>${F.esc(F.displayUrl(url))}</b>`;
    else if (F.settings?.studio?.urlFull) {
      txt.innerHTML = `<span style="opacity:.78">${F.esc(url)}</span>`;
    } else if (host) {
      const rest = url.replace(/^https?:\/\/(www\.)?/, '').slice(host.length);
      txt.innerHTML = `<b>${F.esc(host)}</b><span style="opacity:.55">${F.esc(rest.length > 1 ? rest : '')}</span>`;
    } else txt.textContent = url;
    const uIcon = $('#url-icon');
    F.setIcon(uIcon, !t || F.isHome(url) ? 'search' : url.startsWith('https:') || url.startsWith('flux:') ? 'lock' : url.startsWith('http:') ? 'unlock' : 'globe');
    uIcon.classList.toggle('secure', url.startsWith('https:') || url.startsWith('flux:'));
    uIcon.classList.toggle('insecure', url.startsWith('http:'));
    uIcon.dataset.tip = !t || F.isHome(url) ? 'Search or enter address' : url.startsWith('https:') ? 'Connection is secure — click for site info' : url.startsWith('http:') ? 'Not secure — click for site info' : 'Site information';
    const isWeb = /^https?:/.test(url);
    $('#btn-copy').hidden = !isWeb;
    $('#btn-star').hidden = !isWeb;
    $('#btn-reader').hidden = !isWeb;
    $('#btn-shield').hidden = !isWeb;
    const bm = F.data.bookmarks.some((b) => b.url === url);
    $('#btn-star').innerHTML = F.icon('star', bm ? 'fill' : '');
    $('#btn-star').classList.toggle('on', bm);
    $('#btn-reader').classList.toggle('on', !!t?.reader);
    const sh = $('#btn-shield');
    const allowlisted = isWeb && (F.settings.privacy.allowlist || []).includes(host);
    const shieldActive = F.settings.privacy.adblock && !allowlisted;
    sh.innerHTML = F.icon('shield') + (t?.blocked && shieldActive ? `<span class="badge">${t.blocked > 99 ? '99+' : t.blocked}</span>` : '');
    sh.classList.toggle('off', !shieldActive);
    sh.dataset.tip = shieldActive ? `Fray Shield · ${t?.blocked || 0} blocked here` : allowlisted ? `Fray Shield off for ${host}` : 'Fray Shield is off';
    const zp = $('#btn-zoom');
    if (zp) {
      const pct = Math.round(Math.pow(1.2, t?.zoom || 0) * 100);
      zp.hidden = !t || pct === 100;
      zp.textContent = `${pct}%`;
    }
    const kp = $('#btn-key');
    if (kp) {
      kp.hidden = !isWeb || !(t?.savedLogins?.length);
      kp.classList.toggle('on', !!(t?.savedLogins?.length));
    }
    const extBtn = $('#btn-ext');
    const exts = F.data.extensions || [];
    if (extBtn) {
      extBtn.hidden = false;
      extBtn.classList.toggle('on', exts.length > 0);
      extBtn.dataset.tip = exts.length ? `Extensions (${exts.length})` : 'Extensions — click to install';
    }
    const pinWrap = $('#pinned-exts');
    if (pinWrap) {
      const pinnedIds = new Set(F.settings?.pinnedExtensions || []);
      const pinned = exts.filter((x) => pinnedIds.has(x.id) || (x.storeId && pinnedIds.has(x.storeId)));
      const pKey = pinned.map((x) => `${x.id}:${x.name}`).join('|');
      if (pinWrap.dataset.key !== pKey) {
        pinWrap.dataset.key = pKey;
        pinWrap.innerHTML = '';
        for (const x of pinned) {
          const b = F.h('button.ib.xs.pin-ext-btn', {
            dataset: { tip: x.name },
            onclick: (e) => {
              e.stopPropagation();
              if (x.popup) F.native.extPopup(x.id);
              else if (x.options) F.createTab(x.options);
              else F.panels.open('extensions');
            },
            oncontextmenu: async (e) => {
              e.preventDefault(); e.stopPropagation();
              const pick = await F.native.menu([
                ...(x.popup ? [{ id: 'pop', label: 'Open Popup' }, { id: 'tab', label: 'Open in Full Tab' }] : []),
                ...(x.options ? [{ id: 'opt', label: 'Extension Options' }] : []),
                { type: 'separator' },
                { id: 'unpin', label: 'Unpin from Toolbar' },
                { id: 'rm', label: 'Remove Extension' },
              ]);
              if (pick === 'pop') F.native.extPopup(x.id);
              else if (pick === 'tab') F.createTab(x.popup);
              else if (pick === 'opt') F.createTab(x.options);
              else if (pick === 'unpin') F.patchSettings({ pinnedExtensions: (F.settings.pinnedExtensions || []).filter((id) => id !== x.id && id !== x.storeId) });
              else if (pick === 'rm') F.native.extRemove(x.id);
            },
          }, x.icon ? F.h('img', { src: x.icon, alt: '' }) : F.h('span', { html: F.icon('puzzle') }));
          pinWrap.append(b);
        }
      }
    }
    const mhBtn = $('#btn-media-hub');
    if (mhBtn) {
      const anyPlaying = F.tabs.some((tab) => !tab.sleeping && (tab.playing || tab.muted));
      mhBtn.hidden = !anyPlaying;
      mhBtn.classList.toggle('on', F.tabs.some((tab) => !tab.sleeping && tab.playing && !tab.muted));
    }
    const profBtn = $('#btn-profile');
    if (profBtn) {
      const prof = (F.data.profiles || []).find((p) => p.id === F.profileId);
      const letter = F.isGuest ? 'G' : F.isPrivate ? 'P' : ((prof?.name || 'P')[0] || 'P').toUpperCase();
      const color = F.isPrivate ? '#52525b' : (prof?.color || '#0a84ff');
      const light = F.isLightHex(color);
      const tip = F.isGuest ? 'Guest Profile' : F.isPrivate ? 'Private Window' : `Profile: ${prof?.name || 'Personal'}`;
      if (profBtn.dataset.pKey !== `${letter}|${color}`) {
        profBtn.dataset.pKey = `${letter}|${color}`;
        profBtn.innerHTML = `<span class="prof-pill-dot" style="background:${color};color:${light ? '#14151a' : '#fff'};${light ? 'border:1px solid rgba(0,0,0,0.2);' : ''}box-shadow:0 0 0 2px color-mix(in srgb, ${color} 34%, transparent)">${F.esc(letter)}</span>`;
      }
      profBtn.dataset.tip = tip;
    }
    const cwsBtn = $('#btn-cws-install');
    if (cwsBtn) {
      const cwsMatch = url.match(/chrome(?:webstore\.google|\.google)\.com\/(?:[^?#]*\/)?detail\/(?:[^/?#]+\/)?([a-p]{32})/i);
      const cwsId = cwsMatch ? cwsMatch[1].toLowerCase() : null;
      const already = cwsId && (F.data.extensions || []).some((x) => x.id === cwsId || x.storeId === cwsId);
      cwsBtn.hidden = !cwsId;
      if (cwsId) {
        cwsBtn.dataset.cwsId = cwsId;
        cwsBtn.textContent = already ? 'Installed' : 'Add to Fray';
        cwsBtn.disabled = !!already;
      }
    }
    const extOpenBtn = $('#btn-open-ext');
    if (extOpenBtn) {
      const isGoogleAuth = /^https?:\/\/accounts\.(?:google|youtube)\.com\//i.test(url);
      extOpenBtn.hidden = !isGoogleAuth;
      if (isGoogleAuth) extOpenBtn.textContent = 'Open in Browser';
    }
    const ws = F.ws();
    $('#ws-title-icon').innerHTML = F.wsIcon(ws?.icon || 'home');
    $('#ws-title-name').textContent = ws?.name || '';
    const wsCnt = $('#ws-tab-count');
    if (wsCnt) {
      const n = F.wsTabs().length;
      wsCnt.hidden = n === 0;
      wsCnt.textContent = String(n);
    }
  }

  // ───────── essentials ─────────
  let lastEssKey = '';
  function renderEssentials() {
    const box = $('#essentials');
    const ess = F.essentials();
    const active = F.activeTab()?.id;
    const key = ess.map((t) => `${t.id}|${t.id === active ? 1 : 0}|${t.sleeping ? 1 : 0}|${t.loading ? 1 : 0}|${t.playing ? 1 : 0}|${t.favicon || ''}|${t.title || ''}`).join('\n');
    if (key === lastEssKey) return;
    lastEssKey = key;
    box.innerHTML = '';
    for (const t of ess) {
      const el = F.h('div.ess', { dataset: { id: t.id, tip: t.title }, draggable: true });
      el.classList.toggle('active', t.id === active);
      el.classList.toggle('sleeping', t.sleeping);
      el.append(t.loading ? F.h('span.fav.spin') : F.favEl(t.url, t.favicon));
      if (t.playing) el.append(F.h('span.dot'));
      bindTabEl(el, t);
      box.append(el);
    }
  }

  // ───────── Chrome-style Tab Hover Preview Card ─────────
  const tpEl = $('#tab-preview');
  let tpTimer = 0;
  function hideTabPreview() {
    clearTimeout(tpTimer);
    if (tpEl) tpEl.hidden = true;
  }
  function showTabPreview(el, t) {
    if (!tpEl || document.body.classList.contains('dragging')) return;
    clearTimeout(tpTimer);
    tpTimer = setTimeout(() => {
      if (!el.matches(':hover')) return;
      const host = F.hostname(t.url) || F.displayUrl(t.url) || 'Fray Home';
      tpEl.innerHTML = '';
      const head = F.h('div.tp-head', {},
        F.favEl(t.url, t.favicon),
        F.h('div.tp-title', { text: t.title || host }),
      );
      const urlLine = F.h('div.tp-url', { text: F.isHome(t.url) ? 'flux://home' : host });
      const badges = F.h('div.tp-badges');
      if (F.activeTab()?.id === t.id) badges.append(F.h('span.tp-badge.accent', { text: 'Active' }));
      if (t.sleeping) badges.append(F.h('span.tp-badge', { text: 'Sleeping · RAM Saved' }));
      if (t.playing && !t.muted) badges.append(F.h('span.tp-badge.accent', { text: 'Playing Audio' }));
      if (t.muted) badges.append(F.h('span.tp-badge', { text: 'Muted' }));
      if (t.split) badges.append(F.h('span.tp-badge', { text: 'Split View' }));
      if (t.blocked > 0) badges.append(F.h('span.tp-badge', { text: `${t.blocked} blocked` }));
      tpEl.append(head, urlLine, badges.children.length ? badges : '');
      const r = el.getBoundingClientRect();
      const horiz = document.body.classList.contains('tabs-horiz');
      const sbRight = document.body.classList.contains('sb-right');
      const left = horiz ? F.clamp(r.left, 10, innerWidth - 258) : (sbRight ? Math.max(8, r.left - 258) : Math.min(innerWidth - 256, r.right + 10));
      const top = horiz ? r.bottom + 8 : F.clamp(r.top - 4, 10, innerHeight - 110);
      tpEl.style.left = `${left}px`;
      tpEl.style.top = `${top}px`;
      tpEl.hidden = false;
    }, 360);
  }
  document.addEventListener('mousedown', hideTabPreview);

  // ───────── tabs (in-place DOM reconciliation — zero flicker or dropped clicks) ─────────
  const tabNodes = new Map();
  let lastActiveTabId = null;

  function getOrUpdateTabEl(t) {
    const active = F.activeTab()?.id === t.id;
    let rec = tabNodes.get(t.id);
    if (!rec) {
      const el = F.h('div.tab.tab-enter', { dataset: { id: t.id }, draggable: true });
      const cDot = F.h('span.tab-c-dot', { hidden: true });
      const favSlot = F.h('span.tab-fav-slot', { style: { display: 'contents' } });
      const titleEl = F.h('span.title');
      const audio = F.h('button.ib.xs.tab-audio');
      const x = F.h('button.ib.xs.tab-x', { html: F.icon('x'), dataset: { tip: 'Close tab' } });
      el.append(cDot, favSlot, titleEl, audio, x);
      rec = { el, cDot, favSlot, titleEl, audio, x, tab: t, favKey: '', audioKey: '' };
      el.addEventListener('mouseenter', () => showTabPreview(el, rec.tab));
      el.addEventListener('mouseleave', hideTabPreview);
      audio.onclick = (e) => { e.stopPropagation(); F.toggleMute(rec.tab); };
      x.onclick = (e) => { e.stopPropagation(); F.closeTab(rec.tab.id); };
      bindTabEl(el, t);
      setTimeout(() => el.classList.remove('tab-enter'), 260);
      tabNodes.set(t.id, rec);
    }
    rec.tab = t;
    const { el, cDot, favSlot, titleEl, audio } = rec;
    const ctr = t.container && F.CONTAINERS?.[t.container];
    cDot.hidden = !ctr;
    if (ctr) {
      cDot.style.background = ctr.color;
      cDot.dataset.tip = `${ctr.name} Container`;
    }
    el.classList.toggle('active', active);
    el.classList.toggle('pinned', !!t.pinned);
    el.classList.toggle('sleeping', !!t.sleeping);
    el.classList.toggle('selected', F.selected.has(t.id));

    const favKey = t.loading ? 'loading' : `${t.url}|${t.favicon || ''}`;
    if (rec.favKey !== favKey) {
      rec.favKey = favKey;
      favSlot.innerHTML = '';
      favSlot.append(t.loading ? F.h('span.fav.spin') : F.favEl(t.url, t.favicon));
    }

    if (titleEl.contentEditable !== 'true') {
      const label = t.title || F.hostname(t.url) || 'New Tab';
      if (titleEl.textContent !== label) titleEl.textContent = label;
    }

    const audioKey = `${t.playing ? 1 : 0}|${t.muted ? 1 : 0}`;
    if (rec.audioKey !== audioKey) {
      rec.audioKey = audioKey;
      audio.innerHTML = t.muted ? F.icon('mute') : t.playing ? '<span class="tab-eq"><i></i><i></i><i></i></span>' : F.icon('volume');
      audio.dataset.tip = t.muted ? 'Unmute tab' : 'Mute tab';
      audio.classList.toggle('show', !!(t.playing || t.muted));
    }
    return el;
  }

  function syncChildren(parent, desired) {
    let i = 0;
    for (const node of desired) {
      const cur = parent.children[i];
      if (cur !== node) parent.insertBefore(node, cur || null);
      i++;
    }
    while (parent.children.length > desired.length) {
      parent.lastElementChild.remove();
    }
  }

  let tabFilterQuery = '';
  function renderTabs() {
    const pinnedBox = $('#pinned-tabs');
    const list = $('#tab-list');
    const fq = tabFilterQuery.trim().toLowerCase();
    const tabs = F.wsTabs().filter((t) => !fq || `${t.title || ''} ${t.url || ''}`.toLowerCase().includes(fq));

    // Prune closed tabs from cache
    const alive = new Set(F.tabs.map((t) => t.id));
    for (const id of tabNodes.keys()) {
      if (!alive.has(id)) tabNodes.delete(id);
    }

    const pinnedDesired = [];
    const listDesired = [];
    const doneSplits = new Set();
    const doneGroups = new Set();
    for (const t of tabs) {
      const target = t.pinned ? pinnedDesired : listDesired;
      if (t.split && F.splits[t.split]) {
        if (doneSplits.has(t.split)) continue;
        doneSplits.add(t.split);
        const sp = F.splits[t.split];
        const g = F.h('div.split-group', {}, F.h('span.sg-label', { text: 'Split' }));
        sp.tabs.map(F.tabById).filter(Boolean).forEach((m) => g.append(getOrUpdateTabEl(m)));
        g.addEventListener('contextmenu', (e) => { if (e.target === g) splitMenu(sp); });
        target.push(g);
      } else if (!t.pinned && t.group && F.groups[t.group]) {
        if (doneGroups.has(t.group)) continue;
        doneGroups.add(t.group);
        const grp = F.groups[t.group];
        const members = tabs.filter((m) => !m.pinned && m.group === grp.id);
        const activeId = F.activeTab()?.id;
        const hasActive = members.some((m) => m.id === activeId);
        const wrap = F.h('div.tab-group', { style: { '--grp': grp.color } });
        wrap.classList.toggle('collapsed', !!grp.collapsed);
        wrap.classList.toggle('has-active', hasActive);
        const addBtn = F.h('button.ib.xs.tg-add', {
          html: F.icon('plus'),
          dataset: { tip: `New tab in ${grp.name}` },
          onclick: (e) => { e.stopPropagation(); grp.collapsed = false; F.createTab('flux://home', { group: grp.id, ws: grp.ws }); },
        });
        const editBtn = F.h('button.ib.xs.tg-edit', {
          html: F.icon('more'),
          dataset: { tip: `Edit ${grp.name}` },
          onclick: (e) => { e.stopPropagation(); F.editGroup(grp); },
        });
        const favStack = F.h('div.tg-favs');
        if (grp.collapsed) {
          members.slice(0, 3).forEach((m) => favStack.append(F.favEl(m.url, m.favicon)));
        }
        const badge = F.h('span.tg-badge', { html: F.icon(grp.icon || 'folder') });
        const head = F.h('div.tg-head', {
          onclick: (e) => { if (!e.target.closest('button')) F.toggleGroup(grp.id); },
          ondblclick: (e) => { if (!e.target.closest('button')) { e.stopPropagation(); F.editGroup(grp); } },
          oncontextmenu: (e) => { e.preventDefault(); e.stopPropagation(); groupMenu(grp); },
        },
          badge,
          F.h('span.tg-name', { text: grp.name }),
          grp.collapsed ? favStack : '',
          F.h('span.tg-count', { text: String(members.length) }),
          addBtn,
          editBtn,
          F.h('span.tg-chev', { html: F.icon('chevron') }),
        );
        // Drag any tab onto group header or body to add it to this group
        const onGroupDragOver = (e) => {
          if (!F.dragTab) return;
          e.preventDefault(); e.stopPropagation();
          clearDrop();
          wrap.classList.add('drop-into');
        };
        const onGroupDrop = (e) => {
          const dragged = F.tabById(F.dragTab);
          clearDrop();
          if (!dragged) return;
          e.preventDefault(); e.stopPropagation();
          if (dragged.split) F.removeFromSplit(dragged.id, false);
          dragged.essential = false;
          dragged.pinned = false;
          dragged.ws = grp.ws || F.activeWs;
          dragged.group = grp.id;
          grp.collapsed = false;
          F.pruneEmptyGroups();
          F.layout(); F.changed();
        };
        head.addEventListener('dragover', onGroupDragOver);
        head.addEventListener('drop', onGroupDrop);
        wrap.addEventListener('dragover', (e) => { if (F.dragTab && e.target === wrap) onGroupDragOver(e); });
        wrap.addEventListener('dragleave', (e) => { if (e.target === wrap) wrap.classList.remove('drop-into'); });
        wrap.addEventListener('drop', (e) => { if (e.target === wrap) onGroupDrop(e); });

        const body = F.h('div.tg-body');
        if (!grp.collapsed) members.forEach((m) => body.append(getOrUpdateTabEl(m)));
        const horizAdd = F.h('button.ib.xs.tg-h-add', {
          html: F.icon('plus'),
          dataset: { tip: `New tab in ${grp.name}` },
          onclick: (e) => { e.stopPropagation(); F.createTab('flux://home', { group: grp.id, ws: grp.ws }); },
        });
        wrap.append(head, body, !grp.collapsed ? horizAdd : '');
        target.push(wrap);
      } else {
        target.push(getOrUpdateTabEl(t));
      }
    }
    syncChildren(pinnedBox, pinnedDesired);
    syncChildren(list, listDesired);
    $('#tabs-divider').hidden = false;

    const curActive = F.activeTab()?.id || null;
    if (curActive && curActive !== lastActiveTabId) {
      lastActiveTabId = curActive;
      const activeNode = tabNodes.get(curActive)?.el;
      if (activeNode) activeNode.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }
  }

  async function groupMenu(grp) {
    const id = await F.native.menu([
      { id: 'new', label: 'New Tab in Group' },
      { id: 'edit', label: 'Edit Name & Color…' },
      { id: 'toggle', label: grp.collapsed ? 'Expand Group' : 'Collapse Group' },
      { type: 'separator' },
      { id: 'ungroup', label: 'Ungroup Tabs' },
      { id: 'close', label: 'Close All Tabs in Group' },
    ]);
    if (id === 'new') { grp.collapsed = false; F.createTab('flux://home', { group: grp.id, ws: grp.ws }); }
    else if (id === 'edit') F.editGroup(grp);
    else if (id === 'toggle') F.toggleGroup(grp.id);
    else if (id === 'ungroup') F.ungroup(grp.id);
    else if (id === 'close') F.closeGroup(grp.id);
  }

  F.editGroup = (grp = null, initialTabs = null) => F.modal((box, close) => {
    const palette = F.GROUP_COLORS || ['#0a84ff', '#38a3a5', '#52b788', '#d4a373', '#c97b63', '#b56576', '#8d7b9e', '#8e8e93'];
    const icons = F.GROUP_ICONS || ['folder', 'briefcase', 'code', 'book', 'compass', 'flame', 'star', 'music'];
    let color = grp?.color || palette[Object.keys(F.groups).length % palette.length];
    let icon = grp?.icon || 'folder';
    const name = F.h('input', { type: 'text', value: grp?.name || '', placeholder: 'e.g. Research, Shopping, Work' });
    const ig = F.h('div.emoji-grid', { style: { gridTemplateColumns: 'repeat(8, 1fr)' } });
    icons.forEach((ic) => {
      const b = F.h('button', { html: F.icon(ic), dataset: { tip: ic } });
      b.classList.toggle('sel', ic === icon);
      b.onclick = () => { icon = ic; ig.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b)); };
      ig.append(b);
    });
    const cr = F.h('div.color-row');
    palette.forEach((c) => {
      const b = F.h('button', { style: { background: c } });
      b.classList.toggle('sel', c === color);
      b.onclick = () => { color = c; cr.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b)); };
      cr.append(b);
    });
    const save = () => {
      const n = name.value.trim() || 'Group';
      if (grp) {
        grp.name = n;
        grp.color = color;
        grp.icon = icon;
        F.changed();
      } else {
        const selTabs = initialTabs
          || (F.selected.size ? [...F.selected].map(F.tabById) : [F.activeTab()].filter((x) => x && !x.essential && !x.pinned && !x.group));
        F.createGroup(selTabs, { name: n, color, icon });
        F.selected.clear();
      }
      close(true);
    };
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });

    const actions = grp
      ? F.h('div.modal-actions', {},
          F.h('button.btn', { text: 'Ungroup', onclick: () => { F.ungroup(grp.id); close(null); } }),
          F.h('button.btn.danger', { text: 'Close Group', onclick: () => { F.closeGroup(grp.id); close(null); } }),
          F.h('div.grow'),
          F.h('button.btn.primary', { text: 'Save', onclick: save }),
        )
      : F.h('div.modal-actions', {},
          F.h('button.btn', { text: 'Auto-Group Sites', onclick: () => { close(null); F.autoGroupByDomain(); } }),
          F.h('div.grow'),
          F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }),
          F.h('button.btn.primary', { text: 'Create', onclick: save }),
        );

    box.append(
      F.h('h3', { text: grp ? 'Edit Tab Group' : 'New Tab Group' }),
      F.h('p.sub', { text: grp ? 'Customize the name, icon, and color of this tab group.' : 'Group related tabs into a sleek color-coded folder. Drag tabs in or out anytime.' }),
      F.h('label', { text: 'Group Name' }), name,
      F.h('label', { text: 'Icon' }), ig,
      F.h('label', { text: 'Color' }), cr,
      actions,
    );
  });

  F.toggleMute = (t) => {
    t.muted = !t.muted;
    const wv = F.viewOf(t);
    try { wv?.setAudioMuted(t.muted); } catch { /* */ }
    F.changed();
  };

  // ───────── per-tab interactions ─────────
  function bindTabEl(el, t) {
    el.addEventListener('mousedown', (e) => {
      if (e.button === 1) { e.preventDefault(); F.closeTab(t.id); }
    });
    el.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) {
        // multi-select for split view
        const a = F.activeTab();
        if (a && !F.selected.size && a.id !== t.id && !a.essential) F.selected.add(a.id);
        if (F.selected.has(t.id)) F.selected.delete(t.id); else F.selected.add(t.id);
        F.emit('render');
        if (F.selected.size >= 2) F.toast(`${F.selected.size} tabs selected`, { icon: 'split', action: 'Split view', onAction: () => F.splitTabs([...F.selected]) });
        return;
      }
      F.activate(t.id);
    });
    el.addEventListener('dblclick', (e) => {
      if (t.essential || e.target.closest('button')) return;
      // rename tab inline
      const title = el.querySelector('.title');
      if (!title) return;
      title.contentEditable = 'true'; title.focus();
      document.getSelection().selectAllChildren(title);
      const done = () => { title.contentEditable = 'false'; const v = title.textContent.trim(); if (v) t.title = v; F.changed(); };
      title.addEventListener('blur', done, { once: true });
      title.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); title.blur(); } });
    });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); tabMenu(t); });
    el.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('flux/tab', t.id);
      e.dataTransfer.setData('text/uri-list', t.url);
      e.dataTransfer.effectAllowed = 'move';
      document.body.classList.add('dragging');
      F.dragTab = t.id;
    });
    el.addEventListener('dragend', () => { document.body.classList.remove('dragging'); F.dragTab = null; clearDrop(); });
    el.addEventListener('dragover', (e) => {
      if (!F.dragTab || F.dragTab === t.id) return;
      e.preventDefault();
      clearDrop();
      if (el.classList.contains('ess')) { el.style.outline = '2px solid var(--accent)'; return; }
      const r = el.getBoundingClientRect();
      const before = document.body.classList.contains('tabs-horiz')
        ? e.clientX < r.left + r.width / 2
        : e.clientY < r.top + r.height / 2;
      el.classList.add(before ? 'drop-before' : 'drop-after');
    });
    el.addEventListener('drop', (e) => {
      e.preventDefault(); e.stopPropagation();
      const dragged = F.tabById(F.dragTab);
      if (!dragged || dragged.id === t.id) return clearDrop();
      const before = el.classList.contains('drop-before');
      clearDrop();
      if (dragged.split && dragged.split !== t.split) F.removeFromSplit(dragged.id, false);
      dragged.essential = t.essential;
      dragged.pinned = !!t.pinned;
      dragged.ws = t.essential ? null : t.ws;
      dragged.group = (t.essential || t.pinned) ? null : (t.group || null);
      if (dragged.pinned && !dragged.pinnedUrl) dragged.pinnedUrl = dragged.url;
      F.tabs = F.tabs.filter((x) => x.id !== dragged.id);
      const idx = F.tabs.findIndex((x) => x.id === t.id);
      F.tabs.splice(before || t.essential ? idx : idx + 1, 0, dragged);
      F.pruneEmptyGroups();
      F.layout(); F.changed();
    });
  }
  function clearDrop() {
    F.$$('.drop-before,.drop-after').forEach((x) => x.classList.remove('drop-before', 'drop-after'));
    F.$$('.drop-into').forEach((x) => x.classList.remove('drop-into'));
    F.$$('.ess').forEach((x) => { x.style.outline = ''; });
  }
  // zone drops: essentials / pinned / normal list
  const zoneDrop = (el, apply) => {
    el.addEventListener('dragover', (e) => { if (!F.dragTab) return; e.preventDefault(); if (e.target === el) { clearDrop(); el.classList.add('drop-into'); } });
    el.addEventListener('dragleave', (e) => { if (e.target === el) el.classList.remove('drop-into'); });
    el.addEventListener('drop', (e) => {
      const t = F.tabById(F.dragTab); clearDrop();
      if (!t) return;
      e.preventDefault();
      if (t.split) F.removeFromSplit(t.id, false);
      apply(t);
      F.tabs = F.tabs.filter((x) => x.id !== t.id); F.tabs.push(t);
      F.layout(); F.changed();
    });
  };
  zoneDrop($('#essentials'), (t) => { t.essential = true; t.pinned = false; t.ws = null; t.group = null; F.pruneEmptyGroups(); });
  zoneDrop($('#pinned-tabs'), (t) => { t.essential = false; t.pinned = true; t.pinnedUrl = t.pinnedUrl || t.url; t.ws = F.activeWs; t.group = null; F.pruneEmptyGroups(); });
  zoneDrop($('#tab-list'), (t) => { t.essential = false; t.pinned = false; t.ws = F.activeWs; t.group = null; F.pruneEmptyGroups(); });
  zoneDrop($('#tabs-empty-drop'), (t) => { t.essential = false; t.pinned = false; t.ws = F.activeWs; t.group = null; F.pruneEmptyGroups(); });
  zoneDrop($('#tabs-divider'), (t) => { t.essential = false; t.pinned = true; t.pinnedUrl = t.pinnedUrl || t.url; t.ws = F.activeWs; t.group = null; F.pruneEmptyGroups(); });

  // ───────── context menus ─────────
  async function tabMenu(t) {
    const others = F.workspaces.filter((w) => w.id !== t.ws);
    const selected = [...F.selected];
    const items = [
      ...(selected.length >= 2 ? [{ id: 'split-sel', label: `Split ${selected.length} Selected Tabs` }, { type: 'separator' }] : []),
      { id: 'reload', label: 'Reload' },
      { id: 'dup', label: 'Duplicate' },
      { id: 'copy', label: 'Copy Link' },
      { id: 'mute', label: t.muted ? 'Unmute Tab' : 'Mute Tab' },
      { id: 'rename', label: 'Rename…' },
      { type: 'separator' },
      { id: 'pin', label: t.pinned ? 'Unpin Tab' : 'Pin Tab', enabled: !t.essential },
      { id: 'ess', label: t.essential ? 'Remove from Essentials' : 'Add to Essentials' },
      ...(others.length && !t.essential ? [{ label: 'Move to Workspace', submenu: others.map((w) => ({ id: `ws:${w.id}`, label: w.name })) }] : []),
      ...(!t.essential && !t.pinned ? [{
        label: 'Tab Group',
        submenu: [
          { id: 'grp:new', label: 'New Group…' },
          ...Object.values(F.groups).filter((g) => g.ws === t.ws).map((g) => ({ id: `grp:${g.id}`, label: `Add to ${g.name}` })),
          ...(t.group ? [{ type: 'separator' }, { id: 'grp:remove', label: 'Remove from Group' }] : []),
        ],
      }] : []),
      { type: 'separator' },
      ...(t.split ? [{ id: 'unsplit-one', label: 'Remove from Split View' }, { id: 'unsplit', label: 'Close Split View' }]
        : [{ id: 'split-active', label: 'Split with Current Tab', enabled: !t.essential && F.activeTab()?.id !== t.id && !F.activeTab()?.essential }, { id: 'split-pick', label: 'Split with…', enabled: !t.essential }]),
      { id: 'sleep', label: 'Put Tab to Sleep', enabled: !t.sleeping },
      { id: 'sleep-others', label: 'Sleep All Other Tabs' },
      { id: 'group-domain', label: 'Auto-Group Tabs by Domain' },
      {
        label: 'Reopen in Container',
        submenu: [
          { id: 'ctr:default', label: 'Default Session' },
          ...Object.values(F.CONTAINERS || {}).map((c) => ({ id: `ctr:${c.id}`, label: `${c.name} Container` })),
        ],
      },
      { id: 'boost', label: 'Boost This Site…', enabled: /^https?:/.test(t.url) },
      { id: 'qr', label: 'Share via QR Code…', enabled: /^https?:/.test(t.url) },
      { id: 'float', label: 'Pin as Floating Mini-Browser', enabled: /^https?:/.test(t.url) },
      { id: 'read-later', label: 'Save to Reading List', enabled: /^https?:/.test(t.url) },
      { id: 'open-ext', label: 'Open in System Browser', enabled: /^https?:/.test(t.url) },
      { type: 'separator' },
      { id: 'close-others', label: 'Close Other Tabs' },
      { id: 'close-below', label: 'Close Tabs Below' },
      { id: 'close', label: t.pinned ? 'Close Pinned Tab' : 'Close Tab' },
    ];
    const id = await F.native.menu(items);
    if (!id) return;
    if (id.startsWith('ws:')) return F.moveToWorkspace(t, id.slice(3));
    if (id === 'grp:new') {
      F.editGroup(null, selected.length > 1 ? selected.map(F.tabById) : [t]);
      return;
    }
    if (id === 'grp:remove') { t.group = null; F.pruneEmptyGroups(); F.changed(); return; }
    if (id.startsWith('grp:')) { t.group = id.slice(4); F.pruneEmptyGroups(); F.changed(); return; }
    if (id.startsWith('ctr:')) {
      const cid = id.slice(4);
      const container = cid === 'default' ? null : cid;
      F.createTab(t.url, { container, afterId: t.id, ws: t.ws });
      F.toast(container ? `Opened in ${F.CONTAINERS[container]?.name || container} Container` : 'Opened in Default Session', { icon: 'shield' });
      return;
    }
    switch (id) {
      case 'split-sel': return F.splitTabs(selected);
      case 'reload': F.viewOf(t)?.reload(); break;
      case 'dup': F.duplicate(t); break;
      case 'copy': navigator.clipboard.writeText(t.url); F.toast('Link copied', { icon: 'link' }); break;
      case 'mute': F.toggleMute(t); break;
      case 'rename': { const v = await F.prompt('Rename tab', { value: t.title }); if (v) { t.title = v; F.changed(); } break; }
      case 'pin': F.togglePin(t); break;
      case 'ess': F.toggleEssential(t); break;
      case 'unsplit-one': F.removeFromSplit(t.id); break;
      case 'unsplit': F.unsplit(t.split); break;
      case 'split-active': F.splitTabs([F.activeTab().id, t.id]); break;
      case 'split-pick': F.activate(t.id); F.palette.open('split'); break;
      case 'sleep': F.sleepTab(t); F.layout(); F.changed(); break;
      case 'sleep-others': {
        let n = 0;
        F.tabs.forEach((x) => { if (x.id !== t.id && !x.sleeping && !x.playing) { F.sleepTab(x); n++; } });
        F.layout(); F.changed();
        F.toast(`Put ${n} other tab${n === 1 ? '' : 's'} to sleep`, { icon: 'moon' });
        break;
      }
      case 'group-domain': F.autoGroupByDomain(); break;
      case 'qr': F.showQrCode?.(t.url, t.title); break;
      case 'float': F.floatWin?.open(t.url, t.title); break;
      case 'read-later': F.saveToReadingList?.(t); break;
      case 'open-ext': F.native.openExternal(t.url); F.toast('Opened in system browser', { icon: 'external' }); break;
      case 'boost': F.activate(t.id); F.openBoost(t); break;
      case 'close-others': F.wsTabs().filter((x) => x.id !== t.id && !x.pinned).forEach((x) => F.closeTab(x.id, { silent: true })); break;
      case 'close-below': { const l = F.wsTabs().filter((x) => !x.pinned); l.slice(l.findIndex((x) => x.id === t.id) + 1).forEach((x) => F.closeTab(x.id, { silent: true })); break; }
      case 'close': t.forceClose = true; F.closeTab(t.id, { silent: true }); break;
      default:
    }
  }
  async function splitMenu(sp) {
    const id = await F.native.menu([
      { id: 'cols', label: 'Side by Side', type: 'checkbox', checked: sp.layout === 'cols' },
      { id: 'rows', label: 'Stacked', type: 'checkbox', checked: sp.layout === 'rows' },
      { id: 'grid', label: 'Grid', type: 'checkbox', checked: sp.layout === 'grid', enabled: sp.tabs.length > 2 },
      { type: 'separator' },
      { id: 'unsplit', label: 'Close Split View' },
    ]);
    if (id === 'unsplit') F.unsplit(sp.id); else if (id) F.setSplitLayout(sp.id, id);
  }
  F.splitMenu = splitMenu;

  // ───────── split toolbar ─────────
  function renderSplitBar() {
    const a = F.activeTab();
    const sp = a?.split && F.splits[a.split];
    const bar = $('#split-bar');
    bar.hidden = !sp;
    if (!sp) return;
    bar.innerHTML = '';
    const b = (icon, tip, fn, on) => { const el = F.h('button.ib.xs', { html: F.icon(icon), dataset: { tip }, onclick: fn }); el.classList.toggle('on', !!on); bar.append(el); };
    b('split', 'Side by side', () => F.setSplitLayout(sp.id, 'cols'), sp.layout === 'cols');
    b('rows', 'Stacked', () => F.setSplitLayout(sp.id, 'rows'), sp.layout === 'rows');
    if (sp.tabs.length > 2) b('grid', 'Grid', () => F.setSplitLayout(sp.id, 'grid'), sp.layout === 'grid');
    if (sp.tabs.length < 4) b('plus', 'Add a tab to split', () => F.palette.open('split'));
    b('bookmark', 'Save Split Layout Preset', async () => {
      const urls = sp.tabs.map((id) => F.tabById(id)?.url).filter(Boolean);
      if (urls.length < 2) return;
      const name = await F.prompt('Save Split Layout Preset', { placeholder: 'e.g. Coding + Docs, Trading Desk' });
      if (!name) return;
      const list = Array.isArray(F.settings.splitPresets) ? [...F.settings.splitPresets] : [];
      list.unshift({ id: F.uid(), name, layout: sp.layout, urls });
      F.setSetting('splitPresets', list.slice(0, 20));
      F.toast(`Saved split layout "${name}"`, { icon: 'split' });
    });
    b('maximize', 'Close split view', () => F.unsplit(sp.id));
  }
  F.openSplitPreset = (preset) => {
    if (!preset || !Array.isArray(preset.urls) || preset.urls.length < 2) return;
    const ids = preset.urls.slice(0, 4).map((u) => F.createTab(u, { background: true }).id);
    F.splitTabs(ids, preset.layout || 'cols');
    F.toast(`Opened "${preset.name}"`, { icon: 'split' });
  };
  $('#views').addEventListener('mousemove', (e) => {
    const r = $('#views').getBoundingClientRect();
    document.body.classList.toggle('split-hover', e.clientY - r.top < 50);
  });

  // ───────── workspaces ─────────
  let lastWsKey = '';
  let lastActiveWsId = null;
  function renderWorkspaces() {
    const box = $('#ws-switcher');
    const key = `${F.activeWs}|${F.isPrivate ? 1 : 0}|` + F.workspaces.map((w) => `${w.id}:${w.icon}:${w.name}`).join(',');
    if (key !== lastWsKey) {
      lastWsKey = key;
      box.innerHTML = '';
      for (const w of F.workspaces) {
        const el = F.h('button.ws-dot', { html: F.wsIcon(w.icon), dataset: { tip: w.name } });
        el.classList.toggle('active', w.id === F.activeWs);
        el.onclick = () => F.switchWorkspace(w.id);
        el.oncontextmenu = (e) => { e.preventDefault(); wsMenu(w); };
        el.addEventListener('dragover', (e) => { if (F.dragTab) { e.preventDefault(); el.classList.add('drop-into'); } });
        el.addEventListener('dragleave', () => el.classList.remove('drop-into'));
        el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('drop-into'); const t = F.tabById(F.dragTab); if (t) { F.moveToWorkspace(t, w.id); F.toast(`Moved to ${w.name}`, { icon: 'layers' }); } });
        box.append(el);
      }
      if (!F.isPrivate) box.append(F.h('button.ws-dot.ws-add', { html: F.icon('plus'), dataset: { tip: 'New workspace' }, onclick: () => F.editWorkspace() }));
      if (F.activeWs !== lastActiveWsId) {
        lastActiveWsId = F.activeWs;
        const activeDot = box.querySelector('.ws-dot.active');
        if (activeDot) activeDot.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      }
    }
    const layBtn = $('#btn-layout');
    if (layBtn) {
      const isH = F.settings?.tabLayout === 'horizontal';
      F.setIcon(layBtn, isH ? 'sidebar' : 'rows');
      layBtn.dataset.tip = isH ? 'Switch to Vertical Sidebar Tabs' : 'Switch to Horizontal Top Tabs';
    }
  }
  async function wsMenu(w) {
    const id = await F.native.menu([
      { id: 'edit', label: 'Edit Workspace…' },
      { id: 'new', label: 'New Workspace…' },
      { type: 'separator' },
      { id: 'group-domain', label: 'Auto-Group Tabs by Domain' },
      { id: 'stash-ws', label: 'Save Workspace Snapshot…' },
      { id: 'sessions', label: 'Saved Sessions…' },
      { id: 'bm-all', label: 'Bookmark All Open Tabs' },
      { id: 'close-dups', label: 'Close Duplicate Tabs' },
      { id: 'sleep-all', label: 'Sleep Inactive Tabs' },
      { id: 'mem-opt', label: 'Optimize Memory' },
      { type: 'separator' },
      { id: 'del', label: 'Delete Workspace', enabled: F.workspaces.length > 1 },
    ]);
    if (id === 'edit') F.editWorkspace(w);
    if (id === 'new') F.editWorkspace();
    if (id === 'group-domain') F.autoGroupByDomain();
    if (id === 'stash-ws') F.saveSessionSnapshot?.();
    if (id === 'sessions') F.openSessionsModal?.();
    if (id === 'bm-all') F.bookmarkWorkspaceTabs();
    if (id === 'close-dups') F.closeDuplicates();
    if (id === 'sleep-all') F.sleepInactive();
    if (id === 'mem-opt') F.optimizeMemory?.();
    if (id === 'del') F.deleteWorkspace(w.id);
  }
  F.bookmarkWorkspaceTabs = () => {
    const webTabs = F.wsTabs().filter((t) => /^https?:/.test(t.url));
    if (!webTabs.length) return F.toast('No web tabs to bookmark', { icon: 'bookmark' });
    const seen = new Set(F.data.bookmarks.map((b) => b.url));
    let added = 0;
    for (const t of webTabs) {
      if (seen.has(t.url)) continue;
      seen.add(t.url);
      F.data.bookmarks.unshift({ url: t.url, title: t.title || t.url, favicon: t.favicon, added: Date.now() });
      added++;
    }
    if (added) { F.save('bookmarks'); F.emit('render'); F.panels.refresh(); }
    F.toast(added ? `Bookmarked ${added} tab${added > 1 ? 's' : ''}` : 'All open tabs are already bookmarked', { icon: 'bookmark' });
  };
  F.wsMenu = wsMenu;

  const COLORS = ['#71717a', '#0a84ff', '#38a3a5', '#52b788', '#8a9a5b', '#d4a373', '#c97b63', '#b56576', '#8d7b9e', '#64748b', '#a1a1aa', '#e4e4e7'];
  F.editWorkspace = (w) => F.modal((box, close) => {
    let icon = (w?.icon && F.WS_ICONS.includes(w.icon)) ? w.icon : F.WS_ICONS[F.workspaces.length % F.WS_ICONS.length];
    let color = w?.color || COLORS[F.workspaces.length % COLORS.length];
    const name = F.h('input', { type: 'text', value: w?.name || '', placeholder: 'e.g. Work, Research, Reading' });
    const eg = F.h('div.emoji-grid');
    F.WS_ICONS.forEach((ic) => { const b = F.h('button', { html: F.icon(ic), dataset: { tip: ic } }); b.classList.toggle('sel', ic === icon); b.onclick = () => { icon = ic; eg.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b)); }; eg.append(b); });
    const cr = F.h('div.color-row');
    COLORS.forEach((c) => { const b = F.h('button', { style: { background: c } }); b.classList.toggle('sel', c === color); b.onclick = () => { color = c; cr.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b)); }; cr.append(b); });
    const save = () => {
      const n = name.value.trim() || 'Workspace';
      if (w) { Object.assign(w, { name: n, icon, color }); if (w.id === F.activeWs) document.body.style.setProperty('--ws', color); F.changed(); } else F.createWorkspace({ name: n, icon, color });
      close(true);
    };
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    box.append(
      F.h('h3', { text: w ? 'Edit workspace' : 'New workspace' }),
      F.h('p.sub', { text: 'Workspaces keep separate sets of tabs with their own subtle tint.' }),
      F.h('label', { text: 'Name' }), name,
      F.h('label', { text: 'Icon' }), eg,
      F.h('label', { text: 'Tint' }), cr,
      F.h('div.modal-actions', {}, F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }), F.h('button.btn.primary', { text: w ? 'Save' : 'Create', onclick: save })),
    );
  });

  // ───────── mini player ─────────
  let lastMpKey = '';
  function renderMiniPlayer() {
    const mp = $('#mini-player');
    const t = F.tabById(F.mediaTab);
    const visible = F.visibleIds();
    if (!t || visible.includes(t.id) || t.sleeping) { mp.hidden = true; lastMpKey = 'hidden'; return; }
    const key = `${t.id}|${t.playing ? 1 : 0}|${t.speed || 1}|${t.title || ''}|${t.url || ''}|${t.favicon || ''}`;
    if (key === lastMpKey) return;
    lastMpKey = key;
    mp.hidden = false;
    mp.classList.toggle('paused', !t.playing);
    mp.innerHTML = '';
    const art = F.h('div.mp-art', {}, F.favEl(t.url, t.favicon));
    const meta = F.h('div.mp-meta', { onclick: () => F.activate(t.id) },
      F.h('div.mp-title', { text: t.title }),
      F.h('div.mp-host', { html: `<span class="eq"><i></i><i></i><i></i></span>${F.esc(F.hostname(t.url))}` }));
    const spd = F.h('button.zoom-pill', {
      text: `${t.speed || 1}×`,
      dataset: { tip: 'Cycle video/audio speed' },
      onclick: () => F.cyclePlaybackSpeed?.(t),
    });
    const play = F.h('button.ib.xs', { html: F.icon(t.playing ? 'pause' : 'play'), dataset: { tip: t.playing ? 'Pause' : 'Play' }, onclick: () => F.mediaToggle(t) });
    const pip = F.h('button.ib.xs', { html: F.icon('pip'), dataset: { tip: 'Picture in picture' }, onclick: () => F.pip(t) });
    const x = F.h('button.ib.xs', { html: F.icon('x'), dataset: { tip: 'Dismiss' }, onclick: () => { if (t.playing) F.mediaToggle(t); F.mediaTab = null; F.emit('render'); } });
    mp.append(art, meta, spd, play, pip, x);
  }

  // ───────── static buttons ─────────
  F.setIcon($('#btn-back'), 'back');
  F.setIcon($('#btn-forward'), 'forward');
  F.setIcon($('#btn-reload'), 'reload');
  F.setIcon($('#btn-home'), 'home');
  F.setIcon($('#btn-ext'), 'puzzle');
  F.setIcon($('#btn-media-hub'), 'music');
  F.setIcon($('#btn-key'), 'key');
  F.setIcon($('#btn-copy'), 'link');
  F.setIcon($('#btn-compact'), 'sidebar');
  F.setIcon($('#btn-menu'), 'sliders');
  F.setIcon($('#btn-layout'), 'rows');
  F.setIcon($('#btn-music'), 'music');
  F.setIcon($('#btn-wali'), 'wali');
  F.setIcon($('#btn-ai'), 'sparkles');
  F.setIcon($('#btn-panel'), 'panel');
  F.setIcon($('#btn-ws-menu'), 'more');
  F.setIcon($('#btn-new-group'), 'folder');
  F.setIcon($('#btn-new-group-h'), 'folder');
  F.setIcon($('#btn-tab-filter'), 'search');
  F.setIcon($('#tab-filter-ic'), 'search');
  F.setIcon($('#tab-filter-close'), 'x');
  $('#new-tab-btn .nt-icon').innerHTML = F.icon('plus');
  const ngIc = $('#btn-add-group-inline .ng-icon');
  if (ngIc) ngIc.innerHTML = F.icon('folder');
  $('.empty-logo').innerHTML = F.LOGO;

  // Always-visible Extensions Widget bar
  let lastExtWidgetKey = '';
  function renderExtWidget() {
    const box = $('#ext-widget');
    if (!box) return;
    const exts = F.data.extensions || [];
    const key = exts.map((x) => `${x.id}:${x.name}:${x.icon || ''}`).join('|');
    if (key === lastExtWidgetKey && box.children.length) return;
    lastExtWidgetKey = key;
    box.innerHTML = '';

    const headBtn = F.h('button.ew-head', {
      dataset: { tip: exts.length ? `Extensions (${exts.length})` : 'Extensions' },
      onclick: () => F.panels.toggle('extensions'),
    },
      F.h('span.ew-ic', { html: F.icon('puzzle') }),
    );
    const iconsWrap = F.h('div.ew-icons');
    for (const x of exts.slice(0, 6)) {
      const btn = F.h('button.ew-ext-btn', {
        dataset: { tip: x.name },
        onclick: () => {
          if (x.popup) F.native.extPopup(x.id);
          else if (x.options) F.createTab(x.options);
          else F.panels.open('extensions');
        },
        oncontextmenu: async (e) => {
          e.preventDefault();
          const pick = await F.native.menu([
            ...(x.popup ? [{ id: 'pop', label: `Open ${x.name}` }] : []),
            ...(x.options ? [{ id: 'opt', label: 'Options' }] : []),
            { id: 'mgr', label: 'Manage Extensions' },
            { type: 'separator' },
            { id: 'rm', label: 'Remove Extension' },
          ]);
          if (pick === 'pop') F.native.extPopup(x.id);
          else if (pick === 'opt') F.createTab(x.options);
          else if (pick === 'mgr') F.panels.open('extensions');
          else if (pick === 'rm') await F.native.extRemove(x.id);
        },
      }, x.icon ? F.h('img', { src: x.icon, alt: '' }) : F.h('span', { html: F.icon('puzzle') }));
      iconsWrap.append(btn);
    }
    const addBtn = F.h('button.ib.xs.ew-add', {
      html: F.icon('plus'),
      dataset: { tip: 'Add Chrome Extension' },
      onclick: () => F.panels.open('extensions'),
    });
    box.append(headBtn, iconsWrap, addBtn);
  }
  F.on('render', renderExtWidget);
  setTimeout(renderExtWidget, 250);

  // Inline tab filter bar
  const tfWrap = $('#tab-filter-wrap');
  const tfIn = $('#tab-filter-in');
  const toggleTabFilter = (open) => {
    const next = open === undefined ? tfWrap.hidden : open;
    tfWrap.hidden = !next;
    $('#btn-tab-filter').classList.toggle('on', next);
    if (next) { tfIn.focus(); tfIn.select(); }
    else { tabFilterQuery = ''; tfIn.value = ''; renderTabs(); }
  };
  $('#btn-tab-filter').onclick = () => toggleTabFilter();
  $('#tab-filter-close').onclick = () => toggleTabFilter(false);
  tfIn.addEventListener('input', () => { tabFilterQuery = tfIn.value; renderTabs(); });
  tfIn.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); toggleTabFilter(false); } });

  async function showNavHistory(dir) {
    const wcId = F.wcIdOf(F.activeTab());
    if (!wcId) return;
    const { entries, active } = await F.native.navHistory(wcId);
    const slice = dir === 'back'
      ? entries.slice(0, active).reverse()
      : entries.slice(active + 1);
    if (!slice.length) return;
    const pick = await F.native.menu(slice.slice(0, 12).map((en) => ({ id: String(en.idx), label: en.title || en.url })));
    if (pick !== null) F.native.navGo(wcId, Number(pick));
  }

  async function openNavNeighborBg(dir) {
    const wcId = F.wcIdOf(F.activeTab());
    if (!wcId) return;
    const { entries, active } = await F.native.navHistory(wcId);
    const target = entries[dir === 'back' ? active - 1 : active + 1];
    if (target?.url) F.createTab(target.url, { background: true, afterId: F.activeTab()?.id });
  }

  // ───────── Interactive Back / Forward Hover History Popover ─────────
  const nhPop = $('#nav-hist-pop');
  let nhOpenTimer = 0;
  let nhCloseTimer = 0;

  function hideNavHistPop() {
    clearTimeout(nhOpenTimer);
    clearTimeout(nhCloseTimer);
    if (nhPop) nhPop.hidden = true;
  }
  function scheduleHideNavHistPop() {
    clearTimeout(nhOpenTimer);
    clearTimeout(nhCloseTimer);
    nhCloseTimer = setTimeout(() => { if (nhPop) nhPop.hidden = true; }, 240);
  }
  async function openNavHistPop(btn, dir) {
    const t = F.activeTab();
    const wcId = F.wcIdOf(t);
    if (!wcId || btn.disabled) return;
    const { entries, active } = await F.native.navHistory(wcId);
    const slice = dir === 'back'
      ? entries.slice(0, active).reverse()
      : entries.slice(active + 1);
    if (!slice.length) return;
    if (!btn.matches(':hover') && !nhPop.matches(':hover')) return;

    // Hide generic 1-line tooltip so it doesn't overlap our rich popover
    F.$('#tooltip')?.classList.remove('show');
    nhPop.innerHTML = '';
    nhPop.append(
      F.h('div.nh-head', {},
        F.h('span', { text: dir === 'back' ? 'Back History' : 'Forward History' }),
        F.h('span.nh-count', { text: `${slice.length} page${slice.length === 1 ? '' : 's'}` }),
      ),
    );
    const list = F.h('div.nh-list');
    for (const en of slice.slice(0, 14)) {
      const host = F.hostname(en.url) || F.displayUrl(en.url) || 'Fray';
      const favSrc = /^https?:/.test(en.url) ? `https://www.google.com/s2/favicons?sz=32&domain=${encodeURIComponent(host)}` : null;
      const item = F.h('button.nh-item', {
        onclick: (e) => {
          hideNavHistPop();
          if (e.metaKey || e.ctrlKey) F.createTab(en.url, { background: true, afterId: t?.id });
          else F.native.navGo(wcId, en.idx);
        },
        onauxclick: (e) => {
          if (e.button === 1) {
            e.preventDefault();
            hideNavHistPop();
            F.createTab(en.url, { background: true, afterId: t?.id });
          }
        },
      },
        F.h('div.nh-fav', {}, F.favEl(en.url, favSrc)),
        F.h('div.nh-meta', {},
          F.h('div.nh-title', { text: en.title || host }),
          F.h('div.nh-url', { text: F.isHome(en.url) ? 'flux://home' : host }),
        ),
        F.h('span.nh-go', { html: F.icon(dir === 'back' ? 'back' : 'forward') }),
      );
      list.append(item);
    }
    nhPop.append(list);

    const r = btn.getBoundingClientRect();
    const left = F.clamp(r.left, 10, innerWidth - 302);
    const top = Math.round(r.bottom + 8);
    nhPop.style.left = `${left}px`;
    nhPop.style.top = `${top}px`;
    nhPop.hidden = false;
  }

  const bindNavHistHover = (btn, dir) => {
    btn.addEventListener('mouseenter', () => {
      clearTimeout(nhCloseTimer);
      clearTimeout(nhOpenTimer);
      if (btn.disabled) return;
      nhOpenTimer = setTimeout(() => openNavHistPop(btn, dir), 190);
    });
    btn.addEventListener('mouseleave', scheduleHideNavHistPop);
  };
  bindNavHistHover($('#btn-back'), 'back');
  bindNavHistHover($('#btn-forward'), 'forward');
  nhPop.addEventListener('mouseenter', () => clearTimeout(nhCloseTimer));
  nhPop.addEventListener('mouseleave', scheduleHideNavHistPop);
  document.addEventListener('mousedown', (e) => {
    if (!nhPop.hidden && !e.target.closest('#nav-hist-pop') && !e.target.closest('#btn-back') && !e.target.closest('#btn-forward')) {
      hideNavHistPop();
    }
  });
  F.on('escape', hideNavHistPop);
  F.on('page-focus', hideNavHistPop);

  $('#btn-back').onclick = () => { hideNavHistPop(); F.runCommand('back'); };
  $('#btn-back').onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); hideNavHistPop(); openNavNeighborBg('back'); } };
  $('#btn-back').oncontextmenu = (e) => { e.preventDefault(); hideNavHistPop(); showNavHistory('back'); };
  $('#btn-forward').onclick = () => { hideNavHistPop(); F.runCommand('forward'); };
  $('#btn-forward').onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); hideNavHistPop(); openNavNeighborBg('forward'); } };
  $('#btn-forward').oncontextmenu = (e) => { e.preventDefault(); hideNavHistPop(); showNavHistory('forward'); };
  $('#btn-reload').onclick = () => F.runCommand(F.activeTab()?.loading ? 'stop' : 'reload');
  $('#btn-reload').onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); F.duplicate(F.activeTab()); } };
  $('#btn-home').onclick = () => F.runCommand('home');
  $('#btn-home').onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); F.createTab('flux://home'); } };
  $('#btn-compact').onclick = () => F.runCommand('toggle-compact');
  $('#url-icon').onclick = (e) => {
    e.stopPropagation();
    const t = F.activeTab();
    if (!t || F.isHome(t.url)) F.palette.open('location');
    else F.toggleSitePop();
  };
  $('#urlbar').onclick = (e) => { if (!e.target.closest('button')) F.palette.open('location'); };
  $('#urlbar').oncontextmenu = async (e) => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    const t = F.activeTab();
    const clip = (await navigator.clipboard.readText().catch(() => '')).trim();
    const pick = await F.native.menu([
      { id: 'copy', label: 'Copy Clean Address', enabled: !!(t?.url && !F.isHome(t.url)) },
      { id: 'open-ext', label: 'Open in System Browser', enabled: !!(t?.url && /^https?:/.test(t.url)) },
      { id: 'qr', label: 'Share via QR Code…', enabled: !!(t?.url && /^https?:/.test(t.url)) },
      ...(clip ? [{ id: 'paste-go', label: `Paste and ${F.looksLikeUrl(clip) ? 'Go' : 'Search'}` }] : []),
      { id: 'edit', label: 'Edit Address…' },
      { type: 'separator' },
      { id: 'bmbar', label: 'Show Bookmarks Bar', type: 'checkbox', checked: !!F.settings?.bookmarksBar },
    ]);
    if (pick === 'copy') F.runCommand('copy-url');
    else if (pick === 'open-ext') { F.native.openExternal(t?.url); F.toast('Opened in system browser', { icon: 'external' }); }
    else if (pick === 'qr') F.showQrCode(t?.url, t?.title);
    else if (pick === 'paste-go') F.navigate(clip);
    else if (pick === 'edit') F.palette.open('location');
    else if (pick === 'bmbar') F.patchSettings({ bookmarksBar: !F.settings.bookmarksBar });
  };
  $('#btn-media-hub').onclick = (e) => { e.stopPropagation(); F.toggleMediaHub?.(); };
  $('#btn-profile').onclick = (e) => { e.stopPropagation(); F.toggleProfilePop?.(); };
  $('#btn-ext').onclick = (e) => { e.stopPropagation(); F.toggleExtPop?.(); };
  const dlBtn = $('#btn-dl');
  if (dlBtn) dlBtn.onclick = (e) => { e.stopPropagation(); F.toggleDownloadsPop?.(); };
  $('#btn-cws-install').onclick = async (e) => {
    e.stopPropagation();
    const btn = $('#btn-cws-install');
    const id = btn.dataset.cwsId;
    if (!id) return;
    btn.disabled = true; btn.textContent = 'Installing…';
    const res = await F.native.extInstallStore(id);
    if (res?.ok) F.toast(`Installed ${res.ext.name}`, { icon: 'puzzle' });
    else { btn.disabled = false; btn.textContent = 'Add to Fray'; F.toast(res?.error || 'Install failed', { icon: 'puzzle' }); }
  };
  $('#btn-open-ext').onclick = (e) => {
    e.stopPropagation();
    const url = F.activeTab()?.url;
    if (url && /^https?:/.test(url)) {
      F.native.openExternal(url);
      F.toast('Opened in system browser', { icon: 'external' });
    }
  };
  $('#btn-key').onclick = (e) => { e.stopPropagation(); F.autofillActiveTab(); };
  $('#btn-copy').onclick = (e) => { e.stopPropagation(); F.runCommand('copy-url'); };
  $('#btn-star').onclick = (e) => { e.stopPropagation(); F.runCommand('bookmark'); };
  $('#btn-star').oncontextmenu = async (e) => {
    e.preventDefault(); e.stopPropagation();
    const pick = await F.native.menu([
      { id: 'bm', label: 'Toggle Bookmark (⌘D)' },
      { id: 'rl', label: 'Save to Reading List' },
    ]);
    if (pick === 'bm') F.runCommand('bookmark');
    else if (pick === 'rl') F.saveToReadingList();
  };
  $('#btn-reader').onclick = (e) => { e.stopPropagation(); F.runCommand('reader'); };
  $('#btn-shield').onclick = (e) => { e.stopPropagation(); F.toggleShieldPop(); };
  $('#btn-zoom').onclick = (e) => { e.stopPropagation(); F.runCommand('zoom', 0); };
  $('#new-tab-btn').onclick = () => F.createTab('flux://home');
  $('#new-tab-btn').oncontextmenu = async (e) => {
    e.preventDefault();
    const closed = [...(F.data.closed || [])].reverse().slice(0, 8);
    const pick = await F.native.menu([
      { id: 'new', label: 'New Tab (⌘T)' },
      { id: 'private', label: 'New Private Window (⌘⇧N)' },
      { id: 'split', label: 'Open New Tab in Split View' },
      ...(closed.length ? [
        { type: 'separator' },
        {
          label: `Recently Closed (${closed.length})`,
          submenu: closed.map((c, i) => ({ id: `reopen:${i}`, label: (c.title || c.url).slice(0, 48) })),
        },
      ] : []),
    ]);
    if (pick === 'new') F.createTab('flux://home');
    else if (pick === 'private') F.native.newWindow({ isPrivate: true });
    else if (pick === 'split') F.splitWithNew('flux://home');
    else if (pick && pick.startsWith('reopen:')) {
      const item = closed[Number(pick.slice(7))];
      if (item) {
        F.data.closed = F.data.closed.filter((x) => x !== item);
        F.createTab(item.url, { title: item.title, favicon: item.favicon });
      }
    }
  };
  $('#btn-clear-tabs').onclick = () => F.clearTabs();
  $('#btn-music').onclick = () => F.panels.toggle('music');
  $('#btn-wali').onclick = () => F.wali?.toggle();
  $('#btn-ai').onclick = () => F.panels.toggle('ai');
  F.on('audio', () => $('#btn-music').classList.toggle('on', F.audio.isPlaying));
  $('#btn-panel').onclick = () => F.panels.toggle(F.panels.last || 'notes');
  $('#btn-menu').onclick = () => F.toggleControlCenter();
  $('#btn-menu').oncontextmenu = (e) => { e.preventDefault(); F.mainMenu(); };
  $('#btn-layout').onclick = () => F.runCommand('toggle-tab-layout');
  $('#btn-ws-menu').onclick = () => wsMenu(F.ws());
  $('#btn-new-group').onclick = () => F.editGroup();
  $('#btn-new-group-h').onclick = () => F.editGroup();
  const addGrpInline = $('#btn-add-group-inline');
  if (addGrpInline) addGrpInline.onclick = () => F.editGroup();
  $('#ws-title').ondblclick = () => F.editWorkspace(F.ws());
  $('#empty-new').onclick = () => F.createTab('flux://home');
  $('#tabs-scroll').addEventListener('dblclick', (e) => { if (e.target.id === 'tabs-scroll' || e.target.id === 'tab-list' || e.target.id === 'tabs-empty-drop') F.createTab('flux://home'); });

  // swipe-to-switch workspaces with horizontal trackpad scroll on the vertical sidebar
  let wheelAcc = 0; let wheelLock = false;
  $('#sidebar').addEventListener('wheel', (e) => {
    if (document.body.classList.contains('tabs-horiz')) return;
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5 || wheelLock) return;
    wheelAcc += e.deltaX;
    if (Math.abs(wheelAcc) > 120) {
      F.cycleWorkspace(wheelAcc > 0 ? 1 : -1);
      wheelAcc = 0; wheelLock = true; setTimeout(() => { wheelLock = false; }, 600);
    }
  }, { passive: true });

  // ───────── sidebar resize & compact peek ─────────
  $('#sb-resizer').addEventListener('mousedown', (e) => {
    e.preventDefault();
    document.body.classList.add('resizing', 'col');
    const right = document.body.classList.contains('sb-right');
    const move = (ev) => {
      const w = F.clamp(right ? innerWidth - ev.clientX : ev.clientX, 200, 420);
      document.documentElement.style.setProperty('--sb-w', `${w}px`);
    };
    const up = () => {
      document.body.classList.remove('resizing', 'col');
      removeEventListener('mousemove', move); removeEventListener('mouseup', up);
      F.patchSettings({ sidebarWidth: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sb-w'), 10) });
    };
    addEventListener('mousemove', move); addEventListener('mouseup', up);
  });
  let peekTimer;
  const peek = (on) => {
    clearTimeout(peekTimer);
    if (on) document.body.classList.add('sb-peek');
    else peekTimer = setTimeout(() => { if (!document.querySelector('#sidebar:hover')) document.body.classList.remove('sb-peek'); }, 280);
  };
  F.peek = peek;
  $('#compact-hotzone').addEventListener('mouseenter', () => peek(true));
  $('#sidebar').addEventListener('mouseenter', () => peek(true));
  $('#sidebar').addEventListener('mouseleave', () => peek(false));
})();
