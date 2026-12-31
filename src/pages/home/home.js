/* Fray Homescreen logic — Sculpted Search, Quick Engine Switcher, Shortcuts Dock & 3-Card Bento */
'use strict';
(async () => {
  const $ = (s) => document.querySelector(s);
  const api = window.flux;
  let S = await api.getSettings();
  let stats = (await api.get('stats')) || { blocked: 0 };
  let exts = (await api.extList?.()) || [];
  let calOffset = 0;
  let newsTopic = 'top';
  const newsCache = {};

  const ENGINES = [
    ['google', 'Google'],
    ['duckduckgo', 'DuckDuckGo'],
    ['brave', 'Brave Search'],
    ['startpage', 'Startpage'],
    ['ecosia', 'Ecosia'],
    ['searxng', 'SearXNG'],
    ['mojeek', 'Mojeek'],
    ['bing', 'Bing'],
  ];
  const ENGINE_LABELS = Object.fromEntries(ENGINES);

  const ANIM_WPS = [
    { id: 'silk', label: 'Silk', bg: 'linear-gradient(155deg,#242429,#0d0d0f)' },
    { id: 'aurora', label: 'Aurora', bg: 'linear-gradient(155deg,#0f3443,#34e89e)' },
    { id: 'prism', label: 'Prism Glass', bg: 'linear-gradient(135deg,#e0f2fe,#a78bfa,#38bdf8)' },
    { id: 'sakura', label: 'Sakura', bg: 'linear-gradient(145deg,#fce7f3,#f472b6)' },
    { id: 'rain', label: 'Raindrops', bg: 'linear-gradient(180deg,#1e293b,#0a1019)' },
    { id: 'bokeh', label: 'Bokeh', bg: 'radial-gradient(circle at 35% 35%,#f59e0b,#1e1b4b)' },
    { id: 'nebula', label: 'Nebula', bg: 'radial-gradient(circle at 40% 40%,#7c3aed,#060711)' },
    { id: 'synthsun', label: 'Outrun Sun', bg: 'linear-gradient(180deg,#2e1065,#fb7185,#090516)' },
    { id: 'cybernet', label: 'Neural', bg: 'linear-gradient(155deg,#13233d,#080a10)' },
    { id: 'warp', label: 'Warp 3D', bg: 'radial-gradient(circle at 50% 50%,#2563eb,#060814)' },
    { id: 'lava', label: 'Lava Lamp', bg: 'linear-gradient(145deg,#ec4899,#6366f1)' },
    { id: 'hex', label: 'Hex Grid', bg: 'linear-gradient(155deg,#162436,#08090e)' },
    { id: 'radar', label: 'Radar', bg: 'radial-gradient(circle at 50% 50%,#10b981,#060a0d)' },
    { id: 'waves', label: 'Waves', bg: 'linear-gradient(155deg,#1d2d4a,#0b0d14)' },
    { id: 'grid', label: 'Grid', bg: 'linear-gradient(180deg,#090b12 45%,#1c2e4a 100%)' },
    { id: 'matrix', label: 'Matrix', bg: 'linear-gradient(180deg,#07130c,#090b0a)' },
    { id: 'atmo', label: 'Atmo', bg: 'linear-gradient(155deg,#1e2736,#18272e,#211a24)' },
    { id: 'stars', label: 'Stars', bg: 'radial-gradient(circle at 30% 30%,#283044,#090a0f)' },
    { id: 'tide', label: 'Tide', bg: 'linear-gradient(160deg,#182438,#0a0d12)' },
    { id: 'drift', label: 'Drift', bg: 'linear-gradient(160deg,#23262f,#0b0c10)' },
  ];
  const STATIC_WPS = [
    { id: 'obsidian', label: 'Obsidian', bg: 'linear-gradient(160deg,#1c1c20,#0d0d0f)' },
    { id: 'mist', label: 'Mist', bg: 'linear-gradient(160deg,#282e3b,#11141a)' },
    { id: 'dusk', label: 'Dusk', bg: 'linear-gradient(160deg,#30212c,#14131c)' },
    { id: 'slate', label: 'Slate', bg: 'linear-gradient(160deg,#162436,#0b1017)' },
    { id: 'sand', label: 'Sand', bg: 'linear-gradient(160deg,#2b241d,#110f0d)' },
    { id: 'pine', label: 'Pine', bg: 'linear-gradient(160deg,#14261e,#090f0c)' },
    { id: 'ink', label: 'Ink', bg: '#0b0b0d' },
  ];
  const ALL_WPS = [...ANIM_WPS, ...STATIC_WPS];
  const ACCENTS = ['#0a84ff', '#5e5ce6', '#bf5af2', '#ff375f', '#ff9f0a', '#30d158', '#38a3a5', '#d4a373', '#8e8e93', '#e4e4e7'];

  // 12 Wildly Different 1-Click Complete Browser + Homescreen + Tab Bar Transformations
  const HOME_PRESETS = [
    {
      id: 'classic', name: 'Classic Silk', desc: 'Blue vertical sidebar, pill tabs & Silk glass',
      prevBg: 'linear-gradient(155deg,#1d2436,#0c0d12)', prevFg: '#f4f4f6',
      patch: {
        theme: 'dark', accent: '#0a84ff',
        tabLayout: 'vertical', sidebarRight: false, sidebarDensity: 'default', sidebarWidth: 256,
        sidebarGradient: 'ocean', sidebarGradStrength: 0.9, sidebarGrain: true, compact: false, pageRadius: 12, floatingContent: true,
        home: { layout: 'center', wallpaper: 'silk', bgPattern: 'none', bgHue: 0, bgSat: 100, customTextOn: false, customCardOn: false, cardStyle: 'glass', cardRadius: 17, cardOpacity: 72, font: 'system', topBarMode: 'visible', clockStyle: 'thin', clockScale: 100, clockGradient: false, showGreeting: true, searchStyle: 'glass', searchWidth: 600, shortcutStyle: 'squircle', shortcutSize: 'md', shortcutHover: 'pop', shortcutLabels: true, dim: 0.15, blur: 0, vignette: 0, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: true, weather: false, news: false, stats: true, timer: true, todo: false, notes: false, quote: false, world: false, bookmarks: false } },
        studio: { accent2: '#64d2ff', glow: 0, uiRadius: 10, frameGap: 8, uiFont: 'system', tabStyle: 'pill', urlBarStyle: 'glass', urlAlign: 'left', tabClose: 'hover', showTabTitles: true, showFavicons: true, customBgOn: false, customSurfaceOn: false, customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'zen', name: 'Zen Minimal', desc: 'Top minimal tab bar, centered URL & zero clutter',
      prevBg: 'linear-gradient(180deg,#f5f6f9,#e6eaf2)', prevFg: '#14151a',
      patch: {
        theme: 'light', accent: '#007aff',
        tabLayout: 'horizontal', sidebarRight: false, sidebarDensity: 'compact', sidebarWidth: 240,
        sidebarGradient: 'titanium', sidebarGradStrength: 0.6, sidebarGrain: false, compact: false, pageRadius: 14, floatingContent: true,
        home: { layout: 'center', wallpaper: 'mist', bgPattern: 'none', bgHue: 0, bgSat: 100, customTextOn: false, customCardOn: false, cardStyle: 'ghost', cardRadius: 20, cardOpacity: 40, font: 'system', topBarMode: 'hover', clockStyle: 'thin', clockScale: 135, clockGradient: false, showGreeting: false, searchStyle: 'minimal', searchWidth: 460, shortcutStyle: 'minimal', shortcutSize: 'md', shortcutHover: 'pop', shortcutLabels: false, dim: 0.05, blur: 0, vignette: 0, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: false, weather: false, news: false, stats: false, timer: false, todo: false, notes: false, quote: false, world: false, bookmarks: false } },
        studio: { accent2: '#38bdf8', glow: 0, uiRadius: 12, frameGap: 6, uiFont: 'system', tabStyle: 'minimal', urlBarStyle: 'underline', urlAlign: 'center', tabClose: 'hover', showTabTitles: true, showFavicons: true, customBgOn: false, customSurfaceOn: false, customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'editorial', name: 'Editorial Paper', desc: 'Right warm sidebar, serif UI & underline tabs',
      prevBg: 'linear-gradient(160deg,#f7f3eb,#e9e1d2)', prevFg: '#1c1814',
      patch: {
        theme: 'light', accent: '#c97b63',
        tabLayout: 'vertical', sidebarRight: true, sidebarDensity: 'cozy', sidebarWidth: 268,
        sidebarGradient: 'custom', sidebarGradA: '#e7d7c4', sidebarGradB: '#f4eee4', sidebarGradAngle: 160, sidebarGradStrength: 0.9, sidebarGrain: true, compact: false, pageRadius: 4, floatingContent: true,
        home: { layout: 'left', wallpaper: 'sand', bgPattern: 'none', bgHue: 0, bgSat: 100, customTextOn: false, customCardOn: false, cardStyle: 'solid', cardRadius: 4, cardOpacity: 96, font: 'editorial', topBarMode: 'visible', clockStyle: 'serif', clockScale: 120, clockGradient: false, showGreeting: true, searchStyle: 'outline', searchWidth: 540, shortcutStyle: 'pill', shortcutSize: 'md', shortcutHover: 'lift', shortcutLabels: true, dim: 0.05, blur: 0, vignette: 0.1, grain: true, widgets: { clock: true, search: true, shortcuts: true, calendar: true, weather: false, news: true, stats: false, timer: false, todo: false, notes: true, quote: true, world: false, bookmarks: false } },
        studio: { accent2: '#d4a373', glow: 0, uiRadius: 4, frameGap: 8, uiFont: 'editorial', tabStyle: 'underline', urlBarStyle: 'outline', urlAlign: 'left', tabClose: 'hover', showTabTitles: true, showFavicons: true, customBgOn: false, customSurfaceOn: false, customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'terminal', name: 'Terminal OS', desc: 'Emerald Matrix sidebar, mono tabs & CRT vibe',
      prevBg: 'linear-gradient(180deg,#051409,#020603)', prevFg: '#30d158',
      patch: {
        theme: 'dark', accent: '#30d158',
        tabLayout: 'vertical', sidebarRight: false, sidebarDensity: 'compact', sidebarWidth: 244,
        sidebarGradient: 'custom', sidebarGradA: '#0b401f', sidebarGradB: '#030a05', sidebarGradAngle: 170, sidebarGradStrength: 1, sidebarGrain: true, compact: false, pageRadius: 0, floatingContent: false,
        home: { layout: 'left', wallpaper: 'matrix', bgPattern: 'scan', bgHue: 0, bgSat: 100, customTextOn: false, customCardOn: false, cardStyle: 'outline', cardRadius: 4, cardOpacity: 85, font: 'mono', topBarMode: 'hover', clockStyle: 'mono', clockScale: 105, clockGradient: false, showSeconds: true, clock24: true, showGreeting: true, searchStyle: 'terminal', searchWidth: 660, shortcutStyle: 'square', shortcutSize: 'sm', shortcutHover: 'glow', shortcutLabels: true, dim: 0.25, blur: 0, vignette: 0.35, grain: true, widgets: { clock: true, search: true, shortcuts: true, calendar: false, weather: false, news: false, stats: true, timer: true, todo: true, notes: true, quote: false, world: false, bookmarks: false } },
        studio: { accent2: '#4ade80', glow: 45, uiRadius: 2, frameGap: 0, uiFont: 'mono', tabStyle: 'outline', urlBarStyle: 'outline', urlAlign: 'left', tabClose: 'always', showTabTitles: true, showFavicons: true, customBgOn: true, customBg: '#040b06', customSurfaceOn: true, customSurface: '#08150c', customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'brutal', name: 'Neo-Brutalist', desc: 'Bold horizontal top bar, sharp corners & hard lines',
      prevBg: 'linear-gradient(145deg,#fef08a,#f59e0b)', prevFg: '#111111',
      patch: {
        theme: 'light', accent: '#ff375f',
        tabLayout: 'horizontal', sidebarRight: false, sidebarDensity: 'cozy', sidebarWidth: 256,
        sidebarGradient: 'custom', sidebarGradA: '#fde047', sidebarGradB: '#f59e0b', sidebarGradAngle: 135, sidebarGradStrength: 0.95, sidebarGrain: false, compact: false, pageRadius: 0, floatingContent: false,
        home: { layout: 'left', wallpaper: 'gradient', bgColorA: '#f7f5ee', bgColorB: '#ebe5d5', bgAngle: 145, bgPattern: 'none', bgHue: 0, bgSat: 100, customTextOn: false, customCardOn: false, cardStyle: 'brutal', cardRadius: 6, cardOpacity: 100, font: 'condensed', topBarMode: 'visible', clockStyle: 'bold', clockScale: 130, clockGradient: false, showGreeting: true, searchStyle: 'brutal', searchWidth: 620, shortcutStyle: 'brutal', shortcutSize: 'md', shortcutHover: 'lift', shortcutLabels: true, dim: 0, blur: 0, vignette: 0, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: true, weather: true, news: false, stats: false, timer: true, todo: true, notes: false, quote: false, world: false, bookmarks: false } },
        studio: { accent2: '#111111', glow: 0, uiRadius: 2, frameGap: 0, uiFont: 'geometric', tabStyle: 'outline', urlBarStyle: 'solid', urlAlign: 'left', tabClose: 'always', showTabTitles: true, showFavicons: true, customBgOn: false, customSurfaceOn: false, customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'dashboard', name: 'Command Split', desc: 'Wide cobalt command sidebar & 2-col dashboard',
      prevBg: 'linear-gradient(145deg,#122238,#090d16)', prevFg: '#64d2ff',
      patch: {
        theme: 'dark', accent: '#0a84ff',
        tabLayout: 'vertical', sidebarRight: false, sidebarDensity: 'compact', sidebarWidth: 284,
        sidebarGradient: 'coastal', sidebarGradStrength: 0.95, sidebarGrain: true, compact: false, pageRadius: 12, floatingContent: true,
        home: { layout: 'split', wallpaper: 'slate', bgPattern: 'none', bgHue: 0, bgSat: 100, customTextOn: false, customCardOn: false, cardStyle: 'glass', cardRadius: 16, cardOpacity: 78, font: 'geometric', topBarMode: 'visible', clockStyle: 'stacked', clockScale: 95, clockGradient: true, showGreeting: true, searchStyle: 'glass', searchWidth: 520, shortcutStyle: 'pill', shortcutSize: 'sm', shortcutHover: 'pop', shortcutLabels: true, dim: 0.15, blur: 0, vignette: 0.15, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: true, weather: true, news: true, stats: true, timer: true, todo: true, notes: true, quote: false, world: false, bookmarks: false } },
        studio: { accent2: '#38bdf8', glow: 18, uiRadius: 10, frameGap: 8, uiFont: 'geometric', tabStyle: 'glowbar', urlBarStyle: 'solid', urlAlign: 'left', tabClose: 'hover', showTabTitles: true, showFavicons: true, customBgOn: false, customSurfaceOn: false, customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'dock', name: 'Floating Dock', desc: 'Icon-only vertical tab rail & Swiss analog clock',
      prevBg: 'linear-gradient(155deg,#1c2a44,#0b0f1c)', prevFg: '#e4e4e7',
      patch: {
        theme: 'dark', accent: '#5e5ce6',
        tabLayout: 'vertical', sidebarRight: false, sidebarDensity: 'cozy', sidebarWidth: 212,
        sidebarGradient: 'custom', sidebarGradA: '#312e81', sidebarGradB: '#0c0e1c', sidebarGradAngle: 155, sidebarGradStrength: 0.9, sidebarGrain: true, compact: false, pageRadius: 16, floatingContent: true,
        home: { layout: 'dock', wallpaper: 'waves', bgPattern: 'none', bgHue: 0, bgSat: 100, customTextOn: false, customCardOn: false, cardStyle: 'glass', cardRadius: 24, cardOpacity: 64, font: 'rounded', topBarMode: 'hover', clockStyle: 'analog', clockScale: 120, clockGradient: false, showGreeting: true, searchStyle: 'pill', searchWidth: 540, shortcutStyle: 'squircle', shortcutSize: 'md', shortcutHover: 'pop', shortcutLabels: false, dim: 0.1, blur: 0, vignette: 0.2, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: false, weather: false, news: false, stats: false, timer: false, todo: false, notes: false, quote: true, world: false, bookmarks: false } },
        studio: { accent2: '#818cf8', glow: 25, uiRadius: 16, frameGap: 10, uiFont: 'rounded', tabStyle: 'pill', urlBarStyle: 'glass', urlAlign: 'center', tabClose: 'hover', showTabTitles: true, showFavicons: true, customBgOn: false, customSurfaceOn: false, customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'poster', name: 'Midnight Poster', desc: 'Auto-hide violet rail, glowbar tabs & starfield',
      prevBg: 'linear-gradient(160deg,#301934,#0b0914)', prevFg: '#bf5af2',
      patch: {
        theme: 'dark', accent: '#bf5af2',
        tabLayout: 'vertical', sidebarRight: true, sidebarDensity: 'cozy', sidebarWidth: 248,
        sidebarGradient: 'custom', sidebarGradA: '#581c87', sidebarGradB: '#0b0816', sidebarGradAngle: 160, sidebarGradStrength: 0.95, sidebarGrain: true, compact: false, pageRadius: 16, floatingContent: true,
        home: { layout: 'bottom', wallpaper: 'stars', bgPattern: 'none', bgHue: 0, bgSat: 100, customTextOn: false, customCardOn: false, cardStyle: 'outline', cardRadius: 26, cardOpacity: 50, font: 'geometric', topBarMode: 'hidden', clockStyle: 'stacked', clockScale: 130, clockGradient: true, showGreeting: true, searchStyle: 'pill', searchWidth: 560, shortcutStyle: 'circle', shortcutSize: 'lg', shortcutHover: 'glow', shortcutLabels: false, dim: 0.1, blur: 0, vignette: 0.3, grain: true, widgets: { clock: true, search: true, shortcuts: true, calendar: false, weather: false, news: false, stats: false, timer: false, todo: false, notes: false, quote: false, world: false, bookmarks: false } },
        studio: { accent2: '#e879f9', glow: 52, uiRadius: 14, frameGap: 10, uiFont: 'geometric', tabStyle: 'glowbar', urlBarStyle: 'glass', urlAlign: 'center', tabClose: 'hover', showTabTitles: true, showFavicons: true, customBgOn: true, customBg: '#0c0814', customSurfaceOn: false, customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'blueprint', name: 'Blueprint CAD', desc: 'Cobalt CAD horizontal top bar, mono & wireframe',
      prevBg: 'linear-gradient(155deg,#10316b,#0a1e42)', prevFg: '#7dd3fc',
      patch: {
        theme: 'dark', accent: '#38bdf8',
        tabLayout: 'horizontal', sidebarRight: false, sidebarDensity: 'compact', sidebarWidth: 256,
        sidebarGradient: 'custom', sidebarGradA: '#133a7a', sidebarGradB: '#081a3d', sidebarGradAngle: 150, sidebarGradStrength: 1, sidebarGrain: false, compact: false, pageRadius: 0, floatingContent: false,
        home: { layout: 'left', wallpaper: 'gradient', bgColorA: '#0f2d63', bgColorB: '#081a3d', bgAngle: 150, bgPattern: 'cross', bgHue: 0, bgSat: 100, customTextOn: true, customTextColor: '#e0f2fe', customCardOn: false, cardStyle: 'outline', cardRadius: 2, cardOpacity: 40, font: 'mono', topBarMode: 'visible', clockStyle: 'analog', clockScale: 110, clockGradient: false, showGreeting: true, searchStyle: 'outline', searchWidth: 640, shortcutStyle: 'square', shortcutSize: 'md', shortcutHover: 'glow', shortcutLabels: true, dim: 0.05, blur: 0, vignette: 0.2, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: true, weather: false, news: false, stats: true, timer: true, todo: false, notes: true, quote: false, world: true, bookmarks: false } },
        studio: { accent2: '#7dd3fc', glow: 22, uiRadius: 2, frameGap: 0, uiFont: 'mono', tabStyle: 'outline', urlBarStyle: 'outline', urlAlign: 'left', tabClose: 'always', showTabTitles: true, showFavicons: true, customBgOn: true, customBg: '#081b3e', customSurfaceOn: true, customSurface: '#0d2654', customFgOn: true, customFg: '#e0f2fe', shader: 'none' },
      },
    },
    {
      id: 'sakura', name: 'Sakura Soft', desc: 'Blush pastel top bar, rounded pills & soft glow',
      prevBg: 'linear-gradient(155deg,#fce7f3,#fbcfe8)', prevFg: '#831843',
      patch: {
        theme: 'light', accent: '#ec4899',
        tabLayout: 'horizontal', sidebarRight: false, sidebarDensity: 'cozy', sidebarWidth: 256,
        sidebarGradient: 'custom', sidebarGradA: '#fbcfe8', sidebarGradB: '#fdf2f8', sidebarGradAngle: 140, sidebarGradStrength: 0.9, sidebarGrain: false, compact: false, pageRadius: 16, floatingContent: true,
        home: { layout: 'center', wallpaper: 'gradient', bgColorA: '#fdf2f8', bgColorB: '#f5d0fe', bgAngle: 140, bgPattern: 'dots', bgHue: 0, bgSat: 100, customTextOn: false, customCardOn: false, cardStyle: 'glass', cardRadius: 28, cardOpacity: 82, font: 'rounded', topBarMode: 'visible', clockStyle: 'medium', clockScale: 115, clockGradient: true, showGreeting: true, searchStyle: 'pill', searchWidth: 560, shortcutStyle: 'circle', shortcutSize: 'md', shortcutHover: 'pop', shortcutLabels: true, dim: 0, blur: 0, vignette: 0, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: true, weather: true, news: false, stats: false, timer: false, todo: true, notes: false, quote: true, world: false, bookmarks: false } },
        studio: { accent2: '#f472b6', glow: 18, uiRadius: 18, frameGap: 10, uiFont: 'rounded', tabStyle: 'pill', urlBarStyle: 'glass', urlAlign: 'center', tabClose: 'hover', showTabTitles: true, showFavicons: true, customBgOn: true, customBg: '#fdf2f8', customSurfaceOn: false, customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'eink', name: 'E-Ink Paper', desc: 'Monochrome top bar, 0px ink frames & serif UI',
      prevBg: '#f6f6f4', prevFg: '#111111',
      patch: {
        theme: 'light', accent: '#111111',
        tabLayout: 'horizontal', sidebarRight: false, sidebarDensity: 'compact', sidebarWidth: 244,
        sidebarGradient: 'matte', sidebarGradStrength: 0.3, sidebarGrain: true, compact: false, pageRadius: 0, floatingContent: false,
        home: { layout: 'left', wallpaper: 'ink', bgPattern: 'none', bgHue: 0, bgSat: 0, customTextOn: true, customTextColor: '#111111', customCardOn: true, customCardColor: '#fafaf8', cardStyle: 'outline', cardRadius: 0, cardOpacity: 100, font: 'editorial', topBarMode: 'hover', clockStyle: 'serif', clockScale: 125, clockGradient: false, showGreeting: true, searchStyle: 'minimal', searchWidth: 580, shortcutStyle: 'minimal', shortcutSize: 'sm', shortcutHover: 'none', shortcutLabels: true, dim: 0, blur: 0, vignette: 0, grain: true, widgets: { clock: true, search: true, shortcuts: true, calendar: true, weather: false, news: true, stats: false, timer: false, todo: true, notes: true, quote: true, world: false, bookmarks: true } },
        studio: { accent2: '#52525b', glow: 0, uiRadius: 0, frameGap: 0, uiFont: 'editorial', tabStyle: 'underline', urlBarStyle: 'underline', urlAlign: 'left', tabClose: 'hover', showTabTitles: true, showFavicons: true, customBgOn: false, customSurfaceOn: true, customSurface: '#efefe9', customFgOn: true, customFg: '#111111', shader: 'none' },
      },
    },
    {
      id: 'cyber', name: 'Cyber Arcade', desc: 'Neon purple/cyan glowbar sidebar & scanlines',
      prevBg: 'linear-gradient(155deg,#190a2a,#050814)', prevFg: '#22d3ee',
      patch: {
        theme: 'dark', accent: '#22d3ee',
        tabLayout: 'vertical', sidebarRight: false, sidebarDensity: 'compact', sidebarWidth: 264,
        sidebarGradient: 'custom', sidebarGradA: '#5b1387', sidebarGradB: '#08182e', sidebarGradAngle: 165, sidebarGradStrength: 1, sidebarGrain: false, compact: false, pageRadius: 8, floatingContent: true,
        home: { layout: 'split', wallpaper: 'grid', bgPattern: 'scan', bgHue: 280, bgSat: 145, customTextOn: false, customCardOn: false, cardStyle: 'outline', cardRadius: 10, cardOpacity: 60, font: 'mono', topBarMode: 'visible', clockStyle: 'bold', clockScale: 115, clockGradient: true, showSeconds: true, showGreeting: true, searchStyle: 'terminal', searchWidth: 620, shortcutStyle: 'square', shortcutSize: 'md', shortcutHover: 'glow', shortcutLabels: true, dim: 0.15, blur: 0, vignette: 0.35, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: false, weather: false, news: false, stats: true, timer: true, todo: false, notes: true, quote: false, world: true, bookmarks: true } },
        studio: { accent2: '#f43f5e', glow: 68, uiRadius: 6, frameGap: 6, uiFont: 'mono', tabStyle: 'glowbar', urlBarStyle: 'outline', urlAlign: 'left', tabClose: 'always', showTabTitles: true, showFavicons: true, customBgOn: true, customBg: '#0a0717', customSurfaceOn: true, customSurface: '#130c29', customFgOn: false, shader: 'none' },
      },
    },
    {
      id: 'liquid-glass', isNew: true, name: 'Liquid Glass', desc: 'Iridescent Prism daylight, 32px glass & flip clock',
      prevBg: 'linear-gradient(135deg,#e0f2fe,#e9d5ff,#bae6fd)', prevFg: '#0f172a',
      patch: {
        theme: 'light', accent: '#0284c7',
        tabLayout: 'horizontal', sidebarRight: false, sidebarDensity: 'default', sidebarWidth: 248,
        sidebarGradient: 'coastal', sidebarGradStrength: 0.72, sidebarGrain: false, compact: false, pageRadius: 16, floatingContent: true,
        home: { layout: 'center', wallpaper: 'prism', cursorAura: 'prism', cardStyle: 'glass', cardRadius: 24, cardOpacity: 62, cardBlur: 32, cardBorderGlow: 20, cardHover: 'tilt', font: 'system', heroBadge: 'fray', clockStyle: 'flip', clockScale: 105, clockGradient: false, searchStyle: 'pill', searchWidth: 620, searchHeight: 54, searchGlow: true, shortcutStyle: 'squircle', shortcutSize: 'md', shortcutHover: 'pop', shortcutLabels: true, dim: 0, blur: 0, vignette: 0, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: true, timer: true, year: true, stats: false, weather: false, news: false, countdown: false, habits: false, calc: false, todo: false, notes: false, quote: false, world: false, bookmarks: false } },
        studio: { accent2: '#a78bfa', glow: 14, uiRadius: 14, frameGap: 8, uiFont: 'system', tabStyle: 'pill', urlBarStyle: 'glass', urlAlign: 'center', shader: 'none' },
      },
    },
    {
      id: 'rainy-cafe', isNew: true, name: 'Rainy Café', desc: 'Live Raindrops, warm focus dashboard & habits',
      prevBg: 'linear-gradient(180deg,#1e293b,#0a1019)', prevFg: '#fbbf24',
      patch: {
        theme: 'dark', accent: '#f59e0b',
        tabLayout: 'vertical', sidebarRight: false, sidebarDensity: 'cozy', sidebarWidth: 256,
        sidebarGradient: 'ember', sidebarGradStrength: 0.85, sidebarGrain: true, compact: false, pageRadius: 14, floatingContent: true,
        home: { layout: 'dashboard', wallpaper: 'rain', cursorAura: 'soft', cardStyle: 'glass', cardRadius: 18, cardOpacity: 68, cardBlur: 24, cardBorderGlow: 10, cardHover: 'lift', font: 'editorial', heroBadge: 'none', clockStyle: 'serif', clockScale: 110, searchStyle: 'glass', searchWidth: 540, searchHeight: 48, searchGlow: false, shortcutStyle: 'squircle', shortcutSize: 'sm', shortcutHover: 'lift', shortcutLabels: true, dim: 0.15, blur: 0, vignette: 0.35, grain: true, widgets: { clock: true, search: true, shortcuts: true, calendar: false, timer: true, habits: true, notes: true, quote: true, year: false, stats: false, weather: true, news: false, countdown: false, calc: false, todo: false, world: false, bookmarks: false } },
        studio: { accent2: '#fbbf24', glow: 18, uiRadius: 12, frameGap: 8, uiFont: 'editorial', tabStyle: 'pill', urlBarStyle: 'glass', shader: 'none' },
      },
    },
    {
      id: 'kyoto-sakura', isNew: true, name: 'Kyoto Sakura', desc: 'Falling cherry petals, warm rose & countdown',
      prevBg: 'linear-gradient(145deg,#fff1f2,#fbcfe8)', prevFg: '#9d174d',
      patch: {
        theme: 'light', accent: '#ec4899',
        tabLayout: 'horizontal', sidebarRight: false, sidebarDensity: 'cozy', sidebarWidth: 252,
        sidebarGradient: 'rose', sidebarGradStrength: 0.82, sidebarGrain: false, compact: false, pageRadius: 16, floatingContent: true,
        home: { layout: 'center', wallpaper: 'sakura', cursorAura: 'soft', cardStyle: 'glass', cardRadius: 24, cardOpacity: 74, cardBlur: 24, cardBorderGlow: 15, cardHover: 'scale', font: 'rounded', heroBadge: 'monogram', heroBadgeText: 'KYOTO', clockStyle: 'medium', clockScale: 115, clockGradient: true, searchStyle: 'pill', searchWidth: 560, searchHeight: 50, searchGlow: true, shortcutStyle: 'circle', shortcutSize: 'md', shortcutHover: 'pop', shortcutLabels: true, dim: 0, blur: 0, vignette: 0, grain: false, widgets: { clock: true, search: true, shortcuts: true, calendar: true, countdown: true, year: true, quote: false, stats: false, weather: false, news: false, timer: false, habits: false, calc: false, todo: false, notes: false, world: false, bookmarks: false } },
        studio: { accent2: '#f472b6', glow: 16, uiRadius: 16, frameGap: 8, uiFont: 'rounded', tabStyle: 'pill', urlBarStyle: 'glass', urlAlign: 'center', shader: 'none' },
      },
    },
    {
      id: 'outrun-86', isNew: true, name: "Outrun '86", desc: 'Retro sunset grid, glowing neon clock & spotlight',
      prevBg: 'linear-gradient(180deg,#2e1065,#fb7185,#090516)', prevFg: '#22d3ee',
      patch: {
        theme: 'dark', accent: '#ff2e93',
        tabLayout: 'vertical', sidebarRight: false, sidebarDensity: 'compact', sidebarWidth: 248,
        sidebarGradient: 'custom', sidebarGradA: '#5b1457', sidebarGradB: '#090516', sidebarGradAngle: 160, sidebarGradStrength: 0.95, sidebarGrain: false, compact: false, pageRadius: 10, floatingContent: true,
        home: { layout: 'center', wallpaper: 'synthsun', cursorAura: 'spotlight', bgPattern: 'scan', cardStyle: 'outline', cardRadius: 12, cardOpacity: 58, cardBlur: 18, cardBorderGlow: 65, cardHover: 'glow', font: 'geometric', heroBadge: 'monogram', heroBadgeText: 'FRAY · 86', clockStyle: 'neon', clockScale: 120, clockShadow: 65, clockGradient: false, searchStyle: 'pill', searchWidth: 600, searchHeight: 50, searchGlow: true, shortcutStyle: 'square', shortcutSize: 'md', shortcutHover: 'glow', shortcutLabels: true, dim: 0.1, blur: 0, vignette: 0.3, grain: false, widgets: { clock: true, search: true, shortcuts: true, calc: true, countdown: true, stats: true, calendar: false, weather: false, news: false, timer: false, habits: false, year: false, todo: false, notes: false, quote: false, world: false, bookmarks: false } },
        studio: { accent2: '#00f5d4', glow: 68, uiRadius: 8, frameGap: 6, uiFont: 'geometric', tabStyle: 'glowbar', urlBarStyle: 'outline', shader: 'none' },
      },
    },
  ];

  const QUOTES = [
    ['Simplicity is about subtracting the obvious and adding the meaningful.', 'John Maeda'],
    ['Make it work, make it right, make it fast.', 'Kent Beck'],
    ['Good design is as little design as possible.', 'Dieter Rams'],
    ['Focus is saying no to a hundred good ideas.', 'Steve Jobs'],
    ['The details are not the details. They make the design.', 'Charles Eames'],
    ['Clarity is the ultimate form of sophistication.', 'Fray'],
  ];

  // Build analog clock ticks once
  const ticksG = $('#ca-ticks');
  if (ticksG) {
    for (let i = 0; i < 12; i++) {
      const a = (i * 30) * Math.PI / 180;
      const major = i % 3 === 0;
      const r1 = major ? 42 : 45;
      const r2 = 49;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', (60 + Math.sin(a) * r1).toFixed(1));
      line.setAttribute('y1', (60 - Math.cos(a) * r1).toFixed(1));
      line.setAttribute('x2', (60 + Math.sin(a) * r2).toFixed(1));
      line.setAttribute('y2', (60 - Math.cos(a) * r2).toFixed(1));
      if (major) line.setAttribute('class', 'major');
      ticksG.append(line);
    }
  }

  // Glass modal helper (Electron does not support window.prompt)
  function openModal(build) {
    const wrap = $('#home-modal-wrap');
    const box = $('#home-modal');
    box.innerHTML = '';
    const close = () => { wrap.hidden = true; box.innerHTML = ''; };
    wrap.onclick = (e) => { if (e.target === wrap) close(); };
    build(box, close);
    wrap.hidden = false;
    setTimeout(() => box.querySelector('input')?.focus(), 20);
  }

  // Top bar & Drawer
  const openDrawer = (on) => {
    $('#drawer').hidden = !on;
    $('#drawer-backdrop').hidden = !on;
  };
  $('#btn-shield-pill').onclick = () => api.command('settings', 'privacy');
  $('#btn-ext-open').onclick = () => api.command('panel', 'extensions');
  $('#btn-music-open').onclick = () => api.command('panel', 'music');
  $('#btn-ai-open').onclick = () => api.command('panel', 'ai');
  $('#btn-settings').onclick = () => api.command('settings');
  $('#btn-customize').onclick = () => openDrawer($('#drawer').hidden);
  $('#corner-customize').onclick = () => openDrawer($('#drawer').hidden);
  $('#drawer-close').onclick = () => openDrawer(false);
  $('#drawer-backdrop').onclick = () => openDrawer(false);

  // Studio Drawer Tabs
  let activeDrawerTab = 'presets';
  document.querySelectorAll('#drawer-tabs button').forEach((b) => {
    b.onclick = () => {
      activeDrawerTab = b.dataset.tab;
      document.querySelectorAll('#drawer-tabs button').forEach((x) => x.classList.toggle('on', x === b));
      document.querySelectorAll('#drawer-body .d-pane').forEach((p) => { p.hidden = p.dataset.pane !== activeDrawerTab; });
    };
  });

  // Randomize / Surprise Me button (transforms Homescreen + Tab Bar + Sidebar + Shell Style)
  $('#btn-randomize').onclick = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const layouts = ['center', 'left', 'split', 'bottom', 'compact', 'dock', 'dashboard', 'focus'];
    const cards = ['glass', 'solid', 'outline', 'brutal', 'neumorph', 'ghost'];
    const clocks = ['thin', 'medium', 'bold', 'serif', 'mono', 'stacked', 'analog', 'flip', 'neon', 'minimal-bar'];
    const searches = ['glass', 'pill', 'minimal', 'outline', 'brutal', 'terminal'];
    const scStyles = ['squircle', 'circle', 'square', 'pill', 'minimal', 'brutal'];
    const fonts = ['system', 'editorial', 'mono', 'rounded', 'geometric', 'condensed'];
    const patterns = ['none', 'none', 'none', 'dots', 'grid', 'diag', 'scan', 'cross'];
    const wps = [...ALL_WPS.map((w) => w.id), 'gradient'];
    const sbGrads = ['ocean', 'workspace', 'titanium', 'ember', 'forest', 'rose', 'coastal', 'matte', 'custom'];
    const tabStyles = ['pill', 'underline', 'glowbar', 'minimal', 'outline'];
    const urlStyles = ['glass', 'solid', 'underline', 'outline'];
    const isLight = Math.random() > 0.68;
    const randHslHex = (sMin, sMax, lMin, lMax) => {
      const h = Math.floor(Math.random() * 360);
      const s = sMin + Math.random() * (sMax - sMin);
      const l = lMin + Math.random() * (lMax - lMin);
      const k = (n) => (n + h / 30) % 12;
      const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
      const f = (n) => Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
      return '#' + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('');
    };
    const chosenFont = pick(fonts);
    const uiFont = chosenFont === 'condensed' ? 'geometric' : chosenFont;
    const tabLayout = Math.random() > 0.52 ? 'horizontal' : 'vertical';
    const sbGradA = isLight ? randHslHex(35, 70, 72, 86) : randHslHex(35, 75, 18, 34);
    const sbGradB = isLight ? randHslHex(30, 65, 82, 93) : randHslHex(30, 65, 8, 16);
    const bgColorA = isLight ? randHslHex(25, 65, 86, 95) : randHslHex(30, 70, 12, 24);
    const bgColorB = isLight ? randHslHex(25, 65, 78, 90) : randHslHex(25, 60, 5, 11);
    const bgColorC = isLight ? randHslHex(30, 70, 80, 92) : randHslHex(35, 75, 10, 22);
    const accent = pick(ACCENTS);
    const accent2 = pick(ACCENTS);
    const sharp = Math.random() > 0.78;
    api.patchSettings({
      theme: isLight ? 'light' : 'dark',
      accent,
      tabLayout,
      sidebarRight: tabLayout === 'vertical' ? Math.random() > 0.72 : false,
      sidebarDensity: pick(['compact', 'default', 'cozy']),
      sidebarWidth: pick([216, 236, 256, 280, 304]),
      sidebarGradient: pick(sbGrads),
      sidebarGradA: sbGradA,
      sidebarGradB: sbGradB,
      sidebarGradAngle: Math.floor(Math.random() * 360),
      sidebarGradStrength: pick([0.65, 0.8, 0.9, 1]),
      sidebarGrain: Math.random() > 0.3,
      pageRadius: sharp ? 0 : pick([8, 12, 16]),
      floatingContent: Math.random() > 0.18,
      home: {
        layout: pick(layouts),
        cardStyle: pick(cards),
        cardRadius: sharp ? pick([0, 4]) : pick([10, 16, 22, 28]),
        cardBlur: pick([12, 18, 24, 32]),
        cardBorderGlow: pick([0, 0, 15, 35, 55]),
        cardHover: pick(['lift', 'tilt', 'glow', 'scale', 'none']),
        font: chosenFont,
        wallpaper: pick(wps),
        wallpaperUrl: '',
        bgColorA,
        bgColorB,
        bgColorC,
        bgGradType: pick(['linear', 'radial', 'mesh']),
        bgAngle: Math.floor(Math.random() * 360),
        bgSpeed: pick([80, 100, 120]),
        bgBright: 100,
        bgContrast: 100,
        cursorAura: pick(['none', 'none', 'soft', 'spotlight', 'prism']),
        bgPattern: pick(patterns),
        clockStyle: pick(clocks),
        clockScale: pick([85, 100, 115, 130]),
        clockGradient: Math.random() > 0.6,
        searchStyle: pick(searches),
        searchGlow: Math.random() > 0.5,
        shortcutStyle: pick(scStyles),
        shortcutHover: pick(['lift', 'pop', 'tilt', 'glow']),
        grain: Math.random() > 0.55,
        vignette: pick([0, 0.15, 0.3]),
        customCss: '',
      },
      studio: {
        videoWallpaperUrl: '',
        accent2,
        uiFont,
        tabStyle: pick(tabStyles),
        urlBarStyle: pick(urlStyles),
        urlAlign: pick(['left', 'center']),
        uiRadius: sharp ? pick([2, 4]) : pick([8, 10, 14, 18]),
        frameGap: pick([0, 4, 8, 12]),
        glow: isLight ? pick([0, 0, 15]) : pick([0, 15, 35, 55]),
        tabClose: pick(['hover', 'hover', 'always']),
        showTabTitles: true,
        showFavicons: true,
        customBgOn: false,
        customSurfaceOn: false,
        customFgOn: false,
        customShellCss: '',
      },
    });
  };

  function renderExtBadge() {
    const badge = $('#ext-badge');
    if (!badge) return;
    badge.hidden = !exts.length;
    badge.textContent = String(exts.length);
  }
  api.onExtensions?.((list) => { exts = list || []; renderExtBadge(); });
  renderExtBadge();

  function renderShieldPill() {
    const pill = $('#btn-shield-pill');
    const txt = $('#shield-pill-text');
    const on = S.privacy?.adblock !== false;
    pill.classList.toggle('on', on);
    const n = stats.blocked || 0;
    txt.textContent = on ? (n > 0 ? `Shield · ${n.toLocaleString()}` : 'Shield Active') : 'Shield Off';
  }

  // Engine selector inside drawer & quick switcher menu in search bar
  const engSel = $('#engine-sel');
  ENGINES.forEach(([id, name]) => {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = name;
    engSel.append(o);
  });
  engSel.onchange = () => api.patchSettings({ searchEngine: engSel.value });

  const engPill = $('#engine-pill');
  const engMenu = $('#engine-menu');
  function buildEngineMenu() {
    engMenu.innerHTML = '';
    const cur = S.searchEngine || 'google';
    ENGINES.forEach(([id, name]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'eng-opt' + (cur === id ? ' sel' : '');
      b.innerHTML = `<span>${name}</span>${cur === id ? '<svg viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-6.5"/></svg>' : ''}`;
      b.onclick = () => {
        engMenu.hidden = true;
        api.patchSettings({ searchEngine: id });
        $('#search-in').focus();
      };
      engMenu.append(b);
    });
  }
  engPill.onclick = (e) => {
    e.stopPropagation();
    $('#suggest-list').hidden = true;
    buildEngineMenu();
    engMenu.hidden = !engMenu.hidden;
  };
  document.addEventListener('click', (e) => {
    if (!engMenu.hidden && !engMenu.contains(e.target) && e.target !== engPill) engMenu.hidden = true;
  });

  // Search bar & live autocomplete
  const searchIn = $('#search-in');
  const clearBtn = $('#search-clear');
  const sugEl = $('#suggest-list');
  let sugItems = [];
  let sugIdx = -1;

  const go = (val) => {
    const t = val.trim();
    if (!t) return;
    api.command('navigate', t);
  };

  clearBtn.onclick = () => {
    searchIn.value = '';
    clearBtn.hidden = true;
    sugEl.hidden = true;
    searchIn.focus();
  };

  let sugTimer;
  searchIn.addEventListener('input', () => {
    clearBtn.hidden = !searchIn.value;
    engMenu.hidden = true;
    clearTimeout(sugTimer);
    const q = searchIn.value.trim();
    if (!q || q.length < 2) { sugEl.hidden = true; return; }
    sugTimer = setTimeout(async () => {
      sugItems = (await api.suggest(q)) || [];
      sugIdx = -1;
      if (!sugItems.length) { sugEl.hidden = true; return; }
      sugEl.innerHTML = '';
      sugItems.forEach((s) => {
        const d = document.createElement('div');
        d.className = 'sug-item';
        d.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span></span>';
        d.querySelector('span').textContent = s;
        d.onmousedown = () => go(s);
        sugEl.append(d);
      });
      sugEl.hidden = false;
    }, 130);
  });

  searchIn.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      sugEl.hidden = true;
      engMenu.hidden = true;
      openDrawer(false);
      return;
    }
    if (e.key === 'ArrowDown' && !sugEl.hidden) {
      e.preventDefault();
      sugIdx = (sugIdx + 1) % sugItems.length;
      markSug();
      return;
    }
    if (e.key === 'ArrowUp' && !sugEl.hidden) {
      e.preventDefault();
      sugIdx = (sugIdx - 1 + sugItems.length) % sugItems.length;
      markSug();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      go(sugIdx >= 0 && !sugEl.hidden ? sugItems[sugIdx] : searchIn.value);
    }
  });
  searchIn.addEventListener('blur', () => setTimeout(() => { sugEl.hidden = true; }, 130));
  const markSug = () => [...sugEl.children].forEach((el, i) => el.classList.toggle('sel', i === sugIdx));

  // Global '/' shortcut to focus search bar
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
      e.preventDefault();
      searchIn.focus();
      searchIn.select();
    } else if (e.key === 'Escape') {
      engMenu.hidden = true;
      openDrawer(false);
      if (!$('#home-modal-wrap').hidden) {
        $('#home-modal-wrap').hidden = true;
        $('#home-modal').innerHTML = '';
      }
    }
  });

  // Clock (click to toggle 12h / 24h) + Stacked & Live Analog Swiss Faces
  $('#clock').onclick = () => api.patchSettings({ home: { clock24: !S.home.clock24 } });
  $('#clock-analog').onclick = () => api.patchSettings({ home: { clockStyle: 'thin' } });
  function updateClock() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const sec = now.getSeconds();
    const cStyle = S.home.clockStyle || 'thin';
    const clkEl = $('#clock');
    const anaEl = $('#clock-analog');

    if (cStyle === 'analog') {
      clkEl.hidden = true;
      anaEl.hidden = false;
      const hDeg = ((h % 12) + m / 60) * 30;
      const mDeg = (m + sec / 60) * 6;
      const sDeg = sec * 6;
      $('#ca-hr').setAttribute('transform', `rotate(${hDeg.toFixed(1)} 60 60)`);
      $('#ca-min').setAttribute('transform', `rotate(${mDeg.toFixed(1)} 60 60)`);
      $('#ca-sec').setAttribute('transform', `rotate(${sDeg.toFixed(1)} 60 60)`);
      $('#ca-sec').style.display = S.home.showSeconds === false ? '' : '';
    } else {
      clkEl.hidden = false;
      anaEl.hidden = true;
      const hhRaw = S.home.clock24 ? h : (h % 12 || 12);
      const hh = String(hhRaw).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      const ss = String(sec).padStart(2, '0');
      const ampm = h >= 12 ? 'PM' : 'AM';
      if (cStyle === 'stacked') {
        clkEl.innerHTML = `<span class="clk-hr">${hh}</span><span class="clk-min">${mm}</span>`;
      } else if (cStyle === 'flip') {
        clkEl.innerHTML = `<span class="flip-tile">${hh}</span><span class="flip-sep">:</span><span class="flip-tile">${mm}</span>${S.home.showSeconds ? `<span class="flip-sep">:</span><span class="flip-tile">${ss}</span>` : ''}${!S.home.clock24 ? `<span class="flip-ampm">${ampm}</span>` : ''}`;
      } else if (cStyle === 'minimal-bar') {
        const opts = { hour: '2-digit', minute: '2-digit', hour12: !S.home.clock24 };
        if (S.home.showSeconds) opts.second = '2-digit';
        const dShort = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
        clkEl.textContent = `${now.toLocaleTimeString([], opts)}  ·  ${dShort}`;
      } else {
        const opts = { hour: '2-digit', minute: '2-digit', hour12: !S.home.clock24 };
        if (S.home.showSeconds) opts.second = '2-digit';
        clkEl.textContent = now.toLocaleTimeString([], opts);
      }
    }
    const part = h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const dfmt = S.home.dateFormat || 'full';
    const dayStr = dfmt === 'hidden' ? ''
      : dfmt === 'short' ? now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
      : dfmt === 'iso' ? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      : dfmt === 'minimal' ? now.toLocaleDateString([], { month: 'short', day: 'numeric' })
      : now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
    const customG = (S.home.customGreeting || '').trim();
    const greetEl = $('#greeting');
    greetEl.hidden = S.home.showGreeting === false;
    const baseGreet = S.home.name ? `${part}, ${S.home.name}` : part;
    greetEl.textContent = customG || (dayStr ? `${baseGreet} · ${dayStr}` : baseGreet);
  }
  setInterval(updateClock, 1000);

  // Shortcuts Dock (⌘-click / middle-click background tab, drag-to-reorder, right-click edit)
  let dragScIdx = null;
  function editShortcutModal(list, editIdx = -1) {
    const existing = editIdx >= 0 ? list[editIdx] : null;
    openModal((box, close) => {
      box.innerHTML = `<h3>${existing ? 'Edit Shortcut' : 'Add Shortcut'}</h3><p>${existing ? 'Update shortcut name or address.' : 'Pin a favorite site to your homescreen.'}</p>`;
      const nameIn = document.createElement('input');
      nameIn.className = 'field';
      nameIn.placeholder = 'Name (e.g. GitHub)';
      nameIn.value = existing?.title || '';
      const urlIn = document.createElement('input');
      urlIn.className = 'field';
      urlIn.placeholder = 'Address (e.g. github.com)';
      urlIn.value = existing?.url || '';
      const save = () => {
        const title = nameIn.value.trim();
        const url = urlIn.value.trim();
        if (!title || !url) return;
        const full = /^https?:\/\//i.test(url) ? url : `https://${url}`;
        const next = [...list];
        if (editIdx >= 0) next[editIdx] = { title, url: full };
        else next.push({ title, url: full });
        api.patchSettings({ home: { shortcuts: next } });
        close();
      };
      urlIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
      nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') urlIn.focus(); });
      const acts = document.createElement('div');
      acts.className = 'm-actions';
      const cBtn = document.createElement('button');
      cBtn.className = 'm-btn';
      cBtn.textContent = 'Cancel';
      cBtn.onclick = close;
      const sBtn = document.createElement('button');
      sBtn.className = 'm-btn primary';
      sBtn.textContent = existing ? 'Save' : 'Add';
      sBtn.onclick = save;
      acts.append(cBtn, sBtn);
      box.append(nameIn, urlIn, acts);
    });
  }

  function renderShortcuts() {
    const box = $('#sec-shortcuts');
    box.hidden = !S.home.widgets.shortcuts;
    box.innerHTML = '';
    const list = S.home.shortcuts || [];
    list.forEach((sc, idx) => {
      const host = (() => { try { return new URL(sc.url).hostname.replace(/^www\./, ''); } catch { return ''; } })();
      const a = document.createElement('a');
      a.className = 'sc';
      a.href = sc.url;
      a.draggable = true;
      a.title = `${sc.title} · Right-click to edit, drag to reorder`;
      a.onclick = (e) => {
        e.preventDefault();
        api.command(e.metaKey || e.ctrlKey ? 'open-bg' : 'navigate', sc.url);
      };
      a.onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); api.command('open-bg', sc.url); } };
      a.oncontextmenu = (e) => { e.preventDefault(); editShortcutModal(list, idx); };
      a.ondragstart = () => { dragScIdx = idx; };
      a.ondragover = (e) => { if (dragScIdx !== null && dragScIdx !== idx) e.preventDefault(); };
      a.ondrop = (e) => {
        e.preventDefault();
        if (dragScIdx === null || dragScIdx === idx) return;
        const next = [...list];
        const [moved] = next.splice(dragScIdx, 1);
        next.splice(idx, 0, moved);
        dragScIdx = null;
        api.patchSettings({ home: { shortcuts: next } });
      };
      const icon = document.createElement('div');
      icon.className = 'sc-icon';
      const img = document.createElement('img');
      img.src = `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(host)}`;
      img.draggable = false;
      img.onerror = () => { icon.textContent = (sc.title[0] || '•').toUpperCase(); };
      icon.append(img);
      const title = document.createElement('span');
      title.className = 'sc-title';
      title.textContent = sc.title;
      const del = document.createElement('button');
      del.className = 'sc-del';
      del.setAttribute('aria-label', `Remove ${sc.title}`);
      del.innerHTML = '<svg viewBox="0 0 12 12"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7"/></svg>';
      del.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        api.patchSettings({ home: { shortcuts: list.filter((_, i) => i !== idx) } });
      };
      a.append(icon, title, del);
      box.append(a);
    });
    const add = document.createElement('button');
    add.className = 'sc sc-add';
    add.innerHTML = '<div class="sc-icon"><svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg></div><span class="sc-title">Add</span>';
    add.onclick = () => editShortcutModal(list, -1);
    box.append(add);
  }

  // ═════════════ Bottom Bento Row (Calendar + Weather + Live News) ═════════════
  let weatherCache = null;

  function weatherSvg(kind) {
    switch (kind) {
      case 'clear':
        return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>';
      case 'cloud':
        return '<svg viewBox="0 0 24 24"><path d="M17.5 19H7a4.5 4.5 0 0 1-.5-8.97A6 6 0 0 1 18.3 11.5a3.8 3.8 0 0 1-.8 7.5Z"/></svg>';
      case 'fog':
        return '<svg viewBox="0 0 24 24"><path d="M5 9h14M3 13h16M6 17h12"/></svg>';
      case 'rain':
        return '<svg viewBox="0 0 24 24"><path d="M17.2 15.5H7.2a4 4 0 0 1-.4-7.98 5.3 5.3 0 0 1 10.4 1.3 3.4 3.4 0 0 1 0 6.68Z"/><path d="m8.5 18.5-1 2.2M12.5 18.5l-1 2.2M16.5 18.5l-1 2.2"/></svg>';
      case 'snow':
        return '<svg viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></svg>';
      case 'storm':
        return '<svg viewBox="0 0 24 24"><path d="M17.5 15H7a4 4 0 0 1-.4-7.98 5.3 5.3 0 0 1 10.4 1.3A3.4 3.4 0 0 1 17.5 15Z"/><path d="m13 13-2.5 4.5h3L11.5 22"/></svg>';
      default:
        return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/></svg>';
    }
  }

  function buildCalendarTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const draw = () => {
      tile.innerHTML = '';
      const today = new Date();
      const view = new Date(today.getFullYear(), today.getMonth() + calOffset, 1);
      const y = view.getFullYear();
      const m = view.getMonth();
      const label = view.toLocaleDateString([], { month: 'long', year: 'numeric' });

      const head = document.createElement('div');
      head.className = 'tile-head';
      const title = document.createElement('span');
      title.textContent = label;
      const nav = document.createElement('div');
      nav.className = 'cal-nav';
      if (calOffset !== 0) {
        const todayBtn = document.createElement('button');
        todayBtn.className = 'tile-act';
        todayBtn.textContent = 'Today';
        todayBtn.onclick = () => { calOffset = 0; draw(); };
        nav.append(todayBtn);
      }
      const prev = document.createElement('button');
      prev.className = 'tile-icon-btn';
      prev.setAttribute('aria-label', 'Previous month');
      prev.innerHTML = '<svg viewBox="0 0 16 16"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>';
      prev.onclick = () => { calOffset--; draw(); };
      const next = document.createElement('button');
      next.className = 'tile-icon-btn';
      next.setAttribute('aria-label', 'Next month');
      next.innerHTML = '<svg viewBox="0 0 16 16"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
      next.onclick = () => { calOffset++; draw(); };
      nav.append(prev, next);
      head.append(title, nav);

      const grid = document.createElement('div');
      grid.className = 'cal-grid';
      ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d) => {
        const w = document.createElement('div');
        w.className = 'cal-wd';
        w.textContent = d;
        grid.append(w);
      });
      const firstDow = new Date(y, m, 1).getDay();
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      for (let i = 0; i < firstDow; i++) {
        const blank = document.createElement('div');
        blank.className = 'cal-day dim';
        grid.append(blank);
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const cell = document.createElement('div');
        const dow = (firstDow + d - 1) % 7;
        const isToday = d === today.getDate() && m === today.getMonth() && y === today.getFullYear();
        cell.className = 'cal-day' + ((dow === 0 || dow === 6) ? ' wknd' : '') + (isToday ? ' today' : '');
        cell.textContent = String(d);
        grid.append(cell);
      }
      tile.append(head, grid);
    };
    draw();
    return tile;
  }

  function buildWeatherTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const head = document.createElement('div');
    head.className = 'tile-head';
    head.innerHTML = '<span>Weather</span>';
    const editBtn = document.createElement('button');
    editBtn.className = 'tile-act';
    editBtn.textContent = S.home.city ? 'Change' : 'Set city';
    editBtn.onclick = () => openModal((box, close) => {
      box.innerHTML = '<h3>Weather Location</h3><p>Enter a city name to display live local conditions.</p>';
      const cityInput = document.createElement('input');
      cityInput.className = 'field';
      cityInput.value = S.home.city || '';
      cityInput.placeholder = 'e.g. San Francisco, Tokyo, London';
      const unitSel = document.createElement('select');
      unitSel.className = 'field';
      unitSel.innerHTML = '<option value="celsius">Celsius (°C)</option><option value="fahrenheit">Fahrenheit (°F)</option>';
      unitSel.value = S.home.units || 'celsius';
      const save = () => {
        weatherCache = null;
        api.patchSettings({ home: { city: cityInput.value.trim(), units: unitSel.value } });
        close();
      };
      cityInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
      const acts = document.createElement('div');
      acts.className = 'm-actions';
      const cBtn = document.createElement('button');
      cBtn.className = 'm-btn';
      cBtn.textContent = 'Cancel';
      cBtn.onclick = close;
      const sBtn = document.createElement('button');
      sBtn.className = 'm-btn primary';
      sBtn.textContent = 'Save';
      sBtn.onclick = save;
      acts.append(cBtn, sBtn);
      box.append(cityInput, unitSel, acts);
    });
    head.append(editBtn);

    const body = document.createElement('div');
    body.className = 'weather-body';
    tile.append(head, body);

    const city = (S.home.city || '').trim();
    if (!city) {
      body.innerHTML = `<div class="weather-top"><div class="weather-temp">--°</div><div class="weather-glyph">${weatherSvg('cloud')}</div></div>
        <div class="weather-foot"><div class="weather-desc">No city configured</div><div class="weather-subrow"><span>Click Set city above</span></div></div>`;
      return tile;
    }
    const draw = (w) => {
      body.innerHTML = `<div class="weather-top"><div class="weather-temp">${w.temp}${w.unit}</div><div class="weather-glyph">${weatherSvg(w.kind)}</div></div>
        <div class="weather-foot"><div class="weather-desc">${w.desc}</div>
        <div class="weather-subrow"><span>${w.name}</span>${w.hi !== undefined ? `<span>H ${w.hi}° · L ${w.lo}°</span>` : ''}</div></div>`;
    };
    if (weatherCache && weatherCache.city === city && weatherCache.units === (S.home.units || 'celsius')) {
      draw(weatherCache);
      return tile;
    }
    body.innerHTML = `<div class="weather-top"><div class="weather-temp">…</div><div class="weather-glyph">${weatherSvg('clear')}</div></div>
      <div class="weather-foot"><div class="weather-desc">Updating forecast</div><div class="weather-subrow"><span>${city}</span></div></div>`;
    (async () => {
      try {
        const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`).then((r) => r.json());
        const loc = geo.results?.[0];
        if (!loc) throw new Error('not found');
        const unit = S.home.units === 'fahrenheit' ? 'fahrenheit' : 'celsius';
        const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&temperature_unit=${unit}`).then((r) => r.json());
        const code = w.current.weather_code;
        const [desc, kind] = code === 0 ? ['Clear sky', 'clear']
          : code <= 3 ? ['Partly cloudy', 'cloud']
          : code <= 48 ? ['Foggy', 'fog']
          : code <= 67 ? ['Rain', 'rain']
          : code <= 77 ? ['Snow', 'snow']
          : ['Thunderstorm', 'storm'];
        const hi = w.daily?.temperature_2m_max?.[0] !== undefined ? Math.round(w.daily.temperature_2m_max[0]) : undefined;
        const lo = w.daily?.temperature_2m_min?.[0] !== undefined ? Math.round(w.daily.temperature_2m_min[0]) : undefined;
        weatherCache = { city, units: unit, name: loc.name, temp: Math.round(w.current.temperature_2m), unit: unit === 'fahrenheit' ? '°F' : '°C', desc, kind, hi, lo };
        draw(weatherCache);
      } catch {
        body.innerHTML = `<div class="weather-top"><div class="weather-temp">--°</div><div class="weather-glyph">${weatherSvg('cloud')}</div></div>
          <div class="weather-foot"><div class="weather-desc">Forecast unavailable</div><div class="weather-subrow"><span>${city}</span></div></div>`;
      }
    })();
    return tile;
  }

  function timeAgo(ts) {
    if (!ts) return '';
    const m = Math.max(1, Math.floor((Date.now() - ts) / 60000));
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }

  function buildNewsTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const head = document.createElement('div');
    head.className = 'tile-head';
    head.append(Object.assign(document.createElement('span'), { textContent: 'News' }));
    const controls = document.createElement('div');
    controls.className = 'news-controls';
    const tabs = document.createElement('div');
    tabs.className = 'news-tabs';
    const listEl = document.createElement('div');
    listEl.className = 'news-list';

    const load = async (topic, force = false) => {
      newsTopic = topic;
      tabs.querySelectorAll('.news-tab').forEach((b) => b.classList.toggle('on', b.dataset.t === topic));
      if (force) delete newsCache[topic];
      const renderItems = (items) => {
        listEl.innerHTML = '';
        if (!items || !items.length) {
          listEl.innerHTML = '<div class="news-empty">Unable to load headlines right now.</div>';
          return;
        }
        items.forEach((it) => {
          const a = document.createElement('a');
          a.className = 'news-item';
          a.href = it.url;
          a.onclick = (e) => { e.preventDefault(); api.command(e.metaKey || e.ctrlKey ? 'open-bg' : 'navigate', it.url); };
          a.onauxclick = (e) => { if (e.button === 1) { e.preventDefault(); api.command('open-bg', it.url); } };
          const t = document.createElement('div');
          t.className = 'news-title';
          t.textContent = it.title;
          const meta = document.createElement('div');
          meta.className = 'news-meta';
          const ago = timeAgo(it.time);
          meta.textContent = ago ? `${it.source} · ${ago}` : it.source;
          a.append(t, meta);
          listEl.append(a);
        });
      };
      if (newsCache[topic]) return renderItems(newsCache[topic]);
      listEl.innerHTML = '<div class="news-empty">Loading headlines…</div>';
      try {
        const items = await api.news(topic);
        if (items && items.length) newsCache[topic] = items;
        if (newsTopic === topic) renderItems(items);
      } catch {
        if (newsTopic === topic) renderItems([]);
      }
    };

    [['top', 'Top'], ['tech', 'Tech'], ['world', 'World'], ['sports', 'Sports']].forEach(([id, label]) => {
      const b = document.createElement('button');
      b.className = 'news-tab' + (newsTopic === id ? ' on' : '');
      b.dataset.t = id;
      b.textContent = label;
      b.onclick = () => load(id);
      tabs.append(b);
    });

    const refreshBtn = document.createElement('button');
    refreshBtn.className = 'tile-icon-btn';
    refreshBtn.title = 'Refresh headlines';
    refreshBtn.innerHTML = '<svg viewBox="0 0 16 16"><path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.7M13.5 2.5v2.8h-2.8"/></svg>';
    refreshBtn.onclick = () => load(newsTopic, true);

    controls.append(tabs, refreshBtn);
    head.append(controls);
    tile.append(head, listEl);
    load(newsTopic);
    return tile;
  }

  // ── 4 New Interactive Widgets: Focus Timer, Quick Tasks, Scratchpad Notes, Daily Quote ──
  const POMO_KEY = 'fray_focus_timer_v1';
  let pomoIv = 0;
  let pomoRenderFn = null;

  function loadPomo() {
    try {
      const raw = JSON.parse(localStorage.getItem(POMO_KEY) || 'null');
      if (raw && typeof raw.total === 'number') return raw;
    } catch { /* ignore */ }
    return { total: 25 * 60, remaining: 25 * 60, running: false, endAt: 0 };
  }
  function savePomo(st) {
    try { localStorage.setItem(POMO_KEY, JSON.stringify(st)); } catch { /* ignore */ }
  }
  function currentPomoSec(st) {
    if (!st.running) return Math.max(0, Math.round(st.remaining));
    return Math.max(0, Math.ceil((st.endAt - Date.now()) / 1000));
  }
  function playPomoChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + idx * 0.14;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    } catch { /* ignore */ }
  }

  window.addEventListener('storage', (e) => {
    if (e.key === POMO_KEY && pomoRenderFn) pomoRenderFn();
  });

  function buildTimerTile() {
    const tile = document.createElement('div');
    tile.className = 'tile w-timer-tile';
    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

    const head = document.createElement('div');
    head.className = 'tile-head';
    const headTitle = document.createElement('span');
    headTitle.textContent = 'Focus Timer';
    const headDur = document.createElement('span');
    head.append(headTitle, headDur);

    const num = document.createElement('div');
    num.className = 'w-timer-num';

    const bar = document.createElement('div');
    bar.className = 'w-timer-bar';
    const fill = document.createElement('div');
    fill.className = 'w-timer-fill';
    bar.append(fill);

    const presets = document.createElement('div');
    presets.className = 'w-timer-presets';
    const presetBtns = [5, 15, 25, 45].map((mins) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w-timer-pill';
      b.textContent = `${mins}m`;
      b.onclick = () => {
        const next = { total: mins * 60, remaining: mins * 60, running: false, endAt: 0 };
        savePomo(next);
        syncUi();
      };
      presets.append(b);
      return { mins, el: b };
    });

    const tog = document.createElement('button');
    tog.type = 'button';
    tog.className = 'd-btn sm primary';
    const rst = document.createElement('button');
    rst.type = 'button';
    rst.className = 'd-btn sm';
    rst.textContent = 'Reset';

    const syncUi = () => {
      const st = loadPomo();
      const sec = currentPomoSec(st);
      if (st.running && sec <= 0) {
        const done = { total: st.total, remaining: 0, running: false, endAt: 0 };
        savePomo(done);
        playPomoChime();
        num.textContent = '00:00';
        headDur.textContent = 'Done';
        tog.textContent = 'Start';
        tog.classList.add('primary');
        fill.style.width = '100%';
        clearInterval(pomoIv);
        pomoIv = 0;
        return;
      }
      num.textContent = fmt(sec);
      headDur.textContent = st.running ? 'Focusing' : `${Math.round(st.total / 60)}m`;
      tog.textContent = st.running ? 'Pause' : (sec < st.total && sec > 0 ? 'Resume' : 'Start');
      tog.classList.toggle('primary', !st.running);
      const pct = st.total > 0 ? Math.min(100, Math.max(0, ((st.total - sec) / st.total) * 100)) : 0;
      fill.style.width = `${pct}%`;
      presetBtns.forEach(({ mins, el }) => el.classList.toggle('on', st.total === mins * 60));
      clearInterval(pomoIv);
      pomoIv = 0;
      if (st.running) {
        pomoIv = setInterval(() => {
          if (!tile.isConnected) { clearInterval(pomoIv); pomoIv = 0; return; }
          syncUi();
        }, 250);
      }
    };

    tog.onclick = () => {
      const st = loadPomo();
      if (st.running) {
        const rem = currentPomoSec(st);
        savePomo({ total: st.total, remaining: rem, running: false, endAt: 0 });
      } else {
        const startFrom = st.remaining > 0 ? st.remaining : st.total;
        savePomo({ total: st.total, remaining: startFrom, running: true, endAt: Date.now() + startFrom * 1000 });
      }
      syncUi();
    };

    rst.onclick = () => {
      const st = loadPomo();
      savePomo({ total: st.total, remaining: st.total, running: false, endAt: 0 });
      syncUi();
    };

    const btns = document.createElement('div');
    btns.className = 'w-timer-btns';
    btns.append(tog, rst);

    tile.append(head, num, bar, presets, btns);
    pomoRenderFn = syncUi;
    syncUi();
    return tile;
  }

  function buildTodoTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    let items = [];
    try { items = JSON.parse(localStorage.getItem('flux_home_todos') || '[]'); } catch { items = []; }
    const save = () => { try { localStorage.setItem('flux_home_todos', JSON.stringify(items)); } catch { /* */ } };
    const head = document.createElement('div');
    head.className = 'tile-head';
    head.innerHTML = `<span>Tasks</span><span>${items.filter((x) => !x.done).length} left</span>`;
    const inp = document.createElement('input');
    inp.className = 'w-todo-in';
    inp.placeholder = 'Add task & press Enter…';
    const list = document.createElement('div');
    list.className = 'w-todo-list';
    const draw = () => {
      list.innerHTML = '';
      head.lastChild.textContent = `${items.filter((x) => !x.done).length} left`;
      items.forEach((it, idx) => {
        const r = document.createElement('div');
        r.className = 'w-todo-row' + (it.done ? ' done' : '');
        const cb = document.createElement('input');
        cb.type = 'checkbox'; cb.checked = !!it.done;
        cb.onchange = () => { it.done = cb.checked; save(); draw(); };
        const sp = document.createElement('span');
        sp.textContent = it.text;
        sp.onclick = () => { it.done = !it.done; save(); draw(); };
        const del = document.createElement('button');
        del.className = 'w-todo-del'; del.textContent = '×';
        del.onclick = () => { items.splice(idx, 1); save(); draw(); };
        r.append(cb, sp, del);
        list.append(r);
      });
    };
    inp.onkeydown = (e) => {
      if (e.key === 'Enter' && inp.value.trim()) {
        items.unshift({ text: inp.value.trim(), done: false });
        inp.value = '';
        save(); draw();
      }
    };
    draw();
    tile.append(head, inp, list);
    return tile;
  }

  function buildNotesTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const head = document.createElement('div');
    head.className = 'tile-head';
    head.innerHTML = '<span>Scratchpad</span><span>Auto-saved</span>';
    const ta = document.createElement('textarea');
    ta.className = 'w-note-ta';
    ta.placeholder = 'Jot down quick notes, links, or ideas…';
    try { ta.value = localStorage.getItem('flux_home_note') || ''; } catch { /* */ }
    ta.oninput = () => { try { localStorage.setItem('flux_home_note', ta.value); } catch { /* */ } };
    tile.append(head, ta);
    return tile;
  }

  let quoteIdx = Math.floor(Date.now() / 86400000) % QUOTES.length;
  function buildQuoteTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const head = document.createElement('div');
    head.className = 'tile-head';
    head.innerHTML = '<span>Daily Focus</span><button class="tile-act">Next</button>';
    const txt = document.createElement('div');
    txt.className = 'w-quote-txt';
    const by = document.createElement('div');
    by.className = 'w-quote-by';
    const draw = () => {
      const [q, a] = QUOTES[quoteIdx % QUOTES.length];
      txt.textContent = `“${q}”`;
      by.textContent = `— ${a}`;
    };
    head.querySelector('button').onclick = () => { quoteIdx = (quoteIdx + 1) % QUOTES.length; draw(); };
    txt.onclick = () => { quoteIdx = (quoteIdx + 1) % QUOTES.length; draw(); };
    draw();
    tile.append(head, txt, by);
    return tile;
  }

  function buildWorldClocksTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const head = document.createElement('div');
    head.className = 'tile-head';
    head.innerHTML = '<span>World Clocks</span><span>Live</span>';
    const list = document.createElement('div');
    list.className = 'w-clocks';
    const zones = [
      ['New York', 'America/New_York'],
      ['London', 'Europe/London'],
      ['Tokyo', 'Asia/Tokyo'],
      ['Sydney', 'Australia/Sydney'],
    ];
    const draw = () => {
      const now = new Date();
      list.innerHTML = '';
      zones.forEach(([city, tz]) => {
        let t = '--:--';
        try { t = now.toLocaleTimeString([], { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: !S.home.clock24 }); } catch { /* */ }
        const r = document.createElement('div');
        r.className = 'w-clk-row';
        r.innerHTML = `<span>${city}</span><strong>${t}</strong>`;
        list.append(r);
      });
    };
    draw();
    const iv = setInterval(() => {
      if (!tile.isConnected) { clearInterval(iv); return; }
      draw();
    }, 15000);
    tile.append(head, list);
    return tile;
  }

  function buildBookmarksTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const head = document.createElement('div');
    head.className = 'tile-head';
    head.innerHTML = '<span>Bookmarks</span><button class="tile-act">Open All</button>';
    head.querySelector('button').onclick = () => api.command('panel', 'bookmarks');
    const list = document.createElement('div');
    list.className = 'w-bm-list';
    api.get?.('bookmarks').then((bms) => {
      const items = Array.isArray(bms) ? bms.slice(0, 12) : [];
      if (!items.length) {
        list.innerHTML = '<div style="font-size:12px;color:var(--fg-faint);margin:auto">No bookmarks yet. Press ⌘D on any page.</div>';
        return;
      }
      items.forEach((b) => {
        const host = (() => { try { return new URL(b.url).hostname.replace(/^www\./, ''); } catch { return ''; } })();
        const a = document.createElement('a');
        a.className = 'w-bm-item';
        a.href = b.url;
        a.innerHTML = `<img src="https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(host)}" alt=""><span></span>`;
        a.querySelector('span').textContent = b.title || host || b.url;
        a.onclick = (e) => { e.preventDefault(); api.command(e.metaKey || e.ctrlKey ? 'open-bg' : 'navigate', b.url); };
        list.append(a);
      });
    }).catch(() => {});
    tile.append(head, list);
    return tile;
  }

  // 4 Brand-New Interactive Bento Widgets: Countdown, Daily Habits, Quick Calc & Units, Year Progress
  const CD_KEY = 'fray_home_countdown_v1';
  const HAB_KEY = 'fray_home_habits_v1';
  const DEFAULT_WIDGET_ORDER = ['calendar', 'weather', 'news', 'timer', 'countdown', 'habits', 'calc', 'year', 'todo', 'notes', 'quote', 'world', 'bookmarks', 'stats'];

  function loadCountdown() {
    try {
      const s = JSON.parse(localStorage.getItem(CD_KEY) || 'null');
      if (s && s.title && s.target) return s;
    } catch { /* default */ }
    const d = new Date(Date.now() + 14 * 86400000);
    return { title: 'Next Big Milestone', target: d.toISOString().slice(0, 10) };
  }

  function buildCountdownTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    let cd = loadCountdown();
    const head = document.createElement('div');
    head.className = 'tile-head';
    head.innerHTML = '<span>Countdown</span><button class="tile-act">Edit</button>';
    const titleEl = document.createElement('div');
    titleEl.className = 'w-cd-title';
    const grid = document.createElement('div');
    grid.className = 'w-cd-grid';
    const sub = document.createElement('div');
    sub.className = 'w-cd-sub';

    const paint = () => {
      titleEl.textContent = cd.title;
      const targetDate = new Date(`${cd.target}T00:00:00`);
      const validTs = Number.isFinite(targetDate.getTime()) ? targetDate.getTime() : Date.now();
      const diff = Math.max(0, validTs - Date.now());
      const days = Math.floor(diff / 86400000);
      const hrs = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      grid.innerHTML = `
        <div class="w-cd-box"><strong>${days}</strong><span>Days</span></div>
        <div class="w-cd-box"><strong>${String(hrs).padStart(2, '0')}</strong><span>Hrs</span></div>
        <div class="w-cd-box"><strong>${String(mins).padStart(2, '0')}</strong><span>Min</span></div>
        <div class="w-cd-box"><strong>${String(secs).padStart(2, '0')}</strong><span>Sec</span></div>`;
      const niceDate = Number.isFinite(targetDate.getTime())
        ? targetDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
        : cd.target;
      sub.textContent = diff === 0 ? 'Reached today!' : `Target · ${niceDate}`;
    };
    paint();
    const iv = setInterval(() => { if (!tile.isConnected) { clearInterval(iv); return; } paint(); }, 1000);

    head.querySelector('button').onclick = () => openModal((box, close) => {
      box.innerHTML = '<h3>Edit Countdown</h3><p>Track days &amp; hours until any launch, trip, or exam.</p>';
      const tIn = document.createElement('input'); tIn.className = 'field'; tIn.value = cd.title; tIn.placeholder = 'Event name';
      const dIn = document.createElement('input'); dIn.className = 'field'; dIn.type = 'date'; dIn.value = cd.target;
      const acts = document.createElement('div'); acts.className = 'm-actions';
      const cBtn = document.createElement('button'); cBtn.className = 'm-btn'; cBtn.textContent = 'Cancel'; cBtn.onclick = close;
      const sBtn = document.createElement('button'); sBtn.className = 'm-btn primary'; sBtn.textContent = 'Save';
      sBtn.onclick = () => {
        if (!tIn.value.trim() || !dIn.value) return;
        cd = { title: tIn.value.trim(), target: dIn.value };
        try { localStorage.setItem(CD_KEY, JSON.stringify(cd)); } catch { /* ignore */ }
        paint();
        close();
      };
      acts.append(cBtn, sBtn);
      box.append(tIn, dIn, acts);
    });

    tile.append(head, titleEl, grid, sub);
    return tile;
  }

  function buildHabitsTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const todayKey = new Date().toISOString().slice(0, 10);
    let items = (() => {
      try {
        const s = JSON.parse(localStorage.getItem(HAB_KEY) || 'null');
        if (Array.isArray(s) && s.length) return s;
      } catch { /* default */ }
      return [
        { id: 'h1', name: 'Deep Work (45m)', streak: 1, lastDone: '' },
        { id: 'h2', name: 'Read 20 pages', streak: 0, lastDone: '' },
        { id: 'h3', name: 'Workout / Walk', streak: 0, lastDone: '' },
      ];
    })();
    const save = () => { try { localStorage.setItem(HAB_KEY, JSON.stringify(items)); } catch { /* ignore */ } };

    const head = document.createElement('div');
    head.className = 'tile-head';
    const list = document.createElement('div');
    list.className = 'w-hab-list';

    const paint = () => {
      const doneN = items.filter((h) => h.lastDone === todayKey).length;
      head.innerHTML = `<span>Daily Habits</span><span>${doneN} / ${items.length}</span>`;
      list.innerHTML = '';
      items.forEach((h) => {
        const done = h.lastDone === todayKey;
        const row = document.createElement('div');
        row.className = 'w-hab-row' + (done ? ' done' : '');
        row.innerHTML = `<span class="w-hab-chk">${done ? '✓' : ''}</span><span class="w-hab-name"></span><span class="w-hab-streak">${h.streak || 0}d</span><button type="button" class="w-hab-del" title="Remove">×</button>`;
        row.querySelector('.w-hab-name').textContent = h.name;
        row.onclick = (e) => {
          if (e.target.closest('.w-hab-del')) {
            items = items.filter((x) => x.id !== h.id);
            save(); paint(); return;
          }
          if (done) { h.lastDone = ''; h.streak = Math.max(0, (h.streak || 1) - 1); }
          else { h.lastDone = todayKey; h.streak = (h.streak || 0) + 1; }
          save(); paint();
        };
        list.append(row);
      });
    };
    paint();

    const addRow = document.createElement('div');
    addRow.className = 'w-hab-add';
    const inp = document.createElement('input');
    inp.placeholder = 'Add daily habit…';
    const btn = document.createElement('button');
    btn.className = 'd-btn sm';
    btn.textContent = '+';
    const add = () => {
      const v = inp.value.trim();
      if (!v) return;
      items.push({ id: `h${Date.now()}`, name: v, streak: 0, lastDone: '' });
      inp.value = '';
      save(); paint();
    };
    btn.onclick = add;
    inp.onkeydown = (e) => { if (e.key === 'Enter') add(); };
    addRow.append(inp, btn);

    tile.append(head, list, addRow);
    return tile;
  }

  function evalQuickCalc(raw) {
    const s = String(raw || '').trim();
    if (!s) return { out: '0', hint: 'Try: 24 * 365, 15% of 420, 72f to c, 10km to mi' };
    // Quick unit conversions
    const uM = s.match(/^(-?\d+(?:\.\d+)?)\s*(f|c|km|mi|kg|lb|lbs|cm|in|gb|mb)\s+(?:to|in)\s+(f|c|km|mi|kg|lb|lbs|cm|in|gb|mb)$/i);
    if (uM) {
      const v = parseFloat(uM[1]);
      const a = uM[2].toLowerCase().replace('lbs', 'lb');
      const b = uM[3].toLowerCase().replace('lbs', 'lb');
      let res = null;
      if (a === 'f' && b === 'c') res = ((v - 32) * 5) / 9;
      else if (a === 'c' && b === 'f') res = (v * 9) / 5 + 32;
      else if (a === 'km' && b === 'mi') res = v * 0.621371;
      else if (a === 'mi' && b === 'km') res = v * 1.60934;
      else if (a === 'kg' && b === 'lb') res = v * 2.20462;
      else if (a === 'lb' && b === 'kg') res = v / 2.20462;
      else if (a === 'cm' && b === 'in') res = v / 2.54;
      else if (a === 'in' && b === 'cm') res = v * 2.54;
      else if (a === 'gb' && b === 'mb') res = v * 1024;
      else if (a === 'mb' && b === 'gb') res = v / 1024;
      if (res !== null) return { out: `${Number(res.toFixed(2))} ${b.toUpperCase()}`, hint: 'Click result to copy' };
    }
    // Percentage shorthand: "15% of 420"
    const pM = s.match(/^(-?\d+(?:\.\d+)?)\s*%\s*of\s*(-?\d+(?:\.\d+)?)$/i);
    if (pM) {
      const r = (parseFloat(pM[1]) / 100) * parseFloat(pM[2]);
      return { out: Number(r.toFixed(4)).toLocaleString(), hint: 'Click result to copy' };
    }
    // Safe arithmetic expression (digits, commas, operators, x/×, parentheses, spaces, ^)
    const cleaned = s.replace(/,/g, '').replace(/\s*[x×]\s*/gi, '*');
    if (/^[0-9+\-*/().%\s^]+$/.test(cleaned)) {
      try {
        const expr = cleaned.replace(/\^/g, '**');
        const val = Function(`"use strict"; return (${expr});`)();
        if (typeof val === 'number' && Number.isFinite(val)) {
          return { out: Number(val.toFixed(6)).toLocaleString(), hint: 'Click result or press Enter to copy' };
        }
      } catch { /* fall through */ }
    }
    return { out: '…', hint: 'Supports + - * / ^ %, plus f/c, km/mi, kg/lb, cm/in' };
  }

  function buildCalcTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const head = document.createElement('div');
    head.className = 'tile-head';
    head.innerHTML = '<span>Quick Calc</span><span>Math &amp; Units</span>';
    const inp = document.createElement('input');
    inp.className = 'w-calc-in';
    inp.placeholder = '15% of 420 or 72f to c…';
    const out = document.createElement('div');
    out.className = 'w-calc-out';
    out.textContent = '0';
    const hint = document.createElement('div');
    hint.className = 'w-calc-hint';
    hint.textContent = 'Try: 24 * 365, 15% of 420, 72f to c, 10km to mi';
    const copyResult = () => {
      if (out.textContent && out.textContent !== '…') {
        navigator.clipboard?.writeText(out.textContent).catch(() => {});
        hint.textContent = 'Copied to clipboard!';
      }
    };
    inp.oninput = () => {
      const r = evalQuickCalc(inp.value);
      out.textContent = r.out;
      hint.textContent = r.hint;
    };
    inp.onkeydown = (e) => { if (e.key === 'Enter') copyResult(); };
    out.onclick = copyResult;
    tile.append(head, inp, out, hint);
    return tile;
  }

  function buildYearProgressTile() {
    const tile = document.createElement('div');
    tile.className = 'tile';
    const head = document.createElement('div');
    head.className = 'tile-head';
    const list = document.createElement('div');
    list.className = 'w-yr-list';

    const paint = () => {
      const now = new Date();
      head.innerHTML = `<span>Time Progress</span><span>${now.getFullYear()}</span>`;
      list.innerHTML = '';
      const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const dayPct = ((now.getTime() - startDay) / 86400000) * 100;
      const dow = (now.getDay() + 6) % 7; // Mon=0
      const weekPct = ((dow + dayPct / 100) / 7) * 100;
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const monthPct = (((now.getDate() - 1) + dayPct / 100) / daysInMonth) * 100;
      const startYear = new Date(now.getFullYear(), 0, 1).getTime();
      const endYear = new Date(now.getFullYear() + 1, 0, 1).getTime();
      const yearPct = ((now.getTime() - startYear) / (endYear - startYear)) * 100;

      [
        ['Today', dayPct],
        ['This Week', weekPct],
        ['This Month', monthPct],
        [`Year ${now.getFullYear()}`, yearPct],
      ].forEach(([lbl, pct]) => {
        const clamped = Math.max(0, Math.min(100, pct));
        const row = document.createElement('div');
        row.className = 'w-yr-row';
        row.innerHTML = `<div class="w-yr-top"><span>${lbl}</span><strong>${clamped.toFixed(1)}%</strong></div><div class="w-yr-bar"><i style="width:${clamped.toFixed(2)}%"></i></div>`;
        list.append(row);
      });
    };
    paint();
    const iv = setInterval(() => {
      if (!tile.isConnected) { clearInterval(iv); return; }
      paint();
    }, 60000);
    tile.append(head, list);
    return tile;
  }

  let dragWidgetKey = null;
  function renderBento() {
    const box = $('#bento');
    box.innerHTML = '';
    const w = S.home.widgets || {};
    const savedOrder = Array.isArray(S.home.widgetOrder) && S.home.widgetOrder.length ? S.home.widgetOrder : DEFAULT_WIDGET_ORDER;
    const fullOrder = [...new Set([...savedOrder, ...DEFAULT_WIDGET_ORDER])];

    const builders = {
      calendar: () => (w.calendar !== false ? buildCalendarTile() : null),
      weather: () => (w.weather ? buildWeatherTile() : null),
      news: () => (w.news ? buildNewsTile() : null),
      timer: () => (w.timer ? buildTimerTile() : null),
      countdown: () => (w.countdown ? buildCountdownTile() : null),
      habits: () => (w.habits ? buildHabitsTile() : null),
      calc: () => (w.calc ? buildCalcTile() : null),
      year: () => (w.year ? buildYearProgressTile() : null),
      todo: () => (w.todo ? buildTodoTile() : null),
      notes: () => (w.notes ? buildNotesTile() : null),
      quote: () => (w.quote ? buildQuoteTile() : null),
      world: () => (w.world ? buildWorldClocksTile() : null),
      bookmarks: () => (w.bookmarks ? buildBookmarksTile() : null),
      stats: () => {
        if (!w.stats) return null;
        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.innerHTML = `<div class="tile-head"><span>Fray Shield</span><span>${S.privacy.adblock ? 'Active' : 'Paused'}</span></div>
          <div class="stat-num">${(stats.blocked || 0).toLocaleString()}</div>
          <div class="stat-sub">Trackers and ads blocked across sessions.</div>`;
        return tile;
      },
    };

    const tiltEnabled = (S.home.cardHover || 'lift') === 'tilt';
    for (const key of fullOrder) {
      const tile = builders[key]?.();
      if (!tile) continue;
      tile.dataset.wkey = key;
      // Only enable dragging when grabbing the tile header so inputs, textareas, buttons & links inside widgets work seamlessly!
      tile.draggable = false;
      const headEl = tile.querySelector('.tile-head');
      if (headEl) {
        headEl.addEventListener('pointerdown', (e) => {
          if (e.target.closest('button, a, input, select')) { tile.draggable = false; return; }
          tile.draggable = true;
        });
        const disarmDrag = () => { if (dragWidgetKey !== key) tile.draggable = false; };
        headEl.addEventListener('pointerup', disarmDrag);
        headEl.addEventListener('pointerleave', disarmDrag);
      }
      tile.addEventListener('dragstart', (e) => {
        if (!tile.draggable || e.target.closest('input, textarea, button, a')) { e.preventDefault(); return; }
        dragWidgetKey = key;
        tile.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', key); } catch { /* ignore */ }
      });
      tile.addEventListener('dragend', () => {
        dragWidgetKey = null;
        tile.draggable = false;
        tile.classList.remove('dragging');
        box.querySelectorAll('.tile.drag-over').forEach((x) => x.classList.remove('drag-over'));
      });
      tile.addEventListener('dragover', (e) => {
        if (!dragWidgetKey || dragWidgetKey === key) return;
        e.preventDefault();
        tile.classList.add('drag-over');
      });
      tile.addEventListener('dragleave', () => tile.classList.remove('drag-over'));
      tile.addEventListener('drop', (e) => {
        e.preventDefault();
        tile.classList.remove('drag-over');
        if (!dragWidgetKey || dragWidgetKey === key) return;
        const next = fullOrder.filter((k) => k !== dragWidgetKey);
        const targetIdx = next.indexOf(key);
        next.splice(targetIdx >= 0 ? targetIdx : next.length, 0, dragWidgetKey);
        api.patchSettings({ home: { widgetOrder: next } });
      });

      if (tiltEnabled) {
        tile.addEventListener('pointermove', (e) => {
          if (e.target.closest('input, textarea')) { tile.style.transform = ''; return; }
          const r = tile.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          tile.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-2px)`;
        });
        tile.addEventListener('pointerleave', () => { tile.style.transform = ''; });
      }
      box.append(tile);
    }
  }

  // Customizer Studio Drawer (5 Tabs: Presets | Layout | Style | Backdrop | Widgets)
  function fillChoices(el, opts, current, onPick) {
    if (!el) return;
    el.innerHTML = '';
    opts.forEach(([id, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice-btn' + (current === id ? ' on' : '');
      b.textContent = label;
      b.onclick = () => onPick(id);
      el.append(b);
    });
  }

  let lastAiHomePrev = null;
  let lastAiHomeSummary = '';
  let lastAiHomePrompt = '';
  let lastAiHomeVar = 0;

  function buildDrawer() {
    const dBody = $('#drawer-body');
    const savedScroll = dBody ? dBody.scrollTop : 0;
    // 0) AI Theme Architect
    const aiIn = $('#ai-theme-in');
    const aiGo = $('#ai-theme-go');
    const aiStat = $('#ai-theme-status');
    const aiSum = $('#ai-theme-summary');
    const aiVar = $('#ai-theme-var');
    const aiUndo = $('#ai-theme-undo');
    if (aiStat && aiSum) {
      aiStat.hidden = !lastAiHomeSummary;
      aiSum.textContent = lastAiHomeSummary;
    }
    const runHomeAi = async (promptOverride, isVariation = false) => {
      if (!aiIn || !aiGo) return;
      const q = (promptOverride !== undefined ? promptOverride : aiIn.value).trim();
      if (!q) { aiIn.focus(); return; }
      const nextVar = (isVariation && q === lastAiHomePrompt) ? (lastAiHomeVar + 1) : 0;
      lastAiHomePrompt = q;
      lastAiHomeVar = nextVar;
      aiIn.value = q;
      aiGo.disabled = true;
      aiGo.textContent = '…';
      try {
        const res = await api.aiGenerateTheme?.({ prompt: q, variation: nextVar });
        if (res?.ok) {
          if (!isVariation || !lastAiHomePrev) lastAiHomePrev = res.prev || null;
          lastAiHomeSummary = res.summary || 'Theme applied';
          if (aiStat && aiSum) { aiStat.hidden = false; aiSum.textContent = lastAiHomeSummary; }
        }
      } finally {
        aiGo.disabled = false;
        aiGo.textContent = 'Generate';
      }
    };
    if (aiGo) aiGo.onclick = () => runHomeAi();
    if (aiIn) aiIn.onkeydown = (e) => { if (e.key === 'Enter') runHomeAi(); };
    document.querySelectorAll('#ai-home-chips button').forEach((b) => {
      b.onclick = () => runHomeAi(b.dataset.q || b.textContent, false);
    });
    if (aiVar) aiVar.onclick = () => runHomeAi(lastAiHomePrompt || aiIn?.value || '', true);
    if (aiUndo) {
      aiUndo.onclick = async () => {
        const prev = lastAiHomePrev;
        lastAiHomePrev = null;
        lastAiHomeSummary = '';
        lastAiHomeVar = 0;
        if (aiStat) aiStat.hidden = true;
        if (prev) await api.patchSettings(prev);
      };
    }

    // Clean baseline so OG transformations keep their exact OG settings & never inherit new V2 features/widgets!
    const OG_CLEAN_HOME = {
      wallpaperUrl: '',
      bgColorC: '#1e3a8a',
      bgGradType: 'linear',
      bgSpeed: 100,
      bgBright: 100,
      bgContrast: 100,
      cursorAura: 'none',
      heroBadge: 'none',
      heroBadgeText: 'FRAY',
      heroBadgeUrl: '',
      stageSpacing: 'normal',
      bentoCols: 'auto',
      clock24: false,
      showSeconds: false,
      clockSpacing: 0,
      clockShadow: 0,
      dateFormat: 'full',
      customGreeting: '',
      searchHeight: 50,
      searchGlow: false,
      searchPlaceholder: '',
      cardBlur: 12,
      cardBorderGlow: 0,
      cardHover: 'none',
      shortcutCols: 'auto',
      customFont: '',
      widgetOrder: [...DEFAULT_WIDGET_ORDER],
    };
    const OG_CLEAN_WIDGETS = {
      clock: true, search: true, shortcuts: true,
      calendar: false, weather: false, news: false, stats: false, timer: false,
      countdown: false, habits: false, calc: false, year: false,
      todo: false, notes: false, quote: false, world: false, bookmarks: false,
    };
    const applyPreset = (pr) => {
      const pHome = pr.patch.home || {};
      const pWidgets = pHome.widgets || {};
      api.patchSettings({
        ...pr.patch,
        home: {
          ...OG_CLEAN_HOME,
          ...pHome,
          widgets: { ...OG_CLEAN_WIDGETS, ...pWidgets },
          customCss: pHome.customCss || '',
        },
        studio: {
          ...(pr.patch.studio || {}),
          customShellCss: pr.patch.studio?.customShellCss || '',
          videoWallpaperUrl: '',
        },
      });
    };

    // Browser Style (subtle 1-click switcher at the bottom of Presets & Tab Bar tabs)
    const activeMorph = (S.tabLayout === 'horizontal' && S.studio?.browserMorph) ? S.studio.browserMorph : 'fray';
    const BROWSER_STYLES = [
      { id: 'fray', name: 'Fray', short: 'Fray' },
      { id: 'chrome', name: 'Google Chrome', short: 'Chrome' },
      { id: 'opera', name: 'Opera', short: 'Opera' },
      { id: 'edge', name: 'Microsoft Edge', short: 'Edge' },
      { id: 'safari', name: 'Apple Safari', short: 'Safari' },
    ];
    for (const sel of ['#morph-grid', '#tb-morph-row']) {
      const wrap = $(sel);
      if (!wrap) continue;
      wrap.innerHTML = '';
      BROWSER_STYLES.forEach((m) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hm-morph-pill' + (activeMorph === m.id ? ' on' : '');
        b.textContent = m.short;
        b.title = m.name;
        b.onclick = () => api.command('morph', m.id);
        wrap.append(b);
      });
    }

    // 1) Presets Tab
    const pGrid = $('#preset-grid');
    if (pGrid) {
      pGrid.innerHTML = '';
      HOME_PRESETS.forEach((pr) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'preset-card' + (pr.isNew ? ' is-new' : '');
        const tag = pr.isNew ? '<span class="preset-new-tag">NEW</span>' : '';
        card.innerHTML = `<div class="preset-prev" style="background:${pr.prevBg};color:${pr.prevFg}"><i></i><b></b>${tag}</div><strong>${pr.name}</strong><small>${pr.desc}</small>`;
        card.onclick = () => applyPreset(pr);
        pGrid.append(card);
      });
    }

    document.querySelectorAll('#theme-seg button').forEach((b) => {
      b.classList.toggle('on', (S.theme || 'dark') === b.dataset.theme);
      b.onclick = () => api.patchSettings({ theme: b.dataset.theme });
    });

    // Saved Looks (User Snapshots)
    const savedList = $('#saved-looks-list');
    if (savedList) {
      savedList.innerHTML = '';
      const looks = Array.isArray(S.home.savedPresets) ? S.home.savedPresets : [];
      if (!looks.length) {
        savedList.innerHTML = '<div style="font-size:11.5px;color:var(--fg-faint);padding:2px 2px 4px">Save any custom combo of backdrop, clock, layout &amp; widgets for 1-click switching.</div>';
      } else {
        looks.forEach((lk) => {
          const row = document.createElement('div');
          row.className = 'saved-look-row';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'saved-look-btn';
          btn.innerHTML = `<span class="saved-look-dot" style="background:${lk.accent || '#0a84ff'}"></span><span></span>`;
          btn.querySelector('span:last-child').textContent = lk.name;
          btn.onclick = () => api.patchSettings({
            theme: lk.theme || S.theme,
            accent: lk.accent || S.accent,
            home: { ...(lk.home || {}), savedPresets: looks },
          });
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'saved-look-del';
          del.textContent = '×';
          del.onclick = () => api.patchSettings({ home: { savedPresets: looks.filter((x) => x.id !== lk.id) } });
          row.append(btn, del);
          savedList.append(row);
        });
      }
    }
    const saveLookBtn = $('#btn-save-look');
    if (saveLookBtn) saveLookBtn.onclick = () => openModal((box, close) => {
      box.innerHTML = '<h3>Save Current Homescreen Look</h3><p>Give this setup a name so you can switch back to it in 1 click.</p>';
      const nIn = document.createElement('input');
      nIn.className = 'field';
      nIn.placeholder = 'e.g. Study Mode, Night Coding, Clean Daylight…';
      const acts = document.createElement('div'); acts.className = 'm-actions';
      const cBtn = document.createElement('button'); cBtn.className = 'm-btn'; cBtn.textContent = 'Cancel'; cBtn.onclick = close;
      const sBtn = document.createElement('button'); sBtn.className = 'm-btn primary'; sBtn.textContent = 'Save Look';
      const doSave = () => {
        const name = nIn.value.trim();
        if (!name) return;
        const curLooks = Array.isArray(S.home.savedPresets) ? S.home.savedPresets : [];
        const snapHome = { ...S.home };
        delete snapHome.savedPresets;
        const next = [{ id: `lk-${Date.now()}`, name, theme: S.theme, accent: S.accent, home: snapHome }, ...curLooks].slice(0, 12);
        api.patchSettings({ home: { savedPresets: next } });
        close();
      };
      sBtn.onclick = doSave;
      nIn.onkeydown = (e) => { if (e.key === 'Enter') doSave(); };
      acts.append(cBtn, sBtn);
      box.append(nIn, acts);
    });

    const expBtn = $('#btn-export-home');
    if (expBtn) expBtn.onclick = () => {
      navigator.clipboard.writeText(JSON.stringify({ theme: S.theme, accent: S.accent, home: S.home }, null, 2));
      expBtn.textContent = 'Copied!';
      setTimeout(() => { expBtn.textContent = 'Copy Theme JSON'; }, 1600);
    };
    const impBtn = $('#btn-import-home');
    if (impBtn) impBtn.onclick = () => {
      openModal((box, close) => {
        box.innerHTML = '<h3>Paste Homescreen Theme JSON</h3><p>Paste a theme JSON copied from another Fray homescreen.</p>';
        const ta = document.createElement('textarea');
        ta.className = 'field mono-ta';
        ta.placeholder = '{ "theme": "dark", "accent": "#0a84ff", "home": { ... } }';
        const acts = document.createElement('div');
        acts.className = 'm-actions';
        const cBtn = document.createElement('button'); cBtn.className = 'm-btn'; cBtn.textContent = 'Cancel'; cBtn.onclick = close;
        const aBtn = document.createElement('button'); aBtn.className = 'm-btn primary'; aBtn.textContent = 'Apply Theme';
        aBtn.onclick = () => {
          try {
            const parsed = JSON.parse(ta.value);
            if (parsed && typeof parsed === 'object') {
              api.patchSettings({
                ...(parsed.theme ? { theme: parsed.theme } : {}),
                ...(parsed.accent ? { accent: parsed.accent } : {}),
                ...(parsed.home ? { home: parsed.home } : {}),
              });
              close();
            }
          } catch { ta.style.borderColor = '#ff453a'; }
        };
        acts.append(cBtn, aBtn);
        box.append(ta, acts);
      });
    };
    const rstHome = $('#btn-reset-home');
    if (rstHome) rstHome.onclick = () => applyPreset(HOME_PRESETS[0]);

    // 2) Layout Tab
    fillChoices($('#layout-grid'), [
      ['center', 'Centered'], ['left', 'Editorial Left'],
      ['split', '2-Col Split'], ['bottom', 'Bottom Stage'],
      ['compact', 'Compact Top'], ['dock', 'Floating Dock'],
      ['dashboard', 'Bento First'], ['focus', 'Zen Spotlight'],
    ], S.home.layout || 'center', (v) => api.patchSettings({ home: { layout: v } }));

    fillChoices($('#hero-badge-grid'), [
      ['none', 'Off'], ['fray', 'Fray'], ['monogram', 'Text'], ['image', 'Photo'],
    ], S.home.heroBadge || 'none', (v) => api.patchSettings({ home: { heroBadge: v } }));
    const hbExtra = $('#hero-badge-extra');
    const hbIn = $('#hero-badge-in');
    const hbPick = $('#hero-badge-pick');
    if (hbExtra) hbExtra.hidden = !(S.home.heroBadge === 'monogram' || S.home.heroBadge === 'image');
    if (hbIn) {
      hbIn.hidden = S.home.heroBadge !== 'monogram';
      hbIn.value = S.home.heroBadgeText || 'FRAY';
      hbIn.onchange = () => api.patchSettings({ home: { heroBadgeText: hbIn.value.trim() || 'FRAY' } });
    }
    if (hbPick) {
      hbPick.hidden = S.home.heroBadge !== 'image';
      hbPick.onclick = async () => {
        const p = await api.pickImage?.();
        if (p) api.patchSettings({ home: { heroBadge: 'image', heroBadgeUrl: p } });
      };
    }

    document.querySelectorAll('#spacing-seg button').forEach((b) => {
      b.classList.toggle('on', (S.home.stageSpacing || 'normal') === b.dataset.v);
      b.onclick = () => api.patchSettings({ home: { stageSpacing: b.dataset.v } });
    });
    fillChoices($('#bento-cols-grid'), [
      ['auto', 'Auto'], ['2', '2 Col'], ['3', '3 Col'], ['4', '4 Col'],
    ], String(S.home.bentoCols || 'auto'), (v) => api.patchSettings({ home: { bentoCols: v } }));

    document.querySelectorAll('#topbar-seg button').forEach((b) => {
      b.classList.toggle('on', (S.home.topBarMode || 'visible') === b.dataset.v);
      b.onclick = () => api.patchSettings({ home: { topBarMode: b.dataset.v } });
    });

    fillChoices($('#clock-style-grid'), [
      ['thin', 'Thin'], ['medium', 'Medium'], ['bold', 'Poster'],
      ['serif', 'Serif'], ['mono', 'Mono'], ['stacked', 'Stacked'],
      ['analog', 'Analog'], ['flip', 'Flip Tiles'], ['neon', 'Neon Glow'], ['minimal-bar', 'Pill Bar'],
    ], S.home.clockStyle || 'thin', (v) => api.patchSettings({ home: { clockStyle: v } }));

    const cScale = $('#clock-scale-range');
    const cScaleVal = $('#clock-scale-val');
    cScale.value = S.home.clockScale ?? 100;
    cScaleVal.textContent = `${cScale.value}%`;
    cScale.oninput = () => {
      document.documentElement.style.setProperty('--clock-scale', (cScale.value / 100).toFixed(2));
      cScaleVal.textContent = `${cScale.value}%`;
    };
    cScale.onchange = () => api.patchSettings({ home: { clockScale: Number(cScale.value) } });

    const cSp = $('#clock-sp-range');
    const cSpVal = $('#clock-sp-val');
    if (cSp && cSpVal) {
      cSp.value = S.home.clockSpacing ?? 0;
      cSpVal.textContent = `${cSp.value}px`;
      cSp.oninput = () => {
        document.documentElement.style.setProperty('--clock-spacing', `${cSp.value}px`);
        cSpVal.textContent = `${cSp.value}px`;
      };
      cSp.onchange = () => api.patchSettings({ home: { clockSpacing: Number(cSp.value) } });
    }

    const cSh = $('#clock-sh-range');
    const cShVal = $('#clock-sh-val');
    if (cSh && cShVal) {
      cSh.value = S.home.clockShadow ?? 0;
      cShVal.textContent = `${cSh.value}%`;
      cSh.oninput = () => {
        document.documentElement.style.setProperty('--clock-shadow', String(cSh.value));
        cShVal.textContent = `${cSh.value}%`;
      };
      cSh.onchange = () => api.patchSettings({ home: { clockShadow: Number(cSh.value) } });
    }

    fillChoices($('#date-fmt-grid'), [
      ['full', 'Full Date'], ['short', 'Short'], ['iso', 'ISO'],
      ['minimal', 'Minimal'], ['hidden', 'Hide Date'],
    ], S.home.dateFormat || 'full', (v) => api.patchSettings({ home: { dateFormat: v } }));

    const cGrad = $('#clockgrad-cb');
    cGrad.checked = !!S.home.clockGradient;
    cGrad.onchange = () => api.patchSettings({ home: { clockGradient: cGrad.checked } });

    const sGreet = $('#showgreet-cb');
    sGreet.checked = S.home.showGreeting !== false;
    sGreet.onchange = () => api.patchSettings({ home: { showGreeting: sGreet.checked } });

    const greetIn = $('#greeting-in');
    greetIn.value = S.home.customGreeting || '';
    greetIn.onchange = () => api.patchSettings({ home: { customGreeting: greetIn.value.trim() } });

    fillChoices($('#search-style-grid'), [
      ['glass', 'Glass'], ['pill', 'Pill'], ['minimal', 'Hairline'],
      ['outline', 'Outline'], ['brutal', 'Brutal'], ['terminal', 'Terminal'],
    ], S.home.searchStyle || 'glass', (v) => api.patchSettings({ home: { searchStyle: v } }));

    const swR = $('#search-width-range');
    const swVal = $('#search-width-val');
    swR.value = S.home.searchWidth ?? 600;
    swVal.textContent = `${swR.value}px`;
    swR.oninput = () => {
      document.documentElement.style.setProperty('--search-w', `${swR.value}px`);
      swVal.textContent = `${swR.value}px`;
    };
    swR.onchange = () => api.patchSettings({ home: { searchWidth: Number(swR.value) } });

    const shR = $('#search-h-range');
    const shVal = $('#search-h-val');
    if (shR && shVal) {
      shR.value = S.home.searchHeight ?? 50;
      shVal.textContent = `${shR.value}px`;
      shR.oninput = () => { document.documentElement.style.setProperty('--search-h', `${shR.value}px`); shVal.textContent = `${shR.value}px`; };
      shR.onchange = () => api.patchSettings({ home: { searchHeight: Number(shR.value) } });
    }
    const sGlow = $('#search-glow-cb');
    if (sGlow) {
      sGlow.checked = !!S.home.searchGlow;
      sGlow.onchange = () => api.patchSettings({ home: { searchGlow: sGlow.checked } });
    }

    const sph = $('#search-ph-in');
    sph.value = S.home.searchPlaceholder || '';
    sph.onchange = () => api.patchSettings({ home: { searchPlaceholder: sph.value.trim() } });

    // 3) Style Tab
    fillChoices($('#card-style-grid'), [
      ['glass', 'Glass'], ['solid', 'Solid'], ['outline', 'Wireframe'],
      ['brutal', 'Brutal'], ['neumorph', 'Sculpted'], ['ghost', 'Ghost'],
    ], S.home.cardStyle || 'glass', (v) => api.patchSettings({ home: { cardStyle: v } }));

    const crR = $('#card-rad-range');
    // 2.5) Tab Bar & Sidebar Tab
    const st = S.studio || {};
    document.querySelectorAll('#tb-layout-seg button').forEach((b) => {
      b.classList.toggle('on', (S.tabLayout || 'vertical') === b.dataset.v);
      b.onclick = () => api.patchSettings({ tabLayout: b.dataset.v });
    });
    document.querySelectorAll('#tb-side-seg button').forEach((b) => {
      const isRight = !!S.sidebarRight;
      b.classList.toggle('on', (isRight ? 'right' : 'left') === b.dataset.v);
      b.onclick = () => api.patchSettings({ sidebarRight: b.dataset.v === 'right' });
    });
    document.querySelectorAll('#tb-density-seg button').forEach((b) => {
      b.classList.toggle('on', (S.sidebarDensity || 'default') === b.dataset.v);
      b.onclick = () => api.patchSettings({ sidebarDensity: b.dataset.v });
    });
    const tbW = $('#tb-width-range');
    const tbWVal = $('#tb-width-val');
    if (tbW && tbWVal) {
      tbW.value = S.sidebarWidth || 256;
      tbWVal.textContent = `${tbW.value}px`;
      tbW.oninput = () => { tbWVal.textContent = `${tbW.value}px`; };
      tbW.onchange = () => api.patchSettings({ sidebarWidth: Number(tbW.value) });
    }
    fillChoices($('#tb-style-grid'), [
      ['pill', 'Pill'], ['underline', 'Underline'], ['glowbar', 'Glow Bar'],
      ['minimal', 'Minimal'], ['outline', 'Outline'],
    ], st.tabStyle || 'pill', (v) => api.patchSettings({ studio: { tabStyle: v } }));

    fillChoices($('#tb-url-grid'), [
      ['glass', 'Glass'], ['solid', 'Solid'], ['underline', 'Underline'], ['outline', 'Outline'],
    ], st.urlBarStyle || 'glass', (v) => api.patchSettings({ studio: { urlBarStyle: v } }));

    const tbRad = $('#tb-rad-range');
    const tbRadVal = $('#tb-rad-val');
    if (tbRad && tbRadVal) {
      tbRad.value = st.uiRadius ?? 10;
      tbRadVal.textContent = `${tbRad.value}px`;
      tbRad.oninput = () => { tbRadVal.textContent = `${tbRad.value}px`; };
      tbRad.onchange = () => api.patchSettings({ studio: { uiRadius: Number(tbRad.value) } });
    }
    const tbGlow = $('#tb-glow-range');
    const tbGlowVal = $('#tb-glow-val');
    if (tbGlow && tbGlowVal) {
      tbGlow.value = st.glow ?? 0;
      tbGlowVal.textContent = `${tbGlow.value}%`;
      tbGlow.oninput = () => { tbGlowVal.textContent = `${tbGlow.value}%`; };
      tbGlow.onchange = () => api.patchSettings({ studio: { glow: Number(tbGlow.value) } });
    }
    const bindCb = (sel, checked, onChange) => {
      const el = $(sel);
      if (!el) return;
      el.checked = !!checked;
      el.onchange = () => onChange(el.checked);
    };
    bindCb('#tb-url-center-cb', st.urlAlign === 'center', (v) => api.patchSettings({ studio: { urlAlign: v ? 'center' : 'left' } }));
    bindCb('#tb-url-full-cb', !!st.urlFull, (v) => api.patchSettings({ studio: { urlFull: v } }));
    bindCb('#tb-fav-cb', st.showFavicons !== false, (v) => api.patchSettings({ studio: { showFavicons: v } }));
    bindCb('#tb-titles-cb', st.showTabTitles !== false, (v) => api.patchSettings({ studio: { showTabTitles: v } }));
    bindCb('#tb-close-cb', st.tabClose === 'always', (v) => api.patchSettings({ studio: { tabClose: v ? 'always' : 'hover' } }));
    bindCb('#tb-compact-cb', !!S.compact, (v) => api.patchSettings({ compact: v }));
    bindCb('#tb-bm-cb', !!S.bookmarksBar, (v) => api.patchSettings({ bookmarksBar: v }));
    bindCb('#tb-glass-cb', !!S.glass, (v) => api.patchSettings({ glass: v }));
    bindCb('#tb-grain-cb', S.sidebarGrain !== false, (v) => api.patchSettings({ sidebarGrain: v }));
    bindCb('#tb-float-cb', S.floatingContent !== false, (v) => api.patchSettings({ floatingContent: v }));

    fillChoices($('#tb-grad-grid'), [
      ['ocean', 'Ocean'], ['workspace', 'Space'], ['titanium', 'Silver'], ['ember', 'Ember'],
      ['forest', 'Pine'], ['rose', 'Rose'], ['coastal', 'Arctic'], ['matte', 'Matte'],
    ], S.sidebarGradient || 'ocean', (v) => api.patchSettings({ sidebarGradient: v, studio: { customBgOn: false } }));

    const tbGA = $('#tb-grad-a');
    const tbGB = $('#tb-grad-b');
    const tbAng = $('#tb-grad-ang');
    const tbAngV = $('#tb-grad-ang-val');
    const tbStr = $('#tb-grad-str');
    const tbStrV = $('#tb-grad-str-val');
    if (tbGA && tbGB) {
      tbGA.value = S.sidebarGradA || '#2c62b2';
      tbGB.value = S.sidebarGradB || '#1c4c70';
      const applyTbGrad = () => api.patchSettings({
        sidebarGradient: 'custom',
        sidebarGradA: tbGA.value,
        sidebarGradB: tbGB.value,
        sidebarGradAngle: Number(tbAng?.value ?? 155),
        studio: { customBgOn: false },
      });
      const useBtn = $('#tb-use-grad');
      if (useBtn) useBtn.onclick = applyTbGrad;
      tbGA.onchange = applyTbGrad;
      tbGB.onchange = applyTbGrad;
    }
    if (tbAng && tbAngV) {
      tbAng.value = S.sidebarGradAngle ?? 155;
      tbAngV.textContent = `${tbAng.value}°`;
      tbAng.oninput = () => { tbAngV.textContent = `${tbAng.value}°`; };
      tbAng.onchange = () => api.patchSettings({ sidebarGradAngle: Number(tbAng.value) });
    }
    if (tbStr && tbStrV) {
      const pct = Math.round((S.sidebarGradStrength ?? 0.9) * 100);
      tbStr.value = Math.max(20, Math.min(100, pct));
      tbStrV.textContent = `${tbStr.value}%`;
      tbStr.oninput = () => { tbStrV.textContent = `${tbStr.value}%`; };
      tbStr.onchange = () => api.patchSettings({ sidebarGradStrength: Number(tbStr.value) / 100 });
    }

    // 3) Style Tab
    const crVal = $('#card-rad-val');
    crR.value = S.home.cardRadius ?? 17;
    crVal.textContent = `${crR.value}px`;
    crR.oninput = () => { document.documentElement.style.setProperty('--card-r', `${crR.value}px`); crVal.textContent = `${crR.value}px`; };
    crR.onchange = () => api.patchSettings({ home: { cardRadius: Number(crR.value) } });

    const coR = $('#card-op-range');
    const coVal = $('#card-op-val');
    coR.value = S.home.cardOpacity ?? 72;
    coVal.textContent = `${coR.value}%`;
    coR.oninput = () => { document.documentElement.style.setProperty('--card-op', `${coR.value}%`); coVal.textContent = `${coR.value}%`; };
    coR.onchange = () => api.patchSettings({ home: { cardOpacity: Number(coR.value) } });

    const cbR = $('#card-blur-range');
    const cbVal = $('#card-blur-val');
    if (cbR && cbVal) {
      cbR.value = S.home.cardBlur ?? 20;
      cbVal.textContent = `${cbR.value}px`;
      cbR.oninput = () => { document.documentElement.style.setProperty('--card-blur', `${cbR.value}px`); cbVal.textContent = `${cbR.value}px`; };
      cbR.onchange = () => api.patchSettings({ home: { cardBlur: Number(cbR.value) } });
    }
    const cgR = $('#card-glow-range');
    const cgVal = $('#card-glow-val');
    if (cgR && cgVal) {
      cgR.value = S.home.cardBorderGlow ?? 0;
      cgVal.textContent = `${cgR.value}%`;
      cgR.oninput = () => { document.documentElement.style.setProperty('--card-border-glow', String(cgR.value)); cgVal.textContent = `${cgR.value}%`; };
      cgR.onchange = () => api.patchSettings({ home: { cardBorderGlow: Number(cgR.value) } });
    }
    fillChoices($('#card-hover-grid'), [
      ['lift', 'Lift'], ['glow', 'Glow'], ['tilt', '3D Tilt'],
      ['scale', 'Zoom'], ['none', 'Static'],
    ], S.home.cardHover || 'lift', (v) => api.patchSettings({ home: { cardHover: v } }));

    const txtCol = $('#home-txt-col');
    const cardCol = $('#home-card-col');
    txtCol.value = S.home.customTextColor || '#f4f4f6';
    cardCol.value = S.home.customCardColor || '#181a22';
    txtCol.onchange = () => api.patchSettings({ home: { customTextOn: true, customTextColor: txtCol.value } });
    cardCol.onchange = () => api.patchSettings({ home: { customCardOn: true, customCardColor: cardCol.value } });
    $('#btn-clear-cols').onclick = () => api.patchSettings({ home: { customTextOn: false, customCardOn: false } });

    fillChoices($('#font-grid'), [
      ['system', 'System'], ['editorial', 'Serif'], ['mono', 'Mono'],
      ['rounded', 'Rounded'], ['geometric', 'Geometric'], ['condensed', 'Poster'],
    ], S.home.font || 'system', (v) => api.patchSettings({ home: { font: v, customFont: '' } }));

    const cFont = $('#custom-font-in');
    cFont.value = S.home.customFont || '';
    cFont.onchange = () => api.patchSettings({ home: { font: cFont.value.trim() ? 'custom' : 'system', customFont: cFont.value.trim() } });

    fillChoices($('#sc-style-grid'), [
      ['squircle', 'Squircle'], ['circle', 'Circle'], ['square', 'Square'],
      ['pill', 'Chips'], ['minimal', 'Borderless'], ['brutal', 'Brutal'],
    ], S.home.shortcutStyle || 'squircle', (v) => api.patchSettings({ home: { shortcutStyle: v } }));

    document.querySelectorAll('#sc-size-seg button').forEach((b) => {
      b.classList.toggle('on', (S.home.shortcutSize || 'md') === b.dataset.v);
      b.onclick = () => api.patchSettings({ home: { shortcutSize: b.dataset.v } });
    });

    fillChoices($('#sc-cols-grid'), [
      ['auto', 'Auto'], ['4', '4 / row'], ['6', '6 / row'], ['8', '8 / row'], ['10', '10 / row'],
    ], String(S.home.shortcutCols || 'auto'), (v) => api.patchSettings({ home: { shortcutCols: v } }));

    fillChoices($('#sc-hover-grid'), [
      ['pop', 'Grow & Pop'], ['lift', 'Lift'], ['tilt', 'Tilt'],
      ['glow', 'Glow'], ['none', 'Static'],
    ], S.home.shortcutHover || 'pop', (v) => api.patchSettings({ home: { shortcutHover: v } }));

    const scLbl = $('#sc-labels-cb');
    scLbl.checked = S.home.shortcutLabels !== false;
    scLbl.onchange = () => api.patchSettings({ home: { shortcutLabels: scLbl.checked } });

    const cssIn = $('#home-css-in');
    cssIn.value = S.home.customCss || '';
    cssIn.onchange = () => api.patchSettings({ home: { customCss: cssIn.value } });

    // 4) Backdrop Tab (Wallpapers + Custom 2-Color Gradient + Effects)
    const activeWp = ALL_WPS.some((x) => x.id === S.home.wallpaper) ? S.home.wallpaper : 'silk';
    const fillGrid = (el, list) => {
      el.innerHTML = '';
      list.forEach((wp) => {
        const b = document.createElement('button');
        b.className = 'wp-swatch' + (activeWp === wp.id && S.home.wallpaper !== 'custom' && S.home.wallpaper !== 'gradient' ? ' sel' : '');
        b.style.background = wp.bg;
        b.textContent = wp.label;
        b.onclick = () => api.patchSettings({ home: { wallpaper: wp.id, wallpaperUrl: '' }, studio: { videoWallpaperUrl: '' } });
        el.append(b);
      });
    };
    fillGrid($('#wp-anim-grid'), ANIM_WPS);
    fillGrid($('#wp-static-grid'), STATIC_WPS);

    const colA = $('#bg-col-a');
    const colB = $('#bg-col-b');
    const colC = $('#bg-col-c');
    const angR = $('#bg-angle-range');
    const angVal = $('#bg-angle-val');
    colA.value = S.home.bgColorA || '#131722';
    colB.value = S.home.bgColorB || '#090b10';
    if (colC) colC.value = S.home.bgColorC || '#1e3a8a';
    angR.value = S.home.bgAngle ?? 145;
    angVal.textContent = `${angR.value}°`;
    let curGradType = S.home.bgGradType || 'linear';
    const applyGrad = (typeOverride) => api.patchSettings({
      home: {
        wallpaper: 'gradient',
        wallpaperUrl: '',
        bgGradType: typeOverride || curGradType,
        bgColorA: colA.value,
        bgColorB: colB.value,
        bgColorC: colC?.value || '#1e3a8a',
        bgAngle: Number(angR.value),
      },
      studio: { videoWallpaperUrl: '' },
    });
    document.querySelectorAll('#grad-type-seg button').forEach((b) => {
      b.classList.toggle('on', curGradType === b.dataset.v);
      b.onclick = () => { curGradType = b.dataset.v; applyGrad(b.dataset.v); };
    });
    $('#btn-use-grad').onclick = () => applyGrad();
    angR.oninput = () => { angVal.textContent = `${angR.value}°`; };
    angR.onchange = () => applyGrad();

    const vigR = $('#vig-range');
    const vigVal = $('#vig-val');
    vigR.value = S.home.vignette ?? 0;
    vigVal.textContent = `${Math.round(parseFloat(vigR.value) * 100)}%`;
    vigR.oninput = () => { document.documentElement.style.setProperty('--vig', vigR.value); vigVal.textContent = `${Math.round(parseFloat(vigR.value) * 100)}%`; };
    vigR.onchange = () => api.patchSettings({ home: { vignette: parseFloat(vigR.value) } });

    const hueR = $('#hue-range');
    const hueVal = $('#hue-val');
    hueR.value = S.home.bgHue ?? 0;
    hueVal.textContent = `${hueR.value}°`;
    hueR.oninput = () => { hueVal.textContent = `${hueR.value}°`; };
    hueR.onchange = () => api.patchSettings({ home: { bgHue: Number(hueR.value) } });

    const satR = $('#sat-range');
    const satVal = $('#sat-val');
    satR.value = S.home.bgSat ?? 100;
    satVal.textContent = `${satR.value}%`;
    satR.oninput = () => { satVal.textContent = `${satR.value}%`; };
    satR.onchange = () => api.patchSettings({ home: { bgSat: Number(satR.value) } });

    const spdR = $('#bg-speed-range');
    const spdVal = $('#bg-speed-val');
    if (spdR && spdVal) {
      spdR.value = S.home.bgSpeed ?? 100;
      spdVal.textContent = Number(spdR.value) === 0 ? 'Paused' : `${spdR.value}%`;
      spdR.oninput = () => {
        spdVal.textContent = Number(spdR.value) === 0 ? 'Paused' : `${spdR.value}%`;
        window.fluxBg?.setSpeed?.(Number(spdR.value) / 100);
      };
      spdR.onchange = () => api.patchSettings({ home: { bgSpeed: Number(spdR.value) } });
    }
    const brR = $('#bg-bright-range');
    const brVal = $('#bg-bright-val');
    if (brR && brVal) {
      brR.value = S.home.bgBright ?? 100;
      brVal.textContent = `${brR.value}%`;
      brR.oninput = () => { brVal.textContent = `${brR.value}%`; };
      brR.onchange = () => api.patchSettings({ home: { bgBright: Number(brR.value) } });
    }
    const ctR = $('#bg-contrast-range');
    const ctVal = $('#bg-contrast-val');
    if (ctR && ctVal) {
      ctR.value = S.home.bgContrast ?? 100;
      ctVal.textContent = `${ctR.value}%`;
      ctR.oninput = () => { ctVal.textContent = `${ctR.value}%`; };
      ctR.onchange = () => api.patchSettings({ home: { bgContrast: Number(ctR.value) } });
    }
    fillChoices($('#cursor-aura-grid'), [
      ['none', 'Off'], ['soft', 'Soft'], ['spotlight', 'Spotlight'], ['prism', 'Prism'],
    ], S.home.cursorAura || 'none', (v) => api.patchSettings({ home: { cursorAura: v } }));

    fillChoices($('#pattern-grid'), [
      ['none', 'None'], ['dots', 'Dots'], ['grid', 'Grid'],
      ['diag', 'Diagonal'], ['scan', 'Scanlines'], ['cross', 'Blueprint'],
    ], S.home.bgPattern || 'none', (v) => api.patchSettings({ home: { bgPattern: v } }));

    const grainCb = $('#grain-cb');
    grainCb.checked = !!S.home.grain;
    grainCb.onchange = () => api.patchSettings({ home: { grain: grainCb.checked } });

    document.querySelectorAll('#units-seg button').forEach((b) => {
      b.classList.toggle('on', (S.home.units || 'celsius') === b.dataset.v);
      b.onclick = () => { weatherCache = null; api.patchSettings({ home: { units: b.dataset.v } }); };
    });

    const wpUrl = $('#wp-url');
    wpUrl.value = (S.home.wallpaperUrl || '').startsWith('flux://userdata/') ? 'Local image selected' : (S.home.wallpaperUrl || '');
    const saveWp = () => {
      const u = wpUrl.value.trim();
      if (u === 'Local image selected') return;
      api.patchSettings({ home: { wallpaper: u ? 'custom' : 'silk', wallpaperUrl: u }, studio: { videoWallpaperUrl: '' } });
    };
    wpUrl.onchange = saveWp;
    wpUrl.onkeydown = (e) => { if (e.key === 'Enter') saveWp(); };
    $('#wp-pick').onclick = async () => {
      const picked = await api.pickImage?.();
      if (picked) api.patchSettings({ home: { wallpaper: 'custom', wallpaperUrl: picked }, studio: { videoWallpaperUrl: '' } });
    };
    const vidPick = $('#wp-video-pick');
    const vidClear = $('#wp-video-clear');
    const hasVideo = !!S.studio?.videoWallpaperUrl;
    if (vidPick) {
      vidPick.textContent = hasVideo ? 'Change Video Wallpaper…' : 'Choose Video Wallpaper…';
      vidPick.onclick = async () => {
        const picked = await api.pickVideo?.();
        if (picked) api.patchSettings({ studio: { videoWallpaperUrl: picked } });
      };
    }
    if (vidClear) {
      vidClear.hidden = !hasVideo;
      vidClear.onclick = () => api.patchSettings({ studio: { videoWallpaperUrl: '' } });
    }
    const studioBtn = $('#btn-open-studio');
    if (studioBtn) studioBtn.onclick = () => { openDrawer(false); api.command('panel', 'look'); };

    const dim = $('#dim-range');
    const dimVal = $('#dim-val');
    dim.value = S.home.dim ?? 0.12;
    dimVal.textContent = `${Math.round(parseFloat(dim.value) * 100)}%`;
    const applyDim = (v) => {
      const isLight = document.body.classList.contains('light');
      $('#bg-dim').style.background = isLight
        ? `rgba(255, 255, 255, ${(parseFloat(v) * 0.45).toFixed(2)})`
        : `rgba(8, 9, 12, ${v})`;
    };
    dim.oninput = () => {
      applyDim(dim.value);
      dimVal.textContent = `${Math.round(parseFloat(dim.value) * 100)}%`;
    };
    dim.onchange = () => api.patchSettings({ home: { dim: parseFloat(dim.value) } });

    const blur = $('#blur-range');
    const blurVal = $('#blur-val');
    blur.value = S.home.blur ?? 0;
    blurVal.textContent = `${blur.value}px`;
    blur.oninput = () => {
      const f = `blur(${blur.value}px)`;
      $('#bg').style.filter = f;
      $('#bg-canvas').style.filter = f;
      const vid = $('#bg-video');
      if (vid) vid.style.filter = f;
      blurVal.textContent = `${blur.value}px`;
    };
    blur.onchange = () => api.patchSettings({ home: { blur: parseInt(blur.value, 10) } });

    const accRow = $('#accent-row');
    accRow.innerHTML = '';
    ACCENTS.forEach((c) => {
      const b = document.createElement('button');
      b.className = 'accent-dot' + (S.accent === c ? ' sel' : '');
      b.style.background = c;
      b.onclick = () => api.patchSettings({ accent: c });
      accRow.append(b);
    });

    const nameIn = $('#name-in');
    nameIn.value = S.home.name || '';
    nameIn.onchange = () => api.patchSettings({ home: { name: nameIn.value.trim() } });
    nameIn.onkeydown = (e) => { if (e.key === 'Enter') nameIn.blur(); };

    const cityIn = $('#city-in');
    cityIn.value = S.home.city || '';
    cityIn.onchange = () => { weatherCache = null; api.patchSettings({ home: { city: cityIn.value.trim() } }); };
    cityIn.onkeydown = (e) => { if (e.key === 'Enter') cityIn.blur(); };

    const c24 = $('#clock24-cb');
    c24.checked = !!S.home.clock24;
    c24.onchange = () => api.patchSettings({ home: { clock24: c24.checked } });

    const cSec = $('#clocksec-cb');
    cSec.checked = !!S.home.showSeconds;
    cSec.onchange = () => api.patchSettings({ home: { showSeconds: cSec.checked } });

    document.querySelectorAll('#clock-style-seg button').forEach((b) => {
      b.classList.toggle('on', (S.home.clockStyle || 'thin') === b.dataset.style);
      b.onclick = () => api.patchSettings({ home: { clockStyle: b.dataset.style } });
    });

    const resetSc = $('#btn-reset-shortcuts');
    if (resetSc) resetSc.onclick = () => api.patchSettings({
      home: {
        shortcuts: [
          { title: 'YouTube', url: 'https://youtube.com' },
          { title: 'GitHub', url: 'https://github.com' },
          { title: 'Reddit', url: 'https://reddit.com' },
          { title: 'Wikipedia', url: 'https://wikipedia.org' },
          { title: 'Gmail', url: 'https://mail.google.com' },
          { title: 'X', url: 'https://x.com' },
          { title: 'Spotify', url: 'https://open.spotify.com' },
          { title: 'Netflix', url: 'https://netflix.com' },
        ],
      },
    });

    const toggles = $('#widget-toggles');
    toggles.innerHTML = '';
    [
      ['clock', 'Clock & Date'],
      ['search', 'Search Bar'],
      ['shortcuts', 'Shortcuts Dock'],
      ['calendar', 'Calendar'],
      ['weather', 'Weather'],
      ['news', 'Live News'],
      ['timer', 'Focus Timer (Pomodoro)'],
      ['countdown', 'Event Countdown'],
      ['habits', 'Daily Habit Tracker'],
      ['calc', 'Quick Calc & Unit Converter'],
      ['year', 'Day / Month / Year Progress'],
      ['todo', 'Quick Tasks (To-Do)'],
      ['notes', 'Scratchpad Notes'],
      ['quote', 'Daily Focus Quote'],
      ['world', 'World Clocks'],
      ['bookmarks', 'Saved Bookmarks'],
      ['stats', 'Shield Counter'],
    ].forEach(([k, label]) => {
      const row = document.createElement('label');
      row.className = 'toggle-row';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'switch';
      cb.checked = k === 'calendar' ? S.home.widgets[k] !== false : !!S.home.widgets[k];
      cb.onchange = () => api.patchSettings({ home: { widgets: { [k]: cb.checked } } });
      row.append(label, cb);
      toggles.append(row);
    });
    const rstWO = $('#btn-reset-worder');
    if (rstWO) rstWO.onclick = () => api.patchSettings({ home: { widgetOrder: [...DEFAULT_WIDGET_ORDER] } });
    if (dBody) dBody.scrollTop = savedScroll;
  }

  function apply() {
    const sysLight = matchMedia('(prefers-color-scheme: light)').matches;
    const isLight = S.theme === 'light' || (S.theme === 'system' && sysLight);
    document.body.classList.toggle('light', isLight);
    document.documentElement.style.setProperty('--accent', S.accent || '#0a84ff');
    document.documentElement.style.setProperty('--accent-2', S.studio?.accent2 || '#64d2ff');
    const cScale = Math.max(60, Math.min(180, Number(S.home?.clockScale ?? 100))) / 100;
    document.documentElement.style.setProperty('--clock-scale', cScale.toFixed(3));
    const cSpacingVal = Number(S.home?.clockSpacing ?? 0);
    if (cSpacingVal !== 0) document.documentElement.style.setProperty('--clock-spacing', `${cSpacingVal}px`);
    else document.documentElement.style.removeProperty('--clock-spacing');
    document.documentElement.style.setProperty('--clock-shadow', String(Number(S.home?.clockShadow ?? 0) || 0));
    document.documentElement.style.setProperty('--card-r', `${S.home?.cardRadius ?? 17}px`);
    document.documentElement.style.setProperty('--card-op', `${S.home?.cardOpacity ?? 72}%`);
    document.documentElement.style.setProperty('--card-blur', `${S.home?.cardBlur ?? 20}px`);
    document.documentElement.style.setProperty('--card-border-glow', String(Number(S.home?.cardBorderGlow ?? 0) || 0));
    document.documentElement.style.setProperty('--search-w', `${S.home?.searchWidth ?? 600}px`);
    document.documentElement.style.setProperty('--search-h', `${S.home?.searchHeight ?? 50}px`);
    document.documentElement.style.setProperty('--vig', String(S.home?.vignette ?? 0));
    document.body.classList.toggle('bg-grain-on', !!S.home?.grain);
    document.body.classList.toggle('search-glow-on', !!S.home?.searchGlow);

    // Interactive Cursor Aura
    const aura = S.home?.cursorAura || 'none';
    const auraEl = $('#bg-aura');
    ['soft', 'spotlight', 'prism'].forEach((k) => document.body.classList.toggle(`aura-${k}`, aura === k));
    if (auraEl) auraEl.hidden = aura === 'none';

    // Hero Brand Badge / Monogram / Photo
    const hbEl = $('#hero-badge');
    const hbMode = S.home?.heroBadge || 'none';
    if (hbEl) {
      hbEl.hidden = hbMode === 'none';
      if (hbMode === 'fray') {
        hbEl.innerHTML = `<div class="hb-emblem"><svg viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0f1117"/><path d="M22 46V24.5C22 19.5 25.5 17 30.5 17H43" fill="none" stroke="#fff" stroke-width="5.2" stroke-linecap="round"/><path d="M22 33.5c4.5-3.2 9-3.2 13.5 0s8.2 3.2 11.5 0" fill="none" stroke="#64d2ff" stroke-width="4.4" stroke-linecap="round"/></svg></div>`;
      } else if (hbMode === 'monogram') {
        hbEl.innerHTML = '';
        const pill = document.createElement('div');
        pill.className = 'hb-mono';
        pill.textContent = (S.home?.heroBadgeText || 'FRAY').slice(0, 28);
        hbEl.append(pill);
      } else if (hbMode === 'image' && S.home?.heroBadgeUrl) {
        hbEl.innerHTML = `<img class="hb-img" src="${S.home.heroBadgeUrl}" alt="" />`;
      } else if (hbMode === 'image') {
        hbEl.innerHTML = '<div class="hb-mono">Pick a photo in Studio</div>';
      }
    }

    // Page Layout, Spacing, Columns, Pattern & Custom Colors
    const lay = S.home?.layout || 'center';
    ['left', 'split', 'bottom', 'compact', 'dock', 'dashboard', 'focus'].forEach((k) => document.body.classList.toggle(`layout-${k}`, lay === k));
    const cHov = S.home?.cardHover || 'lift';
    ['lift', 'glow', 'tilt', 'scale', 'none'].forEach((k) => document.body.classList.toggle(`chov-${k}`, cHov === k));
    const scCols = String(S.home?.shortcutCols || 'auto');
    document.body.classList.toggle('sc-cols-grid', scCols !== 'auto');
    if (scCols !== 'auto') document.documentElement.style.setProperty('--sc-cols', scCols);
    const sp = S.home?.stageSpacing || 'normal';
    document.body.classList.toggle('space-tight', sp === 'tight');
    document.body.classList.toggle('space-spacious', sp === 'spacious');
    const bc = String(S.home?.bentoCols || 'auto');
    ['2', '3', '4'].forEach((k) => document.body.classList.toggle(`bcols-${k}`, bc === k));
    const pat = S.home?.bgPattern || 'none';
    ['dots', 'grid', 'diag', 'scan', 'cross'].forEach((k) => document.body.classList.toggle(`pat-${k}`, pat === k));
    document.body.classList.toggle('home-custom-txt', !!S.home?.customTextOn);
    if (S.home?.customTextOn && S.home?.customTextColor) document.documentElement.style.setProperty('--h-txt', S.home.customTextColor);
    document.body.classList.toggle('home-custom-card', !!S.home?.customCardOn);
    if (S.home?.customCardOn && S.home?.customCardColor) document.documentElement.style.setProperty('--h-card', S.home.customCardColor);

    // Top bar mode
    const tbMode = S.home?.topBarMode || 'visible';
    document.body.classList.toggle('topbar-hover', tbMode === 'hover');
    document.body.classList.toggle('topbar-hidden', tbMode === 'hidden');
    $('#corner-customize').hidden = tbMode !== 'hidden';

    // Card material
    const cMat = S.home?.cardStyle || 'glass';
    ['solid', 'outline', 'brutal', 'neumorph', 'ghost'].forEach((k) => document.body.classList.toggle(`card-${k}`, cMat === k));

    // Search style & placeholder
    const sStyle = S.home?.searchStyle || 'glass';
    ['pill', 'minimal', 'outline', 'brutal', 'terminal'].forEach((k) => document.body.classList.toggle(`search-${k}`, sStyle === k));
    searchIn.placeholder = S.home?.searchPlaceholder || (sStyle === 'terminal' ? 'enter command, url, or search query…' : 'Search the web or enter address');

    // Shortcuts style, size, hover, labels
    const scStyle = S.home?.shortcutStyle || 'squircle';
    ['circle', 'square', 'pill', 'minimal', 'brutal'].forEach((k) => document.body.classList.toggle(`sc-${k}`, scStyle === k));
    const scSize = S.home?.shortcutSize || 'md';
    document.body.classList.toggle('sc-size-sm', scSize === 'sm');
    document.body.classList.toggle('sc-size-lg', scSize === 'lg');
    const scHov = S.home?.shortcutHover || 'pop';
    ['pop', 'tilt', 'glow', 'none'].forEach((k) => document.body.classList.toggle(`sc-hover-${k}`, scHov === k));
    document.body.classList.toggle('sc-no-labels', S.home?.shortcutLabels === false);

    // Typography
    document.body.classList.toggle('custom-fg', !!S.studio?.customFgOn);
    if (S.studio?.customFgOn && S.studio?.customFg) document.documentElement.style.setProperty('--custom-fg', S.studio.customFg);
    else document.documentElement.style.removeProperty('--custom-fg');
    const fontMap = {
      system: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
      geometric: '"Avenir Next", "Inter", -apple-system, sans-serif',
      mono: '"SF Mono", ui-monospace, Menlo, monospace',
      editorial: '"New York", Georgia, "Times New Roman", serif',
      rounded: 'ui-rounded, "SF Pro Rounded", -apple-system, sans-serif',
      condensed: '"Arial Narrow", "Impact", "SF Pro Display", sans-serif',
    };
    const hFont = S.home?.font || S.studio?.uiFont || 'system';
    const customF = (S.home?.customFont || S.studio?.customFont || '').trim();
    document.body.style.fontFamily = (hFont === 'custom' && customF)
      ? `"${customF.replace(/[";{}<>]/g, '')}", -apple-system, sans-serif`
      : (fontMap[hFont] || fontMap.system);

    // Custom live CSS
    const customStyleEl = $('#home-custom-css');
    if (customStyleEl) customStyleEl.textContent = S.home?.customCss || '';

    // Backdrop
    const bg = $('#bg');
    const canvas = $('#bg-canvas');
    const vid = $('#bg-video');
    bg.className = '';
    const vidUrl = S.studio?.videoWallpaperUrl || '';
    if (vidUrl && vid) {
      window.fluxBg?.set(null);
      bg.style.backgroundImage = '';
      bg.style.background = '';
      if (vid.dataset.src !== vidUrl) {
        vid.dataset.src = vidUrl;
        vid.src = vidUrl;
        vid.play().catch(() => {});
      }
      vid.hidden = false;
    } else {
      if (vid) {
        vid.hidden = true;
        if (vid.src) { vid.pause(); vid.removeAttribute('src'); vid.dataset.src = ''; }
      }
      if (S.home.wallpaper === 'custom' && S.home.wallpaperUrl) {
        window.fluxBg?.set(null);
        bg.style.background = '';
        bg.style.backgroundImage = `url("${S.home.wallpaperUrl}")`;
      } else if (S.home.wallpaper === 'gradient') {
        window.fluxBg?.set(null);
        bg.style.backgroundImage = '';
        const gA = S.home.bgColorA || '#131722';
        const gB = S.home.bgColorB || '#090b10';
        const gC = S.home.bgColorC || '#1e3a8a';
        const gType = S.home.bgGradType || 'linear';
        if (gType === 'radial') {
          bg.style.background = `radial-gradient(circle at 35% 30%, ${gA}, ${gB} 55%, ${gC})`;
        } else if (gType === 'mesh') {
          bg.style.background = `radial-gradient(62% 58% at 18% 18%, ${gA}, transparent 68%), radial-gradient(60% 56% at 84% 26%, ${gC}, transparent 66%), radial-gradient(70% 62% at 50% 88%, ${gB}, ${gA} 100%)`;
        } else {
          bg.style.background = `linear-gradient(${S.home.bgAngle ?? 145}deg, ${gA}, ${gB})`;
        }
      } else {
        bg.style.background = '';
        bg.style.backgroundImage = '';
        const valid = ALL_WPS.some((x) => x.id === S.home.wallpaper) ? S.home.wallpaper : 'silk';
        if (window.fluxBg?.ANIMATED.includes(valid)) {
          window.fluxBg.setSpeed?.((S.home.bgSpeed ?? 100) / 100);
          window.fluxBg.set(valid);
        } else {
          window.fluxBg?.set(null);
          bg.classList.add(`wp-${valid}`);
        }
      }
    }
    const fParts = [];
    if (S.home.blur) fParts.push(`blur(${S.home.blur}px)`);
    if (S.home.bgHue) fParts.push(`hue-rotate(${S.home.bgHue}deg)`);
    if (S.home.bgSat !== undefined && Number(S.home.bgSat) !== 100) fParts.push(`saturate(${S.home.bgSat}%)`);
    if (S.home.bgBright !== undefined && Number(S.home.bgBright) !== 100) fParts.push(`brightness(${S.home.bgBright}%)`);
    if (S.home.bgContrast !== undefined && Number(S.home.bgContrast) !== 100) fParts.push(`contrast(${S.home.bgContrast}%)`);
    const bgFilter = fParts.join(' ');
    bg.style.filter = bgFilter;
    canvas.style.filter = bgFilter;
    if (vid) vid.style.filter = bgFilter;
    const dimNum = S.home.dim ?? 0.12;
    $('#bg-dim').style.background = isLight
      ? `rgba(255, 255, 255, ${(dimNum * 0.45).toFixed(2)})`
      : `rgba(8, 9, 12, ${dimNum})`;
    $('#sec-clock').hidden = !S.home.widgets.clock;
    $('#sec-search').hidden = !S.home.widgets.search;
    const engId = S.searchEngine === 'custom' ? 'google' : ((S.searchEngine && S.searchEngine !== 'flux') ? S.searchEngine : 'google');
    engSel.value = engId;
    $('#engine-pill-label').textContent = S.searchEngine === 'custom' ? 'Custom' : (ENGINE_LABELS[engId] || 'Google');
    renderShieldPill();
    const clockEl = $('#clock');
    const cStyle = S.home.clockStyle || 'thin';
    ['medium', 'bold', 'serif', 'mono', 'stacked', 'flip', 'neon', 'minimal-bar'].forEach((k) => clockEl.classList.toggle(`style-${k}`, cStyle === k));
    clockEl.classList.toggle('grad-text', !!S.home.clockGradient);
    updateClock();
    renderShortcuts();
    renderBento();
    buildDrawer();
  }

  // Smooth interactive cursor spotlight/aura tracking
  window.addEventListener('pointermove', (e) => {
    if (!S?.home?.cursorAura || S.home.cursorAura === 'none') return;
    document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
    document.documentElement.style.setProperty('--my', `${e.clientY}px`);
  }, { passive: true });

  api.onSettings((next) => { S = next; apply(); });
  apply();
  searchIn.focus();
})();
