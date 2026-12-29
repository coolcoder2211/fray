/* Flux shell — Reader mode, PiP, Boosts, Find-in-page, Shield, AI Tab Grouping, Menus */
'use strict';
(() => {
  const $ = F.$;
  let readabilitySrc = null;

  // ───────────── Extract page text for AI ─────────────
  F.extractPageText = async (tab) => {
    const wv = F.viewOf(tab);
    if (!wv) return '';
    try {
      return await wv.executeJavaScript(`(() => {
        const clone = document.body ? document.body.cloneNode(true) : null;
        if (!clone) return '';
        clone.querySelectorAll('script,style,noscript,svg,nav,footer').forEach(n => n.remove());
        return (clone.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 16000);
      })()`);
    } catch { return ''; }
  };

  // ───────────── Reader mode (Readability) ─────────────
  F.toggleReader = async (tab = F.activeTab()) => {
    const wv = F.viewOf(tab);
    if (!tab || !wv || !/^https?:/.test(tab.url)) return F.toast('Open a webpage to use Reader Mode', { icon: 'reader' });
    if (tab.reader) {
      tab.reader = false;
      wv.reload();
      F.emit('render');
      return;
    }
    if (!readabilitySrc) readabilitySrc = await F.native.readerScript();
    try {
      const dark = !document.body.classList.contains('light');
      const ok = await wv.executeJavaScript(`(() => {
        ${readabilitySrc}
        const doc = document.cloneNode(true);
        const art = new Readability(doc).parse();
        if (!art || !art.content) return false;
        const dark = ${dark};
        document.documentElement.innerHTML = \`<head><meta charset="utf-8"><title>\${art.title || document.title}</title>
        <style>
          :root { --r-bg: \${dark ? '#111114' : '#faf9f5'}; --r-fg: \${dark ? '#ededf0' : '#1b1b20'}; --r-font: Georgia, "Iowan Old Style", "Charter", serif; --r-size: 19px; }
          html[data-paper="light"] { --r-bg: #faf9f5; --r-fg: #1b1b20; }
          html[data-paper="sepia"] { --r-bg: #f4ecd8; --r-fg: #3b3125; }
          html[data-paper="dark"] { --r-bg: #111114; --r-fg: #ededf0; }
          html[data-font="sans"] { --r-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", sans-serif; }
          body { margin: 0; padding: 84px 24px 120px; background: var(--r-bg); color: var(--r-fg);
            font: var(--r-size)/1.75 var(--r-font); -webkit-font-smoothing: antialiased; transition: background .2s, color .2s; }
          .r-bar { position: fixed; top: 14px; left: 50%; transform: translateX(-50%); z-index: 99; display: flex; align-items: center; gap: 6px;
            padding: 6px 10px; border-radius: 999px; background: rgba(24,24,28,0.86); backdrop-filter: blur(20px); color: #f4f4f6;
            font: 500 12px/1 -apple-system, BlinkMacSystemFont, sans-serif; box-shadow: 0 8px 28px rgba(0,0,0,0.28), 0 0 0 1px rgba(255,255,255,0.1); }
          .r-bar button { border: 0; background: none; color: rgba(244,244,246,0.78); padding: 5px 9px; border-radius: 999px; cursor: pointer; font: inherit; }
          .r-bar button:hover { background: rgba(255,255,255,0.12); color: #fff; }
          .r-sep { width: 1px; height: 14px; background: rgba(255,255,255,0.14); }
          article { max-width: 680px; margin: 0 auto; }
          h1 { font: 700 34px/1.22 -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif; margin: 0 0 12px; letter-spacing: -.02em; }
          .byline { font: 500 14px/1.4 -apple-system, sans-serif; opacity: .6; margin-bottom: 36px; }
          img, video, figure { max-width: 100%; height: auto; border-radius: 10px; }
          a { color: #0a84ff; }
          blockquote { border-left: 3px solid #0a84ff; margin: 24px 0; padding: 4px 20px; opacity: .85; font-style: italic; }
          pre, code { font-family: ui-monospace, "SF Mono", monospace; font-size: 14px; background: rgba(128,128,136,0.12); border-radius: 6px; }
          code { padding: 2px 6px; }
          pre { padding: 14px; overflow-x: auto; }
          pre code { background: none; padding: 0; }
        </style></head><body>
          <div class="r-bar">
            <button onclick="location.reload()">Exit Reader</button><span class="r-sep"></span>
            <button onclick="document.documentElement.dataset.font='serif';try{localStorage.setItem('__flux_rf','serif')}catch{}">Serif</button>
            <button onclick="document.documentElement.dataset.font='sans';try{localStorage.setItem('__flux_rf','sans')}catch{}">Sans</button><span class="r-sep"></span>
            <button onclick="var s=Math.max(14,parseInt(getComputedStyle(document.documentElement).getPropertyValue('--r-size'))-2);document.documentElement.style.setProperty('--r-size',s+'px');try{localStorage.setItem('__flux_rs',s)}catch{}">A−</button>
            <button onclick="var s=Math.min(28,parseInt(getComputedStyle(document.documentElement).getPropertyValue('--r-size'))+2);document.documentElement.style.setProperty('--r-size',s+'px');try{localStorage.setItem('__flux_rs',s)}catch{}">A+</button><span class="r-sep"></span>
            <button onclick="document.documentElement.dataset.paper='light';try{localStorage.setItem('__flux_rp','light')}catch{}">Light</button>
            <button onclick="document.documentElement.dataset.paper='sepia';try{localStorage.setItem('__flux_rp','sepia')}catch{}">Sepia</button>
            <button onclick="document.documentElement.dataset.paper='dark';try{localStorage.setItem('__flux_rp','dark')}catch{}">Dark</button><span class="r-sep"></span>
            <button onclick="window.scrollTo({top:0,behavior:'smooth'})">Top</button>
          </div>
          <article><h1>\${art.title || ''}</h1>\${art.byline ? '<div class="byline">' + art.byline + '</div>' : ''}\${art.content}</article>
        </body>\`;
        try {
          const rf = localStorage.getItem('__flux_rf'); if (rf) document.documentElement.dataset.font = rf;
          const rp = localStorage.getItem('__flux_rp'); if (rp) document.documentElement.dataset.paper = rp;
          const rs = localStorage.getItem('__flux_rs'); if (rs) document.documentElement.style.setProperty('--r-size', rs + 'px');
        } catch {}
        return true;
      })()`);
      if (ok) { tab.reader = true; F.emit('render'); F.toast('Reader mode enabled', { icon: 'reader' }); }
      else F.toast('No readable article found on this page', { icon: 'reader' });
    } catch {
      F.toast('Could not enable Reader mode here', { icon: 'reader' });
    }
  };

  // ───────────── Picture in Picture & Media ─────────────
  F.pip = async (tab = F.activeTab(), action = 'toggle') => {
    const wv = F.viewOf(tab);
    if (!tab || !wv || !/^https?:/.test(tab.url)) {
      if (action === 'toggle') F.toast('Open a page with a video for Picture-in-Picture', { icon: 'pip' });
      return;
    }
    try {
      const res = await wv.executeJavaScript(`(async () => {
        if (${JSON.stringify(action)} === 'exit') {
          if (document.pictureInPictureElement) { await document.exitPictureInPicture(); return 'exited'; }
          return 'none';
        }
        if (document.pictureInPictureElement && ${JSON.stringify(action)} === 'toggle') {
          await document.exitPictureInPicture(); return 'exited';
        }
        const vids = [...document.querySelectorAll('video')].filter(v => v.readyState >= 1 && !v.disablePictureInPicture);
        const v = vids.find(x => !x.paused) || vids[0];
        if (!v) return 'no-video';
        await v.requestPictureInPicture();
        return 'entered';
      })()`, true);
      if (res === 'entered') tab.pipActive = true;
      else if (res === 'exited') tab.pipActive = false;
      else if (res === 'no-video' && action === 'toggle') F.toast('No video found on this page', { icon: 'pip' });
    } catch {
      if (action === 'toggle') F.toast('Picture-in-Picture unavailable on this page', { icon: 'pip' });
    }
  };

  F.mediaToggle = async (tab) => {
    const wv = F.viewOf(tab);
    if (!wv) return;
    try {
      await wv.executeJavaScript(`(() => {
        const m = [...document.querySelectorAll('video,audio')].find(x => !x.paused) || document.querySelector('video,audio');
        if (m) { if (m.paused) m.play(); else m.pause(); }
      })()`);
    } catch { /* */ }
  };

  // ───────────── Site Boosts (Arc-style custom CSS / dark mode / zap) ─────────────
  const DARK_BOOST_CSS = 'html { filter: invert(0.92) hue-rotate(180deg) !important; background: #111 !important; } img, video, picture, canvas, iframe, [style*="background-image"] { filter: invert(1) hue-rotate(180deg) !important; }';

  F.applyBoost = async (tab, wv) => {
    const host = F.hostname(tab?.url);
    const b = host && F.data.boosts[host];
    if (!b || !wv) return;
    try {
      const css = [b.dark ? DARK_BOOST_CSS : '', b.font ? `* { font-family: ${b.font} !important; }` : '', b.css || ''].filter(Boolean).join('\n');
      if (css) await wv.insertCSS(css);
    } catch { /* */ }
  };

  F.openBoost = (tab) => {
    const host = F.hostname(tab?.url);
    if (!host) return F.toast('Open a website first to boost it', { icon: 'zap' });
    const cur = F.data.boosts[host] || { dark: false, font: '', css: '' };
    F.modal((box, close) => {
      const darkCb = F.h('input', { type: 'checkbox', checked: !!cur.dark });
      const fontSel = F.h('select', {},
        F.h('option', { value: '', text: 'Site default' }),
        F.h('option', { value: '-apple-system, BlinkMacSystemFont, sans-serif', text: 'System Sans' }),
        F.h('option', { value: 'Georgia, Charter, serif', text: 'Editorial Serif' }),
        F.h('option', { value: 'ui-monospace, "SF Mono", monospace', text: 'Monospace' }),
      );
      fontSel.value = cur.font || '';
      const cssArea = F.h('textarea', { placeholder: '/* Custom CSS for this site */\nbody { max-width: 1100px; margin: 0 auto; }' });
      cssArea.value = cur.css || '';
      const save = () => {
        const next = { dark: darkCb.checked, font: fontSel.value, css: cssArea.value.trim() };
        if (!next.dark && !next.font && !next.css) delete F.data.boosts[host];
        else F.data.boosts[host] = next;
        F.save('boosts');
        F.viewOf(tab)?.reload();
        F.toast(`Boost saved for ${host}`, { icon: 'zap' });
        close(true);
      };
      box.append(
        F.h('h3', { text: `Boost ${host}` }),
        F.h('p.sub', { text: 'Customize how this website looks every time you visit it.' }),
        F.h('label.check-row', {}, darkCb, F.h('span', { text: 'Force dark mode on this site' })),
        F.h('label', { text: 'Font override' }), fontSel,
        F.h('label', { text: 'Custom CSS' }), cssArea,
        F.h('div.modal-actions', {},
          F.h('button.btn.danger', { text: 'Reset', onclick: () => { delete F.data.boosts[host]; F.save('boosts'); F.viewOf(tab)?.reload(); close(null); } }),
          F.h('div.grow'),
          F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }),
          F.h('button.btn.primary', { text: 'Apply Boost', onclick: save }),
        ),
      );
    });
  };

  // ───────────── Find in page ─────────────
  const findbar = $('#findbar');
  const findInput = $('#find-input');
  const findCount = $('#find-count');
  F.setIcon($('#find-prev'), 'back');
  F.setIcon($('#find-next'), 'forward');
  F.setIcon($('#find-close'), 'x');

  F.find = {
    get isOpen() { return !findbar.hidden; },
    open() {
      findbar.hidden = false;
      findInput.focus();
      findInput.select();
      if (findInput.value) this.go(true);
    },
    close() {
      findbar.hidden = true;
      findCount.textContent = '';
      try { F.activeWv()?.stopFindInPage('clearSelection'); } catch { /* */ }
    },
    go(forward = true, findNext = false) {
      const q = findInput.value;
      const wv = F.activeWv();
      if (!wv) return;
      if (!q) { findCount.textContent = ''; try { wv.stopFindInPage('clearSelection'); } catch { /* */ } return; }
      try { wv.findInPage(q, { forward, findNext }); } catch { /* */ }
    },
  };
  findInput.addEventListener('input', () => F.find.go(true, false));
  findInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); F.find.close(); }
    if (e.key === 'Enter') { e.preventDefault(); F.find.go(!e.shiftKey, true); }
  });
  $('#find-next').onclick = () => F.find.go(true, true);
  $('#find-prev').onclick = () => F.find.go(false, true);
  $('#find-close').onclick = () => F.find.close();
  F.on('found', (res) => {
    findCount.textContent = res.matches ? `${res.activeMatchOrdinal}/${res.matches}` : (findInput.value ? '0/0' : '');
  });

  // ───────────── Flux Shield (Brave-style Popover + Cosmetic & Cookie Banner Blocker) ─────────────
  const COSMETIC_AD_CSS = `
    iframe[src*="doubleclick"], iframe[src*="googlesyndication"], ins.adsbygoogle,
    [id^="google_ads_iframe"], [class*="ad-banner"], [class*="ad-container"], [data-ad-slot],
    .taboola-container, #taboola-below-article-thumbnails, .OUTBRAIN { display: none !important; }
  `;
  const COOKIE_BANNER_CSS = `
    #onetrust-banner-sdk, #onetrust-consent-sdk, .onetrust-pc-dark-filter,
    #CybotCookiebotDialog, .qc-cmp2-container, [id*="cookie-banner"], [class*="cookie-consent"],
    [aria-label*="cookie consent" i], [aria-label*="cookie banner" i] { display: none !important; }
  `;

  F.applyCosmeticShield = async (tab, wv) => {
    const host = F.hostname(tab?.url);
    const p = F.settings?.privacy;
    if (!host || !wv || !p?.adblock) return;
    if ((p.allowlist || []).includes(host)) return;
    const css = [p.cosmetic !== false ? COSMETIC_AD_CSS : '', p.cookieBanners !== false ? COOKIE_BANNER_CSS : ''].filter(Boolean).join('\n');
    if (css) try { await wv.insertCSS(css); } catch { /* */ }
    // YouTube ad cleaner & auto-skipper
    if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      try {
        await wv.insertCSS('ytd-ad-slot-renderer, ytd-banner-promo-renderer, #masthead-ad, .ytp-ad-overlay-container, ytd-promoted-sparkles-web-renderer { display: none !important; }');
        await wv.executeJavaScript(`(() => {
          if (window.__fluxYtClean) return;
          window.__fluxYtClean = setInterval(() => {
            const skip = document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern');
            if (skip) skip.click();
            const ad = document.querySelector('.ad-showing video');
            if (ad && Number.isFinite(ad.duration) && ad.duration > 0) ad.currentTime = ad.duration;
          }, 600);
        })()`);
      } catch { /* */ }
    }
  };

  // ───────────── Password Manager: Floating Autofill & Auto-Save Widgets ─────────────
  const savePwPop = $('#save-pw-pop');
  let pwTimer = 0;
  let pwHover = false;
  let pwWidgetMode = null; // 'saved' | 'autofill' | null
  let pwWidgetTabId = null;
  const dismissedAutofill = new Set(); // `${tabId}|${host}`

  const hidePwWidget = () => {
    clearTimeout(pwTimer);
    pwWidgetMode = null;
    pwWidgetTabId = null;
    savePwPop.hidden = true;
  };
  const schedulePwAutoHide = (ms) => {
    clearTimeout(pwTimer);
    if (!ms) return;
    pwTimer = setTimeout(() => { if (!pwHover) hidePwWidget(); }, ms);
  };
  savePwPop.addEventListener('mouseenter', () => { pwHover = true; clearTimeout(pwTimer); });
  savePwPop.addEventListener('mouseleave', () => {
    pwHover = false;
    if (pwWidgetMode === 'saved' && !savePwPop.hidden) schedulePwAutoHide(3200);
  });
  F.on('escape', hidePwWidget);
  F.on('active', (tab) => {
    if (pwWidgetMode === 'autofill' && tab?.id !== pwWidgetTabId) hidePwWidget();
  });

  async function pageHasLoginField(tab) {
    const wv = F.viewOf(tab);
    if (!wv || !tab || !/^https?:/.test(tab.url || '')) return false;
    try {
      return await wv.executeJavaScript(`(() => {
        const inputs = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null);
        if (inputs.some((i) => (i.type || '').toLowerCase() === 'password')) return true;
        return inputs.some((i) => {
          const t = (i.type || '').toLowerCase();
          if (t === 'email') return true;
          const sig = (i.name || '') + ' ' + (i.id || '') + ' ' + (i.autocomplete || '') + ' ' + (i.placeholder || '');
          return /email|username|login|signin|sign-in/i.test(sig);
        });
      })()`);
    } catch { return false; }
  }

  F.showAutofillWidget = (tab = F.activeTab(), { force = false } = {}) => {
    if (!tab || F.isPrivate || !tab.savedLogins?.length) return;
    if (tab.id !== F.activeTab()?.id) return;
    const host = F.hostname(tab.url);
    const dismissKey = `${tab.id}|${host}`;
    if (!force && dismissedAutofill.has(dismissKey)) return;
    if (!force && pwWidgetMode === 'saved' && !savePwPop.hidden) return;

    pwWidgetMode = 'autofill';
    pwWidgetTabId = tab.id;
    clearTimeout(pwTimer);
    savePwPop.innerHTML = '';

    const dismiss = () => {
      dismissedAutofill.add(dismissKey);
      hidePwWidget();
    };

    const head = F.h('div.pw-w-head', {},
      F.h('span.pw-w-badge', { html: F.icon('key') }),
      F.h('div.pw-w-meta', {},
        F.h('div.pw-w-title', { text: 'Autofill Available' }),
        F.h('div.pw-w-sub', { text: host }),
      ),
      F.h('button.ib.xs', { html: F.icon('x'), dataset: { tip: 'Dismiss' }, onclick: dismiss }),
    );

    const list = F.h('div.pw-w-list');
    for (const cred of tab.savedLogins.slice(0, 4)) {
      list.append(F.h('div.pw-w-acct', {
        onclick: () => { F.autofillCred(tab, cred); hidePwWidget(); },
      },
        F.h('div.pw-w-acct-meta', {},
          F.h('div.pw-w-user', { text: cred.username }),
          F.h('div.pw-w-dots', { text: '••••••••••••' }),
        ),
        F.h('button.btn.xs.primary', {
          text: 'Fill',
          onclick: (e) => { e.stopPropagation(); F.autofillCred(tab, cred); hidePwWidget(); },
        }),
      ));
    }

    const foot = F.h('div.pw-w-foot', {},
      F.h('button.btn.xs', { text: 'Open Vault', onclick: () => { hidePwWidget(); F.panels.open('passwords'); } }),
      F.h('button.btn.xs', { text: 'Not now', onclick: dismiss }),
    );

    savePwPop.append(head, list, foot);
    savePwPop.hidden = false;
  };

  F.showPasswordSavedWidget = ({ host, username, password, id, isUpdate }, tab) => {
    pwWidgetMode = 'saved';
    pwWidgetTabId = tab?.id || null;
    savePwPop.innerHTML = '';
    let revealed = false;
    const pwVal = F.h('span.pw-w-dots', { text: '••••••••••••' });

    const head = F.h('div.pw-w-head', {},
      F.h('span.pw-w-badge.ok', { html: F.icon('check') }),
      F.h('div.pw-w-meta', {},
        F.h('div.pw-w-title', { text: isUpdate ? 'Password Updated' : 'Password Saved' }),
        F.h('div.pw-w-sub', { text: host }),
      ),
      F.h('button.ib.xs', { html: F.icon('x'), dataset: { tip: 'Close' }, onclick: hidePwWidget }),
    );

    const card = F.h('div.pw-w-saved-card', {},
      F.h('div.pw-w-saved-row', {},
        F.h('span.pw-w-lbl', { text: 'Account' }),
        F.h('strong.pw-w-val', { text: username }),
      ),
      F.h('div.pw-w-saved-row', {},
        F.h('span.pw-w-lbl', { text: 'Password' }),
        F.h('div', { style: { display: 'flex', alignItems: 'center', gap: '4px', minWidth: '0' } },
          pwVal,
          F.h('button.ib.xs', {
            html: F.icon('eye'), dataset: { tip: 'Show / hide password' },
            onclick: () => {
              revealed = !revealed;
              pwVal.textContent = revealed ? password : '••••••••••••';
              pwVal.classList.toggle('pw-w-plain', revealed);
            },
          }),
        ),
      ),
    );

    const foot = F.h('div.pw-w-foot', {},
      F.h('button.btn.xs', {
        text: 'Undo',
        onclick: async () => {
          if (id) await F.native.vaultRemove(id);
          hidePwWidget();
          F.checkAutofill(tab);
          F.panels.refresh();
          F.toast(`Removed saved password for ${host}`, { icon: 'trash' });
        },
      }),
      F.h('button.btn.xs.primary', {
        text: 'View Vault',
        onclick: () => { hidePwWidget(); F.panels.open('passwords'); },
      }),
    );

    savePwPop.append(head, card, foot);
    savePwPop.hidden = false;
    schedulePwAutoHide(7000);
  };

  F.checkAutofill = async (tab) => {
    if (!tab || !/^https?:/.test(tab.url) || F.isPrivate) { if (tab) tab.savedLogins = []; return; }
    tab.savedLogins = (await F.native.vaultForHost(tab.url)) || [];
    F.emit('render');
    if (tab.savedLogins.length && tab.id === F.activeTab()?.id) {
      setTimeout(async () => {
        if (tab.id !== F.activeTab()?.id) return;
        if (await pageHasLoginField(tab)) F.showAutofillWidget(tab);
      }, 350);
    }
  };

  F.onLoginFieldFocus = async (tab) => {
    if (!tab || F.isPrivate || tab.id !== F.activeTab()?.id) return;
    if (!tab.savedLogins?.length) {
      tab.savedLogins = (await F.native.vaultForHost(tab.url)) || [];
      F.emit('render');
    }
    if (tab.savedLogins?.length) F.showAutofillWidget(tab);
  };

  F.autofillCred = async (tab, cred) => {
    const wv = F.viewOf(tab);
    if (!wv || !cred) return;
    try {
      const filled = await wv.executeJavaScript(`(() => {
        const setVal = (el, val) => {
          const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
          proto.set.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        };
        let did = false;
        const pw = [...document.querySelectorAll('input[type="password"]')].find(i => i.offsetParent !== null) || document.querySelector('input[type="password"]');
        if (pw) { setVal(pw, ${JSON.stringify(cred.password)}); did = true; }
        const scope = pw?.form || document;
        const inputs = [...scope.querySelectorAll('input')].filter(i => i !== pw && i.offsetParent !== null && !['hidden','submit','button','checkbox','radio'].includes(i.type));
        const user = inputs.find(i => /email|user|login|account|identifier|phone/i.test(i.type + ' ' + i.name + ' ' + i.id + ' ' + i.autocomplete + ' ' + i.placeholder))
          || inputs.find(i => i.type === 'email' || i.type === 'text');
        if (user) { setVal(user, ${JSON.stringify(cred.username)}); did = true; }
        return did;
      })()`);
      F.toast(filled ? `Filled login for ${cred.username}` : 'No login fields visible on this screen', { icon: 'key' });
    } catch { /* */ }
  };

  F.translatePage = (tab = F.activeTab()) => {
    if (!tab || !/^https?:/.test(tab.url)) return F.toast('Open a webpage first to translate', { icon: 'globe' });
    if (tab.url.includes('translate.goog') || tab.url.includes('translate.google.com/translate')) {
      return F.toast('Page is already translated', { icon: 'globe' });
    }
    F.navigate(`https://translate.google.com/translate?sl=auto&tl=en&u=${encodeURIComponent(tab.url)}`, tab);
  };

  F.autofillActiveTab = async () => {
    const t = F.activeTab();
    if (!t || !t.savedLogins?.length) return F.panels.open('passwords');
    if (!savePwPop.hidden && pwWidgetMode === 'autofill') { hidePwWidget(); return; }
    F.showAutofillWidget(t, { force: true });
  };

  F.onCredsSubmit = async ({ url, username, password }, tab) => {
    if (F.isPrivate || !username || !password || password.length < 4) return;
    if (await F.native.vaultIsNever(url)) return;
    const existing = (await F.native.vaultForHost(url)) || [];
    if (existing.some((c) => c.username === username && c.password === password)) return;
    const host = F.hostname(url);
    const isUpdate = existing.some((c) => c.username === username);
    const saved = await F.native.vaultSave({ url, host, username, password });
    if (!saved) return;
    F.checkAutofill(tab);
    F.panels.refresh();
    F.showPasswordSavedWidget({ host, username, password, id: saved.id, isUpdate }, tab);
  };

  F.toggleShield = async () => {
    const on = !F.settings.privacy.adblock;
    await F.patchSettings({ privacy: { adblock: on } });
    F.toast(on ? 'Fray Shield enabled' : 'Fray Shield paused', { icon: 'shield' });
    F.emit('render');
  };

  const shieldPop = $('#shield-pop');
  document.addEventListener('mousedown', (e) => {
    if (!shieldPop.hidden && !e.target.closest('#shield-pop') && !e.target.closest('#btn-shield')) {
      shieldPop.hidden = true;
    }
  });
  F.on('escape', () => { shieldPop.hidden = true; });
  F.on('page-focus', () => { shieldPop.hidden = true; sitePop.hidden = true; ccPop.hidden = true; });

  function placeBelowUrlbar(popEl, alignRight = false) {
    const u = $('#urlbar');
    if (!u || !popEl) return;
    const r = u.getBoundingClientRect();
    const w = 328;
    const left = alignRight
      ? F.clamp(r.right - w, 12, innerWidth - w - 12)
      : F.clamp(r.left, 12, innerWidth - w - 12);
    popEl.style.left = `${left}px`;
    popEl.style.right = 'auto';
    popEl.style.top = `${Math.round(r.bottom + 8)}px`;
  }

  F.toggleShieldPop = () => {
    if (!shieldPop.hidden) { shieldPop.hidden = true; return; }
    sitePop.hidden = true;
    ccPop.hidden = true;
    renderShieldPop();
    placeBelowUrlbar(shieldPop, true);
    shieldPop.hidden = false;
  };

  function renderShieldPop() {
    const t = F.activeTab();
    const host = F.hostname(t?.url) || 'This site';
    const p = F.settings.privacy;
    const allowlist = p.allowlist || [];
    const siteOff = allowlist.includes(host);
    const up = p.adblock && !siteOff;

    shieldPop.innerHTML = '';
    const toggleSite = async () => {
      const next = siteOff ? allowlist.filter((h) => h !== host) : [...allowlist, host];
      await F.patchSettings({ privacy: { allowlist: next } });
      F.viewOf(t)?.reload();
      renderShieldPop();
    };
    const mkRow = (label, checked, onChange) => {
      const cb = F.h('input.sb-switch', { type: 'checkbox', checked: !!checked, onchange: () => onChange(cb.checked) });
      return F.h('label.sp-row', {}, F.h('span', { text: label }), cb);
    };

    const mainSwitch = F.h('input.sb-switch', { type: 'checkbox', checked: up, onchange: () => {
      if (!p.adblock) F.patchSettings({ privacy: { adblock: true, allowlist: allowlist.filter((h) => h !== host) } }).then(() => { F.viewOf(t)?.reload(); renderShieldPop(); });
      else toggleSite();
    } });

    shieldPop.append(
      F.h('div.sp-head', {},
        F.h('div', {},
          F.h('div.sp-title', { text: `Fray Shield ${up ? 'UP' : 'DOWN'}` }),
          F.h('div.sp-host', { text: host }),
        ),
        mainSwitch,
      ),
      F.h('div.sp-stat', {},
        F.h('strong', { text: String(t?.blocked || 0) }),
        F.h('span', { text: 'trackers & ads blocked on this page' }),
      ),
      F.h('div.sp-list', {},
        mkRow('Hide cosmetic ads', p.cosmetic !== false, (v) => F.patchSettings({ privacy: { cosmetic: v } })),
        mkRow('Block cookie banners', p.cookieBanners !== false, (v) => F.patchSettings({ privacy: { cookieBanners: v } })),
        mkRow('Global Privacy Control (GPC)', !!p.gpc, (v) => F.patchSettings({ privacy: { gpc: v } })),
        mkRow('Always upgrade to HTTPS', !!p.httpsUpgrade, (v) => F.patchSettings({ privacy: { httpsUpgrade: v } })),
      ),
      F.h('div.sp-foot', {},
        F.h('button.btn.sm', { text: 'Site Boost', onclick: () => { shieldPop.hidden = true; F.openBoost(t); } }),
        F.h('button.btn.sm', { text: 'Privacy Settings', onclick: () => { shieldPop.hidden = true; F.createTab('flux://settings/#privacy'); } }),
      ),
    );
  }

  // ───────────── Chrome-Style Downloads Toolbar Widget & Popover (#btn-dl + #dl-pop) ─────────────
  const DL_STORE_KEY = `fray_downloads_v1_${F.profileId || 'default'}`;
  const dlPop = $('#dl-pop');
  const dlBtn = $('#btn-dl');
  const dlPill = $('#dl-pill');
  if (dlPill) dlPill.hidden = true;

  let dlItems = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DL_STORE_KEY) || '[]');
      if (!Array.isArray(saved)) return [];
      return saved.slice(0, 40).map((d) => (
        d && (d.state === 'progressing' || d.state === 'paused')
          ? { ...d, state: 'interrupted', speed: 0, eta: 0 }
          : d
      ));
    } catch { return []; }
  })();
  let dlAutoCloseTimer = 0;
  let dlDoneFlashTimer = 0;
  let dlHovered = false;
  let dlShowDoneCheck = false;
  const dlSeenIds = new Set(dlItems.map((d) => d.id));

  function saveDlItems() {
    try { localStorage.setItem(DL_STORE_KEY, JSON.stringify(dlItems.slice(0, 40))); } catch { /* ignore */ }
  }

  function formatEta(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return '';
    if (s < 60) return `${s}s left`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    if (m < 60) return rem ? `${m}m ${rem}s left` : `${m}m left`;
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m left`;
  }

  function formatRelAgo(ts) {
    const diff = Math.max(0, Math.floor((Date.now() - (Number(ts) || Date.now())) / 1000));
    if (diff < 20) return 'Just now';
    if (diff < 60) return `${diff}s ago`;
    const m = Math.floor(diff / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }

  function fileBadge(name = '') {
    const ext = (String(name).split('.').pop() || '').toLowerCase();
    if (['dmg', 'pkg', 'app', 'exe', 'msi'].includes(ext)) return { tag: ext.toUpperCase(), cls: 'app' };
    if (['zip', 'tar', 'gz', 'tgz', 'rar', '7z', 'xz'].includes(ext)) return { tag: 'ZIP', cls: 'zip' };
    if (ext === 'pdf') return { tag: 'PDF', cls: 'pdf' };
    if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'heic', 'avif'].includes(ext)) return { tag: 'IMG', cls: 'img' };
    if (['mp4', 'mov', 'webm', 'mkv', 'avi'].includes(ext)) return { tag: 'VID', cls: 'vid' };
    if (['mp3', 'wav', 'flac', 'm4a', 'ogg'].includes(ext)) return { tag: 'AUD', cls: 'aud' };
    if (['js', 'ts', 'py', 'json', 'html', 'css', 'md', 'swift', 'sh', 'fraymod', 'fraysync'].includes(ext)) return { tag: ext.slice(0, 4).toUpperCase(), cls: 'code' };
    if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'csv', 'txt'].includes(ext)) return { tag: ext.slice(0, 3).toUpperCase(), cls: 'doc' };
    return { tag: (ext && ext.length <= 4 ? ext.toUpperCase() : 'FILE'), cls: 'file' };
  }

  function updateDlButton() {
    if (!dlBtn) return;
    const active = dlItems.filter((d) => d.state === 'progressing' || d.state === 'paused');
    const progressing = dlItems.filter((d) => d.state === 'progressing');
    const icEl = dlBtn.querySelector('.dl-tb-ic');
    const badgeEl = dlBtn.querySelector('.dl-tb-badge');
    const ringFg = dlBtn.querySelector('.dl-ring-fg');
    const C = 2 * Math.PI * 9.5; // ~59.69

    dlBtn.classList.toggle('is-active', active.length > 0);
    dlBtn.classList.toggle('is-paused', active.length > 0 && progressing.length === 0);
    dlBtn.classList.toggle('is-done', dlShowDoneCheck && active.length === 0);

    if (icEl) {
      icEl.innerHTML = (dlShowDoneCheck && active.length === 0) ? F.icon('check') : F.icon('download');
    }
    if (ringFg) {
      ringFg.style.strokeDasharray = `${C}`;
      if (active.length > 0) {
        let sumRec = 0; let sumTot = 0;
        for (const d of active) { sumRec += (d.received || 0); sumTot += (d.total || 0); }
        const pct = sumTot > 0 ? Math.max(0.04, Math.min(1, sumRec / sumTot)) : 0.32;
        ringFg.style.strokeDashoffset = `${(C * (1 - pct)).toFixed(2)}`;
      } else {
        ringFg.style.strokeDashoffset = `${C}`;
      }
    }
    if (badgeEl) {
      if (active.length > 1) {
        badgeEl.textContent = String(active.length);
        badgeEl.hidden = false;
      } else {
        badgeEl.hidden = true;
      }
    }
    if (active.length) {
      const top = active[0];
      const pct = top.total ? Math.round((top.received / top.total) * 100) : 0;
      dlBtn.dataset.tip = `${active.length} active download${active.length > 1 ? 's' : ''} (${pct}%)`;
    } else {
      dlBtn.dataset.tip = 'Downloads (⌘⇧J)';
    }
  }

  function positionDlPop() {
    if (!dlPop) return;
    const anchor = (dlBtn && !dlBtn.hidden && dlBtn.getBoundingClientRect().width > 0) ? dlBtn : $('#urlbar');
    const W = 360;
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      const left = F.clamp(r.right - W, 12, window.innerWidth - W - 12);
      const top = Math.min(window.innerHeight - 160, Math.round(r.bottom + 8));
      dlPop.style.left = `${Math.round(left)}px`;
      dlPop.style.top = `${Math.max(12, top)}px`;
    }
  }

  function renderDlPop() {
    if (!dlPop) return;
    dlPop.innerHTML = '';

    const activeCount = dlItems.filter((d) => d.state === 'progressing' || d.state === 'paused').length;
    const hasFinished = dlItems.some((d) => d.state !== 'progressing' && d.state !== 'paused');

    const head = F.h('div.dl-pop-head', {},
      F.h('div.dl-pop-title', {},
        F.h('span', { text: activeCount ? `Downloads (${activeCount} active)` : 'Recent download history' }),
      ),
      F.h('div.dl-pop-hacts', {},
        F.h('button.ib.xs', {
          html: F.icon('folder'),
          dataset: { tip: 'Open Downloads folder' },
          onclick: () => { F.native.openDownloadsFolder?.(); },
        }),
        hasFinished ? F.h('button.ib.xs', {
          html: F.icon('trash'),
          dataset: { tip: 'Clear finished downloads' },
          onclick: () => {
            dlItems = dlItems.filter((d) => d.state === 'progressing' || d.state === 'paused');
            saveDlItems();
            updateDlButton();
            renderDlPop();
          },
        }) : '',
      ),
    );

    const list = F.h('div.dl-pop-list');
    if (!dlItems.length) {
      list.append(F.h('div.dl-pop-empty', {},
        F.h('div.dl-empty-ic', { html: F.icon('download') }),
        F.h('strong', { text: 'No recent downloads' }),
        F.h('span', { text: 'Files you download will appear here with live progress and quick actions.' }),
      ));
    } else {
      for (const d of dlItems.slice(0, 12)) {
        const isProg = d.state === 'progressing';
        const isPaused = d.state === 'paused';
        const isDone = d.state === 'completed';
        const isFail = !isProg && !isPaused && !isDone;
        const pct = d.total > 0 ? Math.min(100, Math.round((d.received / d.total) * 100)) : 0;
        const badge = fileBadge(d.name);

        let subTxt = '';
        if (isProg) {
          const parts = [
            d.total ? `${F.bytes(d.received)} / ${F.bytes(d.total)}` : F.bytes(d.received),
            d.speed ? `${F.bytes(d.speed)}/s` : (d.total ? `${pct}%` : 'Downloading…'),
            d.eta ? formatEta(d.eta) : '',
          ].filter(Boolean);
          subTxt = parts.join(' · ');
        } else if (isPaused) {
          subTxt = `Paused · ${F.bytes(d.received)}${d.total ? ` / ${F.bytes(d.total)} (${pct}%)` : ''}`;
        } else if (isDone) {
          subTxt = `${F.bytes(d.total || d.received)} · Done · ${formatRelAgo(d.updatedAt || d.started)}`;
        } else {
          subTxt = `${d.state === 'cancelled' ? 'Cancelled' : 'Interrupted'} · ${formatRelAgo(d.updatedAt || d.started)}`;
        }

        const acts = F.h('div.dl-row-acts');
        if (isProg) {
          acts.append(
            F.h('button.ib.xs', {
              html: F.icon('pause'),
              dataset: { tip: 'Pause' },
              onclick: (e) => { e.stopPropagation(); F.native.pauseDownload?.(d.id); },
            }),
            F.h('button.ib.xs', {
              html: F.icon('x'),
              dataset: { tip: 'Cancel' },
              onclick: (e) => { e.stopPropagation(); F.native.cancelDownload?.(d.id); },
            }),
          );
        } else if (isPaused) {
          acts.append(
            F.h('button.ib.xs', {
              html: F.icon('play'),
              dataset: { tip: 'Resume' },
              onclick: (e) => { e.stopPropagation(); F.native.resumeDownload?.(d.id); },
            }),
            F.h('button.ib.xs', {
              html: F.icon('x'),
              dataset: { tip: 'Cancel' },
              onclick: (e) => { e.stopPropagation(); F.native.cancelDownload?.(d.id); },
            }),
          );
        } else if (isDone) {
          acts.append(
            F.h('button.ib.xs', {
              html: F.icon('folder'),
              dataset: { tip: 'Show in Finder' },
              onclick: (e) => { e.stopPropagation(); F.native.showDownload?.(d.path); },
            }),
            d.url ? F.h('button.ib.xs', {
              html: F.icon('link'),
              dataset: { tip: 'Copy download link' },
              onclick: (e) => {
                e.stopPropagation();
                navigator.clipboard?.writeText(d.url).catch(() => {});
                F.toast('Copied download link', { icon: 'link' });
              },
            }) : '',
            F.h('button.ib.xs', {
              html: F.icon('x'),
              dataset: { tip: 'Remove from list' },
              onclick: (e) => {
                e.stopPropagation();
                dlItems = dlItems.filter((x) => x.id !== d.id);
                saveDlItems();
                updateDlButton();
                renderDlPop();
              },
            }),
          );
        } else {
          acts.append(
            d.url ? F.h('button.ib.xs', {
              html: F.icon('reload'),
              dataset: { tip: 'Retry download' },
              onclick: (e) => { e.stopPropagation(); F.native.retryDownload?.(d.url); },
            }) : '',
            F.h('button.ib.xs', {
              html: F.icon('x'),
              dataset: { tip: 'Remove' },
              onclick: (e) => {
                e.stopPropagation();
                dlItems = dlItems.filter((x) => x.id !== d.id);
                saveDlItems();
                updateDlButton();
                renderDlPop();
              },
            }),
          );
        }

        const row = F.h(`div.dl-pop-row${isDone ? '.clickable' : ''}${isFail ? '.is-fail' : ''}`, {
          onclick: () => {
            if (isDone && d.path) {
              F.native.openDownload?.(d.path);
              dlPop.hidden = true;
            }
          },
        },
          F.h(`div.dl-type-badge.t-${badge.cls}`, { text: badge.tag }),
          F.h('div.dl-row-main', {},
            F.h('div.dl-row-name', { text: d.name, title: d.name }),
            F.h('div.dl-row-sub', { text: subTxt }),
            (isProg || isPaused) ? F.h(`div.dl-row-bar${isPaused ? '.paused' : ''}${!d.total ? '.indet' : ''}`, {},
              F.h('i', { style: { width: d.total ? `${pct}%` : '45%' } }),
            ) : '',
          ),
          acts,
        );
        list.append(row);
      }
    }

    const foot = F.h('div.dl-pop-foot', {},
      F.h('button.dl-pop-all', {
        onclick: () => { dlPop.hidden = true; F.panels.open('downloads'); },
      },
        F.h('span', { text: 'Full download history' }),
        F.h('kbd', { text: `${F.mod}⇧J` }),
      ),
    );

    dlPop.append(head, list, foot);
  }

  if (dlPop) {
    dlPop.addEventListener('mouseenter', () => { dlHovered = true; clearTimeout(dlAutoCloseTimer); });
    dlPop.addEventListener('mouseleave', () => { dlHovered = false; });
  }
  document.addEventListener('mousedown', (e) => {
    if (dlPop && !dlPop.hidden && !e.target.closest('#dl-pop') && !e.target.closest('#btn-dl')) {
      dlPop.hidden = true;
    }
  });
  F.on('escape', () => { if (dlPop) dlPop.hidden = true; });
  F.on('page-focus', () => { if (dlPop && !dlHovered) dlPop.hidden = true; });

  F.toggleDownloadsPop = (forceOpen = null) => {
    if (!dlPop) return;
    clearTimeout(dlAutoCloseTimer);
    const shouldOpen = forceOpen === null ? dlPop.hidden : !!forceOpen;
    if (!shouldOpen) { dlPop.hidden = true; return; }
    renderDlPop();
    positionDlPop();
    dlPop.hidden = false;
  };

  F.getDownloads = () => dlItems;

  F.updateDownloadPill = (item) => {
    if (!item || !item.id) return;
    const isNew = !dlSeenIds.has(item.id);
    dlSeenIds.add(item.id);

    const idx = dlItems.findIndex((d) => d.id === item.id);
    if (idx >= 0) dlItems[idx] = { ...dlItems[idx], ...item };
    else dlItems.unshift(item);
    dlItems = dlItems.slice(0, 40);
    saveDlItems();

    if (item.state === 'completed') {
      dlShowDoneCheck = true;
      clearTimeout(dlDoneFlashTimer);
      dlDoneFlashTimer = setTimeout(() => { dlShowDoneCheck = false; updateDlButton(); }, 3400);
    }

    updateDlButton();

    // Auto-pop Chrome-style Downloads bubble when a new download starts!
    if (isNew && item.state === 'progressing') {
      clearTimeout(dlAutoCloseTimer);
      renderDlPop();
      positionDlPop();
      if (dlPop) dlPop.hidden = false;
    } else if (dlPop && !dlPop.hidden) {
      renderDlPop();
    }

    // Auto-dismiss after completion if user isn't interacting with the bubble
    const anyActive = dlItems.some((d) => d.state === 'progressing' || d.state === 'paused');
    if (item.state === 'completed' && !anyActive && dlPop && !dlPop.hidden && !dlHovered) {
      clearTimeout(dlAutoCloseTimer);
      dlAutoCloseTimer = setTimeout(() => {
        if (dlPop && !dlHovered) dlPop.hidden = true;
      }, 5500);
    }
  };

  // Initialize toolbar Downloads icon immediately on startup
  updateDlButton();

  // ───────────── Keyboard Shortcuts Cheat Sheet (⌘/) ─────────────
  F.showShortcuts = () => F.modal((box, close) => {
    const m = F.mod;
    const list = [
      ['Command Palette', F.fmtKeys('⌘K')],
      ['New Tab', F.fmtKeys('⌘T')],
      ['New Tab Group', F.fmtKeys('⌥⌘G')],
      ['Focus Address Bar', F.fmtKeys('⌘L')],
      ['Search Open Tabs', F.fmtKeys('⌘⇧A')],
      ['Close Tab', F.fmtKeys('⌘W')],
      ['Reopen Closed Tab', F.fmtKeys('⌘⇧T')],
      ['Toggle Compact Sidebar', F.fmtKeys('⌘S')],
      ['Zen Focus Mode', F.fmtKeys('⌘⇧F')],
      ['Spatial Tab Switcher', 'Ctrl+Tab'],
      ['Split View', F.fmtKeys('⌘\\')],
      ['Web AI Sidebar', F.fmtKeys('⌘E')],
      ['Wali AI Agent', F.fmtKeys('⌥⌘B')],
      ['Fray Studio', F.fmtKeys('⌥⌘S')],
      ['Panic Button', F.fmtKeys('⌘⇧X / F12')],
      ['Reader Mode', F.fmtKeys('⌥⌘R')],
      ['Picture in Picture', F.fmtKeys('⌘⇧P')],
      ['Find in Page', F.fmtKeys('⌘F')],
      ['Screenshot Page', F.fmtKeys('⌘⇧S')],
      ['Glance Link Preview', F.isMac ? 'Option + Click' : 'Alt + Click'],
      ['Next / Prev Workspace', F.isMac ? 'Ctrl+⌥+← / →' : 'Ctrl+Alt+← / →'],
      ['Welcome to Fray Tour', F.fmtKeys('⇧⌥K')],
      ['Settings', F.fmtKeys('⌘,')],
    ];
    const grid = F.h('div.sc-grid');
    list.forEach(([label, keys]) => {
      grid.append(F.h('div.sc-row', {}, F.h('span', { text: label }), F.h('kbd', { text: keys })));
    });
    box.append(
      F.h('h3', { text: 'Keyboard Shortcuts' }),
      F.h('p.sub', { text: 'Tip: Type !yt, !gh, !w, !r, or !g in the search bar for instant site searches.' }),
      grid,
      F.h('div.modal-actions', {}, F.h('button.btn.primary', { text: 'Done', onclick: () => close(true) })),
    );
  });

  // ───────────── Reading List (Chrome / Safari Read Later) ─────────────
  F.saveToReadingList = (tab = F.activeTab()) => {
    if (!tab || !/^https?:/.test(tab.url)) return F.toast('Open a webpage first to save it', { icon: 'book' });
    const list = F.data.readingList || (F.data.readingList = []);
    const exists = list.find((x) => x.url === tab.url);
    if (exists) {
      exists.read = false;
      exists.added = Date.now();
      F.save('readingList');
      F.panels.refresh();
      return F.toast('Already in Reading List', { icon: 'book', action: 'Open', onAction: () => F.panels.open('reading') });
    }
    list.unshift({ id: F.uid(), url: tab.url, title: tab.title || tab.url, favicon: tab.favicon, read: false, added: Date.now() });
    F.save('readingList');
    F.panels.refresh();
    F.toast('Saved to Reading List', { icon: 'book', action: 'Open', onAction: () => F.panels.open('reading') });
  };

  // ───────────── Chrome-Style Site Information & Permissions Popover ─────────────
  const sitePop = $('#site-pop');
  document.addEventListener('mousedown', (e) => {
    if (!sitePop.hidden && !e.target.closest('#site-pop') && !e.target.closest('#url-icon')) {
      sitePop.hidden = true;
    }
  });
  F.on('escape', () => { sitePop.hidden = true; });

  F.toggleSitePop = async () => {
    if (!sitePop.hidden) { sitePop.hidden = true; return; }
    shieldPop.hidden = true;
    ccPop.hidden = true;
    await renderSitePop();
    placeBelowUrlbar(sitePop, false);
    sitePop.hidden = false;
  };

  async function renderSitePop() {
    const t = F.activeTab();
    const url = t?.url || '';
    const isHttps = url.startsWith('https:');
    const isHttp = url.startsWith('http:');
    const isWeb = isHttps || isHttp;
    const host = F.hostname(url) || 'Fray';
    const origin = (() => { try { return new URL(url).origin; } catch { return ''; } })();

    sitePop.innerHTML = '';
    const perms = isWeb ? (await F.native.sitePerms(host)) || {} : {};

    const head = F.h('div.sp-head', {},
      F.h('div', {},
        F.h(`div.sp-title${isHttp ? '.warn' : ''}`, {
          html: `${F.icon(isHttps ? 'lock' : isHttp ? 'unlock' : 'shield')}<span>${isHttps ? 'Connection is secure' : isHttp ? 'Not secure (HTTP)' : 'Fray internal page'}</span>`,
        }),
        F.h('div.sp-host', { text: isWeb ? host : url }),
      ),
      isWeb ? F.h('button.ib.xs', { html: F.icon('copy'), dataset: { tip: 'Copy URL' }, onclick: () => F.runCommand('copy-url') }) : '',
    );
    sitePop.append(head);

    if (isWeb) {
      // Live Reading Time & Instant Page Filters
      const statsRow = F.h('div.site-stats-strip', {}, F.h('span', { text: 'Analyzing reading time…' }));
      F.getReadingStats?.(t).then((st) => {
        if (!statsRow.isConnected) return;
        if (st && st.words > 20) {
          statsRow.innerHTML = '';
          statsRow.append(
            F.h('span', { text: `${st.mins} min read · ${st.words.toLocaleString()} words` }),
            F.h('button.btn.xs', { text: 'Listen', onclick: () => { sitePop.hidden = true; F.toggleReadAloud?.(t); } }),
          );
        } else {
          statsRow.remove();
        }
      });
      sitePop.append(statsRow);

      const f = t?.filters || {};
      const mkFilterPill = (key, label) => {
        const b = F.h(`button.btn.xs${f[key] ? '.primary' : ''}`, {
          text: label,
          onclick: async () => { await F.togglePageFilter?.(key, t); renderSitePop(); },
        });
        return b;
      };
      sitePop.append(F.h('div.site-filters', {},
        mkFilterPill('dark', 'Quick Dark'),
        mkFilterPill('gray', 'Grayscale'),
        mkFilterPill('calm', 'Calm Motion'),
      ));

      if (F.settings?.studio?.forceDark) {
        const excl = (F.settings.studio.forceDarkExclude || []).includes(host);
        sitePop.append(F.h('div.sp-row', { style: { paddingTop: '8px', borderTop: '1px solid var(--line)', marginTop: '6px' } },
          F.h('span', { text: 'Force Dark on this site' }),
          F.h(`button.btn.xs${excl ? '' : '.primary'}`, {
            text: excl ? 'Excluded' : 'Active',
            onclick: async () => { await F.toggleForceDarkSite?.(host); renderSitePop(); },
          }),
        ));
      }

      const permRows = [
        ['media', 'Camera & Microphone'],
        ['geolocation', 'Location'],
        ['notifications', 'Notifications'],
        ['clipboard-read', 'Clipboard'],
      ];
      const list = F.h('div.sp-list');
      for (const [key, label] of permRows) {
        const cur = perms[key];
        const sel = F.h('select', {
          style: { border: '1px solid var(--line)', background: 'var(--input-bg)', borderRadius: '7px', padding: '2px 7px', fontSize: '11.5px', color: 'var(--fg)', outline: 'none' },
          onchange: async () => {
            const v = sel.value === 'ask' ? null : sel.value === 'allow';
            await F.native.setSitePerm(host, key, v);
            F.toast(`${label}: ${sel.value}`, { icon: 'lock' });
          },
        },
          F.h('option', { value: 'ask', text: 'Ask', selected: cur === undefined }),
          F.h('option', { value: 'allow', text: 'Allow', selected: cur === true }),
          F.h('option', { value: 'block', text: 'Block', selected: cur === false }),
        );
        list.append(F.h('div.sp-row', {}, F.h('span', { text: label }), sel));
      }
      sitePop.append(list);

      const clearSiteBtn = F.h('button.btn.sm', {
        text: 'Clear Data',
        dataset: { tip: 'Clear cookies & storage for this site' },
        onclick: async () => {
          if (!origin) return;
          await F.native.clearSiteOrigin(origin);
          sitePop.hidden = true;
          F.viewOf(t)?.reload();
          F.toast(`Cleared cookies & data for ${host}`, { icon: 'trash' });
        },
      });
      const shieldBtn = F.h('button.btn.sm', {
        text: 'Shield',
        onclick: () => { sitePop.hidden = true; F.toggleShieldPop(); },
      });
      const qrBtn = F.h('button.btn.sm', {
        text: 'QR Code',
        onclick: () => { sitePop.hidden = true; F.showQrCode(url, t?.title); },
      });
      sitePop.append(F.h('div.sp-foot', {}, clearSiteBtn, qrBtn, shieldBtn));
    } else {
      sitePop.append(
        F.h('div.sp-list', {}, F.h('div.sp-row', {}, F.h('span', { text: 'Served directly from Fray with zero tracking.' }))),
      );
    }
  }

  // ───────────── macOS Control Center Popover (Spacious Command Widget) ─────────────
  const ccPop = $('#cc-pop');
  document.addEventListener('mousedown', (e) => {
    if (!ccPop.hidden && !e.target.closest('#cc-pop') && !e.target.closest('#btn-menu')) {
      ccPop.hidden = true;
    }
  });
  F.on('escape', () => { ccPop.hidden = true; });

  F.toggleControlCenter = () => {
    if (!ccPop.hidden) { ccPop.hidden = true; return; }
    shieldPop.hidden = true;
    sitePop.hidden = true;
    renderControlCenter();
    ccPop.hidden = false;
  };

  function renderControlCenter() {
    const s = F.settings;
    const t = F.activeTab();
    const isLight = document.body.classList.contains('light');
    const zoomPct = Math.round(Math.pow(1.2, t?.zoom || 0) * 100);
    const run = (fn) => { ccPop.hidden = true; fn(); };

    ccPop.innerHTML = '';

    // 2×2 Primary Toggle Tiles
    const mkTile = (icon, title, sub, on, onclick) => {
      const el = F.h('button.cc-tile', { onclick },
        F.h('span.cc-ic', { html: F.icon(icon) }),
        F.h('span.cc-tile-meta', {}, F.h('strong', { text: title }), F.h('small', { text: sub })),
      );
      el.classList.toggle('on', !!on);
      return el;
    };

    const toggles = F.h('div.cc-toggles', {},
      mkTile('shield', 'Fray Shield', s.privacy.adblock ? `${t?.blocked || 0} blocked` : 'Paused', s.privacy.adblock, async () => {
        await F.toggleShield();
        renderControlCenter();
      }),
      mkTile(isLight ? 'sun' : 'moon', isLight ? 'Light Mode' : 'Dark Mode', 'Click to switch', isLight, async () => {
        await F.patchSettings({ theme: isLight ? 'dark' : 'light' });
        setTimeout(renderControlCenter, 20);
      }),
      mkTile(s.tabLayout === 'horizontal' ? 'rows' : 'sidebar', s.tabLayout === 'horizontal' ? 'Top Tabs' : 'Side Tabs', 'Click to switch', s.tabLayout === 'horizontal', async () => {
        await F.runCommand('toggle-tab-layout');
        setTimeout(renderControlCenter, 20);
      }),
      mkTile('eyeoff', 'Force Dark', s.studio?.forceDark ? 'All pages dark' : 'Off', !!s.studio?.forceDark, async () => {
        await F.patchSettings({ studio: { forceDark: !s.studio?.forceDark } });
        setTimeout(renderControlCenter, 20);
      }),
    );

    // Page Zoom, Playback Speed & Audio Strip
    const zoomRow = F.h('div.cc-zoom', {},
      F.h('span', { text: 'Zoom & Media' }),
      F.h('button.ib.xs', { html: F.icon('minus'), dataset: { tip: 'Zoom out (⌘-)' }, onclick: () => { F.runCommand('zoom', -1); renderControlCenter(); } }),
      F.h('button.cc-zoom-val', { text: `${zoomPct}%`, dataset: { tip: 'Reset zoom (⌘0)' }, onclick: () => { F.runCommand('zoom', 0); renderControlCenter(); } }),
      F.h('button.ib.xs', { html: F.icon('plus'), dataset: { tip: 'Zoom in (⌘+)' }, onclick: () => { F.runCommand('zoom', 1); renderControlCenter(); } }),
      F.h('button.cc-zoom-val', { text: `${t?.speed || 1}×`, dataset: { tip: 'Cycle video/audio speed' }, onclick: async () => { await F.cyclePlaybackSpeed?.(t); renderControlCenter(); } }),
      F.h('button.ib.xs', { html: F.icon('mute'), dataset: { tip: 'Mute / Unmute all tabs' }, onclick: () => run(() => F.runCommand('mute-all')) }),
    );

    // 3×4 Quick Actions Grid (includes flagship innovative powers)
    const ACTIONS = [
      ['wand', 'Fray Studio', () => F.panels.open('look')],
      ['cpu', 'Limiter', () => F.panels.open('studio:limiter')],
      ['shield', F.isPanicActive?.() ? 'Restore' : 'Panic Mode', () => F.togglePanic?.()],
      ['flux', 'Wali AI', () => F.panels.open('flux')],
      ['focus', F.focusMode ? 'Exit Focus' : 'Zen Focus', () => F.toggleFocusMode?.()],
      ['float', 'Float Tab', () => F.floatWin?.open(t?.url, t?.title)],
      ['split', 'Split View', () => F.palette.open('split')],
      ['reader', 'Reader', () => F.runCommand('reader')],
      ['droplet', 'Eyedropper', () => F.pickColor?.()],
      ['archive', 'Sessions', () => F.openSessionsModal?.()],
      ['camera', 'Screenshot', () => F.runCommand('screenshot')],
      ['zap', 'Site Boost', () => F.openBoost(t)],
    ];
    const grid = F.h('div.cc-grid', {},
      ACTIONS.map(([ic, label, fn]) => F.h('button.cc-act', { onclick: () => run(fn) },
        F.h('span', { html: F.icon(ic) }),
        F.h('span', { text: label }),
      )),
    );

    // Footer Strip
    const foot = F.h('div.cc-foot', {},
      F.h('button.cc-foot-btn', { text: 'Private', onclick: () => run(() => F.native.newWindow({ isPrivate: true })) }),
      F.h('button.cc-foot-btn', { text: 'Passwords', onclick: () => run(() => F.panels.open('passwords')) }),
      F.h('button.cc-foot-btn', { text: 'Extensions', onclick: () => run(() => F.panels.open('extensions')) }),
      F.h('button.cc-foot-btn', { text: 'Settings', onclick: () => run(() => F.runCommand('settings')) }),
    );

    ccPop.append(toggles, zoomRow, grid, foot);
  }

  // ───────────── Offline QR Code Share Modal (Pure ISO/IEC 18004 Byte-Mode QR SVG) ─────────────
  function makeQrSvg(text) {
    const bytes = [...new TextEncoder().encode(String(text || '').slice(0, 220))];
    // Versions 1..10 (ECC Level L): [version, dataCodewords, eccPerBlock, blocks, alignPositions]
    const VERS = [
      [1, 19, 7, 1, []],
      [2, 34, 10, 1, [6, 18]],
      [3, 55, 15, 1, [6, 22]],
      [4, 80, 20, 1, [6, 26]],
      [5, 108, 26, 1, [6, 30]],
      [6, 136, 18, 2, [6, 34]],
      [7, 156, 20, 2, [6, 22, 38]],
      [8, 194, 24, 2, [6, 24, 42]],
      [9, 232, 30, 2, [6, 26, 46]],
      [10, 274, 18, 4, [6, 28, 50]],
    ];
    const spec = VERS.find((v) => v[1] >= bytes.length + (v[0] < 10 ? 2 : 3)) || VERS[VERS.length - 1];
    const [ver, dataCap, eccLen, numBlocks, alignPos] = spec;
    const size = 17 + ver * 4;

    // Bitstream: Byte mode (0100), length (8 or 16 bits), payload, terminator, pad bytes
    const bits = [];
    const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pushBits(0b0100, 4);
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);
    const maxBits = dataCap * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }
    let pad = 0;
    while (codewords.length < dataCap) codewords.push(pad++ % 2 === 0 ? 0xec : 0x11);

    // GF(256) Reed-Solomon ECC
    const gfMul = (a, b) => {
      let r = 0;
      for (let i = 0; i < 8; i++) {
        if (b & 1) r ^= a;
        const hi = a & 0x80;
        a = (a << 1) & 0xff;
        if (hi) a ^= 0x1d;
        b >>= 1;
      }
      return r;
    };
    let gen = [1];
    let root = 1;
    for (let i = 0; i < eccLen; i++) {
      const next = new Array(gen.length + 1).fill(0);
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= gfMul(gen[j], root);
      }
      gen = next;
      root = gfMul(root, 2);
    }
    const rsEncode = (data) => {
      const rem = new Array(eccLen).fill(0);
      for (const b of data) {
        const factor = b ^ rem.shift();
        rem.push(0);
        for (let i = 0; i < eccLen; i++) rem[i] ^= gfMul(gen[i + 1], factor);
      }
      return rem;
    };

    // Split into blocks & interleave
    const shortBlocks = numBlocks - (dataCap % numBlocks);
    const shortLen = Math.floor(dataCap / numBlocks);
    const dBlocks = []; const eBlocks = [];
    let off = 0;
    for (let i = 0; i < numBlocks; i++) {
      const len = shortLen + (i >= shortBlocks ? 1 : 0);
      const blk = codewords.slice(off, off + len);
      off += len;
      dBlocks.push(blk);
      eBlocks.push(rsEncode(blk));
    }
    const stream = [];
    const maxDLen = Math.max(...dBlocks.map((b) => b.length));
    for (let i = 0; i < maxDLen; i++) for (const b of dBlocks) if (i < b.length) stream.push(b[i]);
    for (let i = 0; i < eccLen; i++) for (const b of eBlocks) stream.push(b[i]);

    // Build module matrix
    const mat = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    const setF = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) { mat[r][c] = v ? 1 : 0; isFunc[r][c] = 1; } };
    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
        const d = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        setF(r0 + dr, c0 + dc, d === 0 || d === 1 || d === 3);
      }
    };
    drawFinder(0, 0); drawFinder(0, size - 7); drawFinder(size - 7, 0);
    for (let i = 8; i < size - 8; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    for (const r of alignPos) for (const c of alignPos) {
      if ((r < 9 && c < 9) || (r < 9 && c > size - 10) || (r > size - 10 && c < 9)) continue;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
        setF(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
      }
    }
    // Reserve format & version info areas
    for (let i = 0; i <= 8; i++) {
      if (!isFunc[8][i]) setF(8, i, 0);
      if (!isFunc[i][8]) setF(i, 8, 0);
    }
    for (let i = 0; i < 8; i++) { setF(8, size - 1 - i, 0); setF(size - 1 - i, 8, 0); }
    setF(size - 8, 8, 1);
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
      const vBits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >> i) & 1;
        const a = size - 11 + (i % 3); const b = Math.floor(i / 3);
        setF(a, b, bit); setF(b, a, bit);
      }
    }

    // Place data bits with mask 0 ((r + c) % 2 === 0)
    let bitIdx = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (isFunc[r][c]) continue;
          const byte = stream[bitIdx >> 3] || 0;
          const bit = (byte >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
          mat[r][c] = bit ^ (((r + c) & 1) === 0 ? 1 : 0);
        }
      }
    }

    // Write format info for ECC Level L (01) + Mask 0 (000) -> 0b01000 = 8 -> BCH + XOR 0x5412 = 0x77c4
    const fmt = 0x77c4;
    for (let i = 0; i <= 5; i++) mat[8][i] = (fmt >> (14 - i)) & 1;
    mat[8][7] = (fmt >> 8) & 1; mat[8][8] = (fmt >> 7) & 1; mat[7][8] = (fmt >> 6) & 1;
    for (let i = 9; i < 15; i++) mat[14 - i][8] = (fmt >> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) mat[8][size - 1 - i] = (fmt >> i) & 1;
    for (let i = 0; i < 7; i++) mat[size - 7 + i][8] = (fmt >> (14 - i)) & 1;

    const quiet = 2;
    const total = size + quiet * 2;
    let d = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (mat[r][c]) d += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${d}" fill="#111114"/></svg>`;
  }

  F.showQrCode = (rawUrl, title = '') => {
    const t = F.activeTab();
    const target = rawUrl || t?.url;
    if (!target || !/^https?:/.test(target)) return F.toast('Open a webpage to generate a QR code', { icon: 'globe' });
    const clean = F.settings?.privacy?.cleanCopy !== false ? F.cleanUrl(target).url : target;
    F.modal((box, close) => {
      const svg = makeQrSvg(clean);
      box.append(
        F.h('h3', { text: 'Share via QR Code' }),
        F.h('p.sub', { text: title ? `Scan with your phone camera to open "${title}".` : 'Scan with your phone camera to open this page instantly.' }),
        F.h('div.qr-wrap', {},
          F.h('div.qr-frame', { html: svg }),
          F.h('div.qr-url', { text: clean }),
        ),
        F.h('div.modal-actions', {},
          F.h('button.btn', { text: 'Copy Link', onclick: () => { navigator.clipboard.writeText(clean); F.toast('Clean link copied', { icon: 'link' }); } }),
          F.h('button.btn.primary', { text: 'Done', onclick: () => close(true) }),
        ),
      );
    });
  };

  // ───────────── Main Menu ─────────────
  F.mainMenu = async () => {
    const id = await F.native.menu([
      { id: 'new-win', label: 'New Window', accelerator: 'CmdOrCtrl+N' },
      { id: 'private', label: 'New Private Window', accelerator: 'CmdOrCtrl+Shift+N' },
      { type: 'separator' },
      { id: 'palette', label: 'Command Palette', accelerator: 'CmdOrCtrl+K' },
      { id: 'split', label: 'Split View', accelerator: 'CmdOrCtrl+\\' },
      { id: 'ai-group', label: 'AI Group Open Tabs' },
      { type: 'separator' },
      { id: 'extensions', label: 'Extensions' },
      { id: 'passwords', label: 'Passwords' },
      { id: 'bookmarks', label: 'Bookmarks' },
      { id: 'history', label: 'History' },
      { id: 'downloads', label: 'Downloads' },
      { id: 'notes', label: 'Notes' },
      { type: 'separator' },
      { id: 'boost', label: 'Boost This Site…' },
      { id: 'screenshot', label: 'Screenshot Page' },
      { id: 'sleep', label: 'Sleep Inactive Tabs' },
      { type: 'separator' },
      { id: 'settings', label: 'Settings…', accelerator: 'CmdOrCtrl+,' },
    ]);
    if (!id) return;
    if (id === 'new-win') F.native.newWindow();
    else if (id === 'private') F.native.newWindow({ isPrivate: true });
    else if (id === 'palette') F.palette.open('commands');
    else if (id === 'split') F.palette.open('split');
    else if (id === 'ai-group') F.aiGroupTabs();
    else if (['extensions', 'passwords', 'bookmarks', 'history', 'downloads', 'notes'].includes(id)) F.panels.open(id);
    else if (id === 'boost') F.openBoost(F.activeTab());
    else if (id === 'screenshot') F.runCommand('screenshot');
    else if (id === 'sleep') F.sleepInactive();
    else if (id === 'settings') F.createTab('flux://settings');
  };

  // ───────────── AI Smart Tab Grouping ─────────────
  F.aiGroupTabs = () => {
    const tabs = F.tabs.filter((t) => !t.essential && !F.isHome(t.url));
    if (tabs.length < 3) return F.toast('Open at least 3 tabs to group them', { icon: 'wand' });
    const list = tabs.map((t, i) => `${i + 1}. ${t.title} (${F.hostname(t.url)})`).join('\n');
    F.panels.askAi(`Here are my open browser tabs:\n${list}\n\nSuggest clean workspace groups (with a short name for each, no emojis) and explain how to organize them.`);
  };

  // ───────────── Cloud Sync Helpers ─────────────
  F.cloudSyncPush = async () => {
    F.toast('Pushing profile to Fray Cloud…', { icon: 'cloud' });
    const r = await F.native.cloudSyncPush?.();
    if (r?.ok) F.toast('Profile synced to Fray Cloud', { icon: 'cloud' });
    else F.toast(r?.error || 'Cloud push failed — sign in first', { icon: 'cloud' });
  };
  F.cloudSyncPull = async () => {
    F.toast('Pulling latest snapshot from Fray Cloud…', { icon: 'cloud' });
    const r = await F.native.cloudSyncPull?.();
    if (r?.ok) {
      F.toast('Cloud snapshot restored', { icon: 'cloud' });
      const s = await F.native.getSettings?.();
      if (s) { F.settings = s; F.emit('render'); }
    } else {
      F.toast(r?.error || 'Cloud pull failed — sign in first', { icon: 'cloud' });
    }
  };

  // ───────────── Interactive Screenshot Annotation Editor ─────────────
  F.openScreenshotEditor = async (tab = F.activeTab()) => {
    const wcId = F.wcIdOf(tab);
    if (!wcId) return F.toast('Open a webpage first to annotate', { icon: 'camera' });
    const dataUrl = await F.native.captureDataUrl?.(wcId);
    if (!dataUrl) return F.toast('Could not capture page', { icon: 'camera' });

    const img = new Image();
    img.src = dataUrl;
    await new Promise((res) => { img.onload = res; img.onerror = res; });
    if (!img.naturalWidth) return;

    document.getElementById('shot-editor')?.remove();
    const overlay = F.h('div', { id: 'shot-editor' });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');

    let tool = 'arrow';
    let color = '#ff3b30';
    const history = [];
    const drawBase = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    const redraw = () => {
      drawBase();
      for (const op of history) renderOp(ctx, op);
    };
    const renderOp = (c, op) => {
      c.save();
      c.strokeStyle = op.color;
      c.fillStyle = op.color;
      c.lineWidth = Math.max(4, Math.round(canvas.width / 320));
      c.lineCap = 'round';
      c.lineJoin = 'round';
      if (op.tool === 'pen') {
        c.beginPath();
        op.pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
        c.stroke();
      } else if (op.tool === 'box') {
        c.strokeRect(op.x1, op.y1, op.x2 - op.x1, op.y2 - op.y1);
      } else if (op.tool === 'arrow') {
        const dx = op.x2 - op.x1, dy = op.y2 - op.y1;
        const ang = Math.atan2(dy, dx);
        const head = Math.max(16, c.lineWidth * 4.5);
        c.beginPath();
        c.moveTo(op.x1, op.y1);
        c.lineTo(op.x2, op.y2);
        c.stroke();
        c.beginPath();
        c.moveTo(op.x2, op.y2);
        c.lineTo(op.x2 - head * Math.cos(ang - 0.45), op.y2 - head * Math.sin(ang - 0.45));
        c.lineTo(op.x2 - head * Math.cos(ang + 0.45), op.y2 - head * Math.sin(ang + 0.45));
        c.closePath();
        c.fill();
      } else if (op.tool === 'blur') {
        const x = Math.min(op.x1, op.x2), y = Math.min(op.y1, op.y2);
        const w = Math.abs(op.x2 - op.x1), h = Math.abs(op.y2 - op.y1);
        if (w > 4 && h > 4) {
          c.fillStyle = '#0c0c0f';
          c.fillRect(x, y, w, h);
          c.fillStyle = 'rgba(255,255,255,0.14)';
          const cell = Math.max(10, Math.round(Math.min(w, h) / 4));
          for (let px = x; px < x + w; px += cell) {
            for (let py = y; py < y + h; py += cell) {
              if (((px + py) / cell) & 1) c.fillRect(px, py, Math.min(cell, x + w - px), Math.min(cell, y + h - py));
            }
          }
        }
      } else if (op.tool === 'text' && op.text) {
        const sz = Math.max(22, Math.round(canvas.width / 46));
        c.font = `700 ${sz}px -apple-system, BlinkMacSystemFont, sans-serif`;
        c.shadowColor = 'rgba(0,0,0,0.65)';
        c.shadowBlur = 6;
        c.fillText(op.text, op.x1, op.y1);
      }
      c.restore();
    };
    drawBase();

    const toPt = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * canvas.width,
        y: ((e.clientY - r.top) / r.height) * canvas.height,
      };
    };
    let curOp = null;
    canvas.onmousedown = async (e) => {
      const p = toPt(e);
      if (tool === 'text') {
        const txt = await F.prompt('Add annotation text', { placeholder: 'Type label…' });
        if (txt) { history.push({ tool: 'text', color, x1: p.x, y1: p.y, text: txt }); redraw(); }
        return;
      }
      curOp = tool === 'pen' ? { tool, color, pts: [p] } : { tool, color, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
    };
    canvas.onmousemove = (e) => {
      if (!curOp) return;
      const p = toPt(e);
      if (curOp.tool === 'pen') curOp.pts.push(p);
      else { curOp.x2 = p.x; curOp.y2 = p.y; }
      redraw();
      renderOp(ctx, curOp);
    };
    const finishOp = () => {
      if (!curOp) return;
      history.push(curOp);
      curOp = null;
      redraw();
    };
    canvas.onmouseup = finishOp;
    canvas.onmouseleave = finishOp;

    const toolBtns = {};
    const bar = F.h('div.shot-bar', {},
      F.h('div.shot-group', {},
        [['arrow', 'Arrow'], ['box', 'Box'], ['pen', 'Pen'], ['blur', 'Redact'], ['text', 'Text']].map(([id, lbl]) => {
          const b = F.h(`button.btn.sm${tool === id ? '.primary' : ''}`, {
            text: lbl,
            onclick: () => {
              tool = id;
              Object.entries(toolBtns).forEach(([k, el]) => el.classList.toggle('primary', k === id));
            },
          });
          toolBtns[id] = b;
          return b;
        }),
      ),
      F.h('div.shot-group', {},
        ['#ff3b30', '#0a84ff', '#30d158', '#ffd60a', '#ffffff'].map((c) => {
          const sw = F.h(`button.shot-sw${c === color ? '.on' : ''}`, {
            style: { background: c },
            onclick: () => {
              color = c;
              bar.querySelectorAll('.shot-sw').forEach((x) => x.classList.toggle('on', x === sw));
            },
          });
          return sw;
        }),
      ),
      F.h('div.shot-group', {},
        F.h('button.btn.sm', { text: 'Undo', onclick: () => { history.pop(); redraw(); } }),
        F.h('button.btn.sm', {
          text: 'Copy',
          onclick: async () => {
            await F.native.savePngDataUrl?.({ dataUrl: canvas.toDataURL('image/png'), copyOnly: true });
            F.toast('Annotated screenshot copied', { icon: 'camera' });
            overlay.remove();
          },
        }),
        F.h('button.btn.sm.primary', {
          text: 'Save PNG',
          onclick: async () => {
            const file = await F.native.savePngDataUrl?.({ dataUrl: canvas.toDataURL('image/png'), copyOnly: false });
            if (file) F.toast('Annotated screenshot saved & copied', { icon: 'camera', action: 'Show', onAction: () => F.native.showDownload?.(file) });
            overlay.remove();
          },
        }),
        F.h('button.ib.xs', { html: F.icon('x'), onclick: () => overlay.remove() }),
      ),
    );
    const onKey = (e) => { if (e.key === 'Escape') { overlay.remove(); removeEventListener('keydown', onKey); } };
    addEventListener('keydown', onKey);
    overlay.append(bar, F.h('div.shot-stage', {}, canvas));
    document.body.append(overlay);
  };

  // ───────────── Custom Keyboard Shortcuts Modal ─────────────
  const BINDABLE_CMDS = [
    ['flux', 'Toggle Wali AI Agent'],
    ['studio', 'Toggle Fray Studio'],
    ['panic', 'Trigger Panic Button'],
    ['screenshot-edit', 'Annotate Screenshot'],
    ['youtube-summary', 'Summarize YouTube Video'],
    ['focus-mode', 'Toggle Zen Focus Mode'],
    ['split', 'Open Split View Picker'],
    ['cloud-push', 'Cloud Sync Push'],
  ];
  F.formatKeyEvent = (e) => {
    const parts = [];
    if (e.metaKey) parts.push('Meta');
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    if (!['Meta', 'Control', 'Alt', 'Shift'].includes(e.key)) parts.push(k);
    return parts.length >= 2 ? parts.join('+') : '';
  };
  F.openKeybindingsModal = () => {
    F.modal((box, close) => {
      const renderModal = () => {
        const kb = { ...(F.settings?.keybindings || {}) };
        box.innerHTML = '';
        const list = F.h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', margin: '10px 0' } });
        for (const [cmd, label] of BINDABLE_CMDS) {
          const btn = F.h('button.btn.xs', { text: kb[cmd] || 'Record…' });
          btn.onclick = () => {
            btn.textContent = 'Press keys…';
            btn.classList.add('primary');
            const capture = (e) => {
              e.preventDefault(); e.stopPropagation();
              if (e.key === 'Escape') { removeEventListener('keydown', capture, true); renderModal(); return; }
              const combo = F.formatKeyEvent(e);
              if (!combo) return;
              removeEventListener('keydown', capture, true);
              kb[cmd] = combo;
              F.setSetting('keybindings', kb);
              renderModal();
            };
            addEventListener('keydown', capture, true);
          };
          list.append(F.h('div.st-mod-row', {},
            F.h('div.st-mod-info', {}, F.h('strong', { text: label })),
            btn,
            kb[cmd] ? F.h('button.ib.xs', {
              html: F.icon('x'), dataset: { tip: 'Clear' },
              onclick: () => { delete kb[cmd]; F.setSetting('keybindings', kb); renderModal(); },
            }) : '',
          ));
        }
        box.append(
          F.h('h3', { text: 'Custom Keyboard Shortcuts' }),
          F.h('p.sub', { text: 'Click any action and press a modifier + key combination to rebind it.' }),
          list,
          F.h('div.modal-actions', {},
            F.h('button.btn', { text: 'Reset All', onclick: () => { F.setSetting('keybindings', {}); renderModal(); } }),
            F.h('div.grow'),
            F.h('button.btn.primary', { text: 'Done', onclick: () => close(true) }),
          ),
        );
      };
      renderModal();
    });
  };
})();
