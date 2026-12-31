/* Fray Preferences — Appearance, Extensions, Search, AI, Privacy, Passwords, Tabs, About */
'use strict';
(async () => {
  const $ = (s) => document.querySelector(s);
  const api = window.flux;
  let S = await api.getSettings();
  const info = await api.info();
  const normSec = (h) => {
    const raw = (h || '#look').slice(1) || 'look';
    if (raw === 'appearance' || raw === 'chrome') return 'look';
    if (raw === 'audio' || raw === 'limiter') return 'system';
    return raw;
  };
  let sec = normSec(location.hash);
  let filterQ = '';

  const ACCENTS = ['#0a84ff', '#5e5ce6', '#a855f7', '#ff2d55', '#f59e0b', '#22c55e', '#38a3a5', '#d4a373', '#8e8e93', '#e4e4e7'];
  const STUDIO_THEMES = [
    { id: 'arctic', name: 'Arctic', desc: 'Crisp glacial glass', theme: 'light', accent: '#0284c7', accent2: '#38bdf8', glow: 10, sidebarGradient: 'coastal', wallpaper: 'tide', swatch: 'linear-gradient(135deg,#e0f2fe,#38bdf8)' },
    { id: 'obsidian', name: 'Obsidian', desc: 'Crisp macOS Cobalt', theme: 'dark', accent: '#0a84ff', accent2: '#64d2ff', glow: 0, sidebarGradient: 'ocean', wallpaper: 'silk', swatch: 'linear-gradient(135deg,#0a84ff,#101726)' },
    { id: 'crimson', name: 'Crimson Pulse', desc: 'Carbon & crimson', theme: 'dark', accent: '#ff2d55', accent2: '#ff6b81', glow: 55, sidebarGradient: 'custom', sidebarGradA: '#7a1228', sidebarGradB: '#16090e', wallpaper: 'waves', swatch: 'linear-gradient(135deg,#ff2d55,#210a11)' },
    { id: 'ultraviolet', name: 'Ultraviolet', desc: 'Midnight violet', theme: 'dark', accent: '#a855f7', accent2: '#c084fc', glow: 50, sidebarGradient: 'custom', sidebarGradA: '#4c1d95', sidebarGradB: '#120b24', wallpaper: 'grid', swatch: 'linear-gradient(135deg,#a855f7,#170d2c)' },
    { id: 'cyber', name: 'Cyber Lime', desc: 'Emerald Matrix', theme: 'dark', accent: '#22c55e', accent2: '#4ade80', glow: 48, sidebarGradient: 'custom', sidebarGradA: '#0f5132', sidebarGradB: '#07140d', wallpaper: 'matrix', swatch: 'linear-gradient(135deg,#22c55e,#091c11)' },
    { id: 'vapor', name: 'Vapor Cyan', desc: 'Electric cyan', theme: 'dark', accent: '#06b6d4', accent2: '#38bdf8', glow: 45, sidebarGradient: 'coastal', wallpaper: 'grid', swatch: 'linear-gradient(135deg,#06b6d4,#0c1c28)' },
    { id: 'amber', name: 'Solar Amber', desc: 'Warm studio amber', theme: 'dark', accent: '#f59e0b', accent2: '#fbbf24', glow: 35, sidebarGradient: 'ember', wallpaper: 'atmo', swatch: 'linear-gradient(135deg,#f59e0b,#23150a)' },
    { id: 'rose', name: 'Rose Quartz', desc: 'Soft dusk rose', theme: 'dark', accent: '#f43f5e', accent2: '#fb7185', glow: 35, sidebarGradient: 'rose', wallpaper: 'waves', swatch: 'linear-gradient(135deg,#f43f5e,#210f17)' },
    { id: 'emerald', name: 'Emerald Dusk', desc: 'Deep forest jade', theme: 'dark', accent: '#10b981', accent2: '#34d399', glow: 30, sidebarGradient: 'forest', wallpaper: 'tide', swatch: 'linear-gradient(135deg,#10b981,#0d1c16)' },
    { id: 'graphite', name: 'Graphite Gold', desc: 'Matte gold', theme: 'dark', accent: '#eab308', accent2: '#fde047', glow: 25, sidebarGradient: 'matte', wallpaper: 'obsidian', swatch: 'linear-gradient(135deg,#ca8a04,#18181b)' },
    { id: 'daylight', name: 'Arctic Light', desc: 'Pure daylight', theme: 'light', accent: '#0a84ff', accent2: '#38bdf8', glow: 0, sidebarGradient: 'titanium', wallpaper: 'silk', swatch: 'linear-gradient(135deg,#ffffff,#cbd5e1)' },
    { id: 'sakura', name: 'Sakura Mist', desc: 'Rose daylight', theme: 'light', accent: '#ec4899', accent2: '#f472b6', glow: 15, sidebarGradient: 'rose', wallpaper: 'waves', swatch: 'linear-gradient(135deg,#fce7f3,#f9a8d4)' },
    { id: 'frost', name: 'Nordic Frost', desc: 'Glacial cyan', theme: 'light', accent: '#0284c7', accent2: '#38bdf8', glow: 15, sidebarGradient: 'coastal', wallpaper: 'tide', swatch: 'linear-gradient(135deg,#e0f2fe,#7dd3fc)' },
  ];
  const ANIM_WPS = [
    { id: 'silk', label: 'Silk', sub: 'Animated', bg: 'linear-gradient(155deg,#2c3650,#0d0d12)' },
    { id: 'waves', label: 'Waves', sub: 'Animated', bg: 'linear-gradient(155deg,#1d3560,#0b0d14)' },
    { id: 'grid', label: 'Grid', sub: 'Animated', bg: 'linear-gradient(180deg,#090b12 40%,#1d3d6a 100%)' },
    { id: 'matrix', label: 'Matrix', sub: 'Animated', bg: 'linear-gradient(180deg,#092b14,#060b07)' },
    { id: 'atmo', label: 'Atmo', sub: 'Animated', bg: 'linear-gradient(155deg,#253650,#18353b,#2c1e34)' },
    { id: 'stars', label: 'Stars', sub: 'Animated', bg: 'radial-gradient(circle at 30% 30%,#344060,#090a0f)' },
    { id: 'tide', label: 'Tide', sub: 'Animated', bg: 'linear-gradient(160deg,#1a3652,#0a0d12)' },
    { id: 'drift', label: 'Drift', sub: 'Animated', bg: 'linear-gradient(160deg,#2c3140,#0b0c10)' },
  ];
  const STATIC_WPS = [
    { id: 'obsidian', label: 'Obsidian', sub: 'Studio', bg: 'linear-gradient(160deg,#23232a,#0d0d0f)' },
    { id: 'mist', label: 'Mist', sub: 'Studio', bg: 'linear-gradient(160deg,#303a4d,#11141a)' },
    { id: 'dusk', label: 'Dusk', sub: 'Studio', bg: 'linear-gradient(160deg,#3d2638,#14131c)' },
    { id: 'slate', label: 'Slate', sub: 'Studio', bg: 'linear-gradient(160deg,#1b2e48,#0b1017)' },
    { id: 'sand', label: 'Sand', sub: 'Studio', bg: 'linear-gradient(160deg,#382e24,#110f0d)' },
    { id: 'pine', label: 'Pine', sub: 'Studio', bg: 'linear-gradient(160deg,#193629,#090f0c)' },
    { id: 'ink', label: 'Ink', sub: 'Studio', bg: '#0b0b0d' },
  ];
  const STARTER_PACKS = [
    {
      name: 'Matrix Terminal Pack',
      desc: 'Animated Matrix rain, neon emerald glow, mono UI & Matrix web shader.',
      patch: { theme: 'dark', accent: '#22c55e', sidebarGradient: 'custom', sidebarGradA: '#0b3d1e', sidebarGradB: '#050b07', home: { wallpaper: 'matrix', layout: 'left', font: 'mono', clockStyle: 'mono', searchStyle: 'terminal', cardStyle: 'outline', bgPattern: 'scan' }, studio: { videoWallpaperUrl: '', shader: 'matrix', shaderIntensity: 0.55, uiFont: 'mono', tabStyle: 'glowbar', glow: 48, cursor: 'crosshair' } },
    },
    {
      name: 'Cyberpunk Neon Pack',
      desc: 'Animated Grid backdrop, ultraviolet & cyan glow, Cyber shader & scanlines.',
      patch: { theme: 'dark', accent: '#a855f7', sidebarGradient: 'custom', sidebarGradA: '#4c1d95', sidebarGradB: '#0b081a', home: { wallpaper: 'grid', layout: 'split', font: 'mono', clockStyle: 'bold', clockGradient: true, searchStyle: 'terminal', cardStyle: 'outline', bgPattern: 'scan' }, studio: { videoWallpaperUrl: '', shader: 'cyber', shaderIntensity: 0.5, uiFont: 'geometric', tabStyle: 'glowbar', glow: 55, cursor: 'ring' } },
    },
    {
      name: 'Retro VHS Cinema',
      desc: 'Animated Waves, warm ember gradient, VHS shader & retro analog clock.',
      patch: { theme: 'dark', accent: '#f59e0b', sidebarGradient: 'ember', home: { wallpaper: 'waves', layout: 'bottom', font: 'editorial', clockStyle: 'analog', searchStyle: 'pill', cardStyle: 'glass', grain: true, vignette: 0.35 }, studio: { videoWallpaperUrl: '', shader: 'vhs', shaderIntensity: 0.55, uiFont: 'editorial', tabStyle: 'underline', glow: 25, cursor: 'native' } },
    },
    {
      name: 'E-Ink Paper Focus',
      desc: 'Zero distraction light paper, E-Ink monochrome shader & serif typography.',
      patch: { theme: 'light', accent: '#18181b', sidebarGradient: 'titanium', home: { wallpaper: 'ink', layout: 'left', font: 'editorial', clockStyle: 'serif', searchStyle: 'minimal', cardStyle: 'outline', cardRadius: 0, grain: true }, studio: { videoWallpaperUrl: '', shader: 'ink', shaderIntensity: 0.75, uiFont: 'editorial', tabStyle: 'minimal', glow: 0, cursor: 'native' } },
    },
    {
      name: 'Blueprint CAD Studio',
      desc: 'Technical blueprint grid, cyan wireframe, analog clock & Blueprint shader.',
      patch: { theme: 'dark', accent: '#38bdf8', sidebarGradient: 'coastal', home: { wallpaper: 'gradient', bgColorA: '#0f2d63', bgColorB: '#081a3d', bgPattern: 'cross', layout: 'left', font: 'mono', clockStyle: 'analog', searchStyle: 'outline', cardStyle: 'outline', cardRadius: 2 }, studio: { videoWallpaperUrl: '', shader: 'blueprint', shaderIntensity: 0.5, uiFont: 'mono', tabStyle: 'outline', glow: 20, cursor: 'crosshair' } },
    },
    {
      name: 'Sakura Soft Daylight',
      desc: 'Blush pastel glow, rounded controls, soft Pastel shader & floating dock.',
      patch: { theme: 'light', accent: '#ec4899', sidebarGradient: 'rose', home: { wallpaper: 'gradient', bgColorA: '#fdf2f8', bgColorB: '#f5d0fe', bgPattern: 'dots', layout: 'dock', font: 'rounded', clockStyle: 'medium', clockGradient: true, searchStyle: 'pill', cardStyle: 'glass', cardRadius: 24 }, studio: { videoWallpaperUrl: '', shader: 'pastel', shaderIntensity: 0.45, uiFont: 'rounded', tabStyle: 'pill', glow: 15, cursor: 'dot' } },
    },
  ];
  let lastAiResult = null;
  let aiPromptDraft = '';
  const FEATURED_EXTENSIONS = [
    ['ddkjiahejlhfcafbddmgiahcphecmpfh', 'uBlock Origin Lite', 'Lightweight content filtering'],
    ['eimadpbcbfnmbkopoojfekhnkhdbieeh', 'Dark Reader', 'Dark theme for every website'],
    ['nngceckbapebfimnlniiiahkandclblb', 'Bitwarden', 'Open-source password manager'],
    ['mnjggcdmjocbbbhaepdhchncahnbgone', 'SponsorBlock for YouTube', 'Skip sponsored segments in YouTube videos'],
    ['fmkadmapgofadopljbjfkapdkoienihi', 'React Developer Tools', 'Inspect React component hierarchies'],
    ['dbepggeogbaibhgnhhndojpepiihcmeb', 'Vimium', 'Keyboard-first navigation and shortcuts'],
    ['bcjindcccaagfpapjjmafapmmgkkhgoa', 'JSON Formatter', 'Clean collapsible JSON viewer'],
  ];

  function toast(msg) {
    document.querySelectorAll('.toast').forEach((n) => n.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.append(t); setTimeout(() => t.remove(), 2400);
  }
  const patch = async (p) => { S = await api.patchSettings(p); };

  function h(tag, cls, ...kids) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    kids.flat().forEach((k) => k !== null && k !== undefined && k !== false && el.append(k instanceof Node ? k : document.createTextNode(k)));
    return el;
  }
  function head(title, sub) {
    return h('div', 'page-head', h('h1', '', title), h('p', 'sub', sub));
  }
  function row(title, sub, control, { stack = false } = {}) {
    return h('div', stack ? 'row stack' : 'row', h('div', 'row-info', h('strong', '', title), sub ? h('small', '', sub) : null), control);
  }
  function toggle(checked, onChange) {
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!checked;
    cb.onchange = () => onChange(cb.checked);
    return cb;
  }
  function select(options, value, onChange) {
    const s = document.createElement('select');
    options.forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; s.append(o); });
    s.value = value;
    s.onchange = () => onChange(s.value);
    return s;
  }
  function textIn(value, placeholder, onChange, { type = 'text', wide = false } = {}) {
    const i = document.createElement('input');
    i.className = wide ? 'field wide' : 'field';
    i.type = type; i.value = value || ''; i.placeholder = placeholder || '';
    i.onchange = () => onChange(i.value.trim());
    i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); };
    return i;
  }
  function rangeCtrl(min, max, step, val, fmt, onChange) {
    const wrap = h('div', 'row-actions');
    const inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
    inp.style.width = '130px'; inp.style.accentColor = 'var(--accent)';
    const lbl = h('span', '', fmt(val));
    lbl.style.fontSize = '12px'; lbl.style.color = 'var(--fg-dim)'; lbl.style.minWidth = '40px'; lbl.style.textAlign = 'right';
    inp.oninput = () => { lbl.textContent = fmt(inp.value); };
    inp.onchange = () => onChange(Number(inp.value));
    wrap.append(inp, lbl);
    return wrap;
  }
  function colorChip(label, value, onChange) {
    const lbl = h('label', 'color-chip');
    const inp = document.createElement('input');
    inp.type = 'color'; inp.value = /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#0a84ff';
    inp.onchange = () => onChange(inp.value);
    lbl.append(inp, h('span', '', label));
    return lbl;
  }

  function applyTheme() {
    const sysLight = matchMedia('(prefers-color-scheme: light)').matches;
    document.body.classList.toggle('light', S.theme === 'light' || (S.theme === 'system' && sysLight));
    document.documentElement.style.setProperty('--accent', S.accent || '#0a84ff');
  }

  // Filter settings input
  $('#nav-filter').addEventListener('input', (e) => {
    filterQ = e.target.value.trim().toLowerCase();
    applyFilter();
  });
  function applyFilter() {
    document.querySelectorAll('#main .card').forEach((card) => {
      const rows = [...card.querySelectorAll('.row')];
      if (!rows.length) return;
      let visible = 0;
      rows.forEach((r) => {
        const show = !filterQ || r.textContent.toLowerCase().includes(filterQ);
        r.style.display = show ? '' : 'none';
        if (show) visible++;
      });
      card.style.display = !filterQ || visible > 0 ? '' : 'none';
      const prev = card.previousElementSibling;
      if (prev && prev.classList.contains('sec-title')) {
        prev.style.display = !filterQ || visible > 0 ? '' : 'none';
      }
    });
  }

  let renderSeq = 0;
  async function render() {
    const seq = ++renderSeq;
    applyTheme();
    document.querySelectorAll('.nav-item').forEach((a) => a.classList.toggle('active', a.dataset.sec === sec));
    const main = $('#main');
    main.innerHTML = '';

    if (sec === 'look') {
      const st = S.studio || {};

      // AI Theme Architect Card
      const aiInput = h('input', 'field');
      aiInput.placeholder = 'Try "Spider-Man", "Apple Liquid Glass", "pink sidebar & black background", "make tabs horizontal"…';
      aiInput.value = aiPromptDraft;
      aiInput.oninput = () => { aiPromptDraft = aiInput.value; };
      const aiBtn = h('button', 'btn primary', 'Generate Theme');
      const runAiTheme = async (promptOverride, isVariation = false) => {
        const q = (promptOverride !== undefined ? promptOverride : aiInput.value).trim();
        if (!q) { aiInput.focus(); return; }
        const nextVar = (isVariation && lastAiResult && lastAiResult.prompt === q) ? ((lastAiResult.variation || 0) + 1) : 0;
        aiPromptDraft = q;
        aiInput.value = q;
        aiBtn.disabled = true; aiBtn.textContent = 'Designing…';
        try {
          const res = await api.aiGenerateTheme?.({ prompt: q, variation: nextVar });
          if (res?.ok) {
            const origPrev = (isVariation && lastAiResult?.prev) ? lastAiResult.prev : res.prev;
            lastAiResult = { prompt: q, summary: res.summary, prev: origPrev, variation: nextVar };
            if (res.settings) S = res.settings;
            toast('AI theme applied');
            render();
          } else {
            toast(res?.error || 'Could not generate theme');
            aiBtn.disabled = false; aiBtn.textContent = 'Generate Theme';
          }
        } catch {
          toast('Failed to generate theme');
          aiBtn.disabled = false; aiBtn.textContent = 'Generate Theme';
        }
      };
      aiBtn.onclick = () => runAiTheme();
      aiInput.onkeydown = (e) => { if (e.key === 'Enter') runAiTheme(); };

      const aiExamples = [
        'Apple Liquid Glass',
        'Spider-Man',
        'Pink sidebar and black background',
        'Dark blue with gold accents',
        'Frutiger Aero 2007',
        'Windows 95',
        'Iron Man Jarvis HUD',
        'Make the tab bar horizontal',
      ];
      const aiChips = h('div', 'ai-chips', aiExamples.map((ex) => {
        const c = h('button', 'ai-chip', ex);
        c.onclick = () => runAiTheme(ex, false);
        return c;
      }));

      const aiCard = h('div', 'card ai-theme-card',
        h('div', 'ai-theme-top',
          h('div', '',
            h('strong', '', 'AI Theme Architect'),
            h('small', '', 'Understands 70+ worlds, color roles ("pink sidebar & black bg"), tab bar layouts, and follow-up tweaks ("more glow", "top tabs").'),
          ),
        ),
        h('div', 'ai-input-row', aiInput, aiBtn),
        aiChips,
      );
      if (lastAiResult) {
        const varBtn = h('button', 'btn', 'Try Variation');
        varBtn.onclick = () => runAiTheme(lastAiResult.prompt, true);
        const undoBtn = h('button', 'btn', 'Undo');
        undoBtn.onclick = async () => {
          const prev = lastAiResult.prev;
          lastAiResult = null;
          if (prev) await patch(prev);
          toast('Reverted previous theme');
          render();
        };
        aiCard.append(h('div', 'ai-result-bar',
          h('span', '', `Applied: ${lastAiResult.summary}`),
          h('div', 'row-actions', varBtn, undoBtn),
        ));
      }

      // 13 Built-In Full Browser Skins
      const skinGrid = h('div', 'skin-grid', STUDIO_THEMES.map((sk) => {
        const isSel = S.theme === sk.theme && (S.accent || '').toLowerCase() === sk.accent.toLowerCase() && (S.home?.wallpaper || '') === sk.wallpaper;
        const btn = h('button', 'skin-card' + (isSel ? ' sel' : ''),
          (() => { const p = h('div', 'skin-prev'); p.style.background = sk.swatch; return p; })(),
          h('strong', '', sk.name),
          h('small', '', sk.desc),
        );
        btn.onclick = () => {
          const p = {
            theme: sk.theme,
            accent: sk.accent,
            sidebarGradient: sk.sidebarGradient,
            home: { wallpaper: sk.wallpaper, wallpaperUrl: '' },
            studio: { accent2: sk.accent2, glow: sk.glow, videoWallpaperUrl: '', customBgOn: false, customSurfaceOn: false, customFgOn: false },
          };
          if (sk.sidebarGradA) p.sidebarGradA = sk.sidebarGradA;
          if (sk.sidebarGradB) p.sidebarGradB = sk.sidebarGradB;
          patch(p);
          toast(`Applied ${sk.name} skin`);
        };
        return btn;
      }));

      const themeCards = h('div', 'theme-cards',
        [['dark', 'Dark', 'tc-dark'], ['light', 'Light', 'tc-light'], ['system', 'Auto', 'tc-auto']].map(([id, label, cls]) => {
          const btn = h('button', 'theme-card' + (S.theme === id ? ' sel' : ''),
            h('div', `tc-preview ${cls}`, h('div', 'tc-sb', h('div', 'tc-dot'), h('div', 'tc-dot'), h('div', 'tc-dot')), h('div', 'tc-body')),
            h('span', '', label),
          );
          btn.onclick = () => patch({ theme: id });
          return btn;
        }),
      );
      const colors = h('div', 'colors',
        ...ACCENTS.map((c) => {
          const b = h('button', 'swatch' + (S.accent === c ? ' sel' : ''));
          b.style.background = c; b.onclick = () => patch({ accent: c });
          return b;
        }),
        colorChip('Custom', S.accent || '#0a84ff', (v) => patch({ accent: v })),
      );
      const wps = [
        ['silk', 'Silk (Animated)'], ['waves', 'Waves (Animated)'], ['grid', 'Grid (Animated)'],
        ['matrix', 'Matrix (Animated)'], ['atmo', 'Atmo (Animated)'], ['stars', 'Stars (Animated)'],
        ['tide', 'Tide (Animated)'], ['drift', 'Drift (Animated)'], ['obsidian', 'Obsidian'],
        ['mist', 'Mist'], ['dusk', 'Dusk'], ['slate', 'Slate'], ['sand', 'Sand'], ['pine', 'Pine'], ['ink', 'Ink'],
      ];
      const grads = [
        ['ocean', 'Midnight Ocean'], ['workspace', 'Workspace Tint (Dynamic)'], ['titanium', 'Nordic Silver'],
        ['ember', 'Warm Ember'], ['forest', 'Deep Pine'], ['rose', 'Dusk Rose'],
        ['coastal', 'Arctic Coastal'], ['custom', 'Custom 2-Color Gradient'], ['matte', 'Obsidian Matte'],
      ];
      let resetLookArmed = false;
      const resetLookBtn = h('button', 'btn danger', 'Reset Settings to Default');
      resetLookBtn.onclick = async () => {
        if (!resetLookArmed) {
          resetLookArmed = true;
          resetLookBtn.textContent = 'Click again to confirm reset';
          setTimeout(() => { resetLookArmed = false; resetLookBtn.textContent = 'Reset Settings to Default'; }, 3500);
          return;
        }
        lastAiResult = null;
        S = await api.resetSettings();
        toast('All settings reset to default');
        render();
      };
      const activeMorph = (S.tabLayout === 'horizontal' && st.browserMorph) ? st.browserMorph : 'fray';
      const MORPH_PRESETS = [
        { id: 'fray', name: 'Fray', badge: 'Default', desc: 'Vertical glass sidebar & floating rounded page frame.', accent: '#0a84ff', cls: 'bm-prev-fray' },
        { id: 'chrome', name: 'Google Chrome', badge: 'Material You', desc: 'Curved connected top tabs & wide pill omnibox.', accent: '#1a73e8', cls: 'bm-prev-chrome' },
        { id: 'opera', name: 'Opera', badge: 'GX Rail', desc: 'Left vertical icon rail & crimson top-bar tabs.', accent: '#fa1e4e', cls: 'bm-prev-opera' },
        { id: 'edge', name: 'Microsoft Edge', badge: 'Fluent Mica', desc: 'Mica top tabs, rounded frame & Copilot pill.', accent: '#0078d4', cls: 'bm-prev-edge' },
        { id: 'safari', name: 'Apple Safari', badge: 'macOS Glass', desc: 'Unified glass top bar with centered URL & bottom tab strip.', accent: '#007aff', cls: 'bm-prev-safari' },
      ];
      const morphGrid = h('div', 'bm-grid', MORPH_PRESETS.map((m) => {
        let preview;
        if (m.id === 'fray') {
          preview = h('div', `bm-prev ${m.cls}`,
            h('div', 'bm-sb', h('i', 'bm-pill'), h('i', 'bm-pill act'), h('i', 'bm-pill')),
            h('div', 'bm-page'),
          );
        } else if (m.id === 'chrome') {
          preview = h('div', `bm-prev ${m.cls}`,
            h('div', 'bm-strip', h('i', 'bm-tab act'), h('i', 'bm-tab')),
            h('div', 'bm-bar', h('i', 'bm-omni')),
            h('div', 'bm-page'),
          );
        } else if (m.id === 'opera') {
          preview = h('div', `bm-prev ${m.cls}`,
            h('div', 'bm-strip', h('i', 'bm-tab act'), h('i', 'bm-tab')),
            h('div', 'bm-body-row',
              h('div', 'bm-rail', h('i'), h('i'), h('i')),
              h('div', 'bm-col', h('div', 'bm-bar', h('i', 'bm-omni')), h('div', 'bm-page')),
            ),
          );
        } else if (m.id === 'edge') {
          preview = h('div', `bm-prev ${m.cls}`,
            h('div', 'bm-strip', h('i', 'bm-tab act'), h('i', 'bm-tab')),
            h('div', 'bm-bar', h('i', 'bm-omni'), h('i', 'bm-cop')),
            h('div', 'bm-page'),
          );
        } else {
          preview = h('div', `bm-prev ${m.cls}`,
            h('div', 'bm-bar', h('i', 'bm-omni')),
            h('div', 'bm-strip', h('i', 'bm-tab act'), h('i', 'bm-tab')),
            h('div', 'bm-page'),
          );
        }
        const card = h('button', `bm-card${activeMorph === m.id ? ' sel' : ''}`,
          preview,
          h('div', 'bm-meta',
            h('div', 'bm-head', h('strong', '', m.name), h('span', 'bm-tag', m.badge)),
            h('small', '', m.desc),
          ),
        );
        card.style.setProperty('--bm-acc', m.accent);
        card.onclick = () => {
          api.command('morph', m.id);
          toast(`Morphed browser into ${m.name}`);
        };
        return card;
      }));

      main.append(
        head('Appearance', 'Browser Morph (look like Chrome, Opera, Edge, or Safari), AI Theme Designer, full skins, colors, and layout.'),
        h('div', 'sec-title', 'Browser Morph — Look Like Any Browser'),
        h('div', 'card', morphGrid),
        h('div', 'sec-title', 'AI Theme Designer'),
        aiCard,
        h('div', 'sec-title', 'One-Click Full Browser Skins'),
        h('div', 'card', skinGrid),
        h('div', 'sec-title', 'Theme & Custom Shell Colors'),
        h('div', 'card',
          themeCards,
          row('Accent color', 'Highlights, active controls, and badges.', colors),
          row('Secondary accent color', 'Used for gradients, active glows, and dual-tone accents.', colorChip('Accent 2', st.accent2 || '#64d2ff', (v) => patch({ studio: { accent2: v } }))),
          row('Custom window background', 'Override the main browser shell backdrop color.', h('div', 'row-actions', colorChip('Color', st.customBg || '#0e0e11', (v) => patch({ studio: { customBg: v, customBgOn: true } })), toggle(!!st.customBgOn, (v) => patch({ studio: { customBgOn: v } })))),
          row('Custom surface & card color', 'Override sidebars, popovers, and panel surfaces.', h('div', 'row-actions', colorChip('Color', st.customSurface || '#17171c', (v) => patch({ studio: { customSurface: v, customSurfaceOn: true } })), toggle(!!st.customSurfaceOn, (v) => patch({ studio: { customSurfaceOn: v } })))),
          row('Custom UI text color', 'Override primary text color across the browser shell.', h('div', 'row-actions', colorChip('Color', st.customFg || '#f4f4f6', (v) => patch({ studio: { customFg: v, customFgOn: true } })), toggle(!!st.customFgOn, (v) => patch({ studio: { customFgOn: v } })))),
        ),
        h('div', 'sec-title', 'Window, Geometry & Sidebar'),
        h('div', 'card',
          row('Tab bar layout', 'Switch between Vertical Sidebar tabs and Horizontal Top Bar tabs.', select([['vertical', 'Vertical Sidebar (Default)'], ['horizontal', 'Horizontal Top Bar']], S.tabLayout || 'vertical', (v) => patch({ tabLayout: v }))),
          row('Sidebar gradient preset', 'Ambient multi-stop gradient behind both sidebars.', select(grads, S.sidebarGradient || 'ocean', (v) => patch({ sidebarGradient: v }))),
          row('Custom 2-color sidebar gradient', 'Pick two custom colors to blend across your sidebar.', h('div', 'row-actions',
            colorChip('Start', S.sidebarGradA || '#1a3a6b', (v) => patch({ sidebarGradient: 'custom', sidebarGradA: v })),
            colorChip('End', S.sidebarGradB || '#0b101b', (v) => patch({ sidebarGradient: 'custom', sidebarGradB: v })),
          )),
          row('Sidebar gradient angle', 'Direction of the custom sidebar gradient.', rangeCtrl(0, 360, 5, S.sidebarGradAngle ?? 160, (v) => `${v}°`, (v) => patch({ sidebarGradAngle: v }))),
          row('Sidebar gradient intensity', 'How vivid the sidebar gradient tint appears.', rangeCtrl(20, 100, 5, Math.round((S.sidebarGradStrength ?? 0.9) * 100), (v) => `${v}%`, (v) => patch({ sidebarGradStrength: v / 100 }))),
          row('Subtle gradient grain', 'Fine anodized texture that prevents gradient banding.', toggle(S.sidebarGrain !== false, (v) => patch({ sidebarGrain: v }))),
          row('UI corner roundness', 'Roundness of buttons, pills, tabs, and inputs across the browser.', rangeCtrl(0, 18, 1, st.uiRadius ?? 9, (v) => `${v}px`, (v) => patch({ studio: { uiRadius: v } }))),
          row('Content frame gap', 'Spacing margin around the floating web viewport.', rangeCtrl(0, 18, 1, st.frameGap ?? 6, (v) => `${v}px`, (v) => patch({ studio: { frameGap: v } }))),
          row('Page frame corners', 'Corner curvature of the floating web viewport.', select([['0', 'Sharp (0px)'], ['8', 'Subtle (8px)'], ['12', 'Rounded (12px)'], ['16', 'Soft (16px)']], String(S.pageRadius ?? 12), (v) => patch({ pageRadius: parseInt(v, 10) }))),
          row('Interface zoom scale', 'Scale the size of the browser shell UI (sidebars, tabs, toolbars).', rangeCtrl(85, 120, 5, st.uiScale ?? 100, (v) => `${v}%`, (v) => patch({ studio: { uiScale: v } }))),
          row('Tab density', 'Vertical height and spacing of sidebar tabs.', select([['compact', 'Slim (Compact)'], ['default', 'Comfortable (Default)'], ['cozy', 'Cozy (Spacious)']], S.sidebarDensity || 'default', (v) => patch({ sidebarDensity: v }))),
          row('Homescreen backdrop', 'Animated or studio wallpaper for new tabs (browse swatches in FX & Shaders).', select(wps, S.home?.wallpaper || 'silk', (v) => patch({ home: { wallpaper: v, wallpaperUrl: '' }, studio: { videoWallpaperUrl: '' } }))),
          row('Translucent glass window', 'Frosted macOS vibrancy behind the sidebar.', toggle(S.glass, (v) => patch({ glass: v }))),
          row('Floating page frame', 'Rounded corners and subtle elevation around web content.', toggle(S.floatingContent !== false, (v) => patch({ floatingContent: v }))),
          row('Compact mode', 'Auto-hide the sidebar until your cursor touches the edge (⌘S).', toggle(S.compact, (v) => patch({ compact: v }))),
          row('Sidebar on the right', 'Place vertical tabs on the right side of the window.', toggle(S.sidebarRight, (v) => patch({ sidebarRight: v }))),
        ),
        h('div', 'sec-title', 'Tabs & Address Bar'),
        h('div', 'card',
          row('Active tab style', 'Visual style of the active tab.', select([['pill', 'Pill'], ['underline', 'Underline'], ['glowbar', 'Glow Bar'], ['minimal', 'Minimal'], ['outline', 'Outline']], st.tabStyle || 'pill', (v) => patch({ studio: { tabStyle: v } }))),
          row('Address bar style', 'Surface treatment of the URL bar.', select([['glass', 'Glass'], ['solid', 'Solid'], ['underline', 'Underline'], ['outline', 'Outline']], st.urlBarStyle || 'glass', (v) => patch({ studio: { urlBarStyle: v } }))),
          row('Address bar alignment', 'Align the page title and URL left or centered.', select([['left', 'Left Aligned'], ['center', 'Centered']], st.urlAlign || 'left', (v) => patch({ studio: { urlAlign: v } }))),
          row('Always show full URL', 'Display full HTTPS paths instead of clean domain names.', toggle(!!st.urlFull, (v) => patch({ studio: { urlFull: v } }))),
          row('Tab close button visibility', 'Show tab close buttons only on hover or at all times.', select([['hover', 'Show on Hover'], ['always', 'Always Visible']], st.tabClose || 'hover', (v) => patch({ studio: { tabClose: v } }))),
          row('Show tab favicons', 'Display site icons next to tab titles.', toggle(st.showFavicons !== false, (v) => patch({ studio: { showFavicons: v } }))),
          row('Show tab titles', 'Turn off for ultra-minimal icon-only tabs.', toggle(st.showTabTitles !== false, (v) => patch({ studio: { showTabTitles: v } }))),
          row('Show bookmarks bar', 'Display a bookmarks strip above web pages (⌘B).', toggle(S.bookmarksBar, (v) => patch({ bookmarksBar: v }))),
        ),
        h('div', 'sec-title', 'Toolbar & Chrome Visibility'),
        h('div', 'card',
          row('Show navigation buttons', 'Back, Forward, and Reload controls in the sidebar header.', toggle(st.showNav !== false, (v) => patch({ studio: { showNav: v } }))),
          row('Show Essentials strip', 'Pinned icon tiles at the top of the sidebar.', toggle(st.showEssentials !== false, (v) => patch({ studio: { showEssentials: v } }))),
          row('Show Workspace switcher', 'Workspace icon bar at the bottom of the sidebar.', toggle(st.showWorkspaces !== false, (v) => patch({ studio: { showWorkspaces: v } }))),
          row('Show AI Assistant button', 'Quick-launch button for the Web AI sidebar (⌘E).', toggle(st.showAiBtn !== false, (v) => patch({ studio: { showAiBtn: v } }))),
          row('Show Music & Soundscapes button', 'Ambient audio player button in the toolbar.', toggle(st.showMusicBtn !== false, (v) => patch({ studio: { showMusicBtn: v } }))),
          row('Show Extensions button', 'Chrome Extensions manager button in the toolbar.', toggle(st.showExtBtn !== false, (v) => patch({ studio: { showExtBtn: v } }))),
          row('Show Fray Shield button', 'Ad & tracker blocker indicator in the address bar.', toggle(st.showShieldBtn !== false, (v) => patch({ studio: { showShieldBtn: v } }))),
          row('Show Profile switcher button', 'Account and browser profile pill in the toolbar.', toggle(st.showProfileBtn !== false, (v) => patch({ studio: { showProfileBtn: v } }))),
        ),
        h('div', 'sec-title', 'Typography, Startup & Controls'),
        h('div', 'card',
          row('Interface font', 'Typography across the browser shell.', select([['system', 'Apple System (SF Pro)'], ['geometric', 'Geometric Sans'], ['editorial', 'Editorial Serif'], ['mono', 'Developer Mono'], ['rounded', 'SF Pro Rounded'], ['custom', 'Custom Installed Font']], st.uiFont || 'system', (v) => patch({ studio: { uiFont: v } }))),
          row('Custom UI font family', 'Enter any font installed on your Mac (used when Interface font is Custom).', textIn(st.customFont || '', 'e.g. Inter, JetBrains Mono, Avenir', (v) => patch({ studio: { customFont: v, uiFont: v ? 'custom' : 'system' } }))),
          row('Startup splash animation', 'Show a crisp animated Fray splash screen on browser launch.', toggle(!!st.splash, (v) => patch({ studio: { splash: v } }))),
          row('Startup splash wordmark', 'Custom text displayed on the startup splash screen.', textIn(st.splashText || 'FRAY', 'FRAY', (v) => patch({ studio: { splashText: v || 'FRAY' } }))),
          row('Animation speed', 'Transition speed for panels, tabs, and overlays.', select([['instant', 'Off (Instant)'], ['snappy', 'Fast'], ['smooth', 'Smooth'], ['relaxed', 'Relaxed']], st.animSpeed || 'smooth', (v) => patch({ studio: { animSpeed: v } }))),
          row('Cursor style', 'Custom pointer inside the browser.', select([['native', 'macOS Native'], ['ring', 'Minimal Ring'], ['crosshair', 'Precision Crosshair'], ['dot', 'Accent Dot']], st.cursor || 'native', (v) => patch({ studio: { cursor: v } }))),
          row('Mouse gestures (right-click drag)', 'Drag left/right to navigate, down-right to close tab.', toggle(!!st.mouseGestures, (v) => patch({ studio: { mouseGestures: v } }))),
          row('Custom keyboard shortcuts', 'Rebind Fray commands to your preferred hotkeys.', (() => {
            const b = h('button', 'btn', 'Customize Shortcuts…');
            b.onclick = () => api.command('keybindings');
            return b;
          })()),
        ),
        h('div', 'sec-title', 'Reset'),
        h('div', 'card',
          row('Reset All Settings to Default', 'Restores theme, sidebar, layout, homescreen, search, AI, and Studio preferences to factory defaults. Keeps bookmarks, passwords, and Firebase login intact.', resetLookBtn),
        ),
      );
    } else if (sec === 'fx') {
      const st = S.studio || {};
      const hm = S.home || {};
      const activeWp = st.videoWallpaperUrl ? '__video__' : (hm.wallpaper || 'silk');

      const animWpGrid = h('div', 'wp-grid', ANIM_WPS.map((w) => {
        const b = h('button', 'wp-swatch' + (activeWp === w.id ? ' sel' : ''),
          h('strong', '', w.label),
          h('small', '', w.sub),
        );
        b.style.background = w.bg;
        b.onclick = () => {
          patch({ home: { wallpaper: w.id, wallpaperUrl: '' }, studio: { videoWallpaperUrl: '' } });
          toast(`${w.label} animated wallpaper active`);
        };
        return b;
      }));

      const staticWpGrid = h('div', 'wp-grid', STATIC_WPS.map((w) => {
        const b = h('button', 'wp-swatch' + (activeWp === w.id ? ' sel' : ''),
          h('strong', '', w.label),
          h('small', '', w.sub),
        );
        b.style.background = w.bg;
        b.onclick = () => {
          patch({ home: { wallpaper: w.id, wallpaperUrl: '' }, studio: { videoWallpaperUrl: '' } });
          toast(`${w.label} wallpaper active`);
        };
        return b;
      }));

      const packGrid = h('div', 'pack-grid', STARTER_PACKS.map((pk) => {
        const b = h('button', 'pack-card', h('strong', '', pk.name), h('small', '', pk.desc));
        b.onclick = () => { patch(pk.patch); toast(`Activated ${pk.name}`); };
        return b;
      }));

      const pickImgBtn = h('button', 'btn', 'Choose Image…');
      pickImgBtn.onclick = async () => {
        const picked = await api.pickImage?.();
        if (picked) { await patch({ home: { wallpaper: 'custom', wallpaperUrl: picked }, studio: { videoWallpaperUrl: '' } }); toast('Wallpaper applied'); }
      };
      const pickVidBtn = h('button', 'btn primary', st.videoWallpaperUrl ? 'Change Video…' : 'Choose Video…');
      pickVidBtn.onclick = async () => {
        const picked = await api.pickVideo?.();
        if (picked) { await patch({ studio: { videoWallpaperUrl: picked } }); toast('Live video wallpaper active'); }
      };
      const clrVidBtn = st.videoWallpaperUrl ? (() => {
        const b = h('button', 'btn danger', 'Clear Video');
        b.onclick = () => patch({ studio: { videoWallpaperUrl: '' } });
        return b;
      })() : '';

      const shellCss = h('textarea', 'wide');
      shellCss.placeholder = '/* Custom CSS for the Fray browser UI */';
      shellCss.value = st.customShellCss || '';
      shellCss.onchange = () => { patch({ studio: { customShellCss: shellCss.value } }); toast('Shell CSS applied'); };
      const pageCss = h('textarea', 'wide');
      pageCss.placeholder = '/* Global custom CSS injected into all websites */';
      pageCss.value = st.customPageCss || '';
      pageCss.onchange = () => { patch({ studio: { customPageCss: pageCss.value } }); toast('Global page CSS applied'); };

      const SHADERS = [
        ['none', 'None (Off)'],
        ['bloom', 'Soft Bloom'],
        ['night', 'Warm Night'],
        ['ink', 'E-Ink Monochrome'],
        ['crt', 'CRT Scanlines'],
        ['vhs', 'Retro VHS'],
        ['matrix', 'Matrix Green'],
        ['cyber', 'Cyber Neon'],
        ['sepia', 'Sepia Vintage'],
        ['contrast', 'High Contrast'],
        ['pastel', 'Soft Pastel'],
        ['blueprint', 'Blueprint CAD'],
      ];

      main.append(
        head('FX, Wallpapers & Shaders', 'Pre-installed animated & studio wallpapers, custom MP4/WebM videos, starter packs, 12 GPU web shaders, Force Dark, and custom CSS.'),
        h('div', 'sec-title', 'Pre-Installed Animated Live Wallpapers (Matrix, Silk, Waves, Grid, Stars & More)'),
        h('div', 'card', animWpGrid),
        h('div', 'sec-title', 'Pre-Installed Studio Wallpapers'),
        h('div', 'card', staticWpGrid),
        h('div', 'sec-title', 'Custom Image, Video & Backdrop Post-Processing'),
        h('div', 'card',
          row('Custom homescreen image or video', st.videoWallpaperUrl ? 'A live looping video wallpaper is currently active.' : 'Pick any local image or looping MP4 / WebM video from your Mac.', h('div', 'row-actions', pickImgBtn, pickVidBtn, clrVidBtn)),
          row('Backdrop dimming', 'Darken bright wallpapers for better text legibility.', rangeCtrl(0, 85, 5, Math.round((hm.dim ?? 0.15) * 100), (v) => `${v}%`, (v) => patch({ home: { dim: v / 100 } }))),
          row('Backdrop blur', 'Soft frosted blur over your homescreen wallpaper.', rangeCtrl(0, 28, 1, hm.blur ?? 0, (v) => `${v}px`, (v) => patch({ home: { blur: v } }))),
          row('Backdrop vignette', 'Cinematic edge darkening around the homescreen.', rangeCtrl(0, 85, 5, Math.round((hm.vignette ?? 0) * 100), (v) => `${v}%`, (v) => patch({ home: { vignette: v / 100 } }))),
          row('Geometric pattern overlay', 'Subtle architectural pattern layered on the homescreen.', select([['none', 'None'], ['dots', 'Dot Matrix'], ['grid', 'Blueprint Grid'], ['diag', 'Diagonal Hatch'], ['scan', 'CRT Scanlines'], ['cross', 'CAD Crosshair']], hm.bgPattern || 'none', (v) => patch({ home: { bgPattern: v } }))),
        ),
        h('div', 'sec-title', 'Starter Theme & Shader Packs'),
        h('div', 'card', packGrid),
        h('div', 'sec-title', 'Force Dark & Live GPU Web Shaders'),
        h('div', 'card',
          row('Force Dark Mode on all websites', 'Smart dark inversion for light-only websites while preserving photos and video.', toggle(!!st.forceDark, (v) => patch({ studio: { forceDark: v } }))),
          row('Force Dark contrast', 'Adjust contrast when Force Dark is enabled.', rangeCtrl(80, 130, 5, st.forceDarkContrast ?? 100, (v) => `${v}%`, (v) => patch({ studio: { forceDarkContrast: v } }))),
          row('Live GPU web shader', 'Apply a real-time shader filter across every website.', select(SHADERS, st.shader || 'none', (v) => patch({ studio: { shader: v } }))),
          row('Shader intensity', 'Control how strong the active GPU web shader is.', rangeCtrl(0.15, 1, 0.05, st.shaderIntensity ?? 0.65, (v) => `${Math.round(v * 100)}%`, (v) => patch({ studio: { shaderIntensity: v } }))),
          row('Global web page font override', 'Override website typography across the entire web.', select([['default', 'Website Default'], ['system', 'Clean Sans'], ['editorial', 'Editorial Serif'], ['mono', 'Monospace'], ['readable', 'High-Readability']], st.pageFont || 'default', (v) => patch({ studio: { pageFont: v } }))),
          row('Default web page zoom', 'Baseline zoom level for newly opened pages.', rangeCtrl(75, 150, 5, st.defaultZoom ?? 100, (v) => `${v}%`, (v) => patch({ studio: { defaultZoom: v } }))),
        ),
        h('div', 'sec-title', 'UI Effects, Cursors & Motion'),
        h('div', 'card',
          row('UI accent glow aura', 'Adds subtle accent glow around active browser controls.', rangeCtrl(0, 100, 5, st.glow ?? 0, (v) => `${v}%`, (v) => patch({ studio: { glow: v } }))),
          row('Animation speed', 'Adjust transition speed across the Fray UI.', select([['instant', 'Instant (No Motion)'], ['snappy', 'Snappy'], ['smooth', 'Smooth (Default)'], ['relaxed', 'Relaxed']], st.animSpeed || 'smooth', (v) => patch({ studio: { animSpeed: v } }))),
          row('Custom Fray cursor', 'Replace the shell cursor with a custom Fray pointer.', select([['native', 'macOS Native'], ['ring', 'Halo Ring'], ['crosshair', 'Crosshair'], ['dot', 'Minimal Dot']], st.cursor || 'native', (v) => patch({ studio: { cursor: v } }))),
          row('Cursor size', 'Size of the custom Fray pointer when active.', select([['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']], st.cursorSize || 'md', (v) => patch({ studio: { cursorSize: v } }))),
          row('Mouse gestures', 'Hold right-click and drag left/right/up/down to navigate tabs.', toggle(!!st.mouseGestures, (v) => patch({ studio: { mouseGestures: v } }))),
        ),
        h('div', 'sec-title', 'Live Custom CSS'),
        h('div', 'card',
          row('Browser UI (Shell) CSS', 'Changes apply live to Fray chrome.', shellCss),
          row('Global Web Pages CSS', 'Injected automatically into websites.', pageCss),
        ),
      );
    } else if (sec === 'system') {
      const a = S.audio || {};
      const cs = a.customSounds || {};
      const csNames = a.customSoundNames || {};
      const tracks = a.tracks || [];
      const lim = S.limiter || {};
      const panic = S.panic || {};

      const addMusicBtn = h('button', 'btn primary', 'Upload Audio Files…');
      addMusicBtn.onclick = async () => {
        const files = await api.pickAudio?.();
        if (!files || !files.length) return;
        const added = files.map((f, idx) => ({ id: `${Date.now().toString(36)}${idx}`, title: f.title, src: f.src }));
        await patch({ audio: { tracks: [...tracks, ...added] } });
        api.command('audio-play', `custom:${added[0].id}`);
        toast(`Added & playing "${added[0].title}"`);
      };
      const streamUrlIn = h('input', 'field');
      streamUrlIn.placeholder = 'Paste a direct MP3 / AAC / internet radio stream URL…';
      const addStreamBtn = h('button', 'btn', 'Add Stream');
      const addStream = async () => {
        const u = streamUrlIn.value.trim();
        if (!u) return;
        let title = 'Custom Stream';
        try { title = new URL(u).hostname.replace(/^www\./, '') || 'Custom Stream'; } catch { /* */ }
        const tr = { id: Date.now().toString(36), title, src: u };
        await patch({ audio: { tracks: [...tracks, tr] } });
        streamUrlIn.value = '';
        api.command('audio-play', `custom:${tr.id}`);
        toast(`Playing "${title}"`);
      };
      addStreamBtn.onclick = addStream;
      streamUrlIn.onkeydown = (e) => { if (e.key === 'Enter') addStream(); };

      const AMBIENT = [
        ['focus', 'Deep Focus'], ['rain', 'Soft Rain'], ['ocean', 'Ocean Waves'],
        ['wind', 'Night Wind'], ['vinyl', 'Warm Vinyl'], ['noise', 'Brown Noise'],
      ];
      const ambientBtns = h('div', 'row-actions',
        ...AMBIENT.map(([id, label]) => {
          const on = a.active === id;
          const b = h('button', on ? 'btn primary' : 'btn', on ? `Stop ${label}` : label);
          b.onclick = () => api.command('audio-toggle', id);
          return b;
        }),
        a.active && a.active !== 'off' ? (() => {
          const sBtn = h('button', 'btn danger', 'Stop Music');
          sBtn.onclick = () => api.command('audio-stop');
          return sBtn;
        })() : '',
      );

      const trackRows = tracks.length ? tracks.map((tr) => {
        const key = `custom:${tr.id}`;
        const playingThis = a.active === key;
        const playBtn = h('button', playingThis ? 'btn primary' : 'btn', playingThis ? 'Stop' : 'Play');
        playBtn.onclick = () => api.command('audio-toggle', key);
        const delBtn = h('button', 'btn danger', 'Remove');
        delBtn.onclick = async () => {
          if (playingThis) api.command('audio-stop');
          await patch({ audio: { tracks: tracks.filter((x) => x.id !== tr.id) } });
          toast(`Removed "${tr.title}"`);
        };
        const sub = (tr.src.startsWith('file:') || tr.src.startsWith('flux://userdata/') || tr.src.startsWith('fray://userdata/')) ? 'Uploaded local audio file' : tr.src;
        return row(tr.title, sub, h('div', 'row-actions', playBtn, delBtn));
      }) : [row('No custom music tracks yet', 'Upload MP3, WAV, M4A, OGG, or FLAC songs from your Mac or paste a stream URL above.', null)];

      const SFX_SLOTS = [
        ['click', 'Click / Tab Switch Sound', 'Plays when clicking controls or switching tabs.'],
        ['open', 'New Tab Sound', 'Plays when opening a new tab.'],
        ['close', 'Close Tab Sound', 'Plays when closing a tab.'],
        ['key', 'Keyboard Typing Sound', 'Plays as you type across Fray and websites.'],
        ['startup', 'Startup Chime', 'Plays when Fray launches or previews splash.'],
      ];
      const customSfxRows = SFX_SLOTS.map(([slot, label, desc]) => {
        const has = !!cs[slot];
        const upBtn = h('button', 'btn', has ? 'Change Audio…' : 'Upload Audio…');
        upBtn.onclick = async () => {
          const picked = await api.pickSound?.(slot);
          if (!picked || !picked.src) return;
          const nextPack = (a.soundPack && a.soundPack !== 'off') ? a.soundPack : 'custom';
          await patch({
            audio: {
              soundPack: nextPack,
              uiSounds: true,
              ...(slot === 'key' ? { keySounds: true } : { tabSounds: true }),
              customSounds: { [slot]: picked.src },
              customSoundNames: { [slot]: picked.title },
            },
          });
          setTimeout(() => api.command('audio-test-sfx', slot), 60);
          toast(`Custom "${label}" saved`);
        };
        const testBtn = h('button', 'btn', 'Test');
        testBtn.onclick = () => api.command('audio-test-sfx', slot);
        const clrBtn = has ? (() => {
          const b = h('button', 'btn danger', 'Clear');
          b.onclick = () => patch({ audio: { customSounds: { [slot]: '' }, customSoundNames: { [slot]: '' } } });
          return b;
        })() : '';
        return row(label, has ? `Active file: ${csNames[slot] || 'Custom audio'}` : desc, h('div', 'row-actions', testBtn, upBtn, clrBtn));
      });

      main.append(
        head('Sound, Custom Audio & Limiter', 'Upload your own background music and UI sound effects, or configure RAM/CPU/Network limiters and Panic controls.'),
        h('div', 'sec-title', 'Background Music & Your Uploaded Tracks'),
        h('div', 'card',
          row('Upload your own background music', 'Import MP3, WAV, M4A, OGG, or FLAC tracks to loop in the background while browsing.', addMusicBtn),
          h('div', 'ext-bar', streamUrlIn, addStreamBtn),
          row('Music volume', 'Master volume for ambient soundscapes and custom tracks.', rangeCtrl(0, 100, 2, Math.round((a.volume ?? 0.35) * 100), (v) => `${v}%`, (v) => api.command('audio-volume', v / 100))),
          row('Auto-duck music during tab audio', 'Smoothly lowers background music when a video or call plays in any tab.', toggle(a.adaptiveMusic !== false, (v) => patch({ audio: { adaptiveMusic: v } }))),
          row('Built-in ambient soundscapes', 'Procedural focus audio synthesized live.', ambientBtns, { stack: true }),
          ...trackRows,
        ),
        h('div', 'sec-title', 'UI Sound Packs & Triggers'),
        h('div', 'card',
          row('UI & keyboard sound pack', 'Procedural sound effects or your own custom uploaded sounds.', select([['off', 'Silent (Off)'], ['mechanical', 'Mechanical Switches'], ['cyber', 'Cyber Synth'], ['minimal', 'Soft Minimal'], ['arcade', 'Retro Arcade'], ['custom', 'Custom Uploaded Sounds Only']], a.soundPack || 'off', (v) => patch({ audio: { soundPack: v, uiSounds: v !== 'off', ...(v !== 'off' ? { keySounds: true, tabSounds: true } : { keySounds: false, tabSounds: false, hoverSounds: false }) } }))),
          row('Sound effects volume', 'Volume for typing, clicks, and tab sound effects.', rangeCtrl(10, 100, 5, Math.round((a.sfxVolume ?? 0.55) * 100), (v) => `${v}%`, (v) => patch({ audio: { sfxVolume: v / 100 } }))),
          row('Keyboard typing sounds', 'Play tactile key audio across Fray and websites.', toggle(!!a.keySounds, (v) => patch({ audio: { keySounds: v } }))),
          row('Tab open, close & switch sounds', 'Play subtle audio cues on tab actions.', toggle(!!a.tabSounds, (v) => patch({ audio: { tabSounds: v } }))),
          row('Hover tick sounds', 'Subtle tick when hovering buttons and tabs.', toggle(!!a.hoverSounds, (v) => patch({ audio: { hoverSounds: v } }))),
        ),
        h('div', 'sec-title', 'Your Custom UI Sound Effects (Upload Your Own Audio)'),
        h('div', 'card', ...customSfxRows),
        h('div', 'sec-title', 'RAM, CPU & Network Limiter'),
        h('div', 'card',
          row('RAM Limiter', 'Automatically sleeps idle tabs when memory exceeds cap.', toggle(!!lim.ramEnabled, (v) => patch({ limiter: { ramEnabled: v } }))),
          row('RAM cap', 'Maximum browser memory target.', select([['1024', '1 GB'], ['2048', '2 GB'], ['4096', '4 GB'], ['8192', '8 GB']], String(lim.ramLimitMb || 2048), (v) => patch({ limiter: { ramLimitMb: Number(v) } }))),
          row('CPU Saver', 'Put background tabs to sleep more aggressively.', select([['off', 'Off'], ['eco', 'Eco (6 min)'], ['strict', 'Strict (2 min)']], lim.cpuMode || 'off', (v) => patch({ limiter: { cpuMode: v } }))),
          row('Network Bandwidth Limiter', 'Cap download & upload throughput across tabs.', toggle(!!lim.netEnabled, (v) => patch({ limiter: { netEnabled: v } }))),
          row('Throughput ceiling', 'Maximum bandwidth when limiter is enabled.', select([['512', '512 KB/s'], ['2048', '2 MB/s'], ['10240', '10 MB/s'], ['51200', '50 MB/s']], String(lim.netKbps || 10240), (v) => patch({ limiter: { netKbps: Number(v) } }))),
        ),
        h('div', 'sec-title', 'Panic Button & Extra Privacy'),
        h('div', 'card',
          row('Panic safe URL (⌘⇧X / F12)', 'Instant decoy page when triggering Panic mode.', textIn(panic.url || 'https://en.wikipedia.org/wiki/Main_Page', 'https://…', (v) => patch({ panic: { url: v || 'https://en.wikipedia.org/wiki/Main_Page' } }))),
          row('Mute all tabs on Panic', 'Immediately silences audio/video.', toggle(panic.muteAll !== false, (v) => patch({ panic: { muteAll: v } }))),
          row('Fingerprint Shield', 'Adds subtle canvas readback jitter to block tracking.', toggle(S.privacy?.fingerprintShield !== false, (v) => patch({ privacy: { fingerprintShield: v } }))),
          row('Cookie Auto-Destruct on Tab Close', 'Clears a site’s cookies when its last tab closes.', toggle(!!S.privacy?.cookieAutoDestruct, (v) => patch({ privacy: { cookieAutoDestruct: v } }))),
        ),
      );
    } else if (sec === 'extensions') {
      const storeBtn = h('button', 'btn primary', 'Open Chrome Web Store');
      storeBtn.onclick = () => api.command('open-url', 'https://chromewebstore.google.com');
      const unpackBtn = h('button', 'btn', 'Load Unpacked…');
      unpackBtn.onclick = async () => {
        const r = await api.extLoadUnpacked();
        if (r?.ok) { toast(`Loaded ${r.ext.name}`); render(); } else if (r?.error) toast(r.error);
      };
      const crxBtn = h('button', 'btn', 'Install .CRX / .ZIP…');
      crxBtn.onclick = async () => {
        const r = await api.extLoadArchive();
        if (r?.ok) { toast(`Installed ${r.ext.name}`); render(); } else if (r?.error) toast(r.error);
      };

      const urlIn = h('input', 'field'); urlIn.placeholder = 'Paste any Chrome Web Store URL or 32-character extension ID…';
      const addBtn = h('button', 'btn primary', 'Install');
      const installUrl = async () => {
        const val = urlIn.value.trim();
        if (!val) return;
        addBtn.disabled = true; addBtn.textContent = 'Installing…';
        const res = await api.extInstallStore(val);
        addBtn.disabled = false; addBtn.textContent = 'Install';
        if (res?.ok) { urlIn.value = ''; toast(`Installed ${res.ext.name}`); render(); }
        else toast(res?.error || 'Install failed');
      };
      addBtn.onclick = installUrl;
      urlIn.onkeydown = (e) => { if (e.key === 'Enter') installUrl(); };

      const installedCard = h('div', 'card');
      const featuredCard = h('div', 'card');
      main.append(
        head('Chrome Extensions', 'Install extensions directly from the Chrome Web Store, .CRX/.ZIP packages, or unpacked developer folders.'),
        h('div', 'card',
          row('Browse or load extensions', 'Tip: Visiting any extension on chromewebstore.google.com shows an "Add to Fray" button right in the address bar.', h('div', 'row-actions', storeBtn, unpackBtn, crxBtn)),
          h('div', 'ext-bar', urlIn, addBtn),
        ),
        h('div', 'sec-title', 'Installed Extensions'),
        installedCard,
        h('div', 'sec-title', 'One-Click Popular Extensions'),
        featuredCard,
      );

      const exts = (await api.extList()) || [];
      if (seq !== renderSeq) return;
      const pinnedSet = new Set(S.pinnedExtensions || []);
      const installedIds = new Set();
      exts.forEach((x) => { if (x.id) installedIds.add(x.id); if (x.storeId) installedIds.add(x.storeId); });
      if (!exts.length) {
        installedCard.append(row('No extensions installed yet', 'Install a featured extension below or open the Chrome Web Store.', null));
      } else {
        for (const x of exts) {
          const isPinned = pinnedSet.has(x.id) || (x.storeId && pinnedSet.has(x.storeId));
          const ic = h('div', 'ext-icon');
          if (x.icon) { const img = document.createElement('img'); img.src = x.icon; ic.append(img); }
          else ic.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><path d="M19.4 13a1.6 1.6 0 0 0 0-3.2h-.9V7a2 2 0 0 0-2-2h-2.8v-.9a1.6 1.6 0 0 0-3.2 0V5H7.7a2 2 0 0 0-2 2v3.3h.9a1.8 1.8 0 0 1 0 3.6h-.9V17a2 2 0 0 0 2 2h3v.9a1.6 1.6 0 0 0 3.2 0V19h2.6a2 2 0 0 0 2-2v-4z"/></svg>';
          const acts = h('div', 'row-actions');
          const pinBtn = h('button', isPinned ? 'btn primary' : 'btn', isPinned ? 'Pinned' : 'Pin');
          pinBtn.onclick = async () => {
            const cur = S.pinnedExtensions || [];
            const next = isPinned ? cur.filter((k) => k !== x.id && k !== x.storeId) : [...cur, x.id];
            await patch({ pinnedExtensions: next });
            toast(isPinned ? 'Unpinned from toolbar' : 'Pinned to toolbar');
          };
          acts.append(pinBtn);
          if (x.popup) {
            const pBtn = h('button', 'btn', 'Open Popup');
            pBtn.onclick = () => api.extPopup(x.id);
            const tBtn = h('button', 'btn', 'Open Tab');
            tBtn.onclick = () => api.command('open-url', x.popup);
            acts.append(pBtn, tBtn);
          }
          if (x.options) {
            const oBtn = h('button', 'btn', 'Options');
            oBtn.onclick = () => api.command('open-url', x.options);
            acts.append(oBtn);
          }
          const rmBtn = h('button', 'btn danger', 'Remove');
          rmBtn.onclick = async () => { await api.extRemove(x.id); toast(`Removed ${x.name}`); render(); };
          acts.append(rmBtn);
          installedCard.append(h('div', 'row',
            h('div', 'ext-row-left', ic, h('div', 'row-info', h('strong', '', `${x.name} (v${x.version})`), h('small', '', x.description || x.id))),
            acts,
          ));
        }
      }

      for (const [id, name, desc] of FEATURED_EXTENSIONS) {
        const has = installedIds.has(id);
        const btn = h('button', has ? 'btn' : 'btn primary', has ? 'Installed' : 'Install');
        btn.disabled = has;
        btn.onclick = async () => {
          btn.disabled = true; btn.textContent = 'Installing…';
          const res = await api.extInstallStore(id);
          if (res?.ok) { toast(`Installed ${res.ext.name}`); render(); }
          else { btn.disabled = false; btn.textContent = 'Install'; toast(res?.error || 'Install failed'); }
        };
        featuredCard.append(row(name, desc, btn));
      }
    } else if (sec === 'search') {
      const engs = [
        ['google', 'Google (Default)'],
        ['duckduckgo', 'DuckDuckGo'],
        ['brave', 'Brave Search'],
        ['startpage', 'Startpage'],
        ['ecosia', 'Ecosia'],
        ['searxng', 'SearXNG (Open Source Metasearch)'],
        ['mojeek', 'Mojeek'],
        ['bing', 'Bing'],
        ['custom', 'Custom URL'],
      ];
      main.append(
        head('Search', 'Default search engine, autocomplete suggestions, and quick Bang shortcuts.'),
        h('div', 'card',
          row('Default search engine', 'Used in the address bar, command palette, and homescreen.', select(engs, S.searchEngine, (v) => patch({ searchEngine: v }))),
          row('Search suggestions', 'Live autocomplete suggestions while typing.', toggle(S.suggestions, (v) => patch({ suggestions: v }))),
          row('SearXNG instance URL', 'Used when SearXNG is selected.', textIn(S.searxUrl, 'https://searx.be', (v) => patch({ searxUrl: v }))),
          row('Custom search URL', 'Use %s where the search query goes.', textIn(S.customSearch, 'https://example.com/search?q=%s', (v) => patch({ customSearch: v }))),
          row('Quick Bangs', 'Type !yt (YouTube), !gh (GitHub), !w (Wikipedia), !r (Reddit), !g (Google), !a (Amazon), !mdn, !npm, or !so in any search bar.', null),
        ),
      );
    } else if (sec === 'ai') {
      const sbServices = [
        ['chatgpt', 'ChatGPT (Sign in with your account)'],
        ['claude', 'Claude (Sign in with your account)'],
        ['gemini', 'Google Gemini (Sign in with your account)'],
        ['perplexity', 'Perplexity'],
        ['grok', 'Grok'],
        ['deepseek', 'DeepSeek'],
        ['local', 'Local Open-Source AI (Ollama on this Mac)'],
      ];
      const card = h('div', 'card',
        row('Default Sidebar Assistant (⌘E)', 'Sign into any AI in the sidebar — includes live screen preview & one-click screenshot/page context.', select(sbServices, S.ai.sidebarService || 'chatgpt', (v) => patch({ ai: { sidebarService: v } }))),
        row('Local / API Backend', 'Used when Sidebar Assistant is set to Local.', select([
          ['ollama', 'Local Open-Source AI (Ollama — Free, Private)'],
          ['openai', 'OpenAI / OpenAI-compatible (API Key)'],
          ['gemini', 'Google Gemini API (API Key)'],
        ], S.ai.provider, (v) => patch({ ai: { provider: v } }))),
      );
      if (S.ai.provider === 'ollama') {
        card.append(
          row('Local Ollama URL', 'Default: http://localhost:11434', textIn(S.ai.ollamaUrl, 'http://localhost:11434', (v) => patch({ ai: { ollamaUrl: v } }))),
          row('Active Local Model', 'Choose or download a model below.', textIn(S.ai.ollamaModel, 'llama3.2', (v) => patch({ ai: { ollamaModel: v } }))),
        );
      } else if (S.ai.provider === 'gemini') {
        card.append(
          row('Gemini API Key', 'Stored locally on your device.', textIn(S.ai.geminiKey, 'AIza…', (v) => patch({ ai: { geminiKey: v } }), { type: 'password' })),
          row('Gemini Model', 'Default: gemini-flash-latest', textIn(S.ai.geminiModel, 'gemini-flash-latest', (v) => patch({ ai: { geminiModel: v } }))),
        );
      } else {
        card.append(
          row('API Key', 'Stored locally on your device.', textIn(S.ai.openaiKey, 'sk-…', (v) => patch({ ai: { openaiKey: v } }), { type: 'password' })),
          row('Model', 'e.g. gpt-4o-mini, gpt-4o', textIn(S.ai.openaiModel, 'gpt-4o-mini', (v) => patch({ ai: { openaiModel: v } }))),
          row('Base URL', 'OpenAI, OpenRouter, Groq, LM Studio, etc.', textIn(S.ai.openaiBase, 'https://api.openai.com/v1', (v) => patch({ ai: { openaiBase: v } }))),
        );
      }
      main.append(head('Assistant & AI', 'Use any web AI with your own account in the screen-aware sidebar, or run local open-source models via Ollama.'), card);

      if (S.ai.provider === 'ollama') {
        const mgr = h('div', 'card', row('Local Runtime Status', 'Checking Ollama…', null));
        main.append(h('div', 'sec-title', 'Local Open-Source Models'), mgr);
        (async () => {
          const st = await api.ollamaStatus();
          mgr.innerHTML = '';
          if (!st.running) {
            const dlBtn = h('button', 'btn primary', 'Download Ollama (Free)');
            dlBtn.onclick = () => api.command('open-url', 'https://ollama.com/download');
            const retryBtn = h('button', 'btn', 'Recheck');
            retryBtn.onclick = () => render();
            mgr.append(row('Ollama not detected on this Mac', 'Install and launch Ollama once to download free open-source models.', h('div', 'row-actions', dlBtn, retryBtn)));
            return;
          }
          const installed = new Set(st.models.map((m) => m.name.split(':')[0]));
          const refBtn = h('button', 'btn', 'Refresh'); refBtn.onclick = () => render();
          mgr.append(row('Ollama Connected', `${st.models.length} local model${st.models.length === 1 ? '' : 's'} ready.`, refBtn));
          const CATALOG = [
            ['llama3.2', 'Meta Llama 3.2 (3B)', 'Fast all-purpose open-source model (~2.0 GB)'],
            ['qwen2.5:3b', 'Qwen 2.5 (3B)', 'Strong coding & reasoning (~1.9 GB)'],
            ['gemma3:4b', 'Gemma 3 (4B)', 'Crisp writing & summaries (~3.3 GB)'],
            ['phi4-mini', 'Phi-4 Mini', 'Lightweight & fast (~2.5 GB)'],
            ['deepseek-r1:7b', 'DeepSeek R1 (7B)', 'Step-by-step reasoning (~4.7 GB)'],
            ['mistral', 'Mistral (7B)', 'Classic 7B open-source model (~4.1 GB)'],
          ];
          for (const [tag, name, desc] of CATALOG) {
            const has = st.models.some((m) => m.name === tag || m.name === `${tag}:latest`) || installed.has(tag);
            const isActive = S.ai.ollamaModel === tag;
            if (has) {
              const useBtn = h('button', isActive ? 'btn primary' : 'btn', isActive ? 'Active' : 'Use');
              useBtn.onclick = () => patch({ ai: { ollamaModel: tag } });
              mgr.append(row(name, desc, useBtn));
            } else {
              const pullBtn = h('button', 'btn primary', 'Download');
              pullBtn.onclick = async () => {
                pullBtn.disabled = true; pullBtn.textContent = 'Starting…';
                const off = api.onOllamaProgress((p) => { if (p.model === tag) pullBtn.textContent = p.pct !== null ? `${p.pct}%` : (p.status || 'Downloading…'); });
                const res = await api.ollamaPull(tag);
                off();
                if (res.ok) { await patch({ ai: { ollamaModel: tag } }); toast(`${name} ready`); render(); }
                else { pullBtn.disabled = false; pullBtn.textContent = 'Retry'; toast(res.error || 'Download failed'); }
              };
              mgr.append(row(name, desc, pullBtn));
            }
          }
        })();
      }
    } else if (sec === 'privacy') {
      const statsObj = (await api.get('stats')) || { blocked: 0 };
      const si = (await api.shieldInfo()) || { total: 0, updated: 0 };
      if (seq !== renderSeq) return;
      const banner = h('div', 'stat-banner',
        h('div', 'stat-box', h('strong', '', (statsObj.blocked || 0).toLocaleString()), h('small', '', 'Ads & trackers blocked')),
        h('div', 'stat-box', h('strong', '', (si.total || 0).toLocaleString()), h('small', '', 'Active filter rules')),
        h('div', 'stat-box', h('strong', '', S.privacy.adblock ? 'Protected' : 'Paused'), h('small', '', 'Fray Shield status')),
      );
      const syncBtn = h('button', 'btn primary', 'Update Filter Lists');
      const filterSub = h('small', '', `${(si.total || 0).toLocaleString()} domains${si.updated ? ` · Updated ${new Date(si.updated).toLocaleDateString()}` : ''}`);
      syncBtn.onclick = async () => {
        syncBtn.disabled = true; syncBtn.textContent = 'Updating…';
        const res = await api.shieldSync();
        toast(`Synced ${res.added.toLocaleString()} community rules`);
        render();
      };
      const allow = S.privacy.allowlist || [];
      const clearAllow = h('button', 'btn', allow.length ? `Clear (${allow.length})` : 'Empty');
      clearAllow.disabled = !allow.length;
      clearAllow.onclick = async () => { await patch({ privacy: { allowlist: [] } }); toast('Allowlist cleared'); render(); };
      const clearHist = h('button', 'btn', 'Clear History');
      clearHist.onclick = async () => { await api.clearData({ history: true }); toast('History cleared'); };
      const clearBtn = h('button', 'btn danger', 'Clear Cache & Cookies');
      clearBtn.onclick = async () => { await api.clearData({ cache: true, cookies: true }); toast('Cache & cookies cleared'); };

      main.append(
        head('Privacy & Fray Shield', 'Hardened network security, phishing & port-scan defense, anti-fingerprinting, and zero telemetry.'),
        banner,
        h('div', 'card',
          h('div', 'sec-title', 'Security & Network Defense'),
          row('Always upgrade to HTTPS', 'Automatically upgrades insecure HTTP links to encrypted HTTPS.', toggle(S.privacy.httpsUpgrade !== false, (v) => patch({ privacy: { httpsUpgrade: v } }))),
          row('Phishing & Cryptominer Shield', 'Blocks browser cryptomining scripts and spoofed credential URLs.', toggle(S.privacy.phishingGuard !== false, (v) => patch({ privacy: { phishingGuard: v } }))),
          row('Local Network Port-Scan Blocker', 'Stops public websites from probing localhost or LAN devices on your Mac.', toggle(S.privacy.blockLocalhostScan !== false, (v) => patch({ privacy: { blockLocalhostScan: v } }))),
          row('WebRTC IP Leak & Fingerprint Guard', 'Masks private LAN IPs in WebRTC, blocks Battery API, and normalizes hardware clues.', toggle(S.privacy.webrtcGuard !== false, (v) => patch({ privacy: { webrtcGuard: v, fingerprintShield: v } }))),
          row('Trim cross-site Referrer headers', 'Sends only your domain origin across sites so private paths never leak.', toggle(S.privacy.trimReferrer !== false, (v) => patch({ privacy: { trimReferrer: v } }))),
          row('Live URL Tracker Stripping', 'Strips utm_*, fbclid, gclid, and msclkid parameters before pages load.', toggle(S.privacy.stripUrlTrackers !== false, (v) => patch({ privacy: { stripUrlTrackers: v } }))),
        ),
        h('div', 'card',
          h('div', 'sec-title', 'Ad Blocking & Privacy'),
          row('Fray Shield (Ad & Tracker Blocker)', 'Blocks ad servers, trackers, analytics, and YouTube ads.', toggle(S.privacy.adblock, (v) => patch({ privacy: { adblock: v } }))),
          h('div', 'row', h('div', 'row-info', h('strong', '', 'Community Filter Lists'), filterSub), syncBtn),
          row('Hide cosmetic ad containers', 'Collapses empty ad slots and sponsored boxes.', toggle(S.privacy.cosmetic !== false, (v) => patch({ privacy: { cosmetic: v } }))),
          row('Block cookie consent banners', 'Hides intrusive GDPR/cookie popups automatically.', toggle(S.privacy.cookieBanners !== false, (v) => patch({ privacy: { cookieBanners: v } }))),
          row('Global Privacy Control (GPC / DNT)', 'Sends Sec-GPC: 1 and DNT: 1 headers.', toggle(S.privacy.gpc, (v) => patch({ privacy: { gpc: v } }))),
          row('Cookie Auto-Destruct on Tab Close', 'Clears a site’s cookies automatically when its last tab closes.', toggle(!!S.privacy.cookieAutoDestruct, (v) => patch({ privacy: { cookieAutoDestruct: v } }))),
          row('Per-site Shield allowlist', allow.length ? allow.join(', ') : 'No sites allowlisted.', clearAllow),
          row('Browsing data', 'Clear stored history, cache, or site cookies.', h('div', 'row-actions', clearHist, clearBtn)),
        ),
      );
    } else if (sec === 'passwords') {
      const [items, audit, addrs, cards, lockSt] = await Promise.all([
        api.vaultList().then((x) => x || []),
        api.vaultAudit().then((x) => x || { total: 0, weak: 0, reused: 0 }),
        api.vaultListAddresses ? api.vaultListAddresses().then((x) => x || []) : [],
        api.vaultListCards ? api.vaultListCards().then((x) => x || []) : [],
        api.vaultLockStatus ? api.vaultLockStatus() : Promise.resolve({ hasPin: false, touchIdAvailable: false, touchIdEnabled: false, locked: false, unlocked: true }),
      ]);
      if (seq !== renderSeq) return;

      const pwStrength = (pw) => {
        const s = String(pw || '');
        let sc = 0;
        if (s.length >= 8) sc++;
        if (s.length >= 12) sc++;
        if (/[A-Z]/.test(s) && /[a-z]/.test(s)) sc++;
        if (/\d/.test(s)) sc++;
        if (/[^A-Za-z0-9]/.test(s)) sc++;
        if (sc >= 4) return { label: 'Strong', cls: 'strong' };
        if (sc >= 2) return { label: 'Fair', cls: 'fair' };
        return { label: 'Weak', cls: 'weak' };
      };

      const genBtn = h('button', 'btn', 'Generate Strong');
      genBtn.onclick = async () => {
        const pw = await api.vaultGenerate();
        navigator.clipboard.writeText(pw);
        toast('Copied 20-character password');
      };
      const csvBtn = h('button', 'btn', 'Import CSV');
      csvBtn.onclick = async () => {
        const r = await api.vaultImportCsv?.();
        toast(r?.count ? `Imported ${r.count} logins into Fray Vault` : 'No logins imported');
        if (r?.count) render();
      };
      const openVaultBtn = h('button', 'btn', 'Open Sidebar');
      openVaultBtn.onclick = () => api.command('panel', 'passwords');

      const banner = h('div', 'stat-banner',
        h('div', 'stat-box', h('strong', '', String(audit.total)), h('small', '', 'Saved logins')),
        h('div', 'stat-box', h('strong', '', String(addrs.length)), h('small', '', 'Addresses')),
        h('div', 'stat-box', h('strong', '', String(cards.length)), h('small', '', 'Payment cards')),
      );

      // Vault Security Card (Custom PIN + Touch ID settings)
      const secCard = h('div', 'card');
      const pinBox = h('div', 'row-actions');
      const newPinIn = h('input', 'field');
      newPinIn.type = 'password';
      newPinIn.placeholder = lockSt?.hasPin ? 'New PIN (4+ chars)…' : 'Create PIN (4+ chars)…';
      newPinIn.style.width = '176px';
      const savePinBtn = h('button', 'btn primary', lockSt?.hasPin ? 'Update PIN' : 'Set Custom PIN');
      savePinBtn.onclick = async () => {
        const r = await api.vaultSetPin?.({ pin: newPinIn.value });
        if (r?.ok) { toast('Custom Vault PIN saved & unlocked'); render(); }
        else toast(r?.error || 'PIN must be at least 4 characters');
      };
      newPinIn.onkeydown = (e) => { if (e.key === 'Enter') savePinBtn.click(); };
      pinBox.append(newPinIn, savePinBtn);
      if (lockSt?.hasPin && !lockSt?.locked) {
        const rmPinBtn = h('button', 'btn danger', 'Remove PIN');
        rmPinBtn.onclick = async () => {
          const r = await api.vaultRemovePin?.('');
          if (r?.ok) { toast('Custom PIN removed'); render(); }
        };
        pinBox.append(rmPinBtn);
      }
      secCard.append(row(
        'Custom Vault PIN',
        lockSt?.hasPin ? 'Active — enter your PIN anytime to decrypt passwords in plain text.' : 'Set a custom PIN to lock and decrypt passwords with zero system prompts.',
        pinBox,
      ));
      if (lockSt?.touchIdAvailable) {
        secCard.append(row(
          'Fingerprint Unlock (Touch ID)',
          'Use your Mac Touch ID sensor to decrypt and view saved passwords instantly.',
          toggle(!!lockSt.touchIdEnabled, async (v) => {
            await api.vaultSetTouchId?.(v);
            toast(v ? 'Touch ID unlock enabled' : 'Touch ID unlock disabled');
            render();
          }),
        ));
      }

      // If LOCKED: sleek centered Unlock Gate
      if (lockSt?.locked) {
        const gate = h('div', 'pw-st-gate');
        const gateActs = h('div', 'pw-st-gate-acts');
        if (lockSt.touchIdAvailable && lockSt.touchIdEnabled) {
          const tidBtn = h('button', 'btn primary pw-st-big', 'Unlock with Fingerprint (Touch ID)');
          tidBtn.onclick = async () => {
            const r = await api.vaultUnlockTouchId?.();
            if (r?.ok) { toast('Vault unlocked — passwords decrypted'); render(); }
            else if (r?.error) toast(r.error);
          };
          gateActs.append(tidBtn);
        }
        if (lockSt.hasPin) {
          const pinRow = h('div', 'pw-st-pinrow');
          const pinIn = h('input', 'field');
          pinIn.type = 'password';
          pinIn.placeholder = 'Enter your custom PIN…';
          const unlockBtn = h('button', 'btn primary', 'Unlock');
          const doUnlock = async () => {
            const r = await api.vaultUnlockPin?.(pinIn.value);
            if (r?.ok) { toast('Vault unlocked — passwords decrypted'); render(); }
            else { toast(r?.error || 'Incorrect PIN'); pinIn.select(); }
          };
          unlockBtn.onclick = doUnlock;
          pinIn.onkeydown = (e) => { if (e.key === 'Enter') doUnlock(); };
          pinRow.append(pinIn, unlockBtn);
          gateActs.append(pinRow);
          setTimeout(() => pinIn.focus(), 40);
        }
        gate.append(
          h('div', 'pw-st-lock-badge', 'Encrypted'),
          h('h3', '', 'Unlock Your Password Vault'),
          h('p', '', `${audit.total} saved ${audit.total === 1 ? 'login is' : 'logins are'} safely encrypted on disk. Tap Touch ID or enter your Custom PIN to decrypt them.`),
          gateActs,
        );
        main.append(head('Passwords & Autofill', 'Encrypted at rest on disk — unlock with Fingerprint or Custom PIN to view & manage logins.'), gate, secCard);
        return;
      }

      // UNLOCKED: Quick Add/Edit Form + Search & Filters + Modern 2-Column Login Cards
      const formWrap = h('div', 'card pw-st-addcard');
      formWrap.hidden = true;
      let editingItem = null;
      const fTitle = h('strong', '', 'Add New Login');
      const fHost = h('input', 'field'); fHost.placeholder = 'Website (e.g. github.com)';
      const fUser = h('input', 'field'); fUser.placeholder = 'Username or Email';
      const fPass = h('input', 'field'); fPass.placeholder = 'Password';
      const fGen = h('button', 'btn', 'Generate');
      fGen.onclick = async () => { fPass.value = await api.vaultGenerate(); };
      const fCancel = h('button', 'btn', 'Cancel');
      fCancel.onclick = () => { formWrap.hidden = true; editingItem = null; };
      const fSave = h('button', 'btn primary', 'Save Login');
      fSave.onclick = async () => {
        if (!fHost.value.trim() || !fUser.value.trim() || !fPass.value) return toast('Enter website, username, and password');
        if (editingItem && (editingItem.host !== fHost.value.trim() || editingItem.username !== fUser.value.trim())) {
          await api.vaultRemove(editingItem.id);
        }
        await api.vaultSave({ host: fHost.value.trim(), username: fUser.value.trim(), password: fPass.value });
        toast(editingItem ? 'Login updated' : 'Login saved');
        formWrap.hidden = true;
        editingItem = null;
        render();
      };
      fPass.onkeydown = (e) => { if (e.key === 'Enter') fSave.click(); };
      formWrap.append(
        h('div', 'pw-st-addhead', fTitle, h('div', 'row-actions', fGen, fCancel, fSave)),
        h('div', 'pw-st-addgrid', fHost, fUser, fPass),
      );
      const openInlineEditor = (it = null) => {
        editingItem = it;
        fTitle.textContent = it ? `Edit ${it.host}` : 'Add New Login';
        fSave.textContent = it ? 'Update Login' : 'Save Login';
        fHost.value = it?.host || '';
        fUser.value = it?.username || '';
        fPass.value = it?.password || '';
        formWrap.hidden = false;
        (it ? fPass : fHost).focus();
      };

      const addBtn = h('button', 'btn primary', '+ Add Login');
      addBtn.onclick = () => openInlineEditor(null);
      const lockNowBtn = h('button', 'btn', 'Lock Vault');
      lockNowBtn.onclick = async () => { await api.vaultLock?.(); toast('Vault locked & encrypted'); render(); };

      const toolbar = h('div', 'pw-st-toolbar');
      const searchIn = h('input', 'field pw-st-search');
      searchIn.placeholder = 'Search websites or usernames…';
      let filterMode = 'all';
      const pwCounts = {};
      items.forEach((it) => { pwCounts[it.password] = (pwCounts[it.password] || 0) + 1; });

      const filterSeg = h('div', 'pw-st-filters');
      const filterBtns = [
        ['all', `All (${items.length})`],
        ['weak', `Weak (${audit.weak || 0})`],
        ['reused', `Reused (${audit.reused || 0})`],
      ].map(([id, lbl]) => {
        const b = h('button', `pw-st-fbtn${id === 'all' ? ' on' : ''}`, lbl);
        b.onclick = () => {
          filterMode = id;
          filterBtns.forEach((x) => x.classList.toggle('on', x === b));
          drawGrid();
        };
        filterSeg.append(b);
        return b;
      });
      toolbar.append(
        searchIn,
        filterSeg,
        h('div', 'row-actions', addBtn, csvBtn, genBtn, lockSt?.protected ? lockNowBtn : openVaultBtn),
      );

      const gridWrap = h('div', 'pw-st-grid');
      const drawGrid = () => {
        gridWrap.innerHTML = '';
        const q = searchIn.value.trim().toLowerCase();
        const filtered = items.filter((it) => {
          if (q && !`${it.host} ${it.username}`.toLowerCase().includes(q)) return false;
          if (filterMode === 'weak') return (it.password || '').length < 10;
          if (filterMode === 'reused') return (pwCounts[it.password] || 0) > 1;
          return true;
        });
        if (!filtered.length) {
          gridWrap.append(h('div', 'pw-st-empty', q || filterMode !== 'all'
            ? 'No logins match that filter.'
            : 'No saved logins yet — click + Add Login above or import a Chrome/Safari CSV.'));
          return;
        }
        for (const it of filtered) {
          let masked = false;
          const str = pwStrength(it.password);
          const card = h('div', 'pw-st-card');
          const fav = document.createElement('img');
          fav.src = `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(it.host)}`;
          fav.alt = '';
          const userVal = h('span', 'pw-st-cval', it.username);
          const userRow = h('button', 'pw-st-cpill', h('span', 'pw-st-clbl', 'User'), userVal, h('span', 'pw-st-copy', 'Copy'));
          userRow.onclick = () => { navigator.clipboard.writeText(it.username); toast('Username copied'); };

          const passVal = h('code', 'pw-st-cval mono', it.password);
          const passCopy = h('button', 'pw-st-cpill', h('span', 'pw-st-clbl', 'Pass'), passVal, h('span', 'pw-st-copy', 'Copy'));
          passCopy.onclick = () => { navigator.clipboard.writeText(it.password); toast('Password copied'); };

          const hideBtn = h('button', 'btn', 'Hide');
          hideBtn.onclick = () => {
            masked = !masked;
            hideBtn.textContent = masked ? 'Show' : 'Hide';
            passVal.textContent = masked ? '•'.repeat(Math.min(16, Math.max(8, it.password.length))) : it.password;
          };
          const editBtn = h('button', 'btn', 'Edit');
          editBtn.onclick = () => openInlineEditor(it);
          const delBtn = h('button', 'btn danger', 'Delete');
          delBtn.onclick = async () => { await api.vaultRemove(it.id); toast(`Deleted ${it.host}`); render(); };

          card.append(
            h('div', 'pw-st-ctop',
              h('div', 'pw-st-fav', fav),
              h('div', 'pw-st-cmeta', h('strong', '', it.host), h('span', `pw-st-tag ${str.cls}`, str.label)),
            ),
            h('div', 'pw-st-cfields', userRow, passCopy),
            h('div', 'pw-st-cfoot', hideBtn, editBtn, delBtn),
          );
          gridWrap.append(card);
        }
      };
      searchIn.oninput = drawGrid;
      drawGrid();

      main.append(
        head('Passwords & Autofill', 'Unlocked & decrypted — click any username or password pill to copy instantly, or manage PIN & Touch ID below.'),
        banner,
        toolbar,
        formWrap,
        gridWrap,
        secCard,
      );
    } else if (sec === 'tabs') {
      main.append(
        head('Tabs & Memory', 'Automatic background tab sleeping, Picture-in-Picture, and Glance link previews.'),
        h('div', 'card',
          row('Auto-sleep inactive tabs', 'Frees RAM and battery from background tabs.', select([
            ['0', 'Never'], ['10', 'After 10 minutes'], ['30', 'After 30 minutes'], ['60', 'After 1 hour'], ['120', 'After 2 hours'],
          ], String(S.tabs.sleepMinutes ?? 30), (v) => patch({ tabs: { sleepMinutes: parseInt(v, 10) } }))),
          row('Auto Picture-in-Picture', 'Float active videos automatically when switching tabs.', toggle(S.tabs.autoPip, (v) => patch({ tabs: { autoPip: v } }))),
          row('Glance link preview', 'Option/Alt + Click any link to preview in a floating modal.', toggle(S.tabs.glance, (v) => patch({ tabs: { glance: v } }))),
          row('Restore previous session', 'Reopen your workspaces, tab groups, and tabs on launch.', toggle(S.tabs.restoreSession, (v) => patch({ tabs: { restoreSession: v } }))),
          row('Open new tabs at top', 'Insert new tabs at the top of the tab list.', toggle(S.tabs.newTabTop, (v) => patch({ tabs: { newTabTop: v } }))),
        ),
      );
    } else if (sec === 'sync') {
      const [profiles, authMeta] = await Promise.all([
        api.profilesList ? api.profilesList().then((x) => x || []) : [],
        api.authInfo ? api.authInfo() : { redirectUri: 'http://127.0.0.1:43821/oauth/callback' },
      ]);
      if (seq !== renderSeq) return;
      const PROF_COLORS = ['#0a84ff', '#ffffff', '#16a34a', '#14b8a6', '#f59e0b', '#f97316', '#ec4899', '#8b5cf6'];
      const isLightHex = (hex) => {
        const s = String(hex || '').replace('#', '');
        if (s.length !== 6) return false;
        return (parseInt(s.slice(0, 2), 16) * 0.299 + parseInt(s.slice(2, 4), 16) * 0.587 + parseInt(s.slice(4, 6), 16) * 0.114) > 186;
      };
      const profCard = h('div', 'card');
      const authBtn = h('button', 'btn primary', 'Sign In / Create Verified Profile');
      authBtn.onclick = () => api.command('profile-auth', 'signup');
      const guestBtn = h('button', 'btn', 'Open Guest Window');
      guestBtn.onclick = () => api.profilesOpen?.({ isGuest: true });
      profCard.append(row('Fray Accounts', 'Sign in or create a verified profile with Google, GitHub, or Email + Password.', h('div', 'row-actions', authBtn, guestBtn)));
      for (const p of profiles) {
        const pCol = p.color || '#0a84ff';
        const pLight = isLightHex(pCol);
        const av = h('span', 'prof-av-sm', (p.name || 'P')[0].toUpperCase());
        av.style.background = pCol;
        av.style.color = pLight ? '#14151a' : '#ffffff';
        if (pLight) av.style.border = '1px solid rgba(0,0,0,0.2)';
        const dots = h('div', 'prof-sw-row');
        for (const c of PROF_COLORS) {
          const d = h('button', `prof-sw-dot${c === pCol ? ' sel' : ''}`);
          d.style.background = c;
          if (isLightHex(c)) d.style.border = '1.5px solid rgba(128,128,140,0.45)';
          d.onclick = async () => { await api.profilesUpdate?.({ id: p.id, color: c }); render(); };
          dots.append(d);
        }
        const openBtn = h('button', 'btn', 'Open Window');
        openBtn.onclick = () => api.profilesOpen?.({ profileId: p.id });
        const acts = h('div', 'row-actions', openBtn);
        if (p.id !== 'default') {
          const delBtn = h('button', 'btn danger', 'Delete');
          delBtn.onclick = async () => { await api.profilesDelete?.(p.id); toast(`Deleted ${p.name}`); render(); };
          acts.append(delBtn);
        }
        const provTag = p.provider && p.provider !== 'email' ? h('span', `prov-pill prov-${p.provider}`, p.provider) : null;
        const desc = p.email
          ? `${p.email}${p.firebaseSynced ? ' · Firebase Cloud' : ''}`
          : (p.id === 'default' ? 'Default profile · Isolated cookies, bookmarks, history & Fray AI' : 'Local profile · Isolated partition');
        const infoBox = h('div', 'row-info',
          h('div', 'prof-title-line', av, h('strong', '', p.name), provTag || ''),
          h('small', '', desc),
          dots,
        );
        profCard.append(h('div', 'row', infoBox, acts));
      }

      const fb = S.firebase || {};
      const fbConnected = !!(fb.apiKey && fb.projectId);
      const fbCard = h('div', 'card');
      const snipArea = h('textarea', 'wide');
      snipArea.placeholder = 'Paste your firebaseConfig object from Firebase Console here to auto-fill…';
      snipArea.oninput = async () => {
        const s = snipArea.value;
        const pick = (k) => { const m = s.match(new RegExp(`["']?${k}["']?\\s*[:=]\\s*["']([^"']+)["']`)); return m ? m[1].trim() : ''; };
        const apiKey = pick('apiKey');
        const projectId = pick('projectId');
        const authDomain = pick('authDomain') || (projectId ? `${projectId}.firebaseapp.com` : '');
        if (apiKey && projectId) {
          await patch({ firebase: { apiKey, projectId, authDomain } });
          toast(`Connected Firebase project "${projectId}"`);
        }
      };
      const autoFbBtn = h('button', 'btn primary', 'Auto-Connect');
      autoFbBtn.onclick = async () => {
        const res = await api.authAutoConnect?.();
        if (res?.connected || res?.alreadyConnected) {
          toast(`Firebase connected (${res.projectId})`);
          render();
        } else {
          toast('Copy your firebaseConfig in Firebase Console — Fray auto-connects on return');
        }
      };
      const fbConsoleBtn = h('button', 'btn', 'Open Firebase Auth');
      fbConsoleBtn.onclick = () => api.authOpenFirebase?.();
      fbCard.append(
        row(
          fbConnected ? `Firebase Connected (${fb.projectId})` : 'Firebase Auto-Connect Ready',
          fbConnected
            ? 'Email verification, password reset, Firestore profiles, and OAuth IdP exchange are active.'
            : 'Fray auto-connects from env vars, firebase.config.json, or as soon as you copy firebaseConfig from Firebase Console.',
          h('div', 'row-actions', !fbConnected ? autoFbBtn : '', fbConsoleBtn),
        ),
        row('Quick Paste Firebase Config', 'Automatically extracts apiKey, projectId, and authDomain.', snipArea),
        row('Firebase Web API Key', 'Project Settings -> General -> Web App.', textIn(fb.apiKey || '', 'AIzaSy…', (v) => patch({ firebase: { apiKey: v } }))),
        row('Firebase Project ID', 'Used for Cloud Firestore profile storage.', textIn(fb.projectId || '', 'my-flux-app', (v) => patch({ firebase: { projectId: v, authDomain: fb.authDomain || (v ? `${v}.firebaseapp.com` : '') } }))),
        row('Firebase Auth Domain', 'Usually <project-id>.firebaseapp.com.', textIn(fb.authDomain || '', 'my-fray-app.firebaseapp.com', (v) => patch({ firebase: { authDomain: v } }))),
      );

      const passIn = h('input', 'field');
      passIn.type = 'password';
      passIn.placeholder = 'Encryption passphrase (4+ chars)…';
      const expSyncBtn = h('button', 'btn primary', 'Export .fraysync');
      expSyncBtn.onclick = async () => {
        const res = await api.syncExport?.(passIn.value);
        if (res?.ok) toast('Encrypted .fraysync backup saved');
        else if (!res?.canceled) toast(res?.error || 'Export failed');
      };
      const impSyncBtn = h('button', 'btn', 'Restore .fraysync');
      impSyncBtn.onclick = async () => {
        const res = await api.syncImport?.(passIn.value);
        if (res?.ok) toast(`Restored Fray backup (${res.bookmarks} bookmarks)`);
        else if (!res?.canceled) toast(res?.error || 'Restore failed');
      };
      const impBmBtn = h('button', 'btn', 'Import Bookmarks HTML');
      impBmBtn.onclick = async () => { const r = await api.importBookmarks(); toast(r?.count ? `Imported ${r.count} bookmarks` : 'No new bookmarks found'); };
      const impCsvBtn = h('button', 'btn', 'Import Passwords CSV');
      impCsvBtn.onclick = async () => { const r = await api.vaultImportCsv?.(); toast(r?.count ? `Imported ${r.count} logins` : 'No logins imported'); };

      main.append(
        head('Profiles & Firebase Sync', 'Firebase Auth cloud profiles (Google, GitHub, and Email), isolated partitions, and AES-256 sync bundles.'),
        h('div', 'sec-title', 'Browser Profiles & Accounts'),
        profCard,
        h('div', 'sec-title', 'Firebase Project'),
        fbCard,
        h('div', 'sec-title', 'Encrypted Sync Bundle (.fraysync)'),
        h('div', 'card',
          row('Zero-Server AES-256 Backup', 'Encrypts bookmarks, settings, notes, highlights, session snapshots, and profiles into a single portable file.', null),
          h('div', 'ext-bar', passIn, expSyncBtn, impSyncBtn),
        ),
        h('div', 'sec-title', 'Migrate From Chrome / Safari / Brave'),
        h('div', 'card',
          row('Import browser data', 'Bring over your Bookmarks HTML and saved Passwords CSV in one click.', h('div', 'row-actions', impBmBtn, impCsvBtn)),
        ),
      );
    } else {
      const defBtn = h('button', 'btn primary', 'Make Default Browser');
      defBtn.onclick = async () => { await api.makeDefault(); toast('Requested default browser status'); };
      const impBtn = h('button', 'btn', 'Import Bookmarks');
      impBtn.onclick = async () => { const r = await api.importBookmarks(); toast(r?.count ? `Imported ${r.count} bookmarks` : 'No new bookmarks found'); };
      const expBtn = h('button', 'btn', 'Export Bookmarks');
      expBtn.onclick = async () => { const r = await api.exportBookmarks(); if (r?.ok) toast(`Exported ${r.count} bookmarks`); };
      const tourBtn = h('button', 'btn', 'Replay Introduction');
      tourBtn.onclick = () => api.command('onboarding');
      let armed = false;
      const rstBtn = h('button', 'btn danger', 'Reset Settings to Default');
      rstBtn.onclick = async () => {
        if (!armed) { armed = true; rstBtn.textContent = 'Click again to confirm'; setTimeout(() => { armed = false; rstBtn.textContent = 'Reset Settings to Default'; }, 3500); return; }
        S = await api.resetSettings(); toast('All settings reset to default'); render();
      };
      const updState = (await api.updaterStatus?.()) || { status: 'idle', currentVersion: info.version, latestVersion: info.version };
      const updCfg = S.updates || { autoCheck: true, channel: 'stable', githubRepo: '' };
      const updStatusText = (() => {
        if (updState.status === 'checking') return 'Checking GitHub Releases for updates…';
        if (updState.status === 'available') return `Fray v${updState.latestVersion} is available!`;
        if (updState.status === 'downloading') return `Downloading Fray v${updState.latestVersion}… ${updState.progress || 0}%`;
        if (updState.status === 'downloaded') return `Fray v${updState.latestVersion} downloaded and ready to install.`;
        if (updState.status === 'up-to-date') return `Fray v${updState.currentVersion} is up to date${updState.checkedAt ? ` · Checked ${new Date(updState.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`;
        if (updState.status === 'error') return updState.error || 'Could not check for updates.';
        return `Running Fray v${updState.currentVersion}`;
      })();

      const checkBtn = h('button', 'btn primary', updState.status === 'checking' ? 'Checking…' : 'Check for Updates');
      checkBtn.disabled = updState.status === 'checking' || updState.status === 'downloading';
      checkBtn.onclick = async () => { await api.updaterCheck?.(); render(); };

      const actionBtns = [checkBtn];
      if (updState.status === 'available') {
        const dlBtn = h('button', 'btn primary', `Download v${updState.latestVersion}`);
        dlBtn.onclick = async () => { await api.updaterDownload?.(); render(); };
        actionBtns.unshift(dlBtn);
      } else if (updState.status === 'downloaded') {
        const instBtn = h('button', 'btn primary', 'Install Update');
        instBtn.onclick = async () => { await api.updaterInstall?.(); };
        actionBtns.unshift(instBtn);
      }

      const repoIn = h('input', 'txt');
      repoIn.value = updCfg.githubRepo || '';
      repoIn.placeholder = 'username/fray (GitHub Releases repo)';
      repoIn.onchange = () => patch({ updates: { githubRepo: repoIn.value.trim() } });

      const updCard = h('div', 'card',
        row('Fray Update Framework', updStatusText + (updState.notes ? ` — ${updState.notes.slice(0, 140)}` : ''), h('div', 'row-actions', ...actionBtns)),
        row('Check for updates automatically', 'Silently checks GitHub Releases on startup and every 4 hours.', toggle(updCfg.autoCheck !== false, (v) => patch({ updates: { autoCheck: v } }))),
        row('Release channel', 'Choose Stable releases or early Beta builds.', seg([['stable', 'Stable'], ['beta', 'Beta']], updCfg.channel || 'stable', (v) => patch({ updates: { channel: v } }))),
        row('GitHub Releases repository', 'Your GitHub owner/repo used to fetch new Fray releases.', repoIn),
      );

      const box = h('div', 'card about-box');
      box.innerHTML = `<svg class="logo" viewBox="0 0 64 64"><defs><linearGradient id="ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#28282c"/><stop offset="1" stop-color="#141417"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#ag)" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/><path d="M22 46V24.5C22 19.5 25.5 17 30.5 17H43" fill="none" stroke="#f5f5f7" stroke-width="5.2" stroke-linecap="round"/><path d="M22 33.5c4.5-3.2 9-3.2 13.5 0s8.2 3.2 11.5 0" fill="none" stroke="#a1a1aa" stroke-width="4.4" stroke-linecap="round"/></svg>
        <h2>Fray</h2>
        <p>Version ${info.version} · Chromium ${info.engine}</p>
        <p style="font-size:12px;opacity:.55">${info.dataDir}</p>`;
      box.append(h('div', 'about-actions', defBtn, impBtn, expBtn, tourBtn, rstBtn));
      main.append(box, h('div', 'sec-title', 'Software Updates'), updCard);
    }
    applyFilter();
  }

  document.querySelectorAll('.nav-item').forEach((a) => {
    a.onclick = (e) => {
      e.preventDefault();
      const target = a.dataset.sec;
      if (location.hash === `#${target}`) { sec = target; render(); }
      else location.hash = target;
    };
  });
  window.addEventListener('hashchange', () => { sec = normSec(location.hash); render(); });
  api.onSettings((next) => { S = next; render(); });
  api.onExtensions(() => { if (sec === 'extensions') render(); });
  api.onUpdater?.(() => { if (sec === 'about') render(); });
  render();
})();
