// Flux default settings
module.exports = {
  theme: 'dark',              // dark | light | system (Silk + Blue Sidebar default)
  accent: '#0a84ff',          // crisp native macOS blue
  tabLayout: 'vertical',      // vertical | horizontal
  onboardingDone: false,
  sidebarGradient: 'ocean',   // ocean (blue) | workspace | titanium | ember | forest | rose | coastal | custom | matte
  sidebarGradA: '#2c62b2',
  sidebarGradB: '#1c4c70',
  sidebarGradAngle: 155,
  sidebarGradStrength: 0.9,
  sidebarGrain: true,
  sidebarDensity: 'default',  // compact | default | cozy
  pageRadius: 12,             // 0 | 8 | 12 | 16
  glass: true,
  sidebarRight: false,
  compact: false,
  bookmarksBar: false,
  floatingContent: true,
  sidebarWidth: 256,
  searchEngine: 'google',     // google | duckduckgo | brave | startpage | ecosia | searxng | mojeek | bing | custom
  searxUrl: 'https://searx.be',
  customSearch: '',
  suggestions: true,
  home: {
    wallpaper: 'silk',        // silk | waves | grid | matrix | atmo | stars | tide | drift | obsidian | mist | dusk | slate | sand | pine | ink | gradient | custom
    wallpaperUrl: '',
    bgColorA: '#131722',
    bgColorB: '#090b10',
    bgColorC: '#1e3a8a',
    bgGradType: 'linear',     // linear | radial | mesh
    bgAngle: 145,
    bgSpeed: 100,             // 0..200 (%)
    bgBright: 100,            // 50..150 (%)
    bgContrast: 100,          // 60..160 (%)
    cursorAura: 'none',       // none | soft | spotlight | prism
    dim: 0.15,
    blur: 0,
    vignette: 0,
    grain: false,
    bgPattern: 'none',        // none | dots | grid | diag | scan | cross
    bgHue: 0,                 // 0..360
    bgSat: 100,               // 0..200
    layout: 'center',         // center | left | split | bottom | compact | dock | dashboard | focus
    stageSpacing: 'normal',   // tight | normal | spacious
    bentoCols: 'auto',        // auto | 2 | 3 | 4
    cardStyle: 'glass',       // glass | solid | outline | brutal | neumorph | ghost
    cardRadius: 17,           // 0..32
    cardOpacity: 72,          // 0..100
    cardBlur: 20,             // 0..36
    cardBorderGlow: 0,        // 0..100
    cardHover: 'lift',        // lift | glow | tilt | scale | none
    customTextOn: false,
    customTextColor: '#f4f4f6',
    customCardOn: false,
    customCardColor: '#181a22',
    font: 'system',           // system | editorial | mono | rounded | geometric | condensed | custom
    customFont: '',
    topBarMode: 'visible',    // visible | hover | hidden
    heroBadge: 'none',        // none | fray | monogram | image
    heroBadgeText: 'FRAY',
    heroBadgeUrl: '',
    clock24: false,
    clockStyle: 'thin',       // thin | medium | bold | serif | mono | stacked | analog | flip | neon | minimal-bar
    clockScale: 100,          // 60..180 (%)
    clockSpacing: 0,          // -4..20 (px)
    clockShadow: 0,           // 0..100 (%)
    clockGradient: false,
    dateFormat: 'full',       // full | short | iso | minimal | hidden
    showGreeting: true,
    searchStyle: 'glass',     // glass | pill | minimal | outline | brutal | terminal
    searchWidth: 600,         // 360..840
    searchHeight: 50,         // 42..64
    searchGlow: false,
    searchPlaceholder: '',
    shortcutStyle: 'squircle',// squircle | circle | square | pill | minimal | brutal
    shortcutSize: 'md',       // sm | md | lg
    shortcutCols: 'auto',     // auto | 4 | 6 | 8 | 10
    shortcutHover: 'pop',     // lift | pop | tilt | glow | none
    shortcutLabels: true,
    customGreeting: '',
    customCss: '',
    showSeconds: false,
    name: '',
    city: '',
    units: 'celsius',
    savedPresets: [],
    widgetOrder: ['calendar', 'weather', 'news', 'timer', 'countdown', 'habits', 'calc', 'year', 'todo', 'notes', 'quote', 'world', 'bookmarks', 'stats'],
    widgets: { clock: true, search: true, shortcuts: true, calendar: true, weather: false, news: false, stats: true, timer: true, countdown: false, habits: false, calc: false, year: false, todo: false, notes: false, quote: false, world: false, bookmarks: false },
    order: ['weather', 'todo', 'notes', 'stats', 'quote'],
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
  ai: {
    provider: 'ollama',       // ollama | openai | gemini (for local/API mode)
    sidebarService: 'chatgpt',// chatgpt | claude | gemini | perplexity | grok | deepseek | local | custom:<id>
    customServices: [],       // { id, name, url }
    ollamaUrl: 'http://localhost:11434',
    ollamaModel: 'llama3.2',
    openaiKey: '',
    openaiModel: 'gpt-4o-mini',
    openaiBase: 'https://api.openai.com/v1',
    geminiKey: '',
    geminiModel: 'gemini-flash-latest',
    systemPrompt: '',
    pageContext: true,
  },
  privacy: {
    adblock: true,
    cosmetic: true,
    cookieBanners: true,
    gpc: true,
    httpsUpgrade: true,
    phishingGuard: true,
    blockLocalhostScan: true,
    trimReferrer: true,
    stripUrlTrackers: true,
    webrtcGuard: true,
    cleanCopy: true,
    saveHistory: true,
    fingerprintShield: true,
    cookieAutoDestruct: false,
    allowlist: [],
  },
  tabs: { sleepMinutes: 30, autoPip: true, glance: true, restoreSession: true, newTabTop: true, confirmQuitMany: false },
  reader: { paper: 'auto', font: 'serif', size: 19 },
  audio: {
    active: 'off',            // off | focus | rain | ocean | wind | vinyl | noise | custom:<id>
    volume: 0.35,
    uiSounds: false,
    soundPack: 'off',         // off | mechanical | cyber | minimal | arcade | custom
    sfxVolume: 0.55,
    keySounds: false,
    tabSounds: false,
    hoverSounds: false,
    adaptiveMusic: true,
    tracks: [],               // { id, title, src }
    customSounds: {           // { click, open, close, key, startup } -> flux://userdata/...
      click: '',
      open: '',
      close: '',
      key: '',
      startup: '',
    },
    customSoundNames: {},     // { click: 'pop.wav', ... }
  },
  studio: {
    browserMorph: 'fray',     // fray | chrome | opera | edge | safari
    preset: 'obsidian',       // 12 built-in full skins | custom
    accent2: '#64d2ff',
    glow: 0,                  // 0..100
    customBgOn: false,
    customBg: '#0c0d12',
    customFgOn: false,
    customFg: '#f4f4f6',
    customSurfaceOn: false,
    customSurface: '#181922',
    uiRadius: 10,             // 0..18
    frameGap: 8,              // 0..18
    uiScale: 100,             // 85..120 (%)
    uiFont: 'system',         // system | geometric | mono | editorial | rounded | custom
    customFont: '',
    animSpeed: 'smooth',      // instant | snappy | smooth | relaxed
    tabStyle: 'pill',         // pill | underline | glowbar | minimal | outline
    urlBarStyle: 'glass',     // glass | solid | underline | outline
    urlAlign: 'left',         // left | center
    urlFull: false,
    tabClose: 'hover',        // hover | always
    showFavicons: true,
    showTabTitles: true,
    showNav: true,
    showEssentials: true,
    showWorkspaces: true,
    showAiBtn: true,
    showBrainBtn: true,
    showMusicBtn: true,
    showExtBtn: true,
    showShieldBtn: true,
    showProfileBtn: true,
    cursor: 'native',         // native | ring | crosshair | dot
    cursorSize: 'md',         // sm | md | lg
    splash: false,
    splashText: 'FRAY',
    forceDark: false,
    forceDarkContrast: 100,   // 80..130 (%)
    forceDarkExclude: [],
    shader: 'none',           // none | crt | bloom | night | ink | matrix | vhs
    shaderIntensity: 0.65,
    pageFont: 'default',      // default | system | mono | editorial | readable
    defaultZoom: 100,         // 75..150 (%)
    customShellCss: '',
    customPageCss: '',
    mouseGestures: false,
    mods: [],                 // { id, name, author, enabled, config }
    videoWallpaperUrl: '',
    shellFx: 'none',          // none | snow | fireflies | rain | petals | sparks | constellation
    cursorTrail: 'none',      // none | glow | sparkle | ribbon | ripple
    borderFx: 'none',         // none | rainbow | pulse | neon | brutal | liquid
    chromeMaterial: 'default',// default | frosted | matte | grid | dots | carbon | scanline | hologram
    chromeBlur: 20,           // 0..40 px
    chromeSat: 100,           // 50..200 %
    chromeHue: 0,             // 0..360 deg
    letterSpacing: 0,         // -2..6
    brandBadge: '',           // custom sidebar/topbar watermark name
    savedLooks: [],           // { id, name, config }
  },
  workspaceRules: [],         // { id, domain, wsId }
  splitPresets: [],           // { id, name, urls: [] }
  keybindings: {},            // commandId -> combo string e.g. 'Cmd+Shift+M'
  limiter: {
    ramEnabled: false,
    ramLimitMb: 2048,
    cpuMode: 'off',           // off | eco | strict
    netEnabled: false,
    netKbps: 2048,            // KB/s when netEnabled is true
  },
  panic: {
    url: 'https://en.wikipedia.org/wiki/Main_Page',
    muteAll: true,
  },
  updates: {
    autoCheck: true,
    channel: 'stable',        // stable | beta
    githubRepo: 'coolcoder2211/fray',
  },
  webPanels: [],
  pinnedExtensions: [],
  firebase: {
    apiKey: 'AIzaSyBL5fwD3mgenvqABF6Bd9YCoybVQGuyoe0',
    authDomain: 'flux-browser-3847a.firebaseapp.com',
    projectId: 'flux-browser-3847a',
  },
  oauth: {
    google: { clientId: '', clientSecret: '' },
    microsoft: { clientId: '', clientSecret: '' },
    apple: { clientId: '', clientSecret: '' },
    meta: { clientId: '', clientSecret: '' },
  },
};
