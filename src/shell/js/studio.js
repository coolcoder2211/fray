/* Fray Studio — Full Theme Engine, Total Chrome Customization, Shaders, Force Dark, Custom Cursors, Live CSS, Mods, Startup Splash, Panic Button & Resource Limiter */
'use strict';
(() => {
  // ═══════════════════ 1. CURATED THEME PRESETS (12 FULL BROWSER SKINS) ═══════════════════
  const STUDIO_THEMES = [
    {
      id: 'arctic', name: 'Arctic', desc: 'Crisp glacial daylight glass (Default)',
      theme: 'light', accent: '#0284c7', accent2: '#38bdf8', glow: 10,
      sidebarGradient: 'coastal', wallpaper: 'tide',
      swatch: 'linear-gradient(135deg,#e0f2fe,#38bdf8)',
    },
    {
      id: 'obsidian', name: 'Obsidian', desc: 'Crisp macOS Cobalt',
      theme: 'dark', accent: '#0a84ff', accent2: '#64d2ff', glow: 0,
      sidebarGradient: 'ocean', wallpaper: 'silk',
      swatch: 'linear-gradient(135deg,#0a84ff,#101726)',
    },
    {
      id: 'crimson', name: 'Crimson Pulse', desc: 'Carbon & neon crimson',
      theme: 'dark', accent: '#ff2d55', accent2: '#ff6b81', glow: 55,
      sidebarGradient: 'custom', sidebarGradA: '#7a1228', sidebarGradB: '#16090e', wallpaper: 'waves',
      swatch: 'linear-gradient(135deg,#ff2d55,#210a11)',
    },
    {
      id: 'ultraviolet', name: 'Ultraviolet', desc: 'Midnight violet glow',
      theme: 'dark', accent: '#a855f7', accent2: '#c084fc', glow: 50,
      sidebarGradient: 'custom', sidebarGradA: '#4c1d95', sidebarGradB: '#120b24', wallpaper: 'grid',
      swatch: 'linear-gradient(135deg,#a855f7,#170d2c)',
    },
    {
      id: 'cyber', name: 'Matrix', desc: 'Smooth emerald gradient & terminal rain',
      theme: 'dark', accent: '#22c55e', accent2: '#4ade80', glow: 46,
      sidebarGradient: 'custom', sidebarGradA: '#0f5132', sidebarGradB: '#07140d', wallpaper: 'matrix',
      borderFx: 'none', chromeMaterial: 'default', tabStyle: 'bracket', urlBarStyle: 'terminal',
      uiFont: 'mono', homePatch: { searchStyle: 'terminal', clockStyle: 'mono', font: 'mono', clockGradient: false },
      swatch: 'linear-gradient(135deg,#22c55e,#091c11)',
    },
    {
      id: 'vapor', name: 'Vapor Cyan', desc: 'Deep electric cyan',
      theme: 'dark', accent: '#06b6d4', accent2: '#38bdf8', glow: 45,
      sidebarGradient: 'coastal', wallpaper: 'grid',
      swatch: 'linear-gradient(135deg,#06b6d4,#0c1c28)',
    },
    {
      id: 'amber', name: 'Solar Amber', desc: 'Warm studio amber',
      theme: 'dark', accent: '#f59e0b', accent2: '#fbbf24', glow: 35,
      sidebarGradient: 'ember', wallpaper: 'atmo',
      swatch: 'linear-gradient(135deg,#f59e0b,#23150a)',
    },
    {
      id: 'rose', name: 'Rose Quartz', desc: 'Soft dusk rose',
      theme: 'dark', accent: '#f43f5e', accent2: '#fb7185', glow: 35,
      sidebarGradient: 'rose', wallpaper: 'waves',
      swatch: 'linear-gradient(135deg,#f43f5e,#210f17)',
    },
    {
      id: 'emerald', name: 'Emerald Dusk', desc: 'Deep forest jade',
      theme: 'dark', accent: '#10b981', accent2: '#34d399', glow: 30,
      sidebarGradient: 'forest', wallpaper: 'tide',
      swatch: 'linear-gradient(135deg,#10b981,#0d1c16)',
    },
    {
      id: 'graphite', name: 'Graphite Gold', desc: 'Matte charcoal & gold',
      theme: 'dark', accent: '#eab308', accent2: '#fde047', glow: 25,
      sidebarGradient: 'matte', wallpaper: 'obsidian',
      swatch: 'linear-gradient(135deg,#ca8a04,#18181b)',
    },
    {
      id: 'daylight', name: 'Arctic Light', desc: 'Pure daylight glass',
      theme: 'light', accent: '#0a84ff', accent2: '#38bdf8', glow: 0,
      sidebarGradient: 'titanium', wallpaper: 'silk',
      swatch: 'linear-gradient(135deg,#ffffff,#cbd5e1)',
    },
    {
      id: 'sakura', name: 'Sakura Mist', desc: 'Soft rose daylight',
      theme: 'light', accent: '#ec4899', accent2: '#f472b6', glow: 15,
      sidebarGradient: 'rose', wallpaper: 'waves',
      swatch: 'linear-gradient(135deg,#fce7f3,#f9a8d4)',
    },
    {
      id: 'frost', name: 'Nordic Frost', desc: 'Crisp glacial cyan',
      theme: 'light', accent: '#0284c7', accent2: '#38bdf8', glow: 15,
      sidebarGradient: 'coastal', wallpaper: 'tide',
      swatch: 'linear-gradient(135deg,#e0f2fe,#7dd3fc)',
    },
    {
      id: 'synthwave', name: "Synthwave '84", desc: 'Hot pink & neon cyan grid',
      theme: 'dark', accent: '#ff2e93', accent2: '#00f5d4', glow: 72,
      sidebarGradient: 'custom', sidebarGradA: '#5b1457', sidebarGradB: '#0c0820', wallpaper: 'grid',
      borderFx: 'neon', chromeMaterial: 'scanline', tabStyle: 'neon', urlBarStyle: 'neon',
      homePatch: { clockGradient: true, searchStyle: 'glass', clockStyle: 'medium', font: 'geometric' },
      swatch: 'linear-gradient(135deg,#ff2e93,#00f5d4)',
    },
    {
      id: 'tokyo', name: 'Tokyo Night', desc: 'Shibuya neon indigo',
      theme: 'dark', accent: '#7aa2f7', accent2: '#bb9af7', glow: 42,
      sidebarGradient: 'custom', sidebarGradA: '#1f2335', sidebarGradB: '#16161e', wallpaper: 'cybernet',
      borderFx: 'liquid', chromeMaterial: 'grid', tabStyle: 'glowbar',
      swatch: 'linear-gradient(135deg,#7aa2f7,#bb9af7)',
    },
    {
      id: 'dracula', name: 'Dracula Pro', desc: 'Vampire purple, lava & fireflies',
      theme: 'dark', accent: '#bd93f9', accent2: '#ff79c6', glow: 45,
      sidebarGradient: 'custom', sidebarGradA: '#3b2458', sidebarGradB: '#191a24', wallpaper: 'lava',
      borderFx: 'pulse', chromeMaterial: 'default', tabStyle: 'glass-pill', shellFx: 'fireflies',
      swatch: 'linear-gradient(135deg,#bd93f9,#ff79c6)',
    },
    {
      id: 'nord', name: 'Nord Aurora', desc: 'Polar arctic frost & teal',
      theme: 'dark', accent: '#88c0d0', accent2: '#a3be8c', glow: 22,
      sidebarGradient: 'custom', sidebarGradA: '#2e3440', sidebarGradB: '#1d222b', wallpaper: 'aurora',
      borderFx: 'none', chromeMaterial: 'frosted', tabStyle: 'floating',
      swatch: 'linear-gradient(135deg,#88c0d0,#2e3440)',
    },
    {
      id: 'gruvbox', name: 'Gruvbox Retro', desc: 'Warm analog amber & ochre',
      theme: 'dark', accent: '#fe8019', accent2: '#fabd2f', glow: 25,
      sidebarGradient: 'custom', sidebarGradA: '#50341e', sidebarGradB: '#1d2021', wallpaper: 'hex',
      borderFx: 'none', chromeMaterial: 'dots', tabStyle: 'outline',
      swatch: 'linear-gradient(135deg,#fe8019,#282828)',
    },
    {
      id: 'matcha', name: 'Matcha Zen', desc: 'Japanese sage & soft paper',
      theme: 'light', accent: '#3f7d58', accent2: '#80b918', glow: 8,
      sidebarGradient: 'custom', sidebarGradA: '#cfe1d5', sidebarGradB: '#e8f0ea', wallpaper: 'silk',
      borderFx: 'none', chromeMaterial: 'matte', tabStyle: 'pill',
      swatch: 'linear-gradient(135deg,#cfe1d5,#3f7d58)',
    },
    {
      id: 'solarized', name: 'Solarized Gold', desc: 'Precision deep teal & gold',
      theme: 'dark', accent: '#b58900', accent2: '#2aa198', glow: 20,
      sidebarGradient: 'custom', sidebarGradA: '#073642', sidebarGradB: '#002b36', wallpaper: 'radar',
      borderFx: 'none', chromeMaterial: 'grid', tabStyle: 'bracket',
      swatch: 'linear-gradient(135deg,#b58900,#002b36)',
    },
    {
      id: 'monochrome', name: 'E-Ink Brutal', desc: 'Stark 0px mono brutalism',
      theme: 'dark', accent: '#ffffff', accent2: '#a1a1aa', glow: 0,
      sidebarGradient: 'matte', wallpaper: 'obsidian',
      borderFx: 'brutal', chromeMaterial: 'matte', tabStyle: 'bracket', uiRadius: 0, pageRadius: 0, uiFont: 'mono',
      swatch: 'linear-gradient(135deg,#ffffff,#09090b)',
    },
  ];

  const SHADERS = [
    { id: 'none', name: 'Off', desc: 'Native untouched web rendering' },
    { id: 'crt', name: 'CRT Scanlines', desc: 'Retro phosphor scanlines & soft vignette' },
    { id: 'bloom', name: 'Cyber Bloom', desc: 'Boosted contrast & electric saturation' },
    { id: 'night', name: 'Warm Night', desc: 'Cozy amber eye-comfort screen filter' },
    { id: 'ink', name: 'Paper Ink', desc: 'Crisp high-contrast monochrome reader' },
    { id: 'matrix', name: 'Matrix Tint', desc: 'Green phosphor terminal vibe' },
    { id: 'vhs', name: 'Retro VHS', desc: 'Warm analog grain & chromatic vignette' },
    { id: 'cyber', name: 'Vapor Hue', desc: 'Surreal neon vaporwave color shift' },
    { id: 'blueprint', name: 'Blueprint', desc: 'Architect cyan blueprint tone' },
    { id: 'pastel', name: 'Soft Pastel', desc: 'Dreamy muted pastel daylight film' },
    { id: 'sepia', name: 'Vintage Film', desc: 'Classic warm sepia photography tone' },
  ];

  const FONTS = [
    { id: 'system', name: 'SF Pro', stack: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif' },
    { id: 'geometric', name: 'Geometric', stack: '"Avenir Next", "Inter", -apple-system, sans-serif' },
    { id: 'mono', name: 'Tech Mono', stack: '"SF Mono", ui-monospace, Menlo, monospace' },
    { id: 'editorial', name: 'Editorial', stack: '"New York", Georgia, "Times New Roman", serif' },
    { id: 'rounded', name: 'Rounded', stack: 'ui-rounded, "SF Pro Rounded", -apple-system, sans-serif' },
    { id: 'custom', name: 'Custom…', stack: '' },
  ];

  const PAGE_FONTS = [
    { id: 'default', name: 'Site Default', stack: '' },
    { id: 'system', name: 'SF Pro', stack: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif' },
    { id: 'mono', name: 'Mono', stack: '"SF Mono", ui-monospace, Menlo, monospace' },
    { id: 'editorial', name: 'Editorial', stack: '"New York", Georgia, serif' },
    { id: 'readable', name: 'Readable', stack: 'Verdana, "Avenir Next", -apple-system, sans-serif' },
  ];

  const CURSORS = [
    { id: 'native', name: 'Native' },
    { id: 'ring', name: 'Ring' },
    { id: 'crosshair', name: 'Crosshair' },
    { id: 'dot', name: 'Dot' },
    { id: 'neon-arrow', name: 'Neon' },
    { id: 'diamond', name: 'Diamond' },
    { id: 'target', name: 'Reticle' },
  ];

  const SHELL_FX = [
    { id: 'none', name: 'Off' },
    { id: 'snow', name: 'Snow' },
    { id: 'fireflies', name: 'Fireflies' },
    { id: 'rain', name: 'Cyber Rain' },
    { id: 'petals', name: 'Sakura' },
    { id: 'sparks', name: 'Embers' },
    { id: 'constellation', name: 'Star Web' },
  ];

  const CURSOR_TRAILS = [
    { id: 'none', name: 'Off' },
    { id: 'glow', name: 'Neon Aura' },
    { id: 'sparkle', name: 'Stardust' },
    { id: 'ribbon', name: 'Ribbon' },
    { id: 'ripple', name: 'Click Ripple' },
  ];

  const BORDER_FX = [
    { id: 'none', name: 'Clean' },
    { id: 'rainbow', name: 'RGB Chroma' },
    { id: 'pulse', name: 'Pulse Halo' },
    { id: 'neon', name: 'Cyber Neon' },
    { id: 'liquid', name: 'Liquid Dual' },
    { id: 'brutal', name: 'Brutalist' },
  ];

  const CHROME_MATERIALS = [
    { id: 'default', name: 'Default' },
    { id: 'frosted', name: 'Ultra Glass' },
    { id: 'matte', name: 'Matte' },
    { id: 'grid', name: 'Tech Grid' },
    { id: 'dots', name: 'Dot Matrix' },
    { id: 'carbon', name: 'Carbon' },
    { id: 'scanline', name: 'Scanlines' },
    { id: 'hologram', name: 'Hologram' },
  ];

  // ═══════════════════ BROWSER MORPH — 1-CLICK LOOK LIKE ANY BROWSER ═══════════════════
  const BROWSER_MORPHS = [
    {
      id: 'fray',
      name: 'Fray',
      short: 'Fray',
      tagline: 'Vertical sidebar & floating glass frame',
      accent: '#0a84ff',
      accent2: '#64d2ff',
      badge: 'Default',
      swatch: 'linear-gradient(135deg,#0a84ff,#101726)',
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><rect x="2.5" y="3" width="19" height="18" rx="4.5" stroke="currentColor" stroke-width="1.8"/><line x1="8.5" y1="3.5" x2="8.5" y2="20.5" stroke="currentColor" stroke-width="1.8"/><circle cx="5.5" cy="7.5" r="1" fill="currentColor"/></svg>',
      buildPatch: () => ({
        tabLayout: 'vertical',
        floatingContent: true,
        pageRadius: 12,
        glass: true,
        sidebarGradient: 'ocean',
        accent: '#0a84ff',
        studio: {
          browserMorph: 'fray',
          accent2: '#64d2ff',
          uiRadius: 10,
          frameGap: 8,
          tabStyle: 'pill',
          urlBarStyle: 'glass',
          urlAlign: 'left',
          glow: 0,
          borderFx: 'none',
          chromeMaterial: 'default',
          uiFont: 'system',
          customBgOn: false,
          customSurfaceOn: false,
          customFgOn: false,
        },
      }),
    },
    {
      id: 'chrome',
      name: 'Google Chrome',
      short: 'Chrome',
      tagline: 'Curved connected tabs & Material You pill omnibox',
      accent: '#1a73e8',
      accent2: '#8ab4f8',
      badge: 'Google',
      swatch: 'linear-gradient(135deg,#4285f4,#34a853 50%,#fbbc05 78%,#ea4335)',
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><circle cx="12" cy="12" r="9.2" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3.6" fill="currentColor"/><path d="M12 8.4h8.6M8.9 13.8L4.6 6.4M15.1 13.8l-4.3 7.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
      buildPatch: () => ({
        tabLayout: 'horizontal',
        floatingContent: false,
        pageRadius: 0,
        glass: false,
        sidebarGradient: 'matte',
        accent: '#1a73e8',
        studio: {
          browserMorph: 'chrome',
          accent2: '#8ab4f8',
          uiRadius: 10,
          frameGap: 0,
          tabStyle: 'pill',
          urlBarStyle: 'pill',
          urlAlign: 'left',
          glow: 0,
          borderFx: 'none',
          chromeMaterial: 'matte',
          uiFont: 'system',
          customBgOn: false,
          customSurfaceOn: false,
          customFgOn: false,
        },
      }),
    },
    {
      id: 'opera',
      name: 'Opera',
      short: 'Opera',
      tagline: 'Left vertical icon rail & crimson top-bar tabs',
      accent: '#fa1e4e',
      accent2: '#ff5c82',
      badge: 'GX Rail',
      swatch: 'linear-gradient(135deg,#fa1e4e,#181224)',
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><ellipse cx="12" cy="12" rx="8.5" ry="9.2" stroke="currentColor" stroke-width="2.4"/><ellipse cx="12" cy="12" rx="3.4" ry="5.4" stroke="currentColor" stroke-width="1.5"/></svg>',
      buildPatch: () => ({
        theme: 'dark',
        tabLayout: 'horizontal',
        floatingContent: false,
        pageRadius: 0,
        glass: false,
        sidebarGradient: 'custom',
        sidebarGradA: '#2a0c18',
        sidebarGradB: '#100e17',
        accent: '#fa1e4e',
        studio: {
          browserMorph: 'opera',
          accent2: '#ff5c82',
          uiRadius: 6,
          frameGap: 0,
          tabStyle: 'pill',
          urlBarStyle: 'outline',
          urlAlign: 'left',
          glow: 24,
          borderFx: 'none',
          chromeMaterial: 'matte',
          uiFont: 'geometric',
          customBgOn: false,
          customSurfaceOn: false,
          customFgOn: false,
        },
      }),
    },
    {
      id: 'edge',
      name: 'Microsoft Edge',
      short: 'Edge',
      tagline: 'Fluent Mica top bar, rounded frame & Copilot pill',
      accent: '#0078d4',
      accent2: '#38bdf8',
      badge: 'Fluent',
      swatch: 'linear-gradient(135deg,#0078d4,#00b4d8 60%,#34d399)',
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M20.2 14.6A8.6 8.6 0 1 0 9.6 20.3c3.4.9 7.6.1 9.8-2.2-2.2 1.2-5.4 1.1-7.4-.6-1.8-1.5-2.1-4.1-.7-5.6 1.2-1.3 3.4-1.3 4.6-.1 1 .9 1.1 2.2.7 3.1 1.4.4 2.8.1 3.6-.3z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
      buildPatch: () => ({
        tabLayout: 'horizontal',
        floatingContent: true,
        pageRadius: 10,
        glass: true,
        sidebarGradient: 'coastal',
        accent: '#0078d4',
        studio: {
          browserMorph: 'edge',
          accent2: '#38bdf8',
          uiRadius: 8,
          frameGap: 6,
          tabStyle: 'pill',
          urlBarStyle: 'pill',
          urlAlign: 'left',
          glow: 8,
          borderFx: 'none',
          chromeMaterial: 'frosted',
          uiFont: 'system',
          customBgOn: false,
          customSurfaceOn: false,
          customFgOn: false,
        },
      }),
    },
    {
      id: 'safari',
      name: 'Apple Safari',
      short: 'Safari',
      tagline: 'Unified glass toolbar on top & full-width tab strip below',
      accent: '#007aff',
      accent2: '#5ac8fa',
      badge: 'macOS',
      swatch: 'linear-gradient(135deg,#007aff,#5ac8fa)',
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><circle cx="12" cy="12" r="9.2" stroke="currentColor" stroke-width="1.8"/><polygon points="15.8,8.2 13.4,13.4 8.2,15.8 10.6,10.6" fill="currentColor"/></svg>',
      buildPatch: () => ({
        tabLayout: 'horizontal',
        floatingContent: false,
        pageRadius: 0,
        glass: true,
        sidebarGradient: 'titanium',
        accent: '#007aff',
        studio: {
          browserMorph: 'safari',
          accent2: '#5ac8fa',
          uiRadius: 9,
          frameGap: 0,
          tabStyle: 'pill',
          urlBarStyle: 'glass',
          urlAlign: 'center',
          glow: 0,
          borderFx: 'none',
          chromeMaterial: 'frosted',
          uiFont: 'system',
          customBgOn: false,
          customSurfaceOn: false,
          customFgOn: false,
        },
      }),
    },
  ];

  F.BROWSER_MORPHS = BROWSER_MORPHS;
  F.applyBrowserMorph = async (morphId) => {
    const m = BROWSER_MORPHS.find((x) => x.id === morphId) || BROWSER_MORPHS[0];
    await F.patchSettings(m.buildPatch());
    F.toast(`Morphed browser into ${m.name}`, { icon: 'wand' });
  };

  F.STUDIO_THEMES = STUDIO_THEMES;
  F.SHADERS = SHADERS;
  F.FONTS = FONTS;
  F.PAGE_FONTS = PAGE_FONTS;
  F.CURSORS = CURSORS;
  F.SHELL_FX = SHELL_FX;
  F.CURSOR_TRAILS = CURSOR_TRAILS;
  F.BORDER_FX = BORDER_FX;
  F.CHROME_MATERIALS = CHROME_MATERIALS;

  F.applyThemePreset = async (presetId) => {
    const t = STUDIO_THEMES.find((x) => x.id === presetId);
    if (!t) return;
    const patch = {
      theme: t.theme,
      accent: t.accent,
      sidebarGradient: t.sidebarGradient,
      ...(t.sidebarGradA ? { sidebarGradA: t.sidebarGradA } : {}),
      ...(t.sidebarGradB ? { sidebarGradB: t.sidebarGradB } : {}),
      pageRadius: t.pageRadius !== undefined ? t.pageRadius : 12,
      home: {
        wallpaper: t.wallpaper,
        wallpaperUrl: '',
        searchStyle: t.homePatch?.searchStyle || 'glass',
        clockStyle: t.homePatch?.clockStyle || 'thin',
        font: t.homePatch?.font || 'system',
        clockGradient: Boolean(t.homePatch?.clockGradient),
      },
      studio: {
        preset: t.id,
        accent2: t.accent2,
        glow: t.glow,
        customBgOn: false,
        customFgOn: false,
        customSurfaceOn: false,
        videoWallpaperUrl: '',
        borderFx: t.borderFx !== undefined ? t.borderFx : 'none',
        chromeMaterial: t.chromeMaterial !== undefined ? t.chromeMaterial : 'default',
        tabStyle: t.tabStyle !== undefined ? t.tabStyle : 'pill',
        urlBarStyle: t.urlBarStyle !== undefined ? t.urlBarStyle : 'glass',
        shellFx: t.shellFx !== undefined ? t.shellFx : 'none',
        uiRadius: t.uiRadius !== undefined ? t.uiRadius : 10,
        uiFont: t.uiFont !== undefined ? t.uiFont : 'system',
      },
    };
    await F.patchSettings(patch);
    F.toast(`Applied ${t.name} theme`, { icon: 'wand' });
  };

  F.randomizeStudio = async () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const skin = pick(STUDIO_THEMES);
    const wps = ['silk', 'aurora', 'cybernet', 'warp', 'lava', 'hex', 'radar', 'waves', 'grid', 'matrix', 'stars', 'tide', 'atmo'];
    const tabs = ['pill', 'underline', 'glowbar', 'minimal', 'outline', 'glass-pill', 'neon', 'floating', 'bracket'];
    const urls = ['glass', 'solid', 'underline', 'outline', 'pill', 'neon', 'terminal'];
    const borders = ['none', 'rainbow', 'pulse', 'neon', 'liquid', 'brutal'];
    const mats = ['default', 'frosted', 'matte', 'grid', 'dots', 'carbon', 'scanline', 'hologram'];
    const fxs = ['none', 'snow', 'fireflies', 'rain', 'petals', 'sparks', 'constellation'];
    const trails = ['none', 'glow', 'sparkle', 'ribbon', 'ripple'];
    const fonts = ['system', 'geometric', 'mono', 'editorial', 'rounded'];
    await F.patchSettings({
      theme: skin.theme,
      accent: skin.accent,
      sidebarGradient: skin.sidebarGradient,
      ...(skin.sidebarGradA ? { sidebarGradA: skin.sidebarGradA } : {}),
      ...(skin.sidebarGradB ? { sidebarGradB: skin.sidebarGradB } : {}),
      pageRadius: pick([0, 6, 12, 18, 22]),
      home: { wallpaper: pick(wps), wallpaperUrl: '' },
      studio: {
        preset: skin.id,
        accent2: skin.accent2,
        glow: pick([0, 20, 45, 70]),
        customBgOn: false,
        customFgOn: false,
        customSurfaceOn: false,
        tabStyle: pick(tabs),
        urlBarStyle: pick(urls),
        borderFx: pick(borders),
        chromeMaterial: pick(mats),
        shellFx: pick(fxs),
        cursorTrail: pick(trails),
        uiFont: pick(fonts),
        uiRadius: pick([0, 6, 10, 14, 18]),
      },
    });
    F.toast(`Randomized browser → ${skin.name} remix`, { icon: 'wand' });
  };

  F.saveCurrentLook = async () => {
    const name = await F.prompt('Save Current Browser Look', {
      sub: 'Saves your complete theme, colors, material, border FX, particles, tabs, URL bar, wallpaper & typography as a 1-click preset.',
      placeholder: 'e.g. Cyber Tokyo Night',
      ok: 'Save Look',
    });
    if (!name || !name.trim()) return;
    const s = F.settings || {};
    const cfg = {
      theme: s.theme, accent: s.accent, tabLayout: s.tabLayout,
      sidebarGradient: s.sidebarGradient, sidebarGradA: s.sidebarGradA, sidebarGradB: s.sidebarGradB,
      sidebarGradAngle: s.sidebarGradAngle, sidebarGradStrength: s.sidebarGradStrength,
      sidebarDensity: s.sidebarDensity, pageRadius: s.pageRadius,
      wallpaper: s.home?.wallpaper, clockStyle: s.home?.clockStyle, clockScale: s.home?.clockScale,
      searchStyle: s.home?.searchStyle, shortcutStyle: s.home?.shortcutStyle,
      soundPack: s.audio?.soundPack,
    };
    for (const k of MOD_STUDIO_KEYS) {
      if (s.studio?.[k] !== undefined) cfg[k] = s.studio[k];
    }
    const saved = [...(s.studio?.savedLooks || [])];
    saved.unshift({ id: `look-${Date.now()}`, name: name.trim(), swatch: `linear-gradient(135deg,${s.accent || '#0a84ff'},${s.studio?.accent2 || '#64d2ff'})`, config: cfg });
    await F.patchSettings({ studio: { savedLooks: saved.slice(0, 24) } });
    F.toast(`Saved "${name.trim()}"`, { icon: 'star' });
  };

  F.resetStudio = async () => {
    const ok = await F.confirm('Reset All Visual Customizations?', {
      sub: 'Restores default Obsidian colors, layout, toolbar visibility, shaders, fonts, cursors, and custom CSS. Your bookmarks, passwords, profiles, and Fray AI stay untouched.',
      ok: 'Reset Look',
      danger: true,
    });
    if (!ok) return;
    await F.patchSettings({
      theme: 'dark',
      accent: '#0a84ff',
      tabLayout: 'vertical',
      sidebarGradient: 'ocean',
      sidebarGradA: '#2c62b2',
      sidebarGradB: '#1c4c70',
      sidebarGradAngle: 155,
      sidebarGradStrength: 0.9,
      sidebarGrain: true,
      sidebarDensity: 'default',
      sidebarWidth: 256,
      pageRadius: 12,
      glass: true,
      sidebarRight: false,
      compact: false,
      floatingContent: true,
      home: {
        wallpaper: 'silk', wallpaperUrl: '', dim: 0.15, blur: 0,
        clockStyle: 'thin', clockScale: 100, searchStyle: 'glass', shortcutStyle: 'squircle', customGreeting: '',
      },
      studio: {
        browserMorph: 'fray',
        preset: 'obsidian', accent2: '#64d2ff', glow: 0,
        customBgOn: false, customFgOn: false, customSurfaceOn: false,
        uiRadius: 10, frameGap: 8, uiScale: 100, uiFont: 'system', customFont: '',
        animSpeed: 'smooth', tabStyle: 'pill', urlBarStyle: 'glass', urlAlign: 'left', urlFull: false,
        tabClose: 'hover', showFavicons: true, showTabTitles: true,
        showNav: true, showEssentials: true, showWorkspaces: true,
        showAiBtn: true, showBrainBtn: true, showMusicBtn: true,
        showExtBtn: true, showShieldBtn: true, showProfileBtn: true,
        cursor: 'native', cursorSize: 'md', splash: false, splashText: 'FRAY',
        forceDark: false, forceDarkContrast: 100, shader: 'none', shaderIntensity: 0.65,
        pageFont: 'default', defaultZoom: 100, customShellCss: '', customPageCss: '', videoWallpaperUrl: '',
        shellFx: 'none', cursorTrail: 'none', borderFx: 'none', chromeMaterial: 'default',
        chromeBlur: 20, chromeSat: 100, chromeHue: 0, letterSpacing: 0, brandBadge: '',
      },
    });
    F.toast('Visual customizations reset to defaults', { icon: 'refresh' });
  };

  // ═══════════════════ 2. APPLY STUDIO LOOK TO SHELL & ALL WEBVIEWS ═══════════════════
  function buildCursorDataUrl(kind, color, sizeKey = 'md') {
    if (!kind || kind === 'native') return '';
    const sz = sizeKey === 'sm' ? 18 : sizeKey === 'lg' ? 32 : 24;
    const half = Math.round(sz / 2);
    const c = encodeURIComponent(color || '#0a84ff');
    if (kind === 'ring') {
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${sz}' height='${sz}' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='8' fill='none' stroke='${c}' stroke-width='2'/%3E%3Ccircle cx='12' cy='12' r='2' fill='${c}'/%3E%3C/svg%3E") ${half} ${half}, auto`;
    }
    if (kind === 'crosshair') {
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${sz}' height='${sz}' viewBox='0 0 24 24'%3E%3Cpath d='M12 2v6M12 16v6M2 12h6M16 12h6' stroke='${c}' stroke-width='2' stroke-linecap='round'/%3E%3Ccircle cx='12' cy='12' r='2' fill='${c}'/%3E%3C/svg%3E") ${half} ${half}, crosshair`;
    }
    if (kind === 'dot') {
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${sz}' height='${sz}' viewBox='0 0 20 20'%3E%3Ccircle cx='10' cy='10' r='5.5' fill='${c}' fill-opacity='0.88' stroke='%23ffffff' stroke-width='1.6'/%3E%3C/svg%3E") ${half} ${half}, auto`;
    }
    if (kind === 'neon-arrow') {
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${sz}' height='${sz}' viewBox='0 0 24 24'%3E%3Cpath d='M4 3l16 8.5-7 2-3.5 7.5z' fill='${c}' stroke='%23ffffff' stroke-width='1.7' stroke-linejoin='round'/%3E%3C/svg%3E") 3 3, auto`;
    }
    if (kind === 'diamond') {
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${sz}' height='${sz}' viewBox='0 0 24 24'%3E%3Cpolygon points='12,2 22,12 12,22 2,12' fill='${c}' fill-opacity='0.35' stroke='${c}' stroke-width='2'/%3E%3Ccircle cx='12' cy='12' r='2' fill='%23ffffff'/%3E%3C/svg%3E") ${half} ${half}, auto`;
    }
    if (kind === 'target') {
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${sz}' height='${sz}' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='9' fill='none' stroke='${c}' stroke-width='1.6' stroke-dasharray='4 3'/%3E%3Ccircle cx='12' cy='12' r='3.5' fill='none' stroke='%23ffffff' stroke-width='1.4'/%3E%3Ccircle cx='12' cy='12' r='1.3' fill='${c}'/%3E%3C/svg%3E") ${half} ${half}, crosshair`;
    }
    return '';
  }

  function resolveUiFontStack(st) {
    if (st.uiFont === 'custom' && st.customFont && st.customFont.trim()) {
      const safe = st.customFont.trim().replace(/[";{}<>]/g, '');
      return `"${safe}", -apple-system, BlinkMacSystemFont, system-ui, sans-serif`;
    }
    const fontRec = FONTS.find((f) => f.id === st.uiFont && f.stack) || FONTS[0];
    return fontRec.stack;
  }

  F.applyStudio = (s = F.settings) => {
    if (!s) return;
    const st = s.studio || {};
    const root = document.documentElement;
    const body = document.body;

    // Dual accents & ambient rim glow
    root.style.setProperty('--accent-2', st.accent2 || '#64d2ff');
    const glow = F.clamp(Number(st.glow ?? 0), 0, 100);
    root.style.setProperty('--glow-alpha', (glow / 100 * 0.48).toFixed(3));
    body.classList.toggle('glow-on', glow > 5);

    // Custom full surface colors (Base BG, Text, Surface/Cards)
    body.classList.toggle('custom-bg', !!st.customBgOn);
    if (st.customBgOn && st.customBg) {
      root.style.setProperty('--custom-bg', st.customBg);
      root.style.setProperty('--shell-bg', st.customBg);
    } else {
      root.style.removeProperty('--custom-bg');
    }

    body.classList.toggle('custom-fg', !!st.customFgOn);
    if (st.customFgOn && st.customFg) root.style.setProperty('--custom-fg', st.customFg);
    else root.style.removeProperty('--custom-fg');

    body.classList.toggle('custom-surface', !!st.customSurfaceOn);
    if (st.customSurfaceOn && st.customSurface) root.style.setProperty('--custom-surface', st.customSurface);
    else root.style.removeProperty('--custom-surface');

    // Geometry: corners, frame gap, UI scale, font
    const uiRad = F.clamp(Number(st.uiRadius ?? 10), 0, 20);
    root.style.setProperty('--ui-rad', `${uiRad}px`);
    body.classList.toggle('ui-sharp', uiRad <= 5);

    const frameGap = F.clamp(Number(st.frameGap ?? 8), 0, 20);
    root.style.setProperty('--gap', `${frameGap}px`);

    const uiScale = F.clamp(Number(st.uiScale ?? 100), 85, 125) / 100;
    root.style.setProperty('--ui-scale', uiScale.toFixed(3));
    root.style.setProperty('--ui-font', resolveUiFontStack(st));

    // Animation speed classes
    const spd = st.animSpeed || 'smooth';
    body.classList.toggle('anim-instant', spd === 'instant');
    body.classList.toggle('anim-snappy', spd === 'snappy');
    body.classList.toggle('anim-relaxed', spd === 'relaxed');

    // Tab styles & URL bar styles
    const morph = st.browserMorph || 'fray';
    for (const k of ['chrome', 'opera', 'edge', 'safari']) {
      body.classList.toggle(`morph-${k}`, morph === k && s.tabLayout === 'horizontal');
    }
    const tabSt = st.tabStyle || 'pill';
    for (const k of ['underline', 'glowbar', 'minimal', 'outline', 'glass-pill', 'neon', 'floating', 'bracket']) {
      body.classList.toggle(`tab-style-${k}`, tabSt === k);
    }
    const urlSt = st.urlBarStyle || 'glass';
    for (const k of ['solid', 'underline', 'outline', 'pill', 'neon', 'terminal']) {
      body.classList.toggle(`url-style-${k}`, urlSt === k);
    }
    // Animated Frame Border FX & Chrome Materials
    const bFx = st.borderFx || 'none';
    for (const k of ['rainbow', 'pulse', 'neon', 'liquid', 'brutal']) {
      body.classList.toggle(`border-fx-${k}`, bFx === k);
    }
    const mat = st.chromeMaterial || 'default';
    for (const k of ['frosted', 'matte', 'grid', 'dots', 'carbon', 'scanline', 'hologram']) {
      body.classList.toggle(`mat-${k}`, mat === k);
    }
    // Global Chrome Blur, Saturation, Hue Shift, Letter Spacing & Brand Watermark
    root.style.setProperty('--chrome-blur', `${F.clamp(Number(st.chromeBlur ?? 20), 0, 44)}px`);
    const cSat = F.clamp(Number(st.chromeSat ?? 100), 40, 200);
    const cHue = F.clamp(Number(st.chromeHue ?? 0), 0, 360);
    root.style.setProperty('--chrome-filter', (cSat !== 100 || cHue !== 0) ? `saturate(${cSat}%) hue-rotate(${cHue}deg)` : 'none');
    body.classList.toggle('chrome-graded', cSat !== 100 || cHue !== 0);
    const ls = F.clamp(Number(st.letterSpacing ?? 0), -2, 6);
    root.style.setProperty('--ui-ls', `${(ls * 0.01).toFixed(2)}em`);

    const badgeTxt = String(st.brandBadge || '').trim();
    let badgeEl = document.getElementById('flux-brand-badge');
    if (badgeTxt) {
      if (!badgeEl) {
        badgeEl = document.createElement('div');
        badgeEl.id = 'flux-brand-badge';
        document.body.appendChild(badgeEl);
      }
      badgeEl.textContent = badgeTxt;
    } else if (badgeEl) {
      badgeEl.remove();
    }

    // Live Ambient Shell Particles & Mouse Cursor Trail Canvas
    syncShellFxEngine(st.shellFx || 'none', st.cursorTrail || 'none', s.accent || '#0a84ff', st.accent2 || '#64d2ff');
    body.classList.toggle('url-center', st.urlAlign === 'center');
    body.classList.toggle('tab-close-always', st.tabClose === 'always');
    body.classList.toggle('hide-favicons', st.showFavicons === false);
    body.classList.toggle('hide-tab-titles', st.showTabTitles === false);

    // Granular toolbar & sidebar visibility toggles
    body.classList.toggle('hide-nav', st.showNav === false);
    body.classList.toggle('hide-essentials', st.showEssentials === false);
    body.classList.toggle('hide-workspaces', st.showWorkspaces === false);
    body.classList.toggle('hide-ai-btn', st.showAiBtn === false);
    body.classList.toggle('hide-brain-btn', st.showBrainBtn === false);
    body.classList.toggle('hide-music-btn', st.showMusicBtn === false);
    body.classList.toggle('hide-ext-btn', st.showExtBtn === false);
    body.classList.toggle('hide-shield-btn', st.showShieldBtn === false);
    body.classList.toggle('hide-profile-btn', st.showProfileBtn === false);

    // Custom Cursor
    const curVal = buildCursorDataUrl(st.cursor || 'native', s.accent || '#0a84ff', st.cursorSize || 'md');
    root.style.setProperty('--flux-cursor', curVal || 'auto');
    body.classList.toggle('custom-cursor', !!curVal);

    // Live Custom Browser Shell CSS
    let shellStyle = document.getElementById('flux-user-shell-css');
    const shellCss = String(st.customShellCss || '').trim();
    if (shellCss) {
      if (!shellStyle) {
        shellStyle = document.createElement('style');
        shellStyle.id = 'flux-user-shell-css';
        document.head.appendChild(shellStyle);
      }
      if (shellStyle.textContent !== shellCss) shellStyle.textContent = shellCss;
    } else if (shellStyle) {
      shellStyle.remove();
    }

    // Push Force Dark / Shaders / Page Font / Zoom / Mod CSS / Custom Page CSS only to visible tabs immediately (zero lag across 15 background tabs!)
    const visibleSet = new Set(F.visibleIds?.() || []);
    for (const tab of F.tabs || []) {
      if (visibleSet.size && !visibleSet.has(tab.id)) continue;
      const v = F.views.get(tab.id);
      if (v?.ready && v.wv) F.applyStudioToWebview(tab, v.wv);
    }
  };

  // ═══════════════════ 3. FORCE DARK PAGES + LIVE WEB SHADERS + GLOBAL PAGE CSS ═══════════════════
  function buildWebviewStudioCss(host) {
    const s = F.settings || {};
    const st = s.studio || {};
    const parts = [];

    // 1) Global Force Dark Pages (respects per-site allowlist & contrast slider)
    const excluded = Array.isArray(st.forceDarkExclude) && st.forceDarkExclude.includes(host);
    const forceDark = !!st.forceDark && !excluded;

    // 2) Live GPU Web Shader
    const shader = st.shader || 'none';
    const amt = F.clamp(Number(st.shaderIntensity ?? 0.65), 0.1, 1);

    const filters = [];
    if (forceDark) {
      filters.push('invert(0.92) hue-rotate(180deg)');
      const cVal = F.clamp(Number(st.forceDarkContrast ?? 100), 80, 130);
      if (cVal !== 100) filters.push(`contrast(${(cVal / 100).toFixed(2)})`);
    }
    if (shader === 'bloom') filters.push(`saturate(${(1 + amt * 0.65).toFixed(2)}) contrast(${(1 + amt * 0.16).toFixed(2)})`);
    else if (shader === 'night') filters.push(`sepia(${(amt * 0.45).toFixed(2)}) saturate(${(1 - amt * 0.15).toFixed(2)}) brightness(${(1 - amt * 0.08).toFixed(2)})`);
    else if (shader === 'ink') filters.push(`grayscale(${amt.toFixed(2)}) contrast(${(1 + amt * 0.28).toFixed(2)})`);
    else if (shader === 'matrix') filters.push(`sepia(${(amt * 0.8).toFixed(2)}) hue-rotate(72deg) saturate(${(1 + amt * 1.4).toFixed(2)}) contrast(1.06)`);
    else if (shader === 'vhs') filters.push(`contrast(${(1 + amt * 0.12).toFixed(2)}) sepia(${(amt * 0.22).toFixed(2)}) saturate(${(1 + amt * 0.25).toFixed(2)})`);
    else if (shader === 'cyber') filters.push(`hue-rotate(${Math.round(amt * 285)}deg) saturate(${(1 + amt * 0.95).toFixed(2)}) contrast(${(1 + amt * 0.14).toFixed(2)})`);
    else if (shader === 'sepia') filters.push(`sepia(${(amt * 0.85).toFixed(2)}) contrast(${(1 + amt * 0.08).toFixed(2)})`);
    else if (shader === 'contrast') filters.push(`contrast(${(1 + amt * 0.65).toFixed(2)}) saturate(${(1 + amt * 0.2).toFixed(2)})`);
    else if (shader === 'pastel') filters.push(`saturate(${(1 - amt * 0.35).toFixed(2)}) brightness(${(1 + amt * 0.08).toFixed(2)}) contrast(${(1 - amt * 0.12).toFixed(2)})`);
    else if (shader === 'blueprint') filters.push(`sepia(${(amt * 0.85).toFixed(2)}) hue-rotate(185deg) saturate(${(1 + amt * 1.6).toFixed(2)}) contrast(1.1)`);

    if (filters.length) {
      parts.push(`html { filter: ${filters.join(' ')} !important; ${forceDark ? 'background: #111215 !important;' : ''} }`);
    }
    if (forceDark) {
      parts.push('img, video, picture, canvas { filter: invert(1) hue-rotate(180deg) !important; }');
    }

    // Scanlines / Vignette Overlay for CRT & VHS shaders
    if (shader === 'crt') {
      const a1 = (0.24 * amt).toFixed(3);
      const a2 = (0.34 * amt).toFixed(3);
      parts.push(`html::after {
        content: "" !important; position: fixed !important; inset: 0 !important; z-index: 2147483646 !important;
        pointer-events: none !important;
        background:
          repeating-linear-gradient(0deg, rgba(0,0,0,${a1}) 0px, rgba(0,0,0,${a1}) 1px, transparent 1px, transparent 3px),
          radial-gradient(circle at center, transparent 58%, rgba(0,0,0,${a2}) 100%) !important;
      }`);
    } else if (shader === 'vhs') {
      const a2 = (0.32 * amt).toFixed(3);
      parts.push(`html::after {
        content: "" !important; position: fixed !important; inset: 0 !important; z-index: 2147483646 !important;
        pointer-events: none !important;
        background: radial-gradient(circle at center, transparent 52%, rgba(28,12,24,${a2}) 100%) !important;
        box-shadow: inset 2px 0 0 rgba(255,40,90,${(0.16 * amt).toFixed(2)}), inset -2px 0 0 rgba(0,220,255,${(0.16 * amt).toFixed(2)}) !important;
      }`);
    }

    // 3) Global Web Page Font Override
    if (st.pageFont && st.pageFont !== 'default') {
      const pf = PAGE_FONTS.find((x) => x.id === st.pageFont);
      if (pf?.stack) {
        parts.push(`body, p, li, a, span, div, h1, h2, h3, h4, input, button, textarea { font-family: ${pf.stack} !important; }`);
      }
    }

    // 4) Custom Cursor inside pages
    const curVal = buildCursorDataUrl(st.cursor || 'native', s.accent || '#0a84ff', st.cursorSize || 'md');
    if (curVal) {
      parts.push(`html, body { cursor: ${curVal} !important; }`);
    }

    // 5) Enabled .fluxmod Custom Page CSS
    for (const m of st.mods || []) {
      if (m?.enabled && m.config?.customCss) {
        parts.push(String(m.config.customCss));
      }
    }

    // 6) Live User Global Web Page Custom CSS
    if (st.customPageCss && String(st.customPageCss).trim()) {
      parts.push(String(st.customPageCss).trim());
    }

    return parts.join('\n').trim();
  }

  F.applyStudioToWebview = async (tab, wv) => {
    if (!tab || !wv || !/^https?:/.test(tab.url)) return;
    const host = F.hostname(tab.url);
    const css = buildWebviewStudioCss(host);
    try {
      await wv.executeJavaScript(`(() => {
        let el = document.getElementById('__flux-studio-fx');
        const css = ${JSON.stringify(css)};
        if (!css) { if (el) el.remove(); return; }
        if (!el) { el = document.createElement('style'); el.id = '__flux-studio-fx'; document.documentElement.appendChild(el); }
        if (el.textContent !== css) el.textContent = css;
      })()`);
    } catch { /* ignore */ }

    // Apply global default web zoom when user hasn't set a custom per-site zoom
    try {
      const hasHostZoom = host && F.data?.zooms && host in F.data.zooms;
      if (!hasHostZoom) {
        const dz = F.clamp(Number(F.settings?.studio?.defaultZoom ?? 100), 75, 150) / 100;
        if (wv.setZoomFactor) wv.setZoomFactor(dz);
      }
    } catch { /* ignore */ }
  };

  F.toggleForceDarkSite = async (host = F.hostname(F.activeTab()?.url)) => {
    if (!host) return F.toast('Open a webpage first', { icon: 'moon' });
    const list = [...(F.settings?.studio?.forceDarkExclude || [])];
    const idx = list.indexOf(host);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(host);
    await F.patchSettings({ studio: { forceDarkExclude: list } });
    F.toast(idx >= 0 ? `Force Dark re-enabled for ${host}` : `Excluded ${host} from Force Dark`, { icon: 'moon' });
  };

  // ═══════════════════ 4. FRAY MODS (.fluxmod BUNDLES) ═══════════════════
  const MOD_STUDIO_KEYS = [
    'browserMorph', 'accent2', 'glow', 'customBgOn', 'customBg', 'customFgOn', 'customFg', 'customSurfaceOn', 'customSurface',
    'uiRadius', 'frameGap', 'uiScale', 'uiFont', 'customFont', 'animSpeed',
    'tabStyle', 'urlBarStyle', 'urlAlign', 'urlFull', 'tabClose', 'showFavicons', 'showTabTitles',
    'showNav', 'showEssentials', 'showWorkspaces', 'showAiBtn', 'showBrainBtn', 'showMusicBtn',
    'showExtBtn', 'showShieldBtn', 'showProfileBtn',
    'cursor', 'cursorSize', 'splash', 'splashText',
    'shader', 'shaderIntensity', 'forceDark', 'forceDarkContrast', 'pageFont', 'defaultZoom',
    'customShellCss', 'customPageCss',
    'shellFx', 'cursorTrail', 'borderFx', 'chromeMaterial', 'chromeBlur', 'chromeSat', 'chromeHue', 'letterSpacing', 'brandBadge',
  ];

  // ═══════════════════ 4B. LIVE SHELL AMBIENT PARTICLES & INTERACTIVE CURSOR TRAIL ENGINE ═══════════════════
  const fxState = {
    canvas: null, ctx: null, raf: 0, w: 0, h: 0,
    shellFx: 'none', trail: 'none', a1: '10,132,255', a2: '100,210,255',
    particles: [], sparks: [], ribbon: [], ripples: [],
    mx: -999, my: -999, wired: false,
  };
  const hex2rgb = (hex) => {
    const c = String(hex || '#0a84ff').replace('#', '').trim();
    if (c.length !== 6) return '10,132,255';
    return `${parseInt(c.slice(0, 2), 16)},${parseInt(c.slice(2, 4), 16)},${parseInt(c.slice(4, 6), 16)}`;
  };
  function seedShellFxParticles() {
    fxState.particles = [];
    const { w, h, shellFx } = fxState;
    if (!w || !h || shellFx === 'none') return;
    const count = shellFx === 'rain' ? 70 : shellFx === 'constellation' ? 42 : 48;
    for (let i = 0; i < count; i++) {
      fxState.particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: shellFx === 'rain' ? -1.4 : shellFx === 'petals' ? 0.5 + Math.random() * 0.8 : (Math.random() - 0.5) * 0.7,
        vy: shellFx === 'rain' ? 9 + Math.random() * 6 : shellFx === 'sparks' ? -(0.8 + Math.random() * 1.8) : shellFx === 'snow' || shellFx === 'petals' ? 0.6 + Math.random() * 1.2 : (Math.random() - 0.5) * 0.7,
        r: shellFx === 'petals' ? 3.5 + Math.random() * 3.5 : shellFx === 'fireflies' ? 2 + Math.random() * 3 : 1.2 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }
  let fxLastFrame = 0;
  let fxFireflySprite = null;
  let fxGlowSprite = null;
  let fxSpriteKey = '';
  function ensureFxSprites(a1, a2) {
    const key = `${a1}|${a2}`;
    if (key === fxSpriteKey && fxFireflySprite) return;
    fxSpriteKey = key;
    const mk = (rgb, a0, aMid) => {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, `rgba(${rgb},${a0})`);
      if (aMid !== null) g.addColorStop(0.5, `rgba(${rgb},${aMid})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return c;
    };
    fxFireflySprite = mk(a2, 0.85, null);
    fxGlowSprite = mk(a1, 0.22, 0.08);
  }
  function tickShellFx(now) {
    if (fxState.shellFx === 'none' && fxState.trail === 'none') { fxState.raf = 0; return; }
    fxState.raf = requestAnimationFrame(tickShellFx);
    if (document.hidden) { fxLastFrame = now; return; }
    const elapsed = now - fxLastFrame;
    if (elapsed < 15.5) return;
    const dt = Math.min(2.2, elapsed / 16.67);
    fxLastFrame = now;
    const { ctx, w, h, a1, a2, shellFx, trail } = fxState;
    ensureFxSprites(a1, a2);
    ctx.clearRect(0, 0, w, h);
    const t = now * 0.001;

    if (shellFx !== 'none') {
      if (shellFx === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.beginPath();
        for (const p of fxState.particles) {
          p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 0.45) * dt;
          p.y += p.vy * dt;
          if (p.y > h + 16) { p.y = -12; p.x = Math.random() * w; }
          if (p.x > w + 16) p.x = -12;
          if (p.x < -16) p.x = w + 12;
          ctx.moveTo(p.x + p.r, p.y);
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        }
        ctx.fill();
      } else if (shellFx === 'rain') {
        ctx.strokeStyle = `rgba(${a1},0.34)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (const p of fxState.particles) {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.y > h + 16) { p.y = -12; p.x = Math.random() * w; }
          if (p.x < -16) p.x = w + 12;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4, p.y + 18);
        }
        ctx.stroke();
      } else {
        for (const p of fxState.particles) {
          p.x += (p.vx + (shellFx === 'petals' ? Math.sin(t * 1.4 + p.phase) * 0.45 : 0)) * dt;
          p.y += p.vy * dt;
          if (p.y > h + 16) { p.y = -12; p.x = Math.random() * w; }
          if (p.y < -16) { p.y = h + 12; p.x = Math.random() * w; }
          if (p.x > w + 16) p.x = -12;
          if (p.x < -16) p.x = w + 12;
          if (shellFx === 'fireflies') {
            const al = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.2 + p.phase));
            const rad = p.r * 4;
            ctx.globalAlpha = al;
            ctx.drawImage(fxFireflySprite, p.x - rad, p.y - rad, rad * 2, rad * 2);
          } else if (shellFx === 'petals') {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(t + p.phase);
            ctx.fillStyle = 'rgba(255,168,205,0.62)';
            ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          } else if (shellFx === 'sparks') {
            const al = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4 + p.phase));
            ctx.fillStyle = `rgba(${a1},${al.toFixed(2)})`;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.8, 0, Math.PI * 2); ctx.fill();
          } else if (shellFx === 'constellation') {
            const dmx = p.x - fxState.mx; const dmy = p.y - fxState.my;
            const dm2 = dmx * dmx + dmy * dmy;
            if (dm2 < 28900) {
              const dm = Math.sqrt(dm2);
              ctx.strokeStyle = `rgba(${a2},${((1 - dm / 170) * 0.55).toFixed(2)})`;
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(fxState.mx, fxState.my); ctx.stroke();
            }
            ctx.fillStyle = `rgba(${a1},0.6)`;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.85, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
    }

    if (trail === 'glow' && fxState.mx > -100) {
      ctx.drawImage(fxGlowSprite, fxState.mx - 88, fxState.my - 88, 176, 176);
    } else if (trail === 'sparkle') {
      for (let i = fxState.sparks.length - 1; i >= 0; i--) {
        const sp = fxState.sparks[i];
        sp.x += sp.vx; sp.y += sp.vy; sp.life -= 0.032;
        if (sp.life <= 0) { fxState.sparks.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(${sp.alt ? a2 : a1},${sp.life.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2); ctx.fill();
      }
    } else if (trail === 'ribbon' && fxState.ribbon.length > 1) {
      for (let i = 1; i < fxState.ribbon.length; i++) {
        const p0 = fxState.ribbon[i - 1]; const p1 = fxState.ribbon[i];
        const ratio = i / fxState.ribbon.length;
        ctx.strokeStyle = `rgba(${i % 2 ? a1 : a2},${(ratio * 0.65).toFixed(2)})`;
        ctx.lineWidth = ratio * 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      }
      if (fxState.ribbon.length > 0) fxState.ribbon.shift();
    }

    if (fxState.ripples.length) {
      for (let i = fxState.ripples.length - 1; i >= 0; i--) {
        const rp = fxState.ripples[i];
        rp.r += 3.2; rp.a -= 0.03;
        if (rp.a <= 0) { fxState.ripples.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(${a1},${rp.a.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
  function syncShellFxEngine(shellFx, trail, accent, accent2) {
    const prevFx = fxState.shellFx;
    fxState.shellFx = shellFx;
    fxState.trail = trail;
    fxState.a1 = hex2rgb(accent);
    fxState.a2 = hex2rgb(accent2);
    const active = shellFx !== 'none' || trail !== 'none';
    if (!active) {
      if (fxState.raf) { cancelAnimationFrame(fxState.raf); fxState.raf = 0; }
      if (fxState.canvas) { fxState.canvas.remove(); fxState.canvas = null; fxState.ctx = null; }
      return;
    }
    if (!fxState.canvas) {
      const c = document.createElement('canvas');
      c.id = 'flux-fx-canvas';
      document.body.appendChild(c);
      fxState.canvas = c;
      fxState.ctx = c.getContext('2d', { desynchronized: true }) || c.getContext('2d');
      const onResize = () => {
        if (!fxState.canvas) return;
        fxState.w = window.innerWidth;
        fxState.h = window.innerHeight;
        fxState.canvas.width = Math.max(1, Math.floor(fxState.w));
        fxState.canvas.height = Math.max(1, Math.floor(fxState.h));
        fxState.ctx.setTransform(1, 0, 0, 1, 0, 0);
        seedShellFxParticles();
      };
      onResize();
      if (!fxState.wired) {
        fxState.wired = true;
        window.addEventListener('resize', onResize);
        window.addEventListener('pointermove', (e) => {
          fxState.mx = e.clientX; fxState.my = e.clientY;
          if (fxState.trail === 'sparkle') {
            fxState.sparks.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 1.4, vy: (Math.random() - 0.5) * 1.4, r: 2.2 + Math.random() * 2.4, life: 1, alt: Math.random() > 0.5 });
            if (fxState.sparks.length > 48) fxState.sparks.shift();
          } else if (fxState.trail === 'ribbon') {
            fxState.ribbon.push({ x: e.clientX, y: e.clientY });
            if (fxState.ribbon.length > 22) fxState.ribbon.shift();
          }
        }, { passive: true });
        window.addEventListener('pointerdown', (e) => {
          if (fxState.trail === 'ripple') {
            fxState.ripples.push({ x: e.clientX, y: e.clientY, r: 6, a: 0.85 });
          }
        }, { passive: true });
      }
    }
    if (prevFx !== shellFx) seedShellFxParticles();
    if (!fxState.raf) fxState.raf = requestAnimationFrame(tickShellFx);
  }

  F.exportCurrentMod = async () => {
    const name = await F.prompt('Export Current Setup as Fray Mod', {
      sub: 'Packages your entire Theme, Colors, Layout, Tab/URL styles, Typography, Cursor, Sound Pack, Wallpaper, Shader & Custom CSS into a shareable .fraymod file.',
      placeholder: 'e.g. Midnight Cyber',
      ok: 'Export .fraymod',
    });
    if (!name || !name.trim()) return;
    const s = F.settings || {};
    const cfg = {
      theme: s.theme,
      accent: s.accent,
      tabLayout: s.tabLayout,
      sidebarGradient: s.sidebarGradient,
      sidebarGradA: s.sidebarGradA,
      sidebarGradB: s.sidebarGradB,
      sidebarGradAngle: s.sidebarGradAngle,
      sidebarGradStrength: s.sidebarGradStrength,
      sidebarDensity: s.sidebarDensity,
      pageRadius: s.pageRadius,
      wallpaper: s.home?.wallpaper,
      clockStyle: s.home?.clockStyle,
      clockScale: s.home?.clockScale,
      searchStyle: s.home?.searchStyle,
      shortcutStyle: s.home?.shortcutStyle,
      soundPack: s.audio?.soundPack,
      music: s.audio?.active,
    };
    for (const k of MOD_STUDIO_KEYS) {
      if (s.studio?.[k] !== undefined) cfg[k] = s.studio[k];
    }
    const mod = {
      name: name.trim(),
      author: (F.data.profiles || []).find((p) => p.id === F.profileId)?.name || 'Fray User',
      config: cfg,
    };
    const res = await F.native.modsExport?.(mod);
    if (res?.ok) F.toast(`Exported "${mod.name}.fraymod"`, { icon: 'download' });
  };

  F.applyModConfig = async (cfg) => {
    if (!cfg || typeof cfg !== 'object') return;
    const patch = {};
    for (const k of ['theme', 'accent', 'tabLayout', 'sidebarGradient', 'sidebarGradA', 'sidebarGradB', 'sidebarGradAngle', 'sidebarGradStrength', 'sidebarDensity', 'pageRadius']) {
      if (cfg[k] !== undefined) patch[k] = cfg[k];
    }
    const homePatch = {};
    for (const k of ['wallpaper', 'clockStyle', 'clockScale', 'searchStyle', 'shortcutStyle']) {
      if (cfg[k] !== undefined) homePatch[k] = cfg[k];
    }
    if (Object.keys(homePatch).length) patch.home = homePatch;
    const stPatch = {};
    for (const k of MOD_STUDIO_KEYS) {
      if (cfg[k] !== undefined) stPatch[k] = cfg[k];
    }
    if (Object.keys(stPatch).length) patch.studio = stPatch;
    if (cfg.soundPack) patch.audio = { soundPack: cfg.soundPack };
    await F.patchSettings(patch);
    if (cfg.music && cfg.music !== 'off') F.audio.play(cfg.music);
  };

  F.importModFile = async () => {
    const res = await F.native.modsImport?.();
    if (!res?.ok || !res.mod) {
      if (res?.error) F.toast(res.error, { icon: 'wand' });
      return;
    }
    const existing = F.settings?.studio?.mods || [];
    await F.patchSettings({ studio: { mods: [res.mod, ...existing] } });
    await F.applyModConfig(res.mod.config);
    F.toast(`Installed & activated mod "${res.mod.name}"`, { icon: 'wand' });
  };

  // ═══════════════════ 5. ANIMATED STARTUP SPLASH SCREEN ═══════════════════
  F.playSplash = (force = false) => {
    if (!force && !F.settings?.studio?.splash) return;
    const old = document.getElementById('flux-splash');
    if (old) old.remove();
    const word = (F.settings?.studio?.splashText || 'FRAY').trim() || 'FRAY';
    const el = F.h('div#flux-splash', {},
      F.h('div.splash-inner', {},
        F.h('div.splash-logo', { html: F.LOGO }),
        F.h('div.splash-word', { text: word }),
        F.h('div.splash-bar', {}, F.h('i')),
      ),
    );
    document.body.append(el);
    F.audio?.ui?.('startup');
    setTimeout(() => el.classList.add('out'), 950);
    setTimeout(() => el.remove(), 1400);
  };

  // ═══════════════════ 6. PANIC BUTTON (⌘⇧X / F12) ═══════════════════
  let panicState = null;
  F.isPanicActive = () => !!panicState;
  F.togglePanic = () => {
    if (panicState) {
      const st = panicState;
      panicState = null;
      document.body.classList.remove('panic-on');
      if (st.panicTabId && F.tabById(st.panicTabId)) {
        F.closeTab(st.panicTabId, { silent: true });
      }
      if (st.prevWs) F.switchWorkspace(st.prevWs);
      if (st.prevTabId && F.tabById(st.prevTabId)) F.activate(st.prevTabId);
      for (const id of st.mutedIds || []) {
        const t = F.tabById(id);
        if (t && t.muted) F.toggleMute(t);
      }
      if (st.wasMusic && st.wasMusic !== 'off') F.audio.play(st.wasMusic);
      F.toast('Restored your session', { icon: 'eye' });
      return;
    }

    const prevWs = F.activeWs;
    const prevTabId = F.activeTab()?.id || null;
    const mutedIds = [];
    for (const t of F.tabs) {
      if (!t.sleeping && (t.playing || F.settings?.panic?.muteAll !== false)) {
        if (!t.muted) {
          t.muted = true;
          try { F.viewOf(t)?.setAudioMuted(true); } catch { /* */ }
          mutedIds.push(t.id);
        }
        try {
          F.viewOf(t)?.executeJavaScript('document.querySelectorAll("video,audio").forEach(m => m.pause())');
        } catch { /* */ }
      }
    }
    const wasMusic = F.audio.isPlaying ? F.audio.current : null;
    if (wasMusic) F.audio.stop();

    const safeUrl = F.settings?.panic?.url || 'https://en.wikipedia.org/wiki/Main_Page';
    const safeTab = F.createTab(F.toUrl(safeUrl));
    panicState = { prevWs, prevTabId, panicTabId: safeTab.id, mutedIds, wasMusic };
    document.body.classList.add('panic-on');
    F.toast('Panic Mode active — press ⌘⇧X or F12 to restore', { icon: 'shield', ms: 2000 });
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'F12' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      F.togglePanic();
    }
  });

  // ═══════════════════ 7. FRAY LIMITER: REAL RAM CAP & CPU SAVER ENFORCER ═══════════════════
  let lastTrimToast = 0;
  setInterval(async () => {
    const lim = F.settings?.limiter;
    if (!lim || (!lim.ramEnabled && (!lim.cpuMode || lim.cpuMode === 'off'))) return;
    const visible = new Set(F.visibleIds());

    if (lim.cpuMode === 'eco' || lim.cpuMode === 'strict') {
      const idleMs = lim.cpuMode === 'strict' ? 2 * 60000 : 6 * 60000;
      const now = Date.now();
      let slept = 0;
      for (const t of F.tabs) {
        if (!t.sleeping && !visible.has(t.id) && !t.playing && !t.pipActive && (now - (t.lastActive || 0)) > idleMs) {
          F.sleepTab(t);
          slept++;
        }
      }
      if (slept) F.changed();
    }

    if (lim.ramEnabled && lim.ramLimitMb > 0) {
      const m = await F.native.limiterMetrics?.();
      if (!m || m.totalBrowserRamMb <= lim.ramLimitMb) return;
      const candidates = F.tabs
        .filter((t) => !t.sleeping && !visible.has(t.id) && !t.playing && !t.pipActive)
        .sort((a, b) => (a.lastActive || 0) - (b.lastActive || 0));
      if (candidates.length) {
        F.sleepTab(candidates[0]);
        F.changed();
        if (Date.now() - lastTrimToast > 20000) {
          lastTrimToast = Date.now();
          F.toast(`RAM Limiter put "${candidates[0].title.slice(0, 28)}" to sleep`, { icon: 'cpu' });
        }
      }
    }
  }, 6000);
})();
