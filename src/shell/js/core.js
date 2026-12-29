/* Flux shell — core utilities, state & persistence */
'use strict';
const F = (window.F = {});
const N = window.fluxNative;
F.native = N;

const params = new URLSearchParams(location.search);
F.isPrivate = params.get('private') === '1';
F.isGuest = params.get('guest') === '1';
F.profileId = params.get('profile') || 'default';
F.isPrimary = params.get('primary') === '1';
F.startUrl = params.get('url');
F.partition = F.isGuest
  ? `flux-guest-${Date.now()}`
  : F.isPrivate
    ? 'flux-private'
    : F.profileId !== 'default'
      ? `persist:flux-p-${F.profileId}`
      : 'persist:flux';
F.isMac = N.platform === 'darwin';
F.isWin = N.platform === 'win32';
F.mod = F.isMac ? '⌘' : 'Ctrl+';
F.altMod = F.isMac ? '⌥' : 'Alt+';
F.shiftMod = F.isMac ? '⇧' : 'Shift+';
F.fmtKeys = (s) => {
  if (F.isMac) return String(s ?? '');
  return String(s ?? '')
    .replace(/⌘⇧/g, 'Ctrl+Shift+')
    .replace(/⌥⌘/g, 'Alt+Ctrl+')
    .replace(/⇧⌥/g, 'Shift+Alt+')
    .replace(/⌘/g, 'Ctrl+')
    .replace(/⌥/g, 'Alt+')
    .replace(/⇧/g, 'Shift+')
    .replace(/\+\+/g, '+');
};

F.$ = (s, r = document) => r.querySelector(s);
F.$$ = (s, r = document) => [...r.querySelectorAll(s)];
F.uid = () => Math.random().toString(36).slice(2, 10);
F.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
F.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
F.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** h('div.cls#id', {props}, ...children) */
F.h = (sel, props = {}, ...kids) => {
  const [, tag = 'div', rest = ''] = sel.match(/^([a-z0-9-]*)(.*)$/i);
  const el = document.createElement(tag || 'div');
  rest.replace(/([.#])([\w-]+)/g, (_, k, v) => { if (k === '.') el.classList.add(v); else el.id = v; });
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'className') { if (v) el.classList.add(...String(v).split(/\s+/).filter(Boolean)); }
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'value') el.value = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) el.append(k instanceof Node ? k : document.createTextNode(k));
  return el;
};

// ── Icons ──
const ICONS = {
  back: '<path d="m15 18-6-6 6-6"/>',
  forward: '<path d="m9 18 6-6-6-6"/>',
  reload: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  star: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"/>',
  reader: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  sparkles: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  note: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5z"/><path d="M15 3v6h6"/><path d="M7 13h6M7 17h8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bookmark: '<path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 21h14"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  sidebar: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18"/>',
  panel: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M15 3v18"/>',
  split: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 3v18"/>',
  rows: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 12h18"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  pip: '<rect x="2" y="4" width="20" height="16" rx="3"/><rect x="12" y="11.5" width="7" height="5.5" rx="1.2"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.2"/>',
  volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  mute: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
  pin: '<path d="M12 17v5"/><path d="M9 10.8V4h6v6.8l3 3.2v2H6v-2z"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  lock: '<rect x="4.5" y="11" width="15" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="4.5" y="11" width="15" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z"/>',
  pause: '<path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
  send: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  external: '<path d="M7 17 17 7M8 7h9v9"/>',
  eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c7 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  window: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/>',
  command: '<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/>',
  terminal: '<path d="m5 7 5 5-5 5M12 19h7"/>',
  wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M15 9h0M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  broom: '<path d="M19 3 9.5 12.5M7 13l4 4M3.5 21c2.5-.5 5-2 7.5-4.5l-4-4C4.5 15 3 17.5 3 21z"/>',
  ai: '<path d="M12 2a4 4 0 0 1 4 4v1a3 3 0 0 1 3 3v1a3 3 0 0 1-1 2.2V15a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4v-1.8A3 3 0 0 1 5 11v-1a3 3 0 0 1 3-3V6a4 4 0 0 1 4-4z"/><circle cx="9.5" cy="12" r="1"/><circle cx="14.5" cy="12" r="1"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><polygon points="16 8 14 14 8 16 10 10 16 8"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  film: '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M2.5 12h19M2.5 8h4.5M2.5 16h4.5M17 8h4.5M17 16h4.5"/>',
  inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.4 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.4-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.8 1.1z"/>',
  flask: '<path d="M9 3h6M10 3v6.2L4.6 18.4A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.6L14 9.2V3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',
  flame: '<path d="M12 2c.5 4-2.5 6.5-2.5 9.5a3.5 3.5 0 0 0 7 0c0-2-1-3.5-2-5 3 1.5 5 4.5 5 8a7.5 7.5 0 1 1-15 0c0-4 2.5-7 7.5-12.5z"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6M15.5 7.5 19 11M18 5l2.5 2.5"/>',
  puzzle: '<path d="M19.4 13a1.6 1.6 0 0 0 0-3.2h-.9V7a2 2 0 0 0-2-2h-2.8v-.9a1.6 1.6 0 0 0-3.2 0V5H7.7a2 2 0 0 0-2 2v3.3h.9a1.8 1.8 0 0 1 0 3.6h-.9V17a2 2 0 0 0 2 2h3v.9a1.6 1.6 0 0 0 3.2 0V19h2.6a2 2 0 0 0 2-2v-4z"/>',
  focus: '<path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/><circle cx="12" cy="12" r="2.2"/>',
  droplet: '<path d="m12 2.7 5.7 6.3a8 8 0 1 1-11.4 0z"/>',
  eye: '<path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  gauge: '<path d="M4.5 17.5a9 9 0 1 1 15 0"/><path d="M12 13l4-4"/><circle cx="12" cy="13" r="1.5"/>',
  archive: '<rect x="2.5" y="4" width="19" height="4.5" rx="1.5"/><path d="M4.5 8.5V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.5"/><path d="M10 13h4"/>',
  highlight: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
  float: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><rect x="11" y="10" width="8" height="7" rx="1.5"/>',
  gaugefast: '<path d="M13 4v16M4 12h16"/>',
  brain: '<path d="M9.5 3a3.5 3.5 0 0 0-3.2 2.1A3.3 3.3 0 0 0 4 8.3c0 1 .4 1.9 1.1 2.5A3.4 3.4 0 0 0 4 13.4a3.5 3.5 0 0 0 2.6 3.4A3.3 3.3 0 0 0 9.8 20h.7a1.5 1.5 0 0 0 1.5-1.5V4.5A1.5 1.5 0 0 0 10.5 3z"/><path d="M14.5 3a3.5 3.5 0 0 1 3.2 2.1A3.3 3.3 0 0 1 20 8.3c0 1-.4 1.9-1.1 2.5A3.4 3.4 0 0 1 20 13.4a3.5 3.5 0 0 1-2.6 3.4A3.3 3.3 0 0 1 14.2 20h-.7a1.5 1.5 0 0 1-1.5-1.5V4.5A1.5 1.5 0 0 1 13.5 3z"/>',
  flux: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.5-2.5 5.5-2.5 7 0"/><path d="M9.5 9.5c1.2-1.5 3.8-1.5 5 0"/><circle cx="12" cy="12" r="1.6"/>',
  database: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0M12 17.5V21.5M8.5 21.5h7"/>',
  cloud: '<path d="M17.5 19H7a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.4-1.5A4 4 0 0 1 17.5 19z"/>',
  wali: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5 13.7 10.3 17.5 12 13.7 13.7 12 17.5 10.3 13.7 6.5 12 10.3 10.3z"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18M8 14h3M13 14h3M8 17.5h3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  graduation: '<path d="m2 10 10-5 10 5-10 5z"/><path d="M6 12.2v4.8c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-4.8"/><path d="M22 10v6"/>',
};
F.PROFILE_COLORS = ['#0a84ff', '#ffffff', '#16a34a', '#14b8a6', '#f59e0b', '#f97316', '#ec4899', '#8b5cf6'];
F.isLightHex = (hex) => {
  const h = String(hex || '').replace('#', '');
  if (h.length !== 6) return false;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 0.299 + g * 0.587 + b * 0.114) > 186;
};
F.WS_ICONS = ['home', 'briefcase', 'compass', 'code', 'book', 'music', 'film', 'inbox', 'flask', 'layers', 'terminal', 'folder', 'flame', 'moon', 'star', 'heart', 'shield', 'cpu', 'grid', 'globe'];
F.wsIcon = (name) => F.icon(ICONS[name] ? name : 'layers');
F.icon = (name, cls = '') => `<svg class="i ${['play', 'pause'].includes(name) ? 'fill' : ''} ${cls}" viewBox="0 0 24 24">${ICONS[name] || ''}</svg>`;
F.iconEl = (name) => { const t = document.createElement('template'); t.innerHTML = F.icon(name); return t.content.firstChild; };
F.setIcon = (el, name) => { if (el) el.innerHTML = F.icon(name); };

F.LOGO = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="fxg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#28282c"/><stop offset="1" stop-color="#141417"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#fxg)" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/><path d="M22 46V24.5C22 19.5 25.5 17 30.5 17H43" fill="none" stroke="#f5f5f7" stroke-width="5.2" stroke-linecap="round"/><path d="M22 33.5c4.5-3.2 9-3.2 13.5 0s8.2 3.2 11.5 0" fill="none" stroke="#a1a1aa" stroke-width="4.4" stroke-linecap="round"/></svg>`;

// ── Favicons ──
const PALETTE = [['#525866', '#333742'], ['#4b5e82', '#2f3b54'], ['#476868', '#2a4141'], ['#6b5a7a', '#3d3347'], ['#6e6152', '#423930'], ['#4c6659', '#2b3d34']];
F.hostname = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
F.favEl = (url, favicon, cls = 'fav') => {
  const host = F.hostname(url);
  if (url && (url.startsWith('flux://wali') || url.startsWith('fray://wali'))) {
    const el = F.h(`span.${cls}`, { html: F.icon('wali') }); el.style.display = 'grid'; el.style.placeItems = 'center'; return el;
  }
  if (url && (url.startsWith('flux://') || url.startsWith('fray://'))) {
    const el = F.h(`span.${cls}`, { html: F.LOGO }); el.style.display = 'block'; return el;
  }
  const letter = () => {
    const ch = (host[0] || '•').toUpperCase();
    const [c1, c2] = PALETTE[[...host].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
    const el = F.h(`span.${cls}.letter`, { text: ch });
    el.style.setProperty('--c1', c1); el.style.setProperty('--c2', c2);
    return el;
  };
  if (!favicon) return letter();
  const img = F.h(`img.${cls}`, { src: favicon, draggable: false });
  img.onerror = () => img.replaceWith(letter());
  return img;
};

// ── Search & URL handling ──
F.ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=%s' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s' },
  brave: { name: 'Brave Search', url: 'https://search.brave.com/search?q=%s' },
  startpage: { name: 'Startpage', url: 'https://www.startpage.com/do/search?q=%s' },
  ecosia: { name: 'Ecosia', url: 'https://www.ecosia.org/search?q=%s' },
  searxng: { name: 'SearXNG', url: null },
  mojeek: { name: 'Mojeek', url: 'https://www.mojeek.com/search?q=%s' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=%s' },
  custom: { name: 'Custom', url: null },
};
F.searchUrl = (q) => {
  const s = F.settings;
  let tpl = F.ENGINES[s.searchEngine]?.url;
  if (s.searchEngine === 'searxng') tpl = `${(s.searxUrl || 'https://searx.be').replace(/\/$/, '')}/search?q=%s`;
  if (s.searchEngine === 'custom' && s.customSearch.includes('%s')) tpl = s.customSearch;
  return (tpl || F.ENGINES.google.url).replace('%s', encodeURIComponent(q));
};
F.looksLikeUrl = (t) => /^[a-z][\w+.-]*:\/\//i.test(t) || /^(about|view-source|data|mailto|flux|fray):/i.test(t)
  || /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(t)
  || (/^[^\s/]+\.[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(t) && !/\s/.test(t));
F.BANGS = {
  yt: { name: 'YouTube', url: 'https://www.youtube.com/results?search_query=%s' },
  gh: { name: 'GitHub', url: 'https://github.com/search?q=%s' },
  w: { name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=%s' },
  r: { name: 'Reddit', url: 'https://www.reddit.com/search/?q=%s' },
  g: { name: 'Google', url: 'https://www.google.com/search?q=%s' },
  ddg: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s' },
  a: { name: 'Amazon', url: 'https://www.amazon.com/s?k=%s' },
  m: { name: 'Maps', url: 'https://www.openstreetmap.org/search?query=%s' },
  mdn: { name: 'MDN Docs', url: 'https://developer.mozilla.org/en-US/search?q=%s' },
  npm: { name: 'npm', url: 'https://www.npmjs.com/search?q=%s' },
  so: { name: 'Stack Overflow', url: 'https://stackoverflow.com/search?q=%s' },
};
F.matchBang = (input) => {
  const m = String(input || '').trim().match(/^!([a-z0-9]+)\s+(.+)$/i);
  if (!m) return null;
  const b = F.BANGS[m[1].toLowerCase()];
  return b ? { ...b, key: m[1].toLowerCase(), query: m[2].trim(), target: b.url.replace('%s', encodeURIComponent(m[2].trim())) } : null;
};
F.toUrl = (input) => {
  const t = (input || '').trim();
  if (!t) return 'flux://home';
  const bang = F.matchBang(t);
  if (bang) return bang.target;
  if (/^[a-z][\w+.-]*:\/\//i.test(t) || /^(about|view-source|data|mailto|flux|fray):/i.test(t)) return t.replace(/^fray:\/\//i, 'flux://');
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(t)) return `http://${t}`;
  if (F.looksLikeUrl(t)) return `https://${t}`;
  return F.searchUrl(t);
};
F.displayUrl = (url) => {
  if (!url || /^(?:flux|fray):\/\/home\/?$/i.test(url)) return '';
  try {
    const u = new URL(url);
    if (u.protocol === 'flux:' || u.protocol === 'fray:') {
      return `fray://${u.hostname}`;
    }
    return url;
  } catch { return url; }
};

const TRACK_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'utm_name',
  'fbclid', 'gclid', 'dclid', 'msclkid', 'yclid', 'twclid', 'mc_cid', 'mc_eid',
  'igshid', 'si', '_hsenc', '_hsmi', 'ref_src', 'ref_url', 'vero_id', 'mkt_tok',
]);
F.cleanUrl = (raw) => {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return { url: raw, cleaned: false };
    let cleaned = false;
    for (const k of [...u.searchParams.keys()]) {
      if (TRACK_PARAMS.has(k.toLowerCase()) || k.toLowerCase().startsWith('utm_')) {
        u.searchParams.delete(k);
        cleaned = true;
      }
    }
    return { url: u.toString(), cleaned };
  } catch { return { url: raw, cleaned: false }; }
};

// ── Event bus ──
const bus = {};
F.on = (ev, fn) => { (bus[ev] ||= []).push(fn); };
F.emit = (ev, ...a) => (bus[ev] || []).forEach((fn) => { try { fn(...a); } catch (e) { console.error(e); } });

// ── Persistence ──
F.data = { history: [], bookmarks: [], readingList: [], notes: [], boosts: {}, zooms: {}, closed: [], extensions: [], highlights: [], sessions: [], profiles: [], brain: { models: [], items: [], autoInjectLocal: true } };
F.load = async () => {
  F.settings = await N.get('settings');
  const [history, bookmarks, readingList, notes, boosts, zooms, highlights, sessions, extensions, profiles, brain] = await Promise.all([
    ...['history', 'bookmarks', 'readingList', 'notes', 'boosts', 'zooms', 'highlights', 'sessions'].map((k) => N.get(k)),
    N.extList?.() || [],
    N.profilesList?.() || [],
    N.brainGet?.() || { models: [], items: [], autoInjectLocal: true },
  ]);
  Object.assign(F.data, {
    brain: brain || { models: [], items: [], autoInjectLocal: true },
    history: history || [],
    bookmarks: bookmarks || [],
    readingList: readingList || [],
    notes: notes || [],
    boosts: boosts || {},
    zooms: zooms || {},
    highlights: highlights || [],
    sessions: sessions || [],
    extensions: extensions || [],
    profiles: profiles || [],
  });
  F.session = F.isPrimary ? await N.get('session') : null;
};
const savers = {};
F.save = (key) => {
  if (F.isPrivate && (key === 'history' || key === 'session')) return;
  (savers[key] ||= F.debounce(() => N.set(key, F.data[key]), 500))();
};
F.patchSettings = async (patch) => {
  const next = await N.patchSettings(patch);
  if (next) F.settings = next;
  return next;
};

// ── Toasts ──
F.toast = (msg, { icon = 'check', action, onAction, ms = 2600 } = {}) => {
  const el = F.h('div.toast', { html: `${F.icon(icon)}<span>${F.esc(msg)}</span>` });
  if (action) el.append(F.h('button', { text: action, onclick: () => { onAction?.(); close(); } }));
  F.$('#toasts').append(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 260); };
  setTimeout(close, ms);
};

// ── Tooltips ──
(() => {
  let timer;
  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-tip]');
    const tip = F.$('#tooltip');
    clearTimeout(timer);
    if (!t) { tip.classList.remove('show'); return; }
    timer = setTimeout(() => {
      if ((t.id === 'btn-back' || t.id === 'btn-forward') && F.$('#nav-hist-pop') && !F.$('#nav-hist-pop').hidden) return;
      tip.textContent = t.dataset.tip;
      const r = t.getBoundingClientRect();
      tip.style.left = '0px'; tip.style.top = '0px';
      tip.classList.add('show');
      const tw = tip.offsetWidth;
      let x = r.left + r.width / 2 - tw / 2;
      x = F.clamp(x, 6, innerWidth - tw - 6);
      const y = r.bottom + 6 + 26 > innerHeight ? r.top - 30 : r.bottom + 6;
      tip.style.left = `${x}px`; tip.style.top = `${y}px`;
    }, 450);
  });
  document.addEventListener('mousedown', () => { clearTimeout(timer); F.$('#tooltip').classList.remove('show'); });
})();

// ── Modal ──
F.modal = (build) => new Promise((resolve) => {
  const wrap = F.$('#modal-wrap');
  const box = F.$('#modal');
  box.innerHTML = '';
  const close = (v) => { wrap.hidden = true; box.innerHTML = ''; document.removeEventListener('keydown', onKey, true); resolve(v); };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(null); } };
  document.addEventListener('keydown', onKey, true);
  wrap.onclick = (e) => { if (e.target === wrap) close(null); };
  build(box, close);
  wrap.hidden = false;
  setTimeout(() => box.querySelector('input,textarea')?.focus(), 30);
});
F.prompt = (title, { sub = '', value = '', placeholder = '', ok = 'Save' } = {}) => F.modal((box, close) => {
  const input = F.h('input', { type: 'text', value, placeholder });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') close(input.value); });
  box.append(F.h('h3', { text: title }), sub ? F.h('p.sub', { text: sub }) : '', input,
    F.h('div.modal-actions', {}, F.h('button.btn', { text: 'Cancel', onclick: () => close(null) }), F.h('button.btn.primary', { text: ok, onclick: () => close(input.value) })));
});

// ── Markdown (minimal & safe) ──
F.md = (src) => {
  const blocks = [];
  let s = String(src || '').replace(/```(\w*)\n?([\s\S]*?)(```|$)/g, (_, lang, code) => { blocks.push(`<pre><code>${F.esc(code.replace(/\n$/, ''))}</code></pre>`); return `\u0000${blocks.length - 1}\u0000`; });
  s = F.esc(s);
  const inline = (t) => t
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" data-link>$1</a>');
  const out = [];
  let list = null;
  for (const raw of s.split('\n')) {
    const line = raw.trimEnd();
    const m = line.match(/^\s*([-*•]|\d+[.)])\s+(.*)$/);
    if (m) {
      const type = /\d/.test(m[1]) ? 'ol' : 'ul';
      if (!list || list.type !== type) { if (list) out.push(`</${list.type}>`); list = { type }; out.push(`<${type}>`); }
      out.push(`<li>${inline(m[2])}</li>`);
      continue;
    }
    if (list) { out.push(`</${list.type}>`); list = null; }
    const hm = line.match(/^(#{1,3})\s+(.*)$/);
    if (hm) out.push(`<h${hm[1].length}>${inline(hm[2])}</h${hm[1].length}>`);
    else if (/^\u0000\d+\u0000$/.test(line.trim())) out.push(line.trim());
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  if (list) out.push(`</${list.type}>`);
  return out.join('').replace(/\u0000(\d+)\u0000/g, (_, i) => blocks[i]);
};

F.timeAgo = (t) => {
  const d = (Date.now() - t) / 1000;
  if (d < 60) return 'just now';
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  return new Date(t).toLocaleDateString();
};
F.bytes = (n) => { if (!n) return '0 B'; const u = ['B', 'KB', 'MB', 'GB']; const i = Math.min(3, Math.floor(Math.log(n) / Math.log(1024))); return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`; };
