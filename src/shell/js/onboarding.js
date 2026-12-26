/* Fray — Modern Native macOS Setup Assistant (Shift+Option+K to replay anytime) */
'use strict';
(() => {
  const $ = F.$;
  const wrap = $('#onboarding');
  let step = 0;
  let dir = 1;
  let showAuth = false;
  let signedInProfile = null;
  let activeWorldId = '';

  const STEPS = [
    { id: 'welcome', label: 'Welcome', icon: 'home' },
    { id: 'style', label: 'Style & Theme', icon: 'wand' },
    { id: 'layout', label: 'Layout & Backdrop', icon: 'layers' },
    { id: 'privacy', label: 'Privacy & Shield', icon: 'shield' },
    { id: 'defaults', label: 'Search & Ready', icon: 'sparkles' },
  ];

  const STARTER_WORLDS = [
    {
      id: 'arctic-silk',
      name: 'Arctic Silk',
      tag: 'Light · Left Sidebar',
      mode: 'light',
      sbBg: 'linear-gradient(165deg,#dbeafe,#f0f9ff)',
      canvasBg: 'linear-gradient(145deg,#f8fafc,#e0f2fe 55%,#f1f5f9)',
      accent: '#2563eb',
      wire: 'left',
      patch: {
        theme: 'light', accent: '#2563eb',
        sidebarTheme: 'custom', sidebarGradientA: '#dbeafe', sidebarGradientB: '#f0f9ff', sidebarGradAngle: 165,
        tabLayout: 'vertical', sidebarPos: 'left', tabShape: 'pill', tabStyle: 'clean', sidebarStyle: 'frosted',
        home: { wallpaper: 'silk', layout: 'center', clockStyle: 'thin', searchStyle: 'glass', shortcutStyle: 'squircle' },
      },
    },
    {
      id: 'nordic-aurora',
      name: 'Nordic Aurora',
      tag: 'Light · Top Tabs & Dock',
      mode: 'light',
      sbBg: 'linear-gradient(165deg,#e0f2fe,#ecfeff)',
      canvasBg: 'linear-gradient(155deg,#f0f9ff,#bae6fd 52%,#ccfbf1)',
      accent: '#0284c7',
      wire: 'top',
      patch: {
        theme: 'light', accent: '#0284c7',
        sidebarTheme: 'custom', sidebarGradientA: '#e0f2fe', sidebarGradientB: '#ecfeff', sidebarGradAngle: 165,
        tabLayout: 'horizontal', sidebarPos: 'left', tabShape: 'pill', tabStyle: 'clean', sidebarStyle: 'frosted',
        home: { wallpaper: 'aurora', layout: 'dock', clockStyle: 'thin', searchStyle: 'pill', shortcutStyle: 'squircle' },
      },
    },
    {
      id: 'warm-editorial',
      name: 'Warm Editorial',
      tag: 'Light · Right Sidebar',
      mode: 'light',
      sbBg: 'linear-gradient(165deg,#f2e4d3,#faf5ee)',
      canvasBg: 'linear-gradient(150deg,#faf6f0,#f3eadc)',
      accent: '#b45309',
      wire: 'right',
      patch: {
        theme: 'light', accent: '#b45309',
        sidebarTheme: 'custom', sidebarGradientA: '#f2e4d3', sidebarGradientB: '#faf5ee', sidebarGradAngle: 165,
        tabLayout: 'vertical', sidebarPos: 'right', tabShape: 'minimal', tabStyle: 'underline', sidebarStyle: 'frosted',
        home: { wallpaper: 'atmo', layout: 'left', clockStyle: 'serif', searchStyle: 'outline', shortcutStyle: 'pill' },
      },
    },
    {
      id: 'sakura-waves',
      name: 'Sakura Waves',
      tag: 'Light · Blush Quartz',
      mode: 'light',
      sbBg: 'linear-gradient(165deg,#fce7f3,#fdf2f8)',
      canvasBg: 'linear-gradient(145deg,#fff5f9,#fbcfe8 60%,#fdf2f8)',
      accent: '#db2777',
      wire: 'left',
      patch: {
        theme: 'light', accent: '#db2777',
        sidebarTheme: 'custom', sidebarGradientA: '#fce7f3', sidebarGradientB: '#fdf2f8', sidebarGradAngle: 165,
        tabLayout: 'vertical', sidebarPos: 'left', tabShape: 'pill', tabStyle: 'clean', sidebarStyle: 'frosted',
        home: { wallpaper: 'waves', layout: 'center', clockStyle: 'bold', clockGradient: true, searchStyle: 'pill', shortcutStyle: 'circle' },
      },
    },
    {
      id: 'obsidian-silk',
      name: 'Obsidian Silk',
      tag: 'Dark · Midnight Cobalt',
      mode: 'dark',
      sbBg: 'linear-gradient(160deg,#1e3a6e,#0b1120)',
      canvasBg: 'linear-gradient(150deg,#0f172a,#1e293b 55%,#090d16)',
      accent: '#3b82f6',
      wire: 'left',
      patch: {
        theme: 'dark', accent: '#3b82f6',
        sidebarTheme: 'gradient', sidebarGradient: 'ocean',
        tabLayout: 'vertical', sidebarPos: 'left', tabShape: 'pill', tabStyle: 'clean', sidebarStyle: 'frosted',
        home: { wallpaper: 'silk', layout: 'center', clockStyle: 'thin', clockGradient: false, searchStyle: 'glass', shortcutStyle: 'squircle' },
      },
    },
    {
      id: 'matrix-os',
      name: 'Matrix Terminal',
      tag: 'Dark · Emerald Rain',
      mode: 'dark',
      sbBg: 'linear-gradient(160deg,#064e3b,#04130f)',
      canvasBg: 'linear-gradient(155deg,#02150d,#064e3b 58%,#010a06)',
      accent: '#10b981',
      wire: 'left',
      patch: {
        theme: 'dark', accent: '#10b981',
        sidebarTheme: 'custom', sidebarGradientA: '#064e3b', sidebarGradientB: '#04130f', sidebarGradAngle: 165,
        tabLayout: 'vertical', sidebarPos: 'left', tabShape: 'minimal', tabStyle: 'clean', sidebarStyle: 'frosted',
        home: { wallpaper: 'matrix', layout: 'center', clockStyle: 'mono', clockGradient: false, searchStyle: 'terminal', shortcutStyle: 'square' },
      },
    },
  ];

  const ACCENTS = ['#2563eb', '#0284c7', '#6366f1', '#10b981', '#db2777', '#d97706', '#ef4444'];

  const ANIM_WPS = [
    ['silk', 'Silk', 'linear-gradient(145deg,#dbeafe,#93c5fd,#e0e7ff)', 'linear-gradient(145deg,#1e293b,#0f172a)'],
    ['aurora', 'Aurora', 'linear-gradient(145deg,#bae6fd,#99f6e4,#e0f2fe)', 'linear-gradient(145deg,#0f3d4c,#082032)'],
    ['waves', 'Waves', 'linear-gradient(145deg,#fbcfe8,#c4b5fd,#fdf2f8)', 'linear-gradient(145deg,#2e1065,#0f172a)'],
    ['cybernet', 'Neural', 'linear-gradient(145deg,#bbf7d0,#a7f3d0,#ecfdf5)', 'linear-gradient(145deg,#064e3b,#090d16)'],
    ['lava', 'Lava', 'linear-gradient(145deg,#ddd6fe,#fbcfe8,#ede9fe)', 'linear-gradient(145deg,#4c1d95,#1e1b4b)'],
    ['matrix', 'Matrix', 'linear-gradient(145deg,#065f46,#064e3b,#022c22)', 'linear-gradient(145deg,#064e3b,#020617)'],
    ['stars', 'Stars', 'linear-gradient(145deg,#c7d2fe,#e0e7ff,#f8fafc)', 'radial-gradient(circle at 30% 30%,#312e81,#090a14)'],
    ['atmo', 'Atmosphere', 'linear-gradient(145deg,#fde68a,#fed7aa,#faf5ee)', 'linear-gradient(145deg,#292524,#1c1917)'],
  ];

  const go = (next) => {
    const target = F.clamp(next, 0, STEPS.length - 1);
    dir = target >= step ? 1 : -1;
    step = target;
    showAuth = false;
    render();
  };

  const finish = async () => {
    wrap.classList.add('ob-leaving');
    setTimeout(async () => {
      wrap.hidden = true;
      wrap.classList.remove('ob-leaving');
      wrap.innerHTML = '';
      if (!F.settings?.onboardingDone) {
        await F.patchSettings({ onboardingDone: true });
      }
      if (signedInProfile && signedInProfile.id !== F.profileId) {
        F.native.profilesOpen?.({ profileId: signedInProfile.id });
      }
    }, 220);
  };

  function toggleRow(title, sub, checked, onChange) {
    const cb = F.h('input.sb-switch', { type: 'checkbox' });
    cb.checked = !!checked;
    cb.onchange = () => onChange(cb.checked);
    return F.h('label.ob-sw-row', {},
      F.h('div.ob-sw-copy', {},
        F.h('strong', { text: title }),
        sub ? F.h('small', { text: sub }) : null,
      ),
      cb,
    );
  }

  function buildAuthView() {
    const body = F.h('div.ob-body-inner.ob-anim-next');
    if (signedInProfile) {
      const col = signedInProfile.color || '#2563eb';
      const lightAv = F.isLightHex?.(col);
      body.append(
        F.h('div.ob-hdr', {},
          F.h('span.ob-step-tag', { text: 'PROFILE CONNECTED' }),
          F.h('h1.ob-title', { text: `Signed in as ${signedInProfile.name}` }),
          F.h('p.ob-desc', { text: signedInProfile.email || 'Your Fray profile is ready.' }),
        ),
        F.h('div.ob-signed-card', {},
          signedInProfile.avatar
            ? F.h('img.ob-signed-av', { src: signedInProfile.avatar, alt: '' })
            : F.h('span.ob-signed-av', {
              text: (signedInProfile.name || 'F')[0].toUpperCase(),
              style: { background: col, color: lightAv ? '#14151a' : '#fff' },
            }),
          F.h('div.ob-signed-meta', {},
            F.h('strong', { text: signedInProfile.name }),
            F.h('small', { text: signedInProfile.firebaseSynced ? 'Cloud sync active' : 'Local profile' }),
          ),
          F.h('button.btn.sm', { text: 'Switch', onclick: () => { signedInProfile = null; render(); } }),
        ),
        F.h('div', { style: { marginTop: '4px' } },
          F.h('button.btn.primary', { text: 'Back to Setup', onclick: () => { showAuth = false; render(); } }),
        ),
      );
      return body;
    }
    const authWrap = F.h('div.ob-auth-wrap');
    if (F.renderProfileAuthView) {
      F.renderProfileAuthView({
        box: authWrap,
        initialTab: 'signup',
        compact: true,
        onBack: () => { showAuth = false; render(); },
        onSkipGuest: () => {
          showAuth = false;
          F.toast('Continuing as Guest', { icon: 'eyeoff' });
          render();
        },
        onSuccess: (prof) => {
          signedInProfile = prof;
          showAuth = false;
          F.toast(`Signed in as ${prof.name}`, { icon: 'check' });
          render();
        },
      });
    }
    body.append(authWrap);
    return body;
  }

  function buildBody(s) {
    if (showAuth) return buildAuthView();
    const body = F.h(`div.ob-body-inner.${dir >= 0 ? 'ob-anim-next' : 'ob-anim-prev'}`);
    const isLight = s.theme === 'light' || (s.theme === 'system' && matchMedia('(prefers-color-scheme: light)').matches);

    if (step === 0) {
      // Step 1 — Clean Editorial Welcome
      body.append(
        F.h('div.ob-hero', {},
          F.h('div.ob-hero-icon', { html: F.LOGO }),
          F.h('div.ob-hero-text', {},
            F.h('span.ob-step-tag', { text: '100% OPEN SOURCE · MACOS' }),
            F.h('h1.ob-hero-title', { text: 'Welcome to Fray.' }),
            F.h('p.ob-hero-sub', { text: 'Browse lighter with native ad blocking, limitless Homescreen Studio customization, and zero telemetry.' }),
          ),
        ),
        F.h('div.ob-feat-grid', {},
          [
            ['wand', 'Homescreen Studio', 'Switch between vertical sidebars, top tabs, docks, and 14 live 60fps shaders in one click.'],
            ['shield', 'Fray Shield Built In', 'Blocks ads, trackers, and cookie banners natively at the network layer — toggle per site.'],
            ['sparkles', 'Sidebar AI & Wali', 'Keep ChatGPT, Claude, or Gemini beside any tab, or preview Wali AI in Closed Beta.'],
            ['layers', 'Workspaces & Extensions', 'Separate work and personal tabs, add Chrome extensions, and play focus soundscapes.'],
          ].map(([ic, title, desc]) => F.h('div.ob-feat-card', {},
            F.h('span.ob-feat-ic', { html: F.icon(ic) }),
            F.h('strong', { text: title }),
            F.h('span', { text: desc }),
          )),
        ),
        F.h('div.ob-account-bar', {},
          F.h('div', {},
            F.h('strong', { text: signedInProfile ? `Signed in as ${signedInProfile.name}` : 'Optional: Sync or create a profile' }),
            F.h('small', { text: signedInProfile ? 'Your profile is connected.' : 'Fray works locally with zero account required — sign in only if you want profiles.' }),
          ),
          F.h('button.btn.sm', {
            text: signedInProfile ? 'Manage Profile' : 'Sign In / Create',
            onclick: () => { showAuth = true; render(); },
          }),
        ),
      );
    } else if (step === 1) {
      // Step 2 — Style & Starter Worlds (Live Preview Behind Window)
      const curTheme = s.theme || 'dark';
      const themeSeg = F.h('div.ob-seg', {},
        [
          ['light', 'Light'],
          ['dark', 'Dark'],
          ['system', 'Auto'],
        ].map(([id, label]) => F.h(`button${curTheme === id ? '.sel' : ''}`, {
          text: label,
          onclick: async () => {
            await F.patchSettings({ theme: id });
            render();
          },
        })),
      );

      const worldGrid = F.h('div.ob-world-grid', {},
        STARTER_WORLDS.map((w) => {
          const sel = activeWorldId === w.id;
          return F.h(`button.ob-world-card${sel ? '.sel' : ''}`, {
            onclick: async () => {
              activeWorldId = w.id;
              await F.patchSettings(w.patch);
              render();
            },
          },
            F.h(`div.ob-mini-win.${w.wire}`, { style: { background: w.sbBg } },
              F.h('div.ob-mini-bar', {},
                F.h('i', { style: { background: w.accent } }),
                F.h('i'),
                F.h('i'),
              ),
              F.h('div.ob-mini-canvas', { style: { background: w.canvasBg } },
                F.h('span.ob-mini-clock', { style: { background: w.mode === 'light' ? 'rgba(15,23,42,.22)' : 'rgba(255,255,255,.32)' } }),
                F.h('span.ob-mini-pill', { style: { background: w.mode === 'light' ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.16)' } }),
              ),
            ),
            F.h('div.ob-world-meta', {},
              F.h('strong', { text: w.name }),
              F.h('small', { text: w.tag }),
            ),
          );
        }),
      );

      const accRow = F.h('div.ob-acc-row', {},
        ACCENTS.map((c) => F.h(`button.ob-acc-dot${s.accent === c ? '.sel' : ''}`, {
          style: { background: c },
          onclick: async () => { await F.patchSettings({ accent: c }); render(); },
        })),
      );

      body.append(
        F.h('div.ob-hdr', {},
          F.h('span.ob-step-tag', { text: 'STEP 02 · APPEARANCE' }),
          F.h('h1.ob-title', { text: 'Choose your look' }),
          F.h('p.ob-desc', { text: 'Everything updates live behind this window — websites like Google automatically match your Light or Dark mode.' }),
        ),
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Appearance Mode' }), themeSeg),
        F.h('div.ob-field-col', {},
          F.h('span.ob-lbl', { text: '1-Click Starter Worlds' }),
          worldGrid,
        ),
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Accent Color' }), accRow),
      );
    } else if (step === 2) {
      // Step 3 — Layout & Homescreen Backdrop
      const home = s.home || {};
      const activeWp = home.wallpaper || 'silk';
      const hasVideo = !!s.studio?.videoWallpaperUrl;
      const curMode = (s.tabLayout === 'horizontal') ? 'top' : (s.sidebarPos === 'right' ? 'right' : 'left');

      const layoutCards = F.h('div.ob-layout-grid-3', {},
        [
          ['left', 'Left Sidebar', 'Vertical tabs on left', { tabLayout: 'vertical', sidebarPos: 'left' }],
          ['top', 'Top Tabs', 'Classic horizontal bar', { tabLayout: 'horizontal', sidebarPos: 'left' }],
          ['right', 'Right Sidebar', 'Editorial right rail', { tabLayout: 'vertical', sidebarPos: 'right' }],
        ].map(([id, title, sub, patch]) => F.h(`button.ob-layout-card${curMode === id ? '.sel' : ''}`, {
          onclick: async () => { await F.patchSettings(patch); render(); },
        },
          F.h(`div.ob-wire.${id}`, {},
            F.h('div.ob-wire-bar', {}, F.h('i'), F.h('i'), F.h('i')),
            F.h('div.ob-wire-page'),
          ),
          F.h('strong', { text: title }),
          F.h('small', { text: sub }),
        )),
      );

      const wpGrid = F.h('div.ob-wp-grid-4', {},
        ANIM_WPS.map(([id, label, lightBg, darkBg]) => {
          const bg = isLight ? lightBg : darkBg;
          const darkText = isLight && id !== 'matrix';
          return F.h(`button.ob-wp-chip${activeWp === id && !hasVideo ? '.sel' : ''}${darkText ? '.light-txt' : ''}`, {
            style: { background: bg },
            onclick: async () => {
              await F.patchSettings({ home: { wallpaper: id, wallpaperUrl: '' }, studio: { videoWallpaperUrl: '' } });
              render();
            },
          }, F.h('span', { text: label }));
        }),
      );

      const pickImgBtn = F.h('button.btn.sm', {
        text: activeWp === 'custom' && !hasVideo ? 'Change Photo…' : 'Photo…',
        onclick: async () => {
          const picked = await F.native.pickImage?.();
          if (picked) {
            await F.patchSettings({ home: { wallpaper: 'custom', wallpaperUrl: picked }, studio: { videoWallpaperUrl: '' } });
            F.toast('Homescreen photo applied', { icon: 'check' });
            render();
          }
        },
      });
      const pickVidBtn = F.h('button.btn.sm', {
        text: hasVideo ? 'Change Video…' : 'Video…',
        onclick: async () => {
          const picked = await F.native.pickVideo?.();
          if (picked) {
            await F.patchSettings({ studio: { videoWallpaperUrl: picked } });
            F.toast('Video wallpaper applied', { icon: 'check' });
            render();
          }
        },
      });

      const clkSeg = F.h('div.ob-seg.four', {},
        [['thin', 'Thin'], ['medium', 'Sans'], ['serif', 'Serif'], ['mono', 'Mono']].map(([id, label]) =>
          F.h(`button${(home.clockStyle || 'thin') === id ? '.sel' : ''}`, {
            text: label,
            onclick: async () => { await F.patchSettings({ home: { clockStyle: id } }); render(); },
          }),
        ),
      );

      const dockSeg = F.h('div.ob-seg.two', {},
        [['center', 'Bento Grid'], ['dock', 'Glass Dock']].map(([id, label]) =>
          F.h(`button${(home.layout || 'center') === id ? '.sel' : ''}`, {
            text: label,
            onclick: async () => { await F.patchSettings({ home: { layout: id } }); render(); },
          }),
        ),
      );

      body.append(
        F.h('div.ob-hdr', {},
          F.h('span.ob-step-tag', { text: 'STEP 03 · LAYOUT & CANVAS' }),
          F.h('h1.ob-title', { text: 'Shape your workspace' }),
          F.h('p.ob-desc', { text: 'Put tabs where you like them and pick a real-time 60fps homescreen backdrop.' }),
        ),
        layoutCards,
        F.h('div.ob-field-col', {},
          F.h('div.ob-lbl-row', {},
            F.h('span.ob-lbl', { text: 'Animated 60fps Backdrops' }),
            F.h('div.ob-btn-pair', {}, pickImgBtn, pickVidBtn),
          ),
          wpGrid,
        ),
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Homescreen Style' }), dockSeg),
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Clock Typography' }), clkSeg),
      );
    } else if (step === 3) {
      // Step 4 — Privacy, Ad Blocker & Core Settings
      const priv = s.privacy || {};
      const tabs = s.tabs || {};
      const adblockOn = priv.adblock !== false;

      const adblockCard = F.h(`div.ob-adblock-card${adblockOn ? '.on' : ''}`, {},
        F.h('div.ob-adblock-info', {},
          F.h('span.ob-adblock-ic', { html: F.icon('shield') }),
          F.h('div', {},
            F.h('strong', { text: adblockOn ? 'Fray Shield Ad Blocker is Active' : 'Fray Shield Ad Blocker is Off' }),
            F.h('small', { text: adblockOn ? 'Blocking network ads, YouTube ads, and trackers automatically.' : 'Websites can load ads and trackers normally.' }),
          ),
        ),
        F.h(`button.btn.sm${adblockOn ? '' : '.primary'}`, {
          text: adblockOn ? 'Turn Off Ad Block' : 'Turn On Ad Block',
          onclick: async () => {
            await F.patchSettings({ privacy: { adblock: !adblockOn } });
            F.toast(!adblockOn ? 'Fray Shield turned on' : 'Fray Shield turned off', { icon: 'shield' });
            render();
          },
        }),
      );

      const settingsList = F.h('div.ob-sw-group', {},
        toggleRow('Block cookie consent banners', 'Automatically hides intrusive GDPR and cookie popups.', priv.cookieBanners !== false, async (v) => {
          await F.patchSettings({ privacy: { cookieBanners: v } }); render();
        }),
        toggleRow('Fingerprint Shield & GPC', 'Protects hardware identity and sends Global Privacy Control.', priv.fingerprintShield !== false, async (v) => {
          await F.patchSettings({ privacy: { fingerprintShield: v, gpc: v } }); render();
        }),
        toggleRow('Restore workspaces on startup', 'Reopen your tabs right where you left off when Fray launches.', tabs.restoreSession !== false, async (v) => {
          await F.patchSettings({ tabs: { restoreSession: v } }); render();
        }),
        toggleRow('Auto Picture-in-Picture', 'Keep playing videos floating when you switch to another tab.', tabs.autoPip !== false, async (v) => {
          await F.patchSettings({ tabs: { autoPip: v } }); render();
        }),
        toggleRow('Show Bookmarks Bar', 'Display the frosted pill bookmarks strip below the address bar.', !!s.bookmarksBar, async (v) => {
          await F.patchSettings({ bookmarksBar: v }); render();
        }),
        toggleRow('Compact Auto-Hide Sidebar', 'Hide the sidebar until your cursor touches the window edge.', !!s.compact, async (v) => {
          await F.patchSettings({ compact: v }); render();
        }),
      );

      body.append(
        F.h('div.ob-hdr', {},
          F.h('span.ob-step-tag', { text: 'STEP 04 · PRIVACY & CONTROLS' }),
          F.h('h1.ob-title', { text: 'Private by default' }),
          F.h('p.ob-desc', { text: 'Zero telemetry, built-in ad blocking, and full control over how Fray behaves.' }),
        ),
        adblockCard,
        settingsList,
      );
    } else {
      // Step 5 — Search, Sidebar AI & Import
      const curEng = (s.searchEngine && s.searchEngine !== 'flux') ? s.searchEngine : 'google';
      const curAi = s.ai?.sidebarService || 'chatgpt';

      body.append(
        F.h('div.ob-hdr', {},
          F.h('span.ob-step-tag', { text: 'STEP 05 · FINAL TOUCHES' }),
          F.h('h1.ob-title', { text: 'You’re ready to browse' }),
          F.h('p.ob-desc', { text: 'Choose your default search engine, sidebar AI, or bring bookmarks over from another browser.' }),
        ),
        F.h('div.ob-field-col', {},
          F.h('span.ob-lbl', { text: 'Default Search Engine (auto-matches your Light/Dark mode)' }),
          F.h('div.ob-opt-grid', {},
            [['google', 'Google'], ['duckduckgo', 'DuckDuckGo'], ['brave', 'Brave Search'], ['startpage', 'Startpage']].map(([id, label]) =>
              F.h(`button.ob-opt${curEng === id ? '.sel' : ''}`, {
                html: `<span>${label}</span>${curEng === id ? F.icon('check') : ''}`,
                onclick: async () => { await F.patchSettings({ searchEngine: id }); render(); },
              }),
            ),
          ),
        ),
        F.h('div.ob-field-col', {},
          F.h('span.ob-lbl', { text: 'Sidebar AI Companion (⌘E)' }),
          F.h('div.ob-opt-grid', {},
            [['chatgpt', 'ChatGPT'], ['claude', 'Claude'], ['gemini', 'Gemini'], ['perplexity', 'Perplexity']].map(([id, label]) =>
              F.h(`button.ob-opt${curAi === id ? '.sel' : ''}`, {
                html: `<span>${label}</span>${curAi === id ? F.icon('check') : ''}`,
                onclick: async () => { await F.patchSettings({ ai: { sidebarService: id } }); render(); },
              }),
            ),
          ),
        ),
        F.h('div.ob-import-row', {},
          F.h('div', {},
            F.h('strong', { text: 'Switching from Chrome, Safari, or Arc?' }),
            F.h('small', { text: 'Import your bookmarks into Fray in one click.' }),
          ),
          F.h('button.btn.sm', {
            text: 'Import Bookmarks…',
            onclick: async () => {
              const r = await F.native.importBookmarks();
              F.toast(r?.count ? `Imported ${r.count} bookmarks` : 'No bookmarks imported', { icon: 'bookmark' });
            },
          }),
        ),
      );
    }
    return body;
  }

  function render() {
    const s = F.settings || {};
    const railSlot = wrap.querySelector('.ob-rail-slot');
    const bodySlot = wrap.querySelector('.ob-body-slot');
    const footSlot = wrap.querySelector('.ob-foot-slot');
    if (!railSlot || !bodySlot || !footSlot) return;

    railSlot.innerHTML = '';
    const brand = F.h('div.ob-brand', {},
      F.h('span.ob-mark', { html: F.LOGO }),
      F.h('div', {},
        F.h('span.ob-brand-name', { text: 'Fray' }),
        F.h('small.ob-brand-sub', { text: 'Setup Assistant' }),
      ),
    );
    const navList = F.h('nav.ob-rail-nav', {},
      STEPS.map((st, i) => {
        const isDone = i < step;
        const isOn = i === step && !showAuth;
        return F.h(`button.ob-rail-item${isOn ? '.on' : ''}${isDone ? '.done' : ''}`, {
          onclick: () => go(i),
        },
          F.h('span.ob-rail-num', { html: isDone ? F.icon('check') : `0${i + 1}` }),
          F.h('span.ob-rail-label', { text: st.label }),
        );
      }),
    );
    const railFoot = F.h('div.ob-rail-foot', {},
      F.h('button.ob-skip-btn', {
        text: step === STEPS.length - 1 ? 'Close Setup' : 'Skip Setup',
        onclick: finish,
      }),
    );
    railSlot.append(brand, navList, railFoot);

    bodySlot.innerHTML = '';
    bodySlot.append(buildBody(s));
    bodySlot.scrollTop = 0;

    footSlot.innerHTML = '';
    if (!showAuth) {
      footSlot.append(
        step > 0
          ? F.h('button.btn', { text: 'Back', onclick: () => go(step - 1) })
          : F.h('span.ob-foot-hint', { text: 'Press ⇧⌥K anytime to reopen setup' }),
        step < STEPS.length - 1
          ? F.h('button.btn.primary.ob-cta', { text: step === 0 ? 'Get Started' : 'Continue', onclick: () => go(step + 1) })
          : F.h('button.btn.primary.ob-cta', { text: 'Start Browsing', onclick: finish }),
      );
    }
  }

  function mountShell() {
    wrap.innerHTML = '';
    const sheet = F.h('div.ob-sheet', {},
      F.h('aside.ob-rail-slot'),
      F.h('div.ob-main-col', {},
        F.h('div.ob-body-slot'),
        F.h('div.ob-foot-slot'),
      ),
    );
    wrap.append(sheet);
    render();
  }

  window.addEventListener('keydown', (e) => {
    if (wrap.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); finish(); }
  });

  F.openOnboarding = () => {
    step = 0;
    dir = 1;
    showAuth = false;
    signedInProfile = null;
    wrap.hidden = false;
    mountShell();
  };

  F.on('ready', () => {
    if (!F.settings?.onboardingDone && !F.isGuest) {
      setTimeout(() => F.openOnboarding(), 320);
    }
  });
})();
