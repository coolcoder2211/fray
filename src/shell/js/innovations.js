/* Flux shell — Innovative Features Suite
 * 1. Spatial MRU Tab Switcher (Ctrl+Tab)
 * 2. Zen Focus / Theater Mode (⌘⇧F)
 * 3. Persistent Web Highlighter & Highlights Library
 * 4. Floating Mini-Browser Pin (Draggable, Resizable Overlay)
 * 5. Page Color Eyedropper & Live CSS/Font Designer X-Ray
 * 6. Per-Tab Media Playback Speed Controller (0.75×–3×)
 * 7. Listen to Page (TTS Reader) & Reading Time Analyzer
 * 8. Workspace Session Snapshots (Save & Restore Tab Sets)
 * 9. Per-Tab Quick Page Filters (Force Dark, Grayscale, Calm Motion)
 * 10. Tab Memory & Health Optimizer
 * 11. Smart Link Intelligence Bubble
 */
'use strict';
(() => {
  const $ = F.$;

  // ═══════════════════ 1. SPATIAL MRU TAB SWITCHER (Ctrl+Tab) ═══════════════════
  const mruWrap = $('#mru-switcher');
  let mruList = [];
  let mruIdx = 0;
  let mruOpen = false;

  function renderMru() {
    if (!mruWrap) return;
    mruWrap.innerHTML = '';
    const card = F.h('div.mru-card');
    const head = F.h('div.mru-head', {},
      F.h('span', { text: 'Switch Tab' }),
      F.h('span.mru-hint', { text: 'Ctrl+Tab to cycle · Release Ctrl to open' }),
    );
    const grid = F.h('div.mru-grid');
    mruList.forEach((t, i) => {
      const grp = t.group && F.groups[t.group];
      const ws = F.workspaces.find((w) => w.id === t.ws);
      const item = F.h('button.mru-item', {
        onclick: () => { closeMru(t.id); },
        onmouseenter: () => { mruIdx = i; highlightMru(); },
      },
        F.h('div.mru-top', {},
          F.h('div.mru-fav', {}, F.favEl(t.url, t.favicon)),
          F.h('div.mru-badges', {},
            grp ? F.h('span.mru-chip', { text: grp.name, style: { '--c': grp.color } }) : '',
            t.playing ? F.h('span.mru-chip.accent', { text: 'Audio' }) : '',
            t.sleeping ? F.h('span.mru-chip', { text: 'Asleep' }) : '',
          ),
        ),
        F.h('div.mru-title', { text: t.title || F.hostname(t.url) || 'New Tab' }),
        F.h('div.mru-sub', { text: `${F.hostname(t.url) || 'Fray'}${ws ? ` · ${ws.name}` : ''}` }),
      );
      item.classList.toggle('sel', i === mruIdx);
      grid.append(item);
    });
    card.append(head, grid);
    mruWrap.append(card);
  }

  function highlightMru() {
    mruWrap?.querySelectorAll('.mru-item').forEach((el, i) => el.classList.toggle('sel', i === mruIdx));
    const active = mruWrap?.querySelector('.mru-item.sel');
    if (active) active.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }

  function closeMru(commitId = null) {
    if (!mruOpen) return;
    mruOpen = false;
    if (mruWrap) mruWrap.hidden = true;
    const targetId = commitId || mruList[mruIdx]?.id;
    if (targetId && F.tabById(targetId)) F.activate(targetId);
  }

  F.openMruSwitcher = (dir = 1) => {
    const ordered = [...F.tabs].sort((a, b) => (b.lastActive || 0) - (a.lastActive || 0));
    if (ordered.length < 2) {
      F.toast('Open 2+ tabs to use the Spatial Switcher', { icon: 'layers' });
      return;
    }
    if (!mruOpen) {
      mruList = ordered.slice(0, 12);
      mruIdx = dir >= 0 ? 1 : mruList.length - 1;
      mruOpen = true;
      if (mruWrap) { mruWrap.hidden = false; renderMru(); }
    } else {
      mruIdx = (mruIdx + dir + mruList.length) % mruList.length;
      highlightMru();
    }
  };

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      F.openMruSwitcher(e.shiftKey ? -1 : 1);
    } else if (mruOpen) {
      if (e.key === 'Escape') { e.preventDefault(); mruOpen = false; if (mruWrap) mruWrap.hidden = true; }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); mruIdx = (mruIdx + 1) % mruList.length; highlightMru(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); mruIdx = (mruIdx - 1 + mruList.length) % mruList.length; highlightMru(); }
      else if (e.key === 'Enter') { e.preventDefault(); closeMru(); }
    }
  }, true);
  document.addEventListener('keyup', (e) => {
    if (mruOpen && e.key === 'Control') closeMru();
  }, true);
  mruWrap?.addEventListener('mousedown', (e) => { if (e.target === mruWrap) { mruOpen = false; mruWrap.hidden = true; } });
  F.on('escape', () => { if (mruOpen) { mruOpen = false; if (mruWrap) mruWrap.hidden = true; } });

  // ═══════════════════ 2. ZEN FOCUS / THEATER MODE ═══════════════════
  const focusPill = $('#focus-exit-pill');
  F.focusMode = false;
  F.toggleFocusMode = (force) => {
    const next = force === undefined ? !F.focusMode : !!force;
    F.focusMode = next;
    document.body.classList.toggle('focus-mode', next);
    if (focusPill) focusPill.hidden = !next;
    F.layout();
    if (next) F.toast('Zen Focus Mode — move to top edge or press Esc to exit', { icon: 'focus' });
  };
  if (focusPill) {
    focusPill.innerHTML = `${F.icon('focus')}<span>Zen Focus</span><button id="focus-exit-btn">Exit</button>`;
    focusPill.querySelector('#focus-exit-btn').onclick = () => F.toggleFocusMode(false);
  }
  document.addEventListener('mousemove', (e) => {
    if (!F.focusMode || !focusPill) return;
    focusPill.classList.toggle('show', e.clientY < 46);
  });
  F.on('escape', () => { if (F.focusMode) F.toggleFocusMode(false); });

  // ═══════════════════ 3. PERSISTENT WEB HIGHLIGHTER ═══════════════════
  const HL_COLORS = {
    amber: { label: 'Amber', bg: 'rgba(251, 191, 36, 0.36)', border: '#f59e0b' },
    mint: { label: 'Mint', bg: 'rgba(52, 211, 153, 0.34)', border: '#10b981' },
    sky: { label: 'Sky', bg: 'rgba(56, 189, 248, 0.34)', border: '#0ea5e9' },
    rose: { label: 'Rose', bg: 'rgba(251, 113, 133, 0.34)', border: '#f43f5e' },
  };
  F.HL_COLORS = HL_COLORS;

  function normUrl(u) {
    try { const x = new URL(u); return `${x.origin}${x.pathname}${x.search}`; } catch { return u || ''; }
  }

  F.applyHighlights = async (tab, wv) => {
    if (!tab || !wv || !/^https?:/.test(tab.url)) return;
    const key = normUrl(tab.url);
    const list = (F.data.highlights || []).filter((h) => h.urlKey === key);
    if (!list.length) return;
    const payload = list.map((h) => ({ id: h.id, text: h.text, bg: (HL_COLORS[h.color] || HL_COLORS.amber).bg, border: (HL_COLORS[h.color] || HL_COLORS.amber).border }));
    try {
      await wv.executeJavaScript(`(() => {
        const items = ${JSON.stringify(payload)};
        if (!document.getElementById('__flux-hl-style')) {
          const st = document.createElement('style');
          st.id = '__flux-hl-style';
          st.textContent = 'mark.flux-hl{color:inherit;border-radius:3px;padding:0 2px;box-decoration-break:clone;-webkit-box-decoration-break:clone;}';
          document.head.appendChild(st);
        }
        const already = new Set([...document.querySelectorAll('mark.flux-hl')].map(m => m.dataset.fluxHl));
        for (const it of items) {
          if (already.has(it.id) || !it.text || it.text.length < 3) continue;
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            const p = node.parentElement;
            if (!p || /^(SCRIPT|STYLE|TEXTAREA|INPUT|MARK)$/i.test(p.tagName)) continue;
            const idx = node.nodeValue.indexOf(it.text);
            if (idx >= 0) {
              try {
                const range = document.createRange();
                range.setStart(node, idx);
                range.setEnd(node, idx + it.text.length);
                const mk = document.createElement('mark');
                mk.className = 'flux-hl';
                mk.dataset.fluxHl = it.id;
                mk.style.background = it.bg;
                mk.style.borderBottom = '2px solid ' + it.border;
                range.surroundContents(mk);
              } catch {}
              break;
            }
          }
        }
      })()`);
    } catch { /* ignore */ }
  };

  F.highlightSelection = async (text, color = 'amber', tab = F.activeTab()) => {
    const clean = String(text || '').trim().slice(0, 600);
    if (!clean || !tab || !/^https?:/.test(tab.url)) return F.toast('Select text on a webpage to highlight', { icon: 'highlight' });
    const entry = {
      id: F.uid(),
      url: tab.url,
      urlKey: normUrl(tab.url),
      title: tab.title || F.hostname(tab.url),
      text: clean,
      color: HL_COLORS[color] ? color : 'amber',
      time: Date.now(),
    };
    F.data.highlights.unshift(entry);
    if (F.data.highlights.length > 500) F.data.highlights.pop();
    F.save('highlights');
    const wv = F.viewOf(tab);
    if (wv) await F.applyHighlights(tab, wv);
    F.toast('Highlighted & saved to page', { icon: 'highlight', action: 'View All', onAction: () => F.openHighlightsModal() });
  };

  F.openHighlightsModal = () => F.modal((box, close) => {
    const list = F.data.highlights || [];
    const search = F.h('input', { type: 'text', placeholder: 'Search saved highlights…' });
    const wrap = F.h('div', { style: { maxHeight: '46vh', overflowY: 'auto', marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '7px' } });
    const draw = () => {
      wrap.innerHTML = '';
      const q = search.value.trim().toLowerCase();
      const filtered = list.filter((h) => !q || `${h.text} ${h.title} ${h.url}`.toLowerCase().includes(q));
      if (!filtered.length) {
        wrap.append(F.h('p.sub', { text: q ? 'No matching highlights.' : 'Select text on any webpage, right-click, and pick "Highlight on Page". They stay pinned when you revisit!', style: { textAlign: 'center', padding: '24px 0' } }));
        return;
      }
      for (const h of filtered) {
        const col = HL_COLORS[h.color] || HL_COLORS.amber;
        const card = F.h('div.hl-item', { style: { '--c': col.border } },
          F.h('div.hl-quote', { text: h.text }),
          F.h('div.hl-foot', {},
            F.h('span', { text: `${F.hostname(h.url)} · ${F.timeAgo(h.time)}` }),
            F.h('div', { style: { display: 'flex', gap: '4px' } },
              F.h('button.btn.xs', { text: 'Open', onclick: () => { close(null); F.createTab(h.url); } }),
              F.h('button.btn.xs', { text: 'Copy', onclick: () => { navigator.clipboard.writeText(h.text); F.toast('Highlight copied', { icon: 'copy' }); } }),
              F.h('button.ib.xs', { html: F.icon('trash'), dataset: { tip: 'Delete' }, onclick: () => { F.data.highlights = F.data.highlights.filter((x) => x.id !== h.id); F.save('highlights'); draw(); } }),
            ),
          ),
        );
        wrap.append(card);
      }
    };
    search.oninput = draw;
    draw();
    box.append(
      F.h('h3', { text: `Web Highlights (${list.length})` }),
      F.h('p.sub', { text: 'Highlights automatically reappear whenever you revisit the page.' }),
      search,
      wrap,
      F.h('div.modal-actions', {}, F.h('button.btn.primary', { text: 'Done', onclick: () => close(true) })),
    );
  });

  // ═══════════════════ 4. FLOATING MINI-BROWSER PIN ═══════════════════
  const floatEl = $('#float-win');
  const floatHead = $('#float-head');
  const floatTitle = $('#float-title');
  const floatBody = $('#float-body');
  const floatResize = $('#float-resize');
  let floatWv = null;
  let floatUrl = '';
  let floatGhost = false;

  F.floatWin = {
    get isOpen() { return floatEl && !floatEl.hidden; },
    open(url, title) {
      if (!floatEl) return;
      const target = url || F.activeTab()?.url || 'flux://home';
      floatUrl = target;
      floatTitle.textContent = title || F.hostname(target) || 'Mini Browser';
      floatBody.innerHTML = '';
      const wv = document.createElement('webview');
      wv.setAttribute('partition', F.partition);
      wv.setAttribute('allowpopups', '');
      wv.src = target;
      wv.addEventListener('did-navigate', (e) => { floatUrl = e.url; floatTitle.textContent = F.hostname(e.url) || e.url; });
      wv.addEventListener('page-title-updated', (e) => { if (e.title) floatTitle.textContent = e.title; });
      floatBody.append(wv);
      floatWv = wv;
      if (!floatEl.style.left) {
        floatEl.style.left = `${Math.max(24, innerWidth - 440)}px`;
        floatEl.style.top = `${Math.max(76, innerHeight - 560)}px`;
        floatEl.style.width = '400px';
        floatEl.style.height = '500px';
      }
      floatEl.hidden = false;
      F.toast('Pinned as Floating Mini-Browser', { icon: 'float' });
    },
    close() {
      if (!floatEl) return;
      floatEl.hidden = true;
      floatBody.innerHTML = '';
      floatWv = null;
    },
  };

  if (floatEl) {
    F.setIcon($('#float-back'), 'back');
    F.setIcon($('#float-reload'), 'reload');
    F.setIcon($('#float-ghost'), 'eye');
    F.setIcon($('#float-expand'), 'maximize');
    F.setIcon($('#float-close'), 'x');
    $('#float-back').onclick = () => { try { if (floatWv?.canGoBack()) floatWv.goBack(); } catch {} };
    $('#float-reload').onclick = () => { try { floatWv?.reload(); } catch {} };
    $('#float-ghost').onclick = () => {
      floatGhost = !floatGhost;
      floatEl.classList.toggle('ghost', floatGhost);
      $('#float-ghost').classList.toggle('on', floatGhost);
    };
    $('#float-expand').onclick = () => { const u = floatUrl; F.floatWin.close(); if (u) F.createTab(u); };
    $('#float-close').onclick = () => F.floatWin.close();

    // Drag mini-browser by header
    floatHead.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      document.body.classList.add('resizing');
      const r = floatEl.getBoundingClientRect();
      const dx = e.clientX - r.left;
      const dy = e.clientY - r.top;
      const move = (ev) => {
        floatEl.style.left = `${F.clamp(ev.clientX - dx, 8, innerWidth - r.width - 8)}px`;
        floatEl.style.top = `${F.clamp(ev.clientY - dy, 8, innerHeight - 60)}px`;
      };
      const up = () => { document.body.classList.remove('resizing'); removeEventListener('mousemove', move); removeEventListener('mouseup', up); };
      addEventListener('mousemove', move); addEventListener('mouseup', up);
    });

    // Resize mini-browser from bottom-right corner
    floatResize.addEventListener('mousedown', (e) => {
      e.preventDefault(); e.stopPropagation();
      document.body.classList.add('resizing');
      const r = floatEl.getBoundingClientRect();
      const move = (ev) => {
        floatEl.style.width = `${F.clamp(ev.clientX - r.left, 280, Math.min(820, innerWidth - r.left - 12))}px`;
        floatEl.style.height = `${F.clamp(ev.clientY - r.top, 220, Math.min(820, innerHeight - r.top - 12))}px`;
      };
      const up = () => { document.body.classList.remove('resizing'); removeEventListener('mousemove', move); removeEventListener('mouseup', up); };
      addEventListener('mousemove', move); addEventListener('mouseup', up);
    });
  }

  // ═══════════════════ 5. EYEDROPPER & DESIGNER CSS/FONT INSPECTOR ═══════════════════
  F.pickColor = async () => {
    if (!window.EyeDropper) return F.toast('Color Eyedropper is unavailable on this OS', { icon: 'droplet' });
    try {
      const { sRGBHex } = await new EyeDropper().open();
      if (!sRGBHex) return;
      const hex = sRGBHex.toLowerCase();
      navigator.clipboard.writeText(hex);
      const el = F.h('div.toast', {},
        F.h('span', { style: { width: '14px', height: '14px', borderRadius: '4px', background: hex, border: '1px solid rgba(255,255,255,0.28)', flex: 'none' } }),
        F.h('span', { text: `Picked ${hex} (copied)` }),
      );
      $('#toasts').append(el);
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 3000);
    } catch { /* cancelled */ }
  };

  F.toggleInspector = async (tab = F.activeTab()) => {
    const wv = F.viewOf(tab);
    if (!tab || !wv || !/^https?:/.test(tab.url)) return F.toast('Open a webpage to use Designer X-Ray', { icon: 'eye' });
    try {
      const active = await wv.executeJavaScript(`(() => {
        if (window.__fluxXray) { window.__fluxXray(); return false; }
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483646;border:1.5px solid #0a84ff;background:rgba(10,132,255,0.10);border-radius:3px;transition:all .06s ease-out;';
        const hud = document.createElement('div');
        hud.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483647;padding:8px 11px;border-radius:10px;background:rgba(18,18,22,0.94);color:#f4f4f6;font:500 11.5px/1.45 -apple-system,SF Pro Text,monospace;border:1px solid rgba(255,255,255,0.14);box-shadow:0 12px 32px rgba(0,0,0,0.45);max-width:300px;backdrop-filter:blur(16px);';
        document.documentElement.append(box, hud);
        let cur = null;
        const onMove = (e) => {
          const el = document.elementFromPoint(e.clientX, e.clientY);
          if (!el || el === box || el === hud) return;
          cur = el;
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          box.style.left = r.left + 'px'; box.style.top = r.top + 'px'; box.style.width = r.width + 'px'; box.style.height = r.height + 'px';
          const fam = (cs.fontFamily || '').split(',')[0].replace(/['"]/g, '');
          const tag = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).slice(0,2).join('.') : '');
          hud.innerHTML = '<div style="color:#64d2ff;font-weight:600;margin-bottom:3px">' + tag.slice(0, 44) + '</div>'
            + '<div>' + Math.round(r.width) + ' × ' + Math.round(r.height) + ' px</div>'
            + '<div>' + fam + ' · ' + cs.fontSize + ' / ' + cs.fontWeight + '</div>'
            + '<div style="display:flex;align-items:center;gap:5px;margin-top:2px"><span style="width:10px;height:10px;border-radius:3px;border:1px solid rgba(255,255,255,.3);background:' + cs.color + '"></span>' + cs.color + '</div>'
            + '<div style="opacity:.55;margin-top:3px;font-size:10.5px">Click to copy CSS · Esc to exit</div>';
          const hx = Math.min(window.innerWidth - 312, Math.max(10, e.clientX + 14));
          const hy = e.clientY + 125 > window.innerHeight ? Math.max(10, e.clientY - 120) : e.clientY + 14;
          hud.style.left = hx + 'px'; hud.style.top = hy + 'px';
        };
        const onClick = (e) => {
          if (!cur) return;
          e.preventDefault(); e.stopPropagation();
          const cs = getComputedStyle(cur);
          const snippet = 'font-family: ' + cs.fontFamily + ';\\nfont-size: ' + cs.fontSize + ';\\nfont-weight: ' + cs.fontWeight + ';\\ncolor: ' + cs.color + ';\\nbackground: ' + cs.backgroundColor + ';';
          navigator.clipboard?.writeText(snippet).catch(() => {});
          cleanup();
        };
        const onKey = (e) => { if (e.key === 'Escape') cleanup(); };
        const cleanup = () => {
          document.removeEventListener('mousemove', onMove, true);
          document.removeEventListener('click', onClick, true);
          document.removeEventListener('keydown', onKey, true);
          box.remove(); hud.remove();
          delete window.__fluxXray;
        };
        document.addEventListener('mousemove', onMove, true);
        document.addEventListener('click', onClick, true);
        document.addEventListener('keydown', onKey, true);
        window.__fluxXray = cleanup;
        return true;
      })()`);
      F.toast(active ? 'Designer X-Ray on — hover elements, click to copy CSS' : 'Designer X-Ray off', { icon: 'eye' });
    } catch { F.toast('Designer X-Ray unavailable on this page', { icon: 'eye' }); }
  };

  // ═══════════════════ 6. PER-TAB PLAYBACK SPEED CONTROLLER ═══════════════════
  const SPEEDS = [0.75, 1, 1.25, 1.5, 2, 2.5, 3];
  F.setPlaybackSpeed = async (rate, tab = F.activeTab()) => {
    const wv = F.viewOf(tab);
    if (!tab || !wv || !/^https?:/.test(tab.url)) return F.toast('Open a page with video or audio', { icon: 'gauge' });
    const r = Number(rate) || 1;
    tab.speed = r;
    try {
      const count = await wv.executeJavaScript(`(() => {
        const list = [...document.querySelectorAll('video,audio')];
        list.forEach((m) => { m.playbackRate = ${r}; });
        return list.length;
      })()`);
      F.emit('render');
      F.toast(count ? `Playback speed set to ${r}×` : `Speed ${r}× (no active media found yet)`, { icon: 'gauge' });
    } catch { /* */ }
  };
  F.cyclePlaybackSpeed = (tab = F.activeTab()) => {
    const cur = tab?.speed || 1;
    const idx = SPEEDS.indexOf(cur);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    return F.setPlaybackSpeed(next, tab);
  };

  // ═══════════════════ 7. LISTEN TO PAGE (TTS READER) & READING STATS ═══════════════════
  const ttsPill = $('#tts-pill');
  const ttsState = { active: false, paused: false, rate: 1, title: '', chunks: [], idx: 0 };

  function renderTtsPill() {
    if (!ttsPill) return;
    ttsPill.hidden = !ttsState.active;
    if (!ttsState.active) return;
    ttsPill.innerHTML = '';
    ttsPill.append(
      F.h('span.tts-dot'),
      F.h('div.tts-meta', {},
        F.h('div.tts-title', { text: ttsState.title || 'Reading page' }),
        F.h('div.tts-sub', { text: ttsState.paused ? 'Paused' : `Listening · ${ttsState.rate}×` }),
      ),
      F.h('button.zoom-pill', {
        text: `${ttsState.rate}×`,
        dataset: { tip: 'Change reading speed' },
        onclick: () => {
          const rates = [1, 1.25, 1.5, 1.75, 2];
          ttsState.rate = rates[(rates.indexOf(ttsState.rate) + 1) % rates.length];
          if (ttsState.active && !ttsState.paused) speakChunk(ttsState.idx);
          renderTtsPill();
        },
      }),
      F.h('button.ib.xs', {
        html: F.icon(ttsState.paused ? 'play' : 'pause'),
        dataset: { tip: ttsState.paused ? 'Resume' : 'Pause' },
        onclick: () => {
          if (ttsState.paused) { speechSynthesis.resume(); ttsState.paused = false; }
          else { speechSynthesis.pause(); ttsState.paused = true; }
          renderTtsPill();
        },
      }),
      F.h('button.ib.xs', {
        html: F.icon('x'),
        dataset: { tip: 'Stop listening' },
        onclick: () => F.stopReadAloud(),
      }),
    );
  }

  function speakChunk(i) {
    speechSynthesis.cancel();
    if (!ttsState.active || i >= ttsState.chunks.length) {
      F.stopReadAloud();
      return;
    }
    ttsState.idx = i;
    const u = new SpeechSynthesisUtterance(ttsState.chunks[i]);
    u.rate = ttsState.rate;
    u.onend = () => { if (ttsState.active && !ttsState.paused) speakChunk(i + 1); };
    u.onerror = () => { F.stopReadAloud(); };
    speechSynthesis.speak(u);
  }

  F.stopReadAloud = () => {
    ttsState.active = false;
    ttsState.paused = false;
    ttsState.chunks = [];
    try { speechSynthesis.cancel(); } catch {}
    renderTtsPill();
  };

  F.toggleReadAloud = async (tab = F.activeTab()) => {
    if (ttsState.active) return F.stopReadAloud();
    if (!tab || !/^https?:/.test(tab.url)) return F.toast('Open an article or webpage to listen', { icon: 'volume' });
    const txt = await F.extractPageText(tab);
    if (!txt || txt.length < 20) return F.toast('No readable text found on this page', { icon: 'volume' });
    const sentences = txt.slice(0, 12000).match(/[^.!?]+[.!?]+|\S+$/g) || [txt.slice(0, 2000)];
    const chunks = [];
    let buf = '';
    for (const s of sentences) {
      if ((buf + ' ' + s).length > 320 && buf) { chunks.push(buf.trim()); buf = s; }
      else buf += ' ' + s;
    }
    if (buf.trim()) chunks.push(buf.trim());
    ttsState.active = true;
    ttsState.paused = false;
    ttsState.title = tab.title || F.hostname(tab.url);
    ttsState.chunks = chunks;
    ttsState.idx = 0;
    renderTtsPill();
    speakChunk(0);
  };

  F.getReadingStats = async (tab = F.activeTab()) => {
    const wv = F.viewOf(tab);
    if (!tab || !wv || !/^https?:/.test(tab.url)) return null;
    try {
      return await wv.executeJavaScript(`(() => {
        const text = (document.body?.innerText || '').trim();
        const words = text ? text.split(/\\s+/).filter(Boolean).length : 0;
        const mins = Math.max(1, Math.round(words / 225));
        return { words, mins };
      })()`);
    } catch { return null; }
  };

  // ═══════════════════ 8. WORKSPACE SESSION SNAPSHOTS ═══════════════════
  F.saveSessionSnapshot = async () => {
    const ws = F.ws();
    const tabs = F.wsTabs();
    if (!tabs.length) return F.toast('No tabs in this workspace to save', { icon: 'archive' });
    const defaultName = `${ws?.name || 'Workspace'} · ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    const name = await F.prompt('Save Workspace Snapshot', {
      sub: `Save ${tabs.length} tab${tabs.length === 1 ? '' : 's'} and their groups to restore anytime.`,
      value: defaultName,
      ok: 'Save Snapshot',
    });
    if (!name || !name.trim()) return;
    const usedGroupIds = new Set(tabs.map((t) => t.group).filter(Boolean));
    const groups = {};
    for (const gid of usedGroupIds) if (F.groups[gid]) groups[gid] = { ...F.groups[gid] };
    const snap = {
      id: F.uid(),
      name: name.trim(),
      wsName: ws?.name || 'Workspace',
      time: Date.now(),
      groups,
      tabs: tabs.map(({ url, title, favicon, pinned, group }) => ({ url, title, favicon, pinned: !!pinned, group: group || null })),
    };
    F.data.sessions.unshift(snap);
    if (F.data.sessions.length > 40) F.data.sessions.pop();
    F.save('sessions');
    F.toast(`Saved snapshot "${snap.name}" (${tabs.length} tabs)`, { icon: 'archive', action: 'View', onAction: () => F.openSessionsModal() });
  };

  F.restoreSessionSnapshot = (snap) => {
    if (!snap?.tabs?.length) return;
    const gidMap = {};
    for (const [oldId, g] of Object.entries(snap.groups || {})) {
      const nid = F.uid();
      gidMap[oldId] = nid;
      F.groups[nid] = { id: nid, name: g.name, color: g.color, icon: g.icon || 'folder', collapsed: false, ws: F.activeWs };
    }
    let last = null;
    snap.tabs.forEach((t, idx) => {
      last = F.createTab(t.url, {
        title: t.title,
        favicon: t.favicon,
        pinned: !!t.pinned,
        group: t.group ? gidMap[t.group] : null,
        background: idx < snap.tabs.length - 1,
      });
    });
    if (last) F.activate(last.id);
    F.toast(`Restored "${snap.name}" (${snap.tabs.length} tabs)`, { icon: 'archive' });
  };

  F.openSessionsModal = () => F.modal((box, close) => {
    const list = F.data.sessions || [];
    const wrap = F.h('div', { style: { maxHeight: '46vh', overflowY: 'auto', marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '7px' } });
    const draw = () => {
      wrap.innerHTML = '';
      if (!list.length) {
        wrap.append(F.h('p.sub', { text: 'No saved workspace snapshots yet. Save your current tabs to stash projects and restore them anytime.', style: { textAlign: 'center', padding: '22px 0' } }));
        return;
      }
      for (const s of list) {
        const card = F.h('div.snap-card', {},
          F.h('div.snap-meta', {},
            F.h('strong', { text: s.name }),
            F.h('small', { text: `${s.tabs.length} tab${s.tabs.length === 1 ? '' : 's'} · ${s.wsName || 'Workspace'} · ${F.timeAgo(s.time)}` }),
          ),
          F.h('div', { style: { display: 'flex', gap: '5px', alignItems: 'center', flex: 'none' } },
            F.h('button.btn.xs.primary', { text: 'Restore', onclick: () => { close(null); F.restoreSessionSnapshot(s); } }),
            F.h('button.ib.xs', { html: F.icon('trash'), dataset: { tip: 'Delete snapshot' }, onclick: () => { F.data.sessions = F.data.sessions.filter((x) => x.id !== s.id); F.save('sessions'); draw(); } }),
          ),
        );
        wrap.append(card);
      }
    };
    draw();
    box.append(
      F.h('h3', { text: 'Session Snapshots' }),
      F.h('p.sub', { text: 'Stash and restore entire sets of tabs and tab groups in one click.' }),
      wrap,
      F.h('div.modal-actions', {},
        F.h('button.btn', { text: 'Save Current Workspace', onclick: () => { close(null); F.saveSessionSnapshot(); } }),
        F.h('div.grow'),
        F.h('button.btn.primary', { text: 'Done', onclick: () => close(true) }),
      ),
    );
  });

  // ═══════════════════ 9. PER-TAB QUICK PAGE FILTERS ═══════════════════
  F.applyPageFilters = async (tab, wv) => {
    if (!tab || !wv || !/^https?:/.test(tab.url)) return;
    const f = tab.filters || {};
    const parts = [];
    if (f.dark) parts.push('invert(0.92) hue-rotate(180deg)');
    if (f.gray) parts.push('grayscale(1)');
    const filterCss = parts.length ? `html { filter: ${parts.join(' ')} !important; }${f.dark ? ' img, video, picture, canvas, iframe { filter: invert(1) hue-rotate(180deg) !important; }' : ''}` : '';
    const calmCss = f.calm ? '*, *::before, *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }' : '';
    const css = `${filterCss}\n${calmCss}`.trim();
    try {
      await wv.executeJavaScript(`(() => {
        let el = document.getElementById('__flux-page-filters');
        if (!${JSON.stringify(css)}) { if (el) el.remove(); return; }
        if (!el) { el = document.createElement('style'); el.id = '__flux-page-filters'; document.head.appendChild(el); }
        el.textContent = ${JSON.stringify(css)};
      })()`);
    } catch { /* */ }
  };

  F.togglePageFilter = async (key, tab = F.activeTab()) => {
    if (!tab || !/^https?:/.test(tab.url)) return F.toast('Open a webpage first', { icon: 'wand' });
    tab.filters = { ...(tab.filters || {}), [key]: !tab.filters?.[key] };
    const wv = F.viewOf(tab);
    if (wv) await F.applyPageFilters(tab, wv);
    const labels = { dark: 'Quick Dark Mode', gray: 'Grayscale Focus', calm: 'Calm Motion' };
    F.toast(`${labels[key] || key} ${tab.filters[key] ? 'enabled' : 'disabled'}`, { icon: 'wand' });
  };

  // ═══════════════════ 10. TAB MEMORY & HEALTH OPTIMIZER ═══════════════════
  F.getMemoryStats = () => {
    const total = F.tabs.length;
    const sleeping = F.tabs.filter((t) => t.sleeping).length;
    const active = total - sleeping;
    const seen = new Set();
    let dups = 0;
    for (const t of F.tabs) { if (!t.pinned && seen.has(t.url)) dups++; else seen.add(t.url); }
    const ramSavedMb = sleeping * 78; // conservative avg Chromium renderer footprint
    return { total, active, sleeping, dups, ramSavedMb };
  };

  F.optimizeMemory = () => {
    const visible = new Set(F.visibleIds());
    const seen = new Set();
    let closedDups = 0;
    let slept = 0;
    for (const t of [...F.tabs]) {
      if (!t.pinned && !visible.has(t.id) && seen.has(t.url)) {
        F.closeTab(t.id, { silent: true });
        closedDups++;
        continue;
      }
      seen.add(t.url);
    }
    for (const t of F.tabs) {
      if (!visible.has(t.id) && !t.sleeping && !t.playing && !t.pipActive) {
        F.sleepTab(t);
        slept++;
      }
    }
    F.changed();
    const parts = [];
    if (slept) parts.push(`slept ${slept} idle tab${slept === 1 ? '' : 's'}`);
    if (closedDups) parts.push(`closed ${closedDups} duplicate${closedDups === 1 ? '' : 's'}`);
    F.toast(parts.length ? `Memory optimized — ${parts.join(' & ')}` : 'Memory is already lean', { icon: 'cpu' });
  };

  F.showMemoryModal = () => F.modal((box, close) => {
    const m = F.getMemoryStats();
    const grid = F.h('div.mem-grid', {},
      F.h('div.mem-stat', {}, F.h('strong', { text: String(m.active) }), F.h('small', { text: 'Awake Tabs' })),
      F.h('div.mem-stat', {}, F.h('strong', { text: String(m.sleeping) }), F.h('small', { text: 'Sleeping Tabs' })),
      F.h('div.mem-stat', {}, F.h('strong', { text: `~${m.ramSavedMb} MB` }), F.h('small', { text: 'Est. RAM Saved' })),
    );
    box.append(
      F.h('h3', { text: 'Tab Performance & Memory' }),
      F.h('p.sub', { text: `${m.total} total tabs across ${F.workspaces.length} workspace${F.workspaces.length === 1 ? '' : 's'}${m.dups ? ` · ${m.dups} duplicate${m.dups === 1 ? '' : 's'} detected` : ''}.` }),
      grid,
      F.h('div.modal-actions', {},
        F.h('button.btn', { text: 'Close', onclick: () => close(null) }),
        F.h('button.btn.primary', { text: 'Optimize Now', onclick: () => { F.optimizeMemory(); close(true); } }),
      ),
    );
  });

  // ═══════════════════ 11. MULTI-PROFILE SWITCHER POPOVER ═══════════════════
  const profPop = $('#profile-pop');
  document.addEventListener('mousedown', (e) => {
    if (profPop && !profPop.hidden && !e.target.closest('#profile-pop') && !e.target.closest('#btn-profile')) {
      profPop.hidden = true;
    }
  });
  F.on('escape', () => { if (profPop) profPop.hidden = true; });
  F.on('page-focus', () => { if (profPop) profPop.hidden = true; });

  F.openNewProfileModal = () => F.modal((box, close) => {
    const colors = F.PROFILE_COLORS || ['#0a84ff', '#f4f4f6', '#16a34a', '#14b8a6', '#22c55e', '#f59e0b', '#f97316', '#ec4899', '#8b5cf6', '#64748b'];
    let color = colors[(F.data.profiles?.length || 1) % colors.length];
    const nameIn = F.h('input', { type: 'text', placeholder: 'e.g. Work, School, Dev' });
    const preview = F.h('span.prof-av.xl', { text: 'P' });
    const syncPreview = () => {
      const ch = (nameIn.value.trim()[0] || 'P').toUpperCase();
      const light = F.isLightHex(color);
      preview.textContent = ch;
      preview.style.background = color;
      preview.style.color = light ? '#14151a' : '#ffffff';
      preview.style.border = light ? '1px solid rgba(0,0,0,0.16)' : '0';
    };
    syncPreview();
    nameIn.addEventListener('input', syncPreview);
    const cr = F.h('div.color-row');
    colors.forEach((c) => {
      const b = F.h('button', {
        style: { background: c, border: F.isLightHex(c) ? '1.5px solid rgba(128,128,140,0.45)' : '' },
      });
      b.classList.toggle('sel', c === color);
      b.onclick = () => { color = c; syncPreview(); cr.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b)); };
      cr.append(b);
    });
    const save = async () => {
      const n = nameIn.value.trim();
      if (!n) return;
      const prof = await F.native.profilesCreate({ name: n, color });
      close(prof);
      if (prof) {
        F.toast(`Created profile "${prof.name}"`, { icon: 'layers' });
        F.native.profilesOpen({ profileId: prof.id });
      }
    };
    nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    box.append(
      F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' } },
        preview,
        F.h('div', {},
          F.h('h3', { text: 'New Browser Profile', style: { margin: '0' } }),
          F.h('p.sub', { text: 'Isolated cookies, logins, history, bookmarks, Wali AI & tabs.', style: { margin: '2px 0 0' } }),
        ),
      ),
      F.h('label', { text: 'Profile Name' }), nameIn,
      F.h('label', { text: 'Profile Color' }), cr,
      F.h('div.modal-actions', {},
        F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }),
        F.h('button.btn.primary', { text: 'Create & Open', onclick: save }),
      ),
    );
  });

  const provPillClass = (prov) => (prov === 'google' ? 'prov-google' : prov === 'microsoft' ? 'prov-microsoft' : prov === 'github' ? 'prov-github' : prov === 'apple' ? 'prov-apple' : prov === 'meta' ? 'prov-meta' : '');

  F.toggleProfilePop = async () => {
    if (!profPop) return;
    if (!profPop.hidden) { profPop.hidden = true; return; }
    const [list] = await Promise.all([
      F.native.profilesList?.().then((x) => x || []) || F.data.profiles || [],
    ]);
    F.data.profiles = list;
    const cur = list.find((p) => p.id === F.profileId) || { id: 'default', name: F.isGuest ? 'Guest' : F.isPrivate ? 'Private' : 'Personal', color: '#0a84ff' };
    profPop.innerHTML = '';

    const accentColor = F.isPrivate ? '#52525b' : (cur.color || '#0a84ff');
    const lightAv = F.isLightHex(accentColor);
    const subText = F.isGuest ? 'Temporary guest session'
      : F.isPrivate ? 'Private browsing window'
      : cur.email ? cur.email
      : 'Local profile';

    // Centered, serene Apple/Arc-style profile header with soft ambient tint (no nested box)
    const banner = F.h('div.prof-banner', { style: { '--pc': accentColor } },
      cur.avatar
        ? F.h('img.prof-av.xxl', { src: cur.avatar, style: { objectFit: 'cover' } })
        : F.h('span.prof-av.xxl', {
          text: (cur.name || 'P')[0].toUpperCase(),
          style: { background: accentColor, color: lightAv ? '#14151a' : '#ffffff', border: lightAv ? '1px solid rgba(0,0,0,0.14)' : '' },
        }),
      F.h('div.prof-banner-name', { text: cur.name }),
      F.h('div.prof-banner-sub', { text: subText }),
    );

    if (!F.isPrivate && !F.isGuest) {
      const dots = F.h('div.prof-dots');
      for (const c of F.PROFILE_COLORS) {
        const sw = F.h(`button.prof-sw${cur.color === c ? '.sel' : ''}`, {
          style: { background: c, border: F.isLightHex(c) ? '1px solid rgba(128,128,140,0.45)' : '' },
          dataset: { tip: c === '#ffffff' ? 'Google White' : c === '#16a34a' ? 'Emerald Green' : 'Profile color' },
          onclick: async () => {
            await F.native.profilesUpdate?.({ id: cur.id, color: c });
            profPop.hidden = true;
            F.toggleProfilePop();
          },
        });
        dots.append(sw);
      }
      banner.append(dots);
    }

    // Clean, minimal profile switcher list
    const listWrap = F.h('div.prof-section');
    const rows = F.h('div.prof-list');
    for (const p of list) {
      const isMe = !F.isPrivate && p.id === F.profileId;
      const pCol = p.color || '#0a84ff';
      const pLight = F.isLightHex(pCol);
      const row = F.h('button.prof-row', {
        className: isMe ? 'cur' : '',
        onclick: () => { profPop.hidden = true; if (!isMe) F.native.profilesOpen({ profileId: p.id }); },
      },
        p.avatar
          ? F.h('img.prof-av', { src: p.avatar, style: { objectFit: 'cover' } })
          : F.h('span.prof-av', {
            text: (p.name || 'P')[0].toUpperCase(),
            style: { background: pCol, color: pLight ? '#14151a' : '#ffffff', border: pLight ? '1px solid rgba(0,0,0,0.14)' : '' },
          }),
        F.h('div', { style: { flex: '1', minWidth: '0' } },
          F.h('div.prof-name', { text: p.name }),
          p.email ? F.h('div.prof-sub', { text: p.email }) : '',
        ),
        isMe ? F.h('span.prof-check', { html: F.icon('check') }) : '',
      );
      rows.append(row);
    }
    listWrap.append(rows);

    // Clean footer actions
    const syncRow = (!F.isPrivate && !F.isGuest && (cur.email || cur.uid))
      ? F.h('div.prof-ghost-row', { style: { marginBottom: '2px' } },
          F.h('button.prof-ghost', { html: `${F.icon('cloud')}<span>Sync Push</span>`, onclick: () => { profPop.hidden = true; F.cloudSyncPush?.(); } }),
          F.h('button.prof-ghost', { html: `${F.icon('download')}<span>Sync Pull</span>`, onclick: () => { profPop.hidden = true; F.cloudSyncPull?.(); } }),
        )
      : '';

    const actions = F.h('div.prof-actions', {},
      syncRow,
      F.h('button.btn.primary.prof-cta', {
        text: 'Sign In or Add Account',
        onclick: () => { profPop.hidden = true; F.openProfileAuthModal('signup'); },
      }),
      F.h('div.prof-ghost-row', {},
        F.h('button.prof-ghost', { html: `${F.icon('plus')}<span>Local</span>`, onclick: () => { profPop.hidden = true; F.openNewProfileModal(); } }),
        F.h('button.prof-ghost', { html: `${F.icon('eyeoff')}<span>Guest</span>`, onclick: () => { profPop.hidden = true; F.native.profilesOpen({ isGuest: true }); } }),
        F.h('button.prof-ghost', { html: `${F.icon('sliders')}<span>Manage</span>`, onclick: () => { profPop.hidden = true; F.runCommand('settings', 'sync'); } }),
      ),
    );

    profPop.append(banner, listWrap, actions);
    const btn = $('#btn-profile');
    if (btn) {
      const r = btn.getBoundingClientRect();
      const horiz = document.body.classList.contains('tabs-horiz');
      profPop.style.left = `${F.clamp(horiz ? r.right - 284 : r.left, 10, innerWidth - 294)}px`;
      if (horiz) { profPop.style.top = `${Math.round(r.bottom + 8)}px`; profPop.style.bottom = 'auto'; }
      else { profPop.style.bottom = `${Math.round(innerHeight - r.top + 8)}px`; profPop.style.top = 'auto'; }
    }
    profPop.hidden = false;
  };

  // ═══════════════════ 11b. FIREBASE PROFILE AUTH ENGINE UI (Shared by Modal & Onboarding) ═══════════════════
  F.parseFirebaseSnippet = (raw) => {
    const s = String(raw || '');
    const pick = (k) => {
      const m = s.match(new RegExp(`["']?${k}["']?\\s*[:=]\\s*["']([^"']+)["']`));
      return m ? m[1].trim() : '';
    };
    const apiKey = pick('apiKey');
    const projectId = pick('projectId');
    const authDomain = pick('authDomain') || (projectId ? `${projectId}.firebaseapp.com` : '');
    return { apiKey, projectId, authDomain };
  };

  const PROVIDER_LOGOS = {
    google: '<svg class="i" viewBox="0 0 24 24" style="stroke:none"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-1 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.5l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-4.9-1.8-5.7-4.2H3v2.6C4.7 19.8 8.1 22 12 22z"/><path fill="#FBBC05" d="M6.3 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H3C2.3 9 2 10.4 2 12s.3 3 1 4.4l3.3-2.6z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8.1 2 4.7 4.2 3 7.6l3.3 2.6C7.1 7.8 9.3 6 12 6z"/></svg>',
    microsoft: '<svg class="i" viewBox="0 0 24 24" style="stroke:none;fill:currentColor"><rect x="3" y="3" width="8.2" height="8.2" rx="1.2"/><rect x="12.8" y="3" width="8.2" height="8.2" rx="1.2"/><rect x="3" y="12.8" width="8.2" height="8.2" rx="1.2"/><rect x="12.8" y="12.8" width="8.2" height="8.2" rx="1.2"/></svg>',
    github: '<svg class="i" viewBox="0 0 24 24" style="stroke:none;fill:currentColor"><path d="M12 2C6.48 2 2 6.58 2 12.24c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.81 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.24C22 6.58 17.52 2 12 2z"/></svg>',
    apple: '<svg class="i" viewBox="0 0 24 24" style="stroke:none;fill:currentColor"><path d="M16.5 12.6c0-2 1.6-3 1.7-3.1-1-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2 1 0 1.4-.6 2.6-.6 1.2 0 1.5.6 2.6.6 1.1 0 1.8-1 2.4-1.9.8-1.1 1.1-2.2 1.1-2.3 0 0-2.1-.8-2.1-3.1z"/><path d="M14.5 6.4c.5-.7.9-1.6.8-2.4-.8 0-1.8.5-2.3 1.2-.5.6-.9 1.5-.8 2.4.9.1 1.8-.4 2.3-1.2z"/></svg>',
    meta: '<svg class="i" viewBox="0 0 24 24"><path d="M4 15.5c0-3.2 2-7.5 4.4-7.5 1.8 0 3 2 3.6 3.5.6-1.5 1.8-3.5 3.6-3.5 2.4 0 4.4 4.3 4.4 7.5 0 2-1.1 3.5-2.7 3.5-1.6 0-2.8-1.4-4-3.6l-1.3-2.4-1.3 2.4c-1.2 2.2-2.4 3.6-4 3.6C5.1 19 4 17.5 4 15.5z"/></svg>',
  };

  F.renderProfileAuthView = ({ box, initialTab = 'signup', compact = false, onSuccess, onCancel, onBack, onSkipGuest }) => {
    let tab = initialTab; // 'signup' | 'signin' | 'verify' | 'firebase-setup' | 'oauth-setup'
    let verifyMode = 'firebase';
    let pendingEmail = '';
    let localCodeHint = '';
    let setupProv = null;
    let setupRedirect = '';
    let errMsg = '';
    let infoMsg = '';
    let busy = false;
    const colors = F.PROFILE_COLORS || ['#0a84ff', '#f4f4f6', '#16a34a', '#14b8a6', '#22c55e', '#f59e0b', '#f97316', '#ec4899', '#8b5cf6', '#64748b'];
    let badgeColor = colors[0];

    const isFbReady = () => !!(F.settings?.firebase?.apiKey && F.settings?.firebase?.projectId);

    // Automatically discover & connect Firebase on open (env / config file / copied firebaseConfig)
    if (!isFbReady()) {
      F.native.authAutoConnect?.().then((res) => {
        if (res?.connected && box.isConnected) {
          F.toast(`Auto-connected Firebase (${res.projectId})`, { icon: 'flame' });
          draw();
        }
      }).catch(() => {});
    }

    const runOAuth = async (pid) => {
      if (busy) return;
      errMsg = ''; infoMsg = '';
      const label = pid.charAt(0).toUpperCase() + pid.slice(1);
      F.toast(`Opening Firebase Auth for ${label}…`, { icon: 'external' });
      const res = await F.native.authOAuth(pid);
      if (res?.ok && res.profile) return onSuccess?.(res.profile);
      if (res?.openedWebsite) {
        infoMsg = `Opened Firebase Auth in your browser. Complete sign-in there or copy your firebaseConfig to link automatically.`;
        draw();
        return;
      }
      errMsg = res?.error || 'Sign-in did not complete.';
      draw();
    };

    const draw = () => {
      box.innerHTML = '';
      const fbOn = isFbReady();

      if (tab === 'firebase-setup') {
        const cur = F.settings?.firebase || {};
        const snip = F.h('textarea', {
          placeholder: 'Paste your Firebase config snippet here (const firebaseConfig = { apiKey: "...", projectId: "..." })…',
          style: { minHeight: '72px', fontSize: '11.5px' },
        });
        const apiIn = F.h('input', { type: 'text', value: cur.apiKey || '', placeholder: 'AIzaSy…' });
        const projIn = F.h('input', { type: 'text', value: cur.projectId || '', placeholder: 'my-flux-app' });
        const domIn = F.h('input', { type: 'text', value: cur.authDomain || '', placeholder: 'my-flux-app.firebaseapp.com' });
        snip.oninput = () => {
          const parsed = F.parseFirebaseSnippet(snip.value);
          if (parsed.apiKey) apiIn.value = parsed.apiKey;
          if (parsed.projectId) projIn.value = parsed.projectId;
          if (parsed.authDomain) domIn.value = parsed.authDomain;
        };
        const saveFb = async () => {
          const apiKey = apiIn.value.trim();
          const projectId = projIn.value.trim();
          const authDomain = domIn.value.trim() || (projectId ? `${projectId}.firebaseapp.com` : '');
          await F.patchSettings({ firebase: { apiKey, projectId, authDomain } });
          F.toast(apiKey && projectId ? `Connected to Firebase (${projectId})` : 'Firebase disconnected (Local mode)', { icon: 'flame' });
          tab = 'signup';
          errMsg = '';
          draw();
        };
        box.append(
          F.h('div.auth-top-row', {},
            F.h('h3', { text: 'Connect Firebase Project', style: { margin: '0' } }),
            F.h('button.btn.xs', { text: 'Firebase Console', onclick: () => F.native.openExternal('https://console.firebase.google.com') }),
          ),
          F.h('p.sub', { text: 'Powers real Email Verification, Password Reset, Cloud Firestore profiles, and OAuth sign-in.' }),
          F.h('label', { text: 'Quick Paste Config Snippet (auto-fills below)' }), snip,
          F.h('label', { text: 'Web API Key' }), apiIn,
          F.h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' } },
            F.h('div', {}, F.h('label', { text: 'Project ID' }), projIn),
            F.h('div', {}, F.h('label', { text: 'Auth Domain' }), domIn),
          ),
          F.h('div.modal-actions', {},
            F.h('button.btn', { text: 'Back', onclick: () => { tab = 'signup'; draw(); } }),
            F.h('button.btn', {
              text: 'Auto-Detect',
              onclick: async () => {
                const res = await F.native.authAutoConnect?.();
                if (res?.connected || res?.alreadyConnected) {
                  F.toast(`Connected Firebase (${res.projectId})`, { icon: 'flame' });
                  tab = 'signup';
                  draw();
                } else {
                  F.toast('Copy your firebaseConfig in Firebase Console, then return to Fray', { icon: 'flame' });
                }
              },
            }),
            F.h('div.grow'),
            F.h('button.btn.primary', { text: 'Save Firebase Config', onclick: saveFb }),
          ),
        );
        return;
      }

      if (tab === 'oauth-setup' && setupProv) {
        const curCfg = (F.settings?.oauth || {})[setupProv.id] || {};
        const cidIn = F.h('input', { type: 'text', value: curCfg.clientId || '', placeholder: `Paste ${setupProv.name} OAuth Client ID…` });
        const secIn = F.h('input', { type: 'password', value: curCfg.clientSecret || '', placeholder: 'Client Secret (optional for PKCE)' });
        const saveAndRun = async () => {
          const cid = cidIn.value.trim();
          if (!cid) { errMsg = `Enter a ${setupProv.name} OAuth Client ID first.`; draw(); return; }
          await F.patchSettings({ oauth: { [setupProv.id]: { clientId: cid, clientSecret: secIn.value.trim() } } });
          tab = 'signup';
          runOAuth(setupProv.id);
        };
        box.append(
          F.h('div.auth-top-row', {},
            F.h('h3', { text: `Connect ${setupProv.name}`, style: { margin: '0' } }),
            F.h('button.btn.xs', { text: 'Developer Console', onclick: () => F.native.openExternal(setupProv.consoleUrl) }),
          ),
          F.h('p.sub', { text: `Uses System-Browser OAuth 2.0 + PKCE (RFC 8252)${fbOn ? ' synced straight into your Firebase project' : ''}.` }),
          F.h('label', { text: '1. Authorized Redirect URI' }),
          F.h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } },
            F.h('input', { type: 'text', value: setupRedirect, readOnly: true, style: { flex: '1', fontFamily: 'ui-monospace, SF Mono, monospace', fontSize: '11.5px' } }),
            F.h('button.btn.sm', { text: 'Copy', onclick: () => { navigator.clipboard.writeText(setupRedirect); F.toast('Redirect URI copied', { icon: 'copy' }); } }),
          ),
          F.h('label', { text: `2. ${setupProv.name} Client ID` }), cidIn,
          F.h('label', { text: 'Client Secret (optional)' }), secIn,
          errMsg ? F.h('div.auth-err', { text: errMsg }) : '',
          F.h('div.modal-actions', {},
            F.h('button.btn', { text: 'Back', onclick: () => { tab = 'signup'; errMsg = ''; draw(); } }),
            F.h('button.btn.primary', { text: 'Save & Continue', onclick: saveAndRun }),
          ),
        );
        return;
      }

      if (tab === 'verify') {
        if (verifyMode === 'firebase') {
          const checkBtn = F.h('button.btn.primary', {
            text: "I've Verified — Continue",
            onclick: async () => {
              checkBtn.disabled = true; checkBtn.textContent = 'Checking Firebase…';
              const res = await F.native.authEmailVerify({ email: pendingEmail });
              if (res?.ok) return onSuccess?.(res.profile);
              errMsg = res?.error || 'Not verified yet.';
              draw();
            },
          });
          box.append(
            F.h('div.auth-verify-card', {},
              F.h('div.auth-verify-ic', { html: F.icon('inbox') }),
              F.h('h3', { text: 'Verify Your Email' }),
              F.h('p.sub', { text: `Firebase sent a real verification link to ${pendingEmail}. Click the link in your inbox, then continue below.` }),
            ),
            errMsg ? F.h('div.auth-err', { text: errMsg }) : '',
            infoMsg ? F.h('div.auth-info', { text: infoMsg }) : '',
            F.h('div.modal-actions', {},
              F.h('button.btn.sm', { text: 'Resend Email', onclick: async () => {
                const r = await F.native.authResendVerify(pendingEmail);
                infoMsg = r?.ok ? 'Verification email resent!' : (r?.error || 'Could not resend.');
                errMsg = '';
                draw();
              } }),
              F.h('div.grow'),
              F.h('button.btn', { text: 'Back', onclick: () => { tab = 'signup'; errMsg = ''; infoMsg = ''; draw(); } }),
              checkBtn,
            ),
          );
          return;
        }

        const codeIn = F.h('input', {
          type: 'text',
          placeholder: '000000',
          style: { fontSize: '20px', letterSpacing: '0.32em', textAlign: 'center', fontFamily: 'ui-monospace, SF Mono, monospace' },
        });
        const doVerify = async () => {
          const res = await F.native.authEmailVerify({ email: pendingEmail, code: codeIn.value.trim() });
          if (res?.ok) return onSuccess?.(res.profile);
          errMsg = res?.error || 'Verification failed.';
          draw();
        };
        codeIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') doVerify(); });
        box.append(
          F.h('div.auth-verify-card', {},
            F.h('div.auth-verify-ic', { html: F.icon('shield') }),
            F.h('h3', { text: 'Confirm Verification Code' }),
            F.h('p.sub', { text: `Verify ${pendingEmail} to activate your isolated Fray profile.` }),
          ),
          localCodeHint ? F.h('div.auth-code-banner', {},
            F.h('span', { text: 'Local verification code (sent via macOS Notification):' }),
            F.h('strong', { text: localCodeHint }),
          ) : '',
          F.h('label', { text: '6-Digit Code' }), codeIn,
          errMsg ? F.h('div.auth-err', { text: errMsg }) : '',
          F.h('div.modal-actions', {},
            F.h('button.btn', { text: 'Back', onclick: () => { tab = 'signup'; errMsg = ''; draw(); } }),
            F.h('button.btn.primary', { text: 'Verify & Create Profile', onclick: doVerify }),
          ),
        );
        setTimeout(() => codeIn.focus(), 20);
        return;
      }

      // Main Sign Up / Sign In View (Serene, centered Apple/Linear craft)
      const header = F.h(`div.auth-header${compact ? '.left' : '.center'}`, {},
        !compact ? F.h('div.auth-emblem', { html: F.LOGO }) : '',
        F.h('h3', { text: tab === 'signup' ? 'Create your Fray profile' : 'Sign in to Fray' }),
        F.h('p.sub', { text: tab === 'signup' ? 'Continue with Google, GitHub, or email.' : 'Welcome back — sign in with Google, GitHub, or email.' }),
      );

      const provGrid = F.h('div.auth-providers', {},
        [['google', 'Google'], ['github', 'GitHub']].map(([id, label]) =>
          F.h(`button.auth-prov-btn.prov-${id}`, {
            html: `${PROVIDER_LOGOS[id]}<span>${label}</span>`,
            onclick: () => runOAuth(id),
          }),
        ),
      );

      const nameIn = F.h('input', { type: 'text', placeholder: 'Name' });
      const emailIn = F.h('input', { type: 'text', placeholder: 'Email address' });
      const pwIn = F.h('input', { type: 'password', placeholder: tab === 'signup' ? 'Password (8+ characters)' : 'Password' });
      const cr = F.h('div.auth-sw-row');
      colors.forEach((c) => {
        const b = F.h('button.prof-sw', {
          style: { background: c, border: F.isLightHex(c) ? '1px solid rgba(128,128,140,0.45)' : '' },
          dataset: { tip: c === '#ffffff' ? 'Google White' : c === '#16a34a' ? 'Emerald Green' : 'Profile color' },
        });
        b.classList.toggle('sel', c === badgeColor);
        b.onclick = () => { badgeColor = c; cr.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b)); };
        cr.append(b);
      });

      const submitBtn = F.h('button.btn.primary.auth-submit', {
        text: tab === 'signup' ? 'Continue with Email' : 'Sign In',
      });
      const submit = async () => {
        if (busy) return;
        busy = true;
        submitBtn.disabled = true;
        errMsg = ''; infoMsg = '';
        if (tab === 'signup') {
          const res = await F.native.authEmailSignup({ name: nameIn.value, email: emailIn.value, password: pwIn.value, color: badgeColor });
          busy = false;
          if (res?.ok) {
            pendingEmail = res.email;
            verifyMode = res.mode || 'local';
            localCodeHint = res.localCode || '';
            tab = 'verify';
            draw();
          } else {
            errMsg = res?.error || 'Could not start verification.';
            draw();
          }
        } else {
          const res = await F.native.authEmailSignin({ email: emailIn.value, password: pwIn.value });
          busy = false;
          if (res?.ok) return onSuccess?.(res.profile);
          if (res?.needsVerify) {
            pendingEmail = res.email;
            verifyMode = res.mode || 'firebase';
            tab = 'verify';
            errMsg = res.error || '';
            draw();
            return;
          }
          errMsg = res?.error || 'Sign-in failed.';
          draw();
        }
      };
      submitBtn.onclick = submit;
      pwIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

      const fields = F.h('div.auth-fields', {},
        tab === 'signup'
          ? F.h('div.auth-grid-2', {}, nameIn, emailIn)
          : emailIn,
        F.h('div.auth-pw-wrap', {},
          pwIn,
          tab === 'signin' ? F.h('button.auth-forgot', {
            text: 'Forgot?',
            onclick: async () => {
              const r = await F.native.authResetPassword(emailIn.value);
              if (r?.ok) { infoMsg = `Password reset email sent to ${emailIn.value.trim()}.`; errMsg = ''; }
              else { errMsg = r?.error || 'Enter your email address first.'; infoMsg = ''; }
              draw();
            },
          }) : '',
        ),
      );

      const colorLine = tab === 'signup'
        ? F.h('div.auth-color-line', {}, F.h('span', { text: 'Color' }), cr)
        : '';

      const switchLine = F.h('div.auth-switch', {},
        F.h('span', { text: tab === 'signup' ? 'Already have a profile?' : 'New to Fray?' }),
        F.h('button.auth-link', {
          text: tab === 'signup' ? 'Sign in' : 'Create profile',
          onclick: () => { tab = tab === 'signup' ? 'signin' : 'signup'; errMsg = ''; infoMsg = ''; draw(); },
        }),
      );

      const foot = compact
        ? F.h('div.modal-actions', {},
            onBack ? F.h('button.btn', { text: 'Back', onclick: () => onBack() }) : '',
            F.h('div.grow'),
            onSkipGuest ? F.h('button.btn', { text: 'Skip as Guest', onclick: () => onSkipGuest() }) : '',
            submitBtn,
          )
        : F.h('div.auth-modal-foot', {}, submitBtn, switchLine);

      box.append(
        header,
        provGrid,
        F.h('div.auth-divider', {}, F.h('span', { text: 'or with email' })),
        fields,
        colorLine,
        errMsg ? F.h('div.auth-err', { text: errMsg }) : '',
        infoMsg ? F.h('div.auth-info', { text: infoMsg }) : '',
        foot,
        compact ? switchLine : '',
      );
    };
    draw();
  };

  F.openProfileAuthModal = (initialTab = 'signup') => F.modal((box, close) => {
    F.renderProfileAuthView({
      box,
      initialTab,
      onCancel: () => close(null),
      onSuccess: (prof) => {
        close(prof);
        if (prof) {
          F.toast(`Signed in as ${prof.name}`, { icon: 'check' });
          F.native.profilesOpen({ profileId: prof.id });
        }
      },
    });
  });

  // ═══════════════════ 11c. CHROME-STYLE EXTENSIONS POPOVER (#ext-pop) ═══════════════════
  const extPop = $('#ext-pop');
  document.addEventListener('mousedown', (e) => {
    if (extPop && !extPop.hidden && !e.target.closest('#ext-pop') && !e.target.closest('#btn-ext')) {
      extPop.hidden = true;
    }
  });
  F.on('escape', () => { if (extPop) extPop.hidden = true; });
  F.on('page-focus', () => { if (extPop) extPop.hidden = true; });

  F.toggleExtPop = () => {
    if (!extPop) return;
    if (!extPop.hidden) { extPop.hidden = true; return; }
    const exts = F.data.extensions || [];
    const pinnedSet = new Set(F.settings?.pinnedExtensions || []);
    extPop.innerHTML = '';
    extPop.append(
      F.h('div.sp-head', {},
        F.h('div.sp-title', { html: `${F.icon('puzzle')}<span>Extensions</span>` }),
        F.h('button.btn.xs.primary', { text: '+ Get More', onclick: () => { extPop.hidden = true; F.panels.open('extensions'); } }),
      ),
    );
    if (!exts.length) {
      extPop.append(
        F.h('div.sp-list', {},
          F.h('div.sp-row', {}, F.h('span', { text: 'No extensions installed yet. Browse 1-click extensions or Chrome Web Store.' })),
        ),
      );
    } else {
      const list = F.h('div.ext-pop-list');
      for (const x of exts) {
        const isPinned = pinnedSet.has(x.id) || (x.storeId && pinnedSet.has(x.storeId));
        const ic = x.icon ? F.h('img', { src: x.icon, alt: '' }) : F.h('span', { html: F.icon('puzzle') });
        const row = F.h('div.ext-pop-row', {},
          F.h('button.ext-pop-main', {
            onclick: () => {
              extPop.hidden = true;
              if (x.popup) F.native.extPopup(x.id);
              else if (x.options) F.createTab(x.options);
              else F.panels.open('extensions');
            },
          },
            F.h('span.ext-pop-ic', {}, ic),
            F.h('span.ext-pop-name', { text: x.name }),
          ),
          F.h(`button.ib.xs${isPinned ? '.on' : ''}`, {
            html: F.icon('pin'),
            dataset: { tip: isPinned ? 'Unpin from toolbar' : 'Pin to toolbar' },
            onclick: async () => {
              const cur = F.settings.pinnedExtensions || [];
              const next = isPinned ? cur.filter((k) => k !== x.id && k !== x.storeId) : [...cur, x.id];
              await F.patchSettings({ pinnedExtensions: next });
              extPop.hidden = true;
              F.toggleExtPop();
            },
          }),
          F.h('button.ib.xs', {
            html: F.icon('more'),
            dataset: { tip: 'More options' },
            onclick: async () => {
              const pick = await F.native.menu([
                ...(x.popup ? [{ id: 'tab', label: 'Open in Full Tab' }] : []),
                ...(x.options ? [{ id: 'opt', label: 'Options' }] : []),
                { id: 'rm', label: 'Remove Extension' },
              ]);
              if (pick === 'tab') { extPop.hidden = true; F.createTab(x.popup); }
              else if (pick === 'opt') { extPop.hidden = true; F.createTab(x.options); }
              else if (pick === 'rm') { await F.native.extRemove(x.id); extPop.hidden = true; }
            },
          }),
        );
        list.append(row);
      }
      extPop.append(list);
    }
    extPop.append(
      F.h('div.sp-foot', {},
        F.h('button.btn.sm', { text: 'Chrome Web Store', onclick: () => { extPop.hidden = true; F.createTab('https://chromewebstore.google.com'); } }),
        F.h('button.btn.sm', { text: 'Manage All', onclick: () => { extPop.hidden = true; F.panels.open('extensions'); } }),
      ),
    );
    const anchor = $('#btn-ext') || $('#urlbar');
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      extPop.style.left = `${F.clamp(r.right - 310, 12, innerWidth - 322)}px`;
      extPop.style.top = `${Math.round(r.bottom + 8)}px`;
    }
    extPop.hidden = false;
  };

  // ═══════════════════ 12. LIVE MEDIA CONTROLS HUB POPOVER ═══════════════════
  const mhPop = $('#media-hub-pop');
  document.addEventListener('mousedown', (e) => {
    if (mhPop && !mhPop.hidden && !e.target.closest('#media-hub-pop') && !e.target.closest('#btn-media-hub')) {
      mhPop.hidden = true;
    }
  });
  F.on('escape', () => { if (mhPop) mhPop.hidden = true; });
  F.on('page-focus', () => { if (mhPop) mhPop.hidden = true; });

  F.toggleMediaHub = () => {
    if (!mhPop) return;
    if (!mhPop.hidden) { mhPop.hidden = true; return; }
    const mediaTabs = F.tabs.filter((t) => !t.sleeping && (t.playing || t.muted || t.id === F.mediaTab));
    mhPop.innerHTML = '';
    mhPop.append(
      F.h('div.sp-head', {},
        F.h('div.sp-title', { html: `${F.icon('music')}<span>Live Media Hub</span>` }),
        F.h('button.btn.xs', { text: 'Mute All', onclick: () => { F.runCommand('mute-all'); mhPop.hidden = true; } }),
      ),
    );
    if (!mediaTabs.length) {
      mhPop.append(F.h('div.sp-list', {}, F.h('div.sp-row', {}, F.h('span', { text: 'No tabs are currently playing audio or video.' }))));
    } else {
      const list = F.h('div.mh-list');
      for (const t of mediaTabs) {
        const card = F.h('div.mh-card', {},
          F.h('div.mh-info', { onclick: () => { mhPop.hidden = true; F.activate(t.id); } },
            F.favEl(t.url, t.favicon),
            F.h('div.mh-meta', {},
              F.h('div.mh-title', { text: t.title || F.hostname(t.url) }),
              F.h('div.mh-host', { text: `${F.hostname(t.url)}${t.muted ? ' · Muted' : t.playing ? ' · Playing' : ' · Paused'}` }),
            ),
          ),
          F.h('div.mh-ctrls', {},
            F.h('button.zoom-pill', { text: `${t.speed || 1}×`, dataset: { tip: 'Playback speed' }, onclick: async () => { await F.cyclePlaybackSpeed(t); mhPop.hidden = true; F.toggleMediaHub(); } }),
            F.h('button.ib.xs', { html: F.icon(t.playing ? 'pause' : 'play'), dataset: { tip: t.playing ? 'Pause' : 'Play' }, onclick: () => { F.mediaToggle(t); setTimeout(() => { if (!mhPop.hidden) { mhPop.hidden = true; F.toggleMediaHub(); } }, 220); } }),
            F.h('button.ib.xs', { html: F.icon(t.muted ? 'mute' : 'volume'), dataset: { tip: t.muted ? 'Unmute' : 'Mute' }, onclick: () => { F.toggleMute(t); mhPop.hidden = true; F.toggleMediaHub(); } }),
            F.h('button.ib.xs', { html: F.icon('pip'), dataset: { tip: 'Picture in Picture' }, onclick: () => { mhPop.hidden = true; F.pip(t); } }),
          ),
        );
        list.append(card);
      }
      mhPop.append(list);
    }
    const anchor = $('#btn-media-hub') && !$('#btn-media-hub').hidden ? $('#btn-media-hub') : $('#urlbar');
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      mhPop.style.left = `${F.clamp(r.right - 320, 12, innerWidth - 332)}px`;
      mhPop.style.top = `${Math.round(r.bottom + 8)}px`;
    }
    mhPop.hidden = false;
  };

  // ═══════════════════ 13. ADDRESS & PAYMENT CARD AUTOFILL ═══════════════════
  F.autofillAddress = async (addr, tab = F.activeTab()) => {
    const wv = F.viewOf(tab);
    if (!wv || !addr) return F.toast('Open a webpage with an address form', { icon: 'globe' });
    try {
      const count = await wv.executeJavaScript(`(() => {
        const a = ${JSON.stringify(addr)};
        const setVal = (el, val) => {
          if (!val) return false;
          const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
          proto.set.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        };
        const rules = [
          [/email|e-mail/i, a.email],
          [/tel|phone|mobile/i, a.phone],
          [/street|address1|address-line1|addr/i, a.street],
          [/city|locality/i, a.city],
          [/state|province|region/i, a.state],
          [/zip|postal|postcode/i, a.zip],
          [/country/i, a.country],
          [/full.?name|recipient|^name$/i, a.name],
        ];
        let filled = 0;
        for (const el of document.querySelectorAll('input')) {
          if (el.offsetParent === null || ['hidden','password','submit','button','checkbox','radio'].includes(el.type)) continue;
          const sig = [el.autocomplete, el.name, el.id, el.placeholder, el.getAttribute('aria-label')].filter(Boolean).join(' ');
          for (const [rx, val] of rules) {
            if (val && rx.test(sig)) { if (setVal(el, val)) filled++; break; }
          }
        }
        return filled;
      })()`);
      F.toast(count ? `Filled ${count} address field${count === 1 ? '' : 's'}` : 'No matching address inputs found on page', { icon: 'check' });
    } catch { F.toast('Could not fill form on this page', { icon: 'globe' }); }
  };

  F.autofillCard = async (card, tab = F.activeTab()) => {
    const wv = F.viewOf(tab);
    if (!wv || !card) return F.toast('Open a checkout webpage first', { icon: 'lock' });
    try {
      const count = await wv.executeJavaScript(`(() => {
        const c = ${JSON.stringify(card)};
        const setVal = (el, val) => {
          if (!val) return false;
          const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
          proto.set.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        };
        const rules = [
          [/cc-number|cardnumber|card.?num/i, c.number],
          [/cc-name|cardholder|name.?on.?card/i, c.holder],
          [/cc-exp|expir|mm.?yy/i, c.exp],
          [/cc-csc|cvc|cvv|security.?code/i, c.cvc],
        ];
        let filled = 0;
        for (const el of document.querySelectorAll('input')) {
          if (el.offsetParent === null || ['hidden','password','submit','button','checkbox','radio'].includes(el.type)) continue;
          const sig = [el.autocomplete, el.name, el.id, el.placeholder, el.getAttribute('aria-label')].filter(Boolean).join(' ');
          for (const [rx, val] of rules) {
            if (val && rx.test(sig)) { if (setVal(el, val)) filled++; break; }
          }
        }
        return filled;
      })()`);
      F.toast(count ? `Filled ${count} card field${count === 1 ? '' : 's'}` : 'No card fields detected on main frame (check embedded checkout iframe)', { icon: 'lock' });
    } catch { F.toast('Could not fill card on this page', { icon: 'lock' }); }
  };

  // ═══════════════════ 14. ENCRYPTED SYNC EXPORT / IMPORT MODALS ═══════════════════
  F.exportEncryptedSync = async () => {
    const pass = await F.prompt('Export Encrypted Sync Bundle', {
      sub: 'Choose a passphrase (AES-256-GCM) to encrypt your bookmarks, settings, notes, highlights, sessions, and profiles. Save directly to iCloud Drive or any folder.',
      placeholder: 'Enter passphrase (4+ chars)…',
      ok: 'Export .fluxsync',
    });
    if (!pass) return;
    const res = await F.native.syncExport(pass);
    if (res?.ok) F.toast('Encrypted .fluxsync backup exported', { icon: 'lock' });
    else if (!res?.canceled) F.toast(res?.error || 'Export failed', { icon: 'lock' });
  };

  F.importEncryptedSync = async () => {
    const pass = await F.prompt('Restore Encrypted Sync Bundle', {
      sub: 'Enter the passphrase you used when exporting your .fluxsync file.',
      placeholder: 'Enter passphrase…',
      ok: 'Choose File & Restore',
    });
    if (!pass) return;
    const res = await F.native.syncImport(pass);
    if (res?.ok) F.toast(`Restored Fray Sync (${res.bookmarks} bookmarks)`, { icon: 'check' });
    else if (!res?.canceled) F.toast(res?.error || 'Restore failed', { icon: 'lock' });
  };
})();
