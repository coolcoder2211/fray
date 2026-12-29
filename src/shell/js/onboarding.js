/* Fray — Native macOS First-Run Intro (Shift+Option+K to replay anytime) */
'use strict';
(() => {
  const $ = F.$;
  const wrap = $('#onboarding');
  let step = 0;
  let dir = 1;
  let showAuth = false;
  let signedInProfile = null;
  let activeWorldId = '';

  const TOTAL_STEPS = 4;

  const STARTER_WORLDS = [
    {
      id: 'arctic-silk',
      name: 'Arctic Silk',
      mode: 'light',
      sbBg: 'linear-gradient(165deg,#dbeafe,#f0f9ff)',
      canvasBg: 'linear-gradient(145deg,#f8fafc,#e0f2fe 58%,#f1f5f9)',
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
      name: 'Warm Paper',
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
      name: 'Sakura',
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
      name: 'Obsidian',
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
      name: 'Matrix',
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
    ['atmo', 'Warm', 'linear-gradient(145deg,#fde68a,#fed7aa,#faf5ee)', 'linear-gradient(145deg,#292524,#1c1917)'],
  ];

  const go = (next) => {
    const target = F.clamp(next, 0, TOTAL_STEPS - 1);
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
    }, 200);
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
        F.h('div.ob-hdr.center', {},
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
        F.h('div', { style: { display: 'flex', justifyContent: 'center', marginTop: '4px' } },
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
      // Step 1 — Simple, calm native macOS Welcome (no marketing cards or badges)
      body.append(
        F.h('div.ob-welcome-clean', {},
          F.h('div.ob-welcome-logo', { html: F.LOGO }),
          F.h('h1.ob-welcome-h1', { text: 'Welcome to Fray' }),
          F.h('p.ob-welcome-p', { text: 'A fast, quiet browser for your Mac. Let’s set up your look and defaults in a few clicks.' }),
          F.h('div.ob-welcome-actions', {},
            F.h('button.btn.primary.ob-start-btn', {
              text: 'Get Started',
              onclick: () => go(1),
            }),
            F.h('div.ob-welcome-links', {},
              F.h('button.ob-text-link', {
                text: 'Import bookmarks from Chrome or Safari…',
                onclick: async () => {
                  const r = await F.native.importBookmarks();
                  F.toast(r?.count ? `Imported ${r.count} bookmarks` : 'No bookmarks imported', { icon: 'bookmark' });
                },
              }),
              F.h('span.ob-sep-dot', { text: '·' }),
              F.h('button.ob-text-link', {
                text: signedInProfile ? `Profile: ${signedInProfile.name}` : 'Sign in',
                onclick: () => { showAuth = true; render(); },
              }),
            ),
          ),
        ),
      );
    } else if (step === 1) {
      // Step 2 — Pick a look (Live behind the sheet)
      const curTheme = s.theme || 'dark';
      const themeSeg = F.h('div.ob-seg', {},
        [['light', 'Light'], ['dark', 'Dark'], ['system', 'Auto']].map(([id, label]) =>
          F.h(`button${curTheme === id ? '.sel' : ''}`, {
            text: label,
            onclick: async () => { await F.patchSettings({ theme: id }); render(); },
          }),
        ),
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
                F.h('span.ob-mini-pill', { style: { background: w.mode === 'light' ? 'rgba(255,255,255,.88)' : 'rgba(255,255,255,.16)' } }),
              ),
            ),
            F.h('span.ob-world-name', { text: w.name }),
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
          F.h('h1.ob-title', { text: 'Pick a look' }),
          F.h('p.ob-desc', { text: 'Changes preview live behind this window. Websites like Google follow your Light or Dark mode.' }),
        ),
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Appearance' }), themeSeg),
        worldGrid,
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Accent' }), accRow),
      );
    } else if (step === 2) {
      // Step 3 — Tabs & Background
      const home = s.home || {};
      const activeWp = home.wallpaper || 'silk';
      const hasVideo = !!s.studio?.videoWallpaperUrl;
      const curMode = (s.tabLayout === 'horizontal') ? 'top' : (s.sidebarPos === 'right' ? 'right' : 'left');

      const layoutCards = F.h('div.ob-layout-grid-3', {},
        [
          ['left', 'Left sidebar', { tabLayout: 'vertical', sidebarPos: 'left' }],
          ['top', 'Top tabs', { tabLayout: 'horizontal', sidebarPos: 'left' }],
          ['right', 'Right sidebar', { tabLayout: 'vertical', sidebarPos: 'right' }],
        ].map(([id, title, patch]) => F.h(`button.ob-layout-card${curMode === id ? '.sel' : ''}`, {
          onclick: async () => { await F.patchSettings(patch); render(); },
        },
          F.h(`div.ob-wire.${id}`, {},
            F.h('div.ob-wire-bar', {}, F.h('i'), F.h('i'), F.h('i')),
            F.h('div.ob-wire-page'),
          ),
          F.h('strong', { text: title }),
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
        text: activeWp === 'custom' && !hasVideo ? 'Change photo…' : 'Photo…',
        onclick: async () => {
          const picked = await F.native.pickImage?.();
          if (picked) {
            await F.patchSettings({ home: { wallpaper: 'custom', wallpaperUrl: picked }, studio: { videoWallpaperUrl: '' } });
            F.toast('Homescreen photo updated', { icon: 'check' });
            render();
          }
        },
      });
      const pickVidBtn = F.h('button.btn.sm', {
        text: hasVideo ? 'Change video…' : 'Video…',
        onclick: async () => {
          const picked = await F.native.pickVideo?.();
          if (picked) {
            await F.patchSettings({ studio: { videoWallpaperUrl: picked } });
            F.toast('Video wallpaper applied', { icon: 'check' });
            render();
          }
        },
      });

      const dockSeg = F.h('div.ob-seg.two', {},
        [['center', 'Centered'], ['dock', 'Floating dock']].map(([id, label]) =>
          F.h(`button${(home.layout || 'center') === id ? '.sel' : ''}`, {
            text: label,
            onclick: async () => { await F.patchSettings({ home: { layout: id } }); render(); },
          }),
        ),
      );

      body.append(
        F.h('div.ob-hdr', {},
          F.h('h1.ob-title', { text: 'Tabs & backdrop' }),
          F.h('p.ob-desc', { text: 'Put your tab bar where it feels natural and choose a homescreen background.' }),
        ),
        layoutCards,
        F.h('div.ob-field-col', {},
          F.h('div.ob-lbl-row', {},
            F.h('span.ob-lbl', { text: 'Background' }),
            F.h('div.ob-btn-pair', {}, pickImgBtn, pickVidBtn),
          ),
          wpGrid,
        ),
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Homescreen style' }), dockSeg),
      );
    } else {
      // Step 4 — Privacy & Everyday Defaults
      const priv = s.privacy || {};
      const tabs = s.tabs || {};
      const adblockOn = priv.adblock !== false;
      const curEng = (s.searchEngine && s.searchEngine !== 'flux') ? s.searchEngine : 'google';
      const curAi = s.ai?.sidebarService || 'chatgpt';

      const adblockRow = F.h('div.ob-sw-row.ob-adblock-inline', {},
        F.h('div.ob-sw-copy', {},
          F.h('strong', { text: 'Fray Shield Ad Blocker' }),
          F.h('small', { text: adblockOn ? 'Blocking ads and trackers across sites' : 'Currently turned off' }),
        ),
        F.h(`button.btn.sm${adblockOn ? '' : '.primary'}`, {
          text: adblockOn ? 'Turn Off' : 'Turn On',
          onclick: async () => {
            await F.patchSettings({ privacy: { adblock: !adblockOn } });
            F.toast(!adblockOn ? 'Ad Blocker turned on' : 'Ad Blocker turned off', { icon: 'shield' });
            render();
          },
        }),
      );

      const settingsList = F.h('div.ob-sw-group', {},
        adblockRow,
        toggleRow('Hide cookie popups', 'Automatically dismisses cookie consent banners.', priv.cookieBanners !== false, async (v) => {
          await F.patchSettings({ privacy: { cookieBanners: v } }); render();
        }),
        toggleRow('Restore tabs on launch', 'Pick up right where you left off.', tabs.restoreSession !== false, async (v) => {
          await F.patchSettings({ tabs: { restoreSession: v } }); render();
        }),
        toggleRow('Auto Picture-in-Picture', 'Keep playing videos floating when switching tabs.', tabs.autoPip !== false, async (v) => {
          await F.patchSettings({ tabs: { autoPip: v } }); render();
        }),
        toggleRow('Show Bookmarks Bar', 'Keep pinned bookmarks visible below the address bar.', !!s.bookmarksBar, async (v) => {
          await F.patchSettings({ bookmarksBar: v }); render();
        }),
      );

      const searchSeg = F.h('div.ob-seg.four', {},
        [['google', 'Google'], ['duckduckgo', 'DDG'], ['brave', 'Brave'], ['startpage', 'Startpage']].map(([id, label]) =>
          F.h(`button${curEng === id ? '.sel' : ''}`, {
            text: label,
            onclick: async () => { await F.patchSettings({ searchEngine: id }); render(); },
          }),
        ),
      );

      const aiSeg = F.h('div.ob-seg.four', {},
        [['chatgpt', 'ChatGPT'], ['claude', 'Claude'], ['gemini', 'Gemini'], ['perplexity', 'Perplexity']].map(([id, label]) =>
          F.h(`button${curAi === id ? '.sel' : ''}`, {
            text: label,
            onclick: async () => { await F.patchSettings({ ai: { sidebarService: id } }); render(); },
          }),
        ),
      );

      body.append(
        F.h('div.ob-hdr', {},
          F.h('h1.ob-title', { text: 'Privacy & defaults' }),
          F.h('p.ob-desc', { text: 'Everything stays local on your Mac. You can change these anytime in Settings.' }),
        ),
        settingsList,
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Search' }), searchSeg),
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Sidebar AI (⌘E)' }), aiSeg),
      );
    }
    return body;
  }

  function render() {
    const s = F.settings || {};
    const topSlot = wrap.querySelector('.ob-top-slot');
    const bodySlot = wrap.querySelector('.ob-body-slot');
    const footSlot = wrap.querySelector('.ob-foot-slot');
    if (!topSlot || !bodySlot || !footSlot) return;

    topSlot.innerHTML = '';
    topSlot.append(
      F.h('span.ob-top-spacer'),
      F.h('div.ob-dots', {},
        Array.from({ length: TOTAL_STEPS }, (_, i) => F.h(`button.ob-dot${i === step && !showAuth ? '.on' : ''}${i < step ? '.done' : ''}`, {
          onclick: () => go(i),
        })),
      ),
      F.h('button.ob-skip-btn', {
        text: step === TOTAL_STEPS - 1 ? 'Done' : 'Skip',
        onclick: finish,
      }),
    );

    bodySlot.innerHTML = '';
    bodySlot.append(buildBody(s));
    bodySlot.scrollTop = 0;

    footSlot.innerHTML = '';
    if (!showAuth && step > 0) {
      footSlot.append(
        F.h('button.btn', { text: 'Back', onclick: () => go(step - 1) }),
        step < TOTAL_STEPS - 1
          ? F.h('button.btn.primary.ob-cta', { text: 'Continue', onclick: () => go(step + 1) })
          : F.h('button.btn.primary.ob-cta', { text: 'Start Browsing', onclick: finish }),
      );
    }
  }

  function mountShell() {
    wrap.innerHTML = '';
    const sheet = F.h('div.ob-sheet', {},
      F.h('div.ob-top-slot'),
      F.h('div.ob-body-slot'),
      F.h('div.ob-foot-slot'),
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
