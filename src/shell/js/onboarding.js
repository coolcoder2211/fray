/* Fray — Clean Native macOS Setup Assistant (Shift+Option+K to replay anytime) */
'use strict';
(() => {
  const $ = F.$;
  const wrap = $('#onboarding');
  let step = 0;
  let dir = 1;
  let signedInProfile = null;
  let guestSkipped = false;

  const STEPS = ['Welcome', 'Account', 'Appearance', 'Background', 'Settings', 'Defaults'];

  const GRADS = [
    ['ocean', 'Ocean', 'linear-gradient(155deg,#2c66bc,#101726)'],
    ['matte', 'Obsidian', 'linear-gradient(180deg,#202024,#0e0e10)'],
    ['titanium', 'Titanium', 'linear-gradient(155deg,#5a6577,#14161c)'],
    ['forest', 'Pine', 'linear-gradient(155deg,#2a7859,#0e1815)'],
    ['coastal', 'Coastal', 'linear-gradient(155deg,#287d8d,#0d171c)'],
    ['ember', 'Ember', 'linear-gradient(155deg,#a35d3b,#181210)'],
  ];
  const ACCENTS = ['#0a84ff', '#5e5ce6', '#14b8a6', '#30d158', '#ff9f0a', '#ff375f', '#8e8e93'];

  const ANIM_WPS = [
    ['silk', 'Silk', 'linear-gradient(155deg,#242429,#0d0d0f)'],
    ['waves', 'Waves', 'linear-gradient(155deg,#1d2d4a,#0b0d14)'],
    ['stars', 'Stars', 'radial-gradient(circle at 30% 30%,#283044,#090a0f)'],
    ['tide', 'Tide', 'linear-gradient(160deg,#182438,#0a0d12)'],
    ['atmo', 'Atmo', 'linear-gradient(155deg,#1e2736,#18272e,#211a24)'],
    ['drift', 'Drift', 'linear-gradient(160deg,#23262f,#0b0c10)'],
  ];
  const STATIC_WPS = [
    ['obsidian', 'Obsidian', 'linear-gradient(160deg,#1c1c20,#0d0d0f)'],
    ['slate', 'Slate', 'linear-gradient(160deg,#162436,#0b1017)'],
    ['mist', 'Mist', 'linear-gradient(160deg,#282e3b,#11141a)'],
    ['pine', 'Pine', 'linear-gradient(160deg,#14261e,#090f0c)'],
    ['sand', 'Sand', 'linear-gradient(160deg,#2b241d,#110f0d)'],
    ['dusk', 'Dusk', 'linear-gradient(160deg,#30212c,#14131c)'],
  ];

  const go = (next) => {
    const target = F.clamp(next, 0, STEPS.length - 1);
    dir = target >= step ? 1 : -1;
    step = target;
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

  function buildBody(s) {
    const body = F.h(`div.ob-body-inner.${dir >= 0 ? 'ob-anim-next' : 'ob-anim-prev'}`);

    if (step === 0) {
      // Step 1 — Clean Native "Welcome to Fray" Page
      body.append(
        F.h('div.ob-welcome-hero', {},
          F.h('div.ob-welcome-icon', { html: F.LOGO }),
          F.h('h1.ob-welcome-title', { text: 'Welcome to Fray' }),
          F.h('p.ob-welcome-sub', { text: 'A fast, private browser built for focus, workspaces, and your favorite tools.' }),
        ),
        F.h('div.ob-welcome-list', {},
          [
            ['layers', 'Workspaces & Tab Groups', 'Keep work, personal, and research tabs neatly separated.'],
            ['shield', 'Built-In Privacy & Password Vault', 'Control ad blocking and save logins with Keychain encryption.'],
            ['sparkles', 'Sidebar AI & Chrome Extensions', 'Keep ChatGPT, Claude, or Gemini beside any tab and install Chrome extensions.'],
          ].map(([ic, title, desc]) => F.h('div.ob-welcome-row', {},
            F.h('span.ob-welcome-ic', { html: F.icon(ic) }),
            F.h('div.ob-welcome-copy', {},
              F.h('strong', { text: title }),
              F.h('span', { text: desc }),
            ),
          )),
        ),
      );
    } else if (step === 1) {
      // Step 2 — Account / Guest
      if (signedInProfile) {
        const col = signedInProfile.color || '#0a84ff';
        const lightAv = F.isLightHex?.(col);
        body.append(
          F.h('div.ob-hdr', {},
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
        );
      } else {
        const authWrap = F.h('div.ob-auth-wrap');
        if (F.renderProfileAuthView) {
          F.renderProfileAuthView({
            box: authWrap,
            initialTab: 'signup',
            compact: true,
            onBack: () => go(0),
            onSkipGuest: () => {
              guestSkipped = true;
              F.toast('Continuing as Guest', { icon: 'eyeoff' });
              go(2);
            },
            onSuccess: (prof) => {
              signedInProfile = prof;
              guestSkipped = false;
              F.toast(`Signed in as ${prof.name}`, { icon: 'check' });
              go(2);
            },
          });
        }
        body.append(authWrap);
      }
    } else if (step === 2) {
      // Step 3 — Appearance & Tab Layout
      const curLayout = s.tabLayout || 'vertical';
      const curTheme = s.theme || 'dark';
      const activeGrad = s.sidebarGradient || 'ocean';

      const layoutCards = F.h('div.ob-layout-grid', {},
        [
          ['vertical', 'Sidebar Tabs', 'Clean vertical list on the left'],
          ['horizontal', 'Top Tabs', 'Classic horizontal tab strip'],
        ].map(([id, title, sub]) => F.h(`button.ob-layout-card${curLayout === id ? '.sel' : ''}`, {
          onclick: async () => { await F.patchSettings({ tabLayout: id }); render(); },
        },
          F.h(`div.ob-wire.${id}`, {},
            F.h('div.ob-wire-bar', {}, F.h('i'), F.h('i'), F.h('i')),
            F.h('div.ob-wire-page'),
          ),
          F.h('strong', { text: title }),
          F.h('small', { text: sub }),
        )),
      );

      const themeSeg = F.h('div.ob-seg', {},
        [['dark', 'Dark'], ['light', 'Light'], ['system', 'Auto']].map(([id, label]) =>
          F.h(`button${curTheme === id ? '.sel' : ''}`, {
            text: label,
            onclick: async () => { await F.patchSettings({ theme: id }); render(); },
          }),
        ),
      );

      const gradGrid = F.h('div.ob-grad-grid', {},
        GRADS.map(([id, label, bg]) => F.h(`button.ob-grad-chip${activeGrad === id ? '.sel' : ''}`, {
          style: { background: bg },
          onclick: async () => { await F.patchSettings({ sidebarGradient: id }); render(); },
        }, F.h('span', { text: label }))),
      );

      const accRow = F.h('div.ob-acc-row', {},
        ACCENTS.map((c) => F.h(`button.ob-acc-dot${s.accent === c ? '.sel' : ''}`, {
          style: { background: c },
          onclick: async () => { await F.patchSettings({ accent: c }); render(); },
        })),
      );

      body.append(
        F.h('div.ob-hdr', {},
          F.h('h1.ob-title', { text: 'Choose your look' }),
          F.h('p.ob-desc', { text: 'Changes apply to Fray immediately behind this window.' }),
        ),
        layoutCards,
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Theme' }), themeSeg),
        F.h('div.ob-field-col', {}, F.h('span.ob-lbl', { text: 'Sidebar Tint' }), gradGrid),
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Accent' }), accRow),
      );
    } else if (step === 3) {
      // Step 4 — Homescreen Background Picker
      const home = s.home || {};
      const activeWp = home.wallpaper || 'silk';
      const hasVideo = !!s.studio?.videoWallpaperUrl;

      const makeWpGrid = (list) => F.h('div.ob-wp-grid', {},
        list.map(([id, label, bg]) => F.h(`button.ob-wp-chip${activeWp === id && !hasVideo ? '.sel' : ''}`, {
          style: { background: bg },
          onclick: async () => {
            await F.patchSettings({ home: { wallpaper: id, wallpaperUrl: '' }, studio: { videoWallpaperUrl: '' } });
            render();
          },
        }, F.h('span', { text: label }))),
      );

      const pickImgBtn = F.h('button.btn.sm', {
        text: activeWp === 'custom' && !hasVideo ? 'Change Photo…' : 'Choose Photo…',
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
        text: hasVideo ? 'Change Video…' : 'Video Wallpaper…',
        onclick: async () => {
          const picked = await F.native.pickVideo?.();
          if (picked) {
            await F.patchSettings({ studio: { videoWallpaperUrl: picked } });
            F.toast('Video wallpaper applied', { icon: 'check' });
            render();
          }
        },
      });

      const clkSeg = F.h('div.ob-seg', {},
        [['thin', 'Thin'], ['medium', 'Medium'], ['mono', 'Mono']].map(([id, label]) =>
          F.h(`button${(home.clockStyle || 'thin') === id ? '.sel' : ''}`, {
            text: label,
            onclick: async () => { await F.patchSettings({ home: { clockStyle: id } }); render(); },
          }),
        ),
      );

      body.append(
        F.h('div.ob-hdr', {},
          F.h('h1.ob-title', { text: 'Pick your background' }),
          F.h('p.ob-desc', { text: 'Choose a homescreen backdrop or upload your own photo or video.' }),
        ),
        F.h('div.ob-field-col', {}, F.h('span.ob-lbl', { text: 'Animated Backdrops' }), makeWpGrid(ANIM_WPS)),
        F.h('div.ob-field-col', {}, F.h('span.ob-lbl', { text: 'Studio Backdrops' }), makeWpGrid(STATIC_WPS)),
        F.h('div.ob-field-row', {},
          F.h('span.ob-lbl', { text: 'Custom Media' }),
          F.h('div.ob-btn-pair', {}, pickImgBtn, pickVidBtn),
        ),
        F.h('div.ob-field-row', {}, F.h('span.ob-lbl', { text: 'Homescreen Clock' }), clkSeg),
      );
    } else if (step === 4) {
      // Step 5 — Privacy & Important Settings (including prominent Ad Block Off/On button)
      const priv = s.privacy || {};
      const tabs = s.tabs || {};
      const adblockOn = priv.adblock !== false;

      const adblockCard = F.h(`div.ob-adblock-card${adblockOn ? '.on' : ''}`, {},
        F.h('div.ob-adblock-info', {},
          F.h('span.ob-adblock-ic', { html: F.icon('shield') }),
          F.h('div', {},
            F.h('strong', { text: adblockOn ? 'Fray Shield Ad Blocker is On' : 'Fray Shield Ad Blocker is Off' }),
            F.h('small', { text: adblockOn ? 'Blocking ads and trackers automatically across websites.' : 'Ads and trackers are currently allowed on websites.' }),
          ),
        ),
        F.h(`button.btn.sm${adblockOn ? '' : '.primary'}`, {
          text: adblockOn ? 'Turn Off Ad Block' : 'Turn On Ad Block',
          onclick: async () => {
            await F.patchSettings({ privacy: { adblock: !adblockOn } });
            F.toast(!adblockOn ? 'Ad Blocker turned on' : 'Ad Blocker turned off', { icon: 'shield' });
            render();
          },
        }),
      );

      const settingsList = F.h('div.ob-sw-group', {},
        toggleRow('Auto-dismiss cookie banners', 'Automatically hides annoying cookie popups.', priv.cookieBanners !== false, async (v) => {
          await F.patchSettings({ privacy: { cookieBanners: v } }); render();
        }),
        toggleRow('Fingerprint Shield', 'Protects against browser canvas fingerprinting.', priv.fingerprintShield !== false, async (v) => {
          await F.patchSettings({ privacy: { fingerprintShield: v } }); render();
        }),
        toggleRow('Restore tabs on startup', 'Reopen your previous workspaces and tabs when Fray launches.', tabs.restoreSession !== false, async (v) => {
          await F.patchSettings({ tabs: { restoreSession: v } }); render();
        }),
        toggleRow('Auto Picture-in-Picture', 'Pop playing videos out when you switch tabs.', tabs.autoPip !== false, async (v) => {
          await F.patchSettings({ tabs: { autoPip: v } }); render();
        }),
        toggleRow('Show Bookmarks Bar', 'Keep your pinned bookmarks strip visible above webpages.', !!s.bookmarksBar, async (v) => {
          await F.patchSettings({ bookmarksBar: v }); render();
        }),
        toggleRow('Compact Sidebar Mode', 'Auto-hide the sidebar until you move your cursor to the edge.', !!s.compact, async (v) => {
          await F.patchSettings({ compact: v }); render();
        }),
      );

      body.append(
        F.h('div.ob-hdr', {},
          F.h('h1.ob-title', { text: 'Privacy & important settings' }),
          F.h('p.ob-desc', { text: 'Configure ad blocking, privacy shields, and everyday browser behavior.' }),
        ),
        adblockCard,
        settingsList,
      );
    } else {
      // Step 6 — Search, Sidebar AI & Bookmark Import
      const curEng = (s.searchEngine && s.searchEngine !== 'flux') ? s.searchEngine : 'google';
      const curAi = s.ai?.sidebarService || 'chatgpt';

      body.append(
        F.h('div.ob-hdr', {},
          F.h('h1.ob-title', { text: 'Set your defaults' }),
          F.h('p.ob-desc', { text: 'Pick your search engine and sidebar AI. You can change these anytime in Settings.' }),
        ),
        F.h('div.ob-field-col', {},
          F.h('span.ob-lbl', { text: 'Search Engine' }),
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
          F.h('span.ob-lbl', { text: 'Sidebar AI (⌘E)' }),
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
          F.h('span', { text: 'Bringing bookmarks from another browser?' }),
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
    const topSlot = wrap.querySelector('.ob-top-slot');
    const bodySlot = wrap.querySelector('.ob-body-slot');
    const footSlot = wrap.querySelector('.ob-foot-slot');
    if (!topSlot || !bodySlot || !footSlot) return;

    topSlot.innerHTML = '';
    const brand = F.h('div.ob-brand', {},
      F.h('span.ob-mark', { html: F.LOGO }),
      F.h('span.ob-brand-name', { text: 'Fray' }),
    );
    const dots = F.h('div.ob-dots', {},
      STEPS.map((name, i) => F.h(`button.ob-dot${i === step ? '.on' : ''}${i < step ? '.done' : ''}`, {
        title: name,
        onclick: () => go(i),
      })),
    );
    const skip = F.h('button.ob-skip-btn', {
      text: step === STEPS.length - 1 ? 'Close' : 'Skip',
      onclick: finish,
    });
    topSlot.append(brand, dots, skip);

    bodySlot.innerHTML = '';
    bodySlot.append(buildBody(s));

    footSlot.innerHTML = '';
    if (step !== 1 || signedInProfile) {
      footSlot.append(
        step > 0
          ? F.h('button.btn', { text: 'Back', onclick: () => go(step - 1) })
          : F.h('span.ob-foot-hint', { text: 'Press ⇧⌥K anytime to reopen' }),
        step < STEPS.length - 1
          ? F.h('button.btn.primary.ob-cta', { text: step === 0 ? 'Get Started' : 'Continue', onclick: () => go(step + 1) })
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
    guestSkipped = false;
    wrap.classList.remove('ob-leaving');
    wrap.hidden = false;
    mountShell();
  };
})();
