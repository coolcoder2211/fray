// Fray Smart Theme Architect — Hybrid LLM + Multi-Concept Blending, Color-Role Parsing, 85+ Worlds & Bespoke Live CSS
'use strict';

// ── Color Utilities ──
function hexToRgb(hex) {
  const m = String(hex || '').replace('#', '');
  if (m.length !== 6) return [10, 132, 255];
  return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)];
}
function rgbToHex(r, g, b) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
function mixHex(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return rgbToHex(f(0), f(8), f(4));
}
function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ── Fuzzy Typo & Synonym Normalizer (so "sidbar", "horisontal", "coler", "purpel", "adblok" always work!) ──
function editDist(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

const FUZZY_VOCAB = [
  // Settings & UI terms
  'sidebar', 'tabbar', 'tabs', 'horizontal', 'vertical', 'background', 'backdrop', 'wallpaper',
  'accent', 'color', 'gradient', 'clock', 'analog', 'stacked', 'serif', 'monospace', 'rounded',
  'geometric', 'editorial', 'shader', 'shaders', 'adblock', 'adblocker', 'shield', 'search',
  'duckduckgo', 'brave', 'google', 'startpage', 'ecosia', 'sound', 'sounds', 'mechanical',
  'arcade', 'cyber', 'music', 'volume', 'limiter', 'bookmarks', 'favicons', 'titles', 'compact',
  'density', 'width', 'corners', 'radius', 'roundness', 'glow', 'blur', 'vignette', 'grain',
  'pattern', 'widgets', 'pomodoro', 'timer', 'tasks', 'notes', 'scratchpad', 'weather', 'news',
  'calendar', 'cursor', 'crosshair', 'gestures', 'splash', 'greeting', 'scale', 'zoom', 'reset',
  'translucent', 'floating', 'minimal', 'underline', 'outline', 'glowbar', 'brutal', 'brutalist',
  'seconds', 'matrix', 'waves', 'stars', 'obsidian', 'default', 'defaults', 'force',
  // Colors
  'pink', 'magenta', 'fuchsia', 'blush', 'sakura', 'rose', 'coral', 'salmon', 'peach', 'crimson',
  'scarlet', 'ruby', 'cherry', 'maroon', 'burgundy', 'orange', 'amber', 'copper', 'bronze',
  'gold', 'golden', 'yellow', 'lemon', 'cream', 'ivory', 'beige', 'sand', 'brown', 'espresso',
  'mocha', 'coffee', 'lime', 'mint', 'matcha', 'sage', 'olive', 'emerald', 'jade', 'forest',
  'pine', 'green', 'teal', 'turquoise', 'aqua', 'cyan', 'cobalt', 'sapphire', 'navy', 'blue',
  'indigo', 'lavender', 'lilac', 'violet', 'ultraviolet', 'amethyst', 'plum', 'purple',
  'silver', 'titanium', 'slate', 'charcoal', 'gray', 'grey', 'black', 'white',
];
const FUZZY_SET = new Set(FUZZY_VOCAB);
// Do not auto-correct common short English words into colors/settings
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'make', 'made', 'more', 'less', 'just',
  'only', 'change', 'turn', 'into', 'want', 'need', 'like', 'look', 'give', 'have', 'some',
  'very', 'good', 'cool', 'nice', 'dark', 'light', 'left', 'right', 'side', 'mode', 'font',
  'text', 'card', 'cards', 'hide', 'show', 'open', 'play', 'stop', 'mute', 'size', 'name',
  'auto', 'full', 'pill', 'none', 'free', 'soft', 'warm', 'cold', 'cute', 'bold', 'thin',
  'wide', 'slim', 'cozy', 'flat', 'real', 'best', 'high', 'page', 'site', 'icon', 'icons',
  'line', 'lines', 'bars', 'tabs', 'part', 'keep', 'same', 'also', 'then', 'when', 'what',
  'your', 'here', 'been', 'will', 'each', 'only', 'over', 'back', 'down', 'away', 'rain',
  'wind', 'snow', 'fire', 'lava', 'star', 'moon', 'grid', 'silk', 'tide', 'mist', 'dusk',
  'dust', 'wood', 'leaf', 'glow', 'blur', 'zoom', 'neon', 'aero', 'retro', 'lofi', 'cafe',
  'paris', 'tokyo', 'kyoto', 'miami', 'beach', 'ocean', 'space', 'night', 'apple', 'vista',
  'mario', 'zelda', 'sonic', 'anime', 'comic', 'glass', 'paper', 'steel', 'metal', 'stone',
  'spider', 'batman', 'iron', 'jarvis', 'stark', 'minecraft', 'pokemon', 'valorant', 'persona',
  'fallout', 'dracula', 'catppuccin', 'gruvbox', 'solarized', 'monokai', 'rolex', 'spotify',
  'discord', 'netflix', 'twitch', 'notion', 'linear', 'ferrari', 'porsche', 'cyberpunk',
  'vaporwave', 'synthwave', 'frutiger', 'windows', 'sunset', 'sunrise', 'autumn', 'winter',
  'summer', 'spring', 'aurora', 'galaxy', 'nebula', 'samurai', 'gothic', 'halloween', 'notebook',
  'spaceship', 'underwater', 'tropical', 'desert', 'forest', 'jungle', 'luxury', 'marble',
]);

function normalizePrompt(raw) {
  let s = String(raw || '').trim().toLowerCase();
  // Common multi-word synonyms -> canonical setting words
  s = s
    .replace(/\b(left|right)\s+bar\b/g, '$1 sidebar')
    .replace(/\bside\s+bar\b/g, 'sidebar')
    .replace(/\bnav\s*bar\b/g, 'sidebar')
    .replace(/\bcolour(s)?\b/g, 'color$1')
    .replace(/\bbackround\b/g, 'background')
    .replace(/\bbakground\b/g, 'background')
    .replace(/\bwalpaper\b/g, 'wallpaper')
    .replace(/\bsidbar\b/g, 'sidebar')
    .replace(/\bhorisontal\b/g, 'horizontal')
    .replace(/\bverticle\b/g, 'vertical')
    .replace(/\badblok(er)?\b/g, 'adblock')
    .replace(/\bcoler\b/g, 'color');

  return s.replace(/\b[a-z]{4,}\b/g, (word) => {
    if (FUZZY_SET.has(word) || STOP_WORDS.has(word)) return word;
    const maxD = word.length >= 8 ? 2 : 1;
    let best = null;
    let bestD = 99;
    for (const target of FUZZY_VOCAB) {
      if (Math.abs(target.length - word.length) > maxD) continue;
      if (target[0] !== word[0]) continue;
      const d = editDist(word, target);
      if (d <= maxD && d < bestD) { bestD = d; best = target; }
    }
    return best || word;
  });
}

// ── Named Colors (parsed in text order + role-bound) ──
const COLOR_WORDS = [
  ['hot pink', '#ff2d95'], ['neon pink', '#ff2a9d'], ['baby pink', '#f9a8d4'], ['pink', '#ec4899'],
  ['magenta', '#e11d98'], ['fuchsia', '#d946ef'], ['blush', '#f472b6'], ['sakura', '#f472b6'],
  ['rose', '#f43f5e'], ['coral', '#fb7185'], ['salmon', '#fa8072'], ['peach', '#fb923c'],
  ['crimson', '#dc2626'], ['scarlet', '#ef4444'], ['ruby', '#e11d48'], ['cherry', '#e11d48'],
  ['maroon', '#881337'], ['burgundy', '#881337'], ['blood', '#dc2626'], ['red', '#ef4444'],
  ['neon orange', '#ff6b00'], ['burnt orange', '#c2410c'], ['tangerine', '#f97316'], ['orange', '#f97316'],
  ['amber', '#f59e0b'], ['copper', '#d97706'], ['bronze', '#b45309'], ['rust', '#c2410c'],
  ['gold', '#eab308'], ['golden', '#eab308'], ['champagne', '#e7c98b'], ['yellow', '#facc15'],
  ['lemon', '#fde047'], ['honey', '#f59e0b'], ['cream', '#f5efe2'], ['ivory', '#f8f5ec'],
  ['beige', '#d6c7b2'], ['sand', '#d4a373'], ['tan', '#d2b48c'], ['brown', '#92400e'],
  ['espresso', '#451a03'], ['mocha', '#78350f'], ['coffee', '#854d0e'], ['chocolate', '#713f12'],
  ['neon green', '#22c55e'], ['lime', '#84cc16'], ['mint', '#34d399'], ['matcha', '#65a30d'],
  ['sage', '#84a98c'], ['olive', '#65a30d'], ['emerald', '#10b981'], ['jade', '#10b981'],
  ['forest', '#16a34a'], ['pine', '#15803d'], ['green', '#22c55e'],
  ['teal', '#14b8a6'], ['turquoise', '#2dd4bf'], ['seafoam', '#2dd4bf'], ['aqua', '#06b6d4'],
  ['cyan', '#06b6d4'], ['ice', '#38bdf8'], ['sky', '#38bdf8'], ['baby blue', '#7dd3fc'],
  ['neon blue', '#00d4ff'], ['electric blue', '#2563eb'], ['royal blue', '#2563eb'],
  ['cobalt', '#0a84ff'], ['sapphire', '#1d4ed8'], ['navy', '#1e3a8a'], ['blue', '#0a84ff'],
  ['indigo', '#6366f1'], ['periwinkle', '#818cf8'], ['lavender', '#c084fc'], ['lilac', '#d8b4fe'],
  ['violet', '#8b5cf6'], ['ultraviolet', '#9333ea'], ['amethyst', '#a855f7'], ['plum', '#7e22ce'],
  ['purple', '#a855f7'],
  ['silver', '#cbd5e1'], ['platinum', '#e2e8f0'], ['titanium', '#94a3b8'], ['slate', '#64748b'],
  ['charcoal', '#27272a'], ['gray', '#71717a'], ['grey', '#71717a'],
  ['pitch black', '#050507'], ['obsidian', '#0b0b0f'], ['black', '#0a0a0d'],
  ['snow', '#f8fafc'], ['pure white', '#ffffff'], ['white', '#f4f4f6'],
];

function extractColorsInOrder(q) {
  const hits = [];
  for (const m of q.matchAll(/#[0-9a-f]{6}\b/gi)) {
    hits.push({ idx: m.index, name: m[0].toLowerCase(), hex: m[0].toLowerCase(), isNeutral: false });
  }
  const used = new Set();
  for (const [name, hex] of COLOR_WORDS) {
    const re = new RegExp(`\\b${name.replace(/\s+/g, '\\s+')}\\b`, 'gi');
    for (const m of q.matchAll(re)) {
      let overlap = false;
      for (let i = m.index; i < m.index + m[0].length; i++) if (used.has(i)) overlap = true;
      if (overlap) continue;
      for (let i = m.index; i < m.index + m[0].length; i++) used.add(i);
      const isNeutral = ['black', 'pitch black', 'obsidian', 'charcoal', 'white', 'pure white', 'snow', 'gray', 'grey', 'silver', 'slate', 'titanium', 'platinum'].includes(name);
      hits.push({ idx: m.index, name, hex, isNeutral });
    }
  }
  hits.sort((a, b) => a.idx - b.idx);
  return hits;
}

function findRoleColors(q, roleRe) {
  const filler = '(?:(?:color|colour|gradient|tint|shade|theme|bar)?\\s*(?:is|in|to|as|be|into|colored|with|of|a|the)?\\s*){0,3}';
  const found = [];
  const push = (name, hex, idx) => {
    if (!found.some((x) => x.hex === hex && x.name === name)) found.push({ name, hex, idx });
  };
  // Check clause after role: "sidebar color to red and gold", "make sidebar purple", "tab bar in #ff2d55"
  const afterRoleRe = new RegExp(`\\b(?:${roleRe})\\b([^,.;!?]{0,48})`, 'gi');
  for (const m of q.matchAll(afterRoleRe)) {
    const seg = m[1];
    // Stop at another role noun so we don't steal colors meant for background/accent/text
    const trimmed = seg.split(/\b(?:background|backdrop|wallpaper|accent|text|font|clock|tab ?bar|sidebar|search|card|shader|sound|music|adblock|bookmarks|cursor|widgets?)\b/i)[0];
    const cols = extractColorsInOrder(trimmed);
    for (const c of cols) push(c.name, c.hex, m.index + c.idx);
  }
  // Check color right before role: "pink sidebar", "dark blue and gold sidebar", "red accent"
  const beforeRoleRe = new RegExp(`([^,.;!?]{0,36})\\b(?:${roleRe})\\b`, 'gi');
  for (const m of q.matchAll(beforeRoleRe)) {
    const seg = m[1];
    const parts = seg.split(/\b(?:background|backdrop|wallpaper|accent|text|font|clock|tab ?bar|sidebar|search|card|shader|sound|music|adblock|bookmarks|cursor|widgets?|with|to|into)\b/i);
    const tail = parts[parts.length - 1];
    const cols = extractColorsInOrder(tail);
    for (const c of cols) push(c.name, c.hex, m.index + c.idx);
  }
  // Direct fallback with filler
  if (!found.length) {
    for (const [name, hex] of COLOR_WORDS) {
      const c = name.replace(/\s+/g, '\\s+');
      const r2 = new RegExp(`\\b(?:${roleRe})\\s+${filler}(${c})\\b`, 'i');
      const m2 = r2.exec(q);
      if (m2) { push(name, hex, m2.index); break; }
    }
  }
  found.sort((a, b) => a.idx - b.idx);
  return found.slice(0, 2);
}

function findRoleColor(q, roleRe) {
  return findRoleColors(q, roleRe)[0] || null;
}

// ── Bespoke Live CSS Generator (makes themes visibly unforgettable!) ──
function buildStyleCss(cssStyle, { accent, accent2, theme }) {
  if (!cssStyle || cssStyle === 'none') return { shellCss: '', homeCss: '' };
  if (cssStyle === 'rgb') {
    return {
      shellCss: `@keyframes fluxRgb { 0%{border-color:#ff2d55;box-shadow:0 0 14px #ff2d5555} 25%{border-color:#facc15;box-shadow:0 0 14px #facc1555} 50%{border-color:#22c55e;box-shadow:0 0 14px #22c55e55} 75%{border-color:#06b6d4;box-shadow:0 0 14px #06b6d455} 100%{border-color:#a855f7;box-shadow:0 0 14px #a855f755} }
.tab.active, #urlbar:focus-within { border: 1.5px solid #ff2d55 !important; animation: fluxRgb 4s linear infinite alternate; }
#content { box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--accent) 45%, transparent), 0 0 28px color-mix(in srgb, var(--accent) 20%, transparent); }`,
      homeCss: `@keyframes fluxHomeRgb { 0%{border-color:#ff2d55;box-shadow:0 0 22px #ff2d5544} 33%{border-color:#22c55e;box-shadow:0 0 22px #22c55e44} 66%{border-color:#06b6d4;box-shadow:0 0 22px #06b6d444} 100%{border-color:#a855f7;box-shadow:0 0 22px #a855f744} }
.search-box { border: 1.5px solid #ff2d55 !important; animation: fluxHomeRgb 5s linear infinite alternate; }
#clock { text-shadow: 0 0 26px ${accent}66; }`,
    };
  }
  if (cssStyle === 'neon') {
    return {
      shellCss: `.tab.active { box-shadow: 0 0 14px ${accent}48, inset 0 0 0 1px ${accent}99 !important; }
#urlbar { border-color: ${accent}55 !important; box-shadow: 0 0 12px ${accent}22; }`,
      homeCss: `#clock { text-shadow: 0 0 28px ${accent}77, 0 0 60px ${accent2}33; }
.search-box { border-color: ${accent}66 !important; box-shadow: 0 0 24px ${accent}28; }
.tile:hover { border-color: ${accent}77 !important; box-shadow: 0 0 20px ${accent}22; }`,
    };
  }
  if (cssStyle === 'glass') {
    const hi = theme === 'light' ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.22)';
    return {
      shellCss: `.tab.active { box-shadow: inset 0 1px 0 ${hi}, 0 6px 20px rgba(0,0,0,0.14) !important; backdrop-filter: blur(22px) saturate(1.8); }
#urlbar { box-shadow: inset 0 1px 0 ${hi}, 0 2px 12px rgba(0,0,0,0.08) !important; backdrop-filter: blur(20px) saturate(1.7); }`,
      homeCss: `.search-box, .tile, .sc { box-shadow: inset 0 1px 0 ${hi}, 0 10px 30px rgba(0,0,0,0.14) !important; backdrop-filter: blur(28px) saturate(1.85) !important; }`,
    };
  }
  if (cssStyle === 'brutal') {
    const ink = theme === 'light' ? '#111111' : accent;
    return {
      shellCss: `.tab.active { border: 2px solid ${ink} !important; box-shadow: 3px 3px 0 ${ink} !important; }
#urlbar { border: 2px solid ${ink} !important; box-shadow: 3px 3px 0 ${ink} !important; }`,
      homeCss: `.search-box, .tile { border: 2.5px solid ${ink} !important; box-shadow: 5px 5px 0 ${ink} !important; }`,
    };
  }
  if (cssStyle === 'win95') {
    return {
      shellCss: `.tab, #urlbar, .ib { border-radius: 0 !important; border: 2px solid !important; border-color: #ffffff #404040 #404040 #ffffff !important; box-shadow: none !important; }
.tab.active { background: #000080 !important; color: #ffffff !important; border-color: #404040 #ffffff #ffffff #404040 !important; }`,
      homeCss: `.search-box, .tile, .sc { border-radius: 0 !important; border: 2px solid !important; border-color: #ffffff #404040 #404040 #ffffff !important; background: #c0c0c0 !important; color: #000000 !important; box-shadow: none !important; }`,
    };
  }
  if (cssStyle === 'luxury') {
    return {
      shellCss: `.tab.active { border: 1px solid ${accent}88 !important; box-shadow: inset 0 1px 0 ${accent2}55, 0 4px 16px rgba(0,0,0,0.4) !important; }
#urlbar { border: 1px solid ${accent}44 !important; }`,
      homeCss: `#clock { letter-spacing: 0.04em; text-shadow: 0 2px 24px ${accent}44; }
.search-box, .tile { border: 1px solid ${accent}44 !important; }`,
    };
  }
  if (cssStyle === 'notebook') {
    return {
      shellCss: `#sidebar, #topbar { border-right: 1.5px solid #e11d4844; }
.tab.active { border-bottom: 2px solid ${accent} !important; border-radius: 2px !important; }`,
      homeCss: `body::after { content:""; position:fixed; inset:0; pointer-events:none; z-index:-1;
  background-image: linear-gradient(transparent 31px, rgba(59,130,246,0.16) 32px), linear-gradient(90deg, transparent 78px, rgba(239,68,68,0.28) 79px, transparent 80px);
  background-size: 100% 32px, 100% 100%; }`,
    };
  }
  return { shellCss: '', homeCss: '' };
}

// ── 85+ Curated World, Pop-Culture, OS, Brand, Nature & Aesthetic Themes ──
const WORLD_THEMES = [
  // Pop Culture & Games
  { re: /\b(spider-?man|spidey|miles morales)\b/, name: 'Spider-Man', theme: 'dark', accent: '#ef233c', accent2: '#2563eb', sbGradA: '#b91c1c', sbGradB: '#1d4ed8', bgA: '#240b14', bgB: '#0a1430', wp: 'grid', pat: 'cross', tabLayout: 'horizontal', tabStyle: 'glowbar', urlStyle: 'outline', font: 'condensed', clock: 'bold', card: 'brutal', cardRad: 6, uiRad: 4, glow: 55, css: 'brutal', shader: 'none' },
  { re: /\b(iron ?man|jarvis|stark|hud)\b/, name: 'Stark HUD', theme: 'dark', accent: '#38bdf8', accent2: '#f59e0b', sbGradA: '#991b1b', sbGradB: '#0c3654', bgA: '#081e33', bgB: '#040a14', wp: 'grid', pat: 'cross', tabLayout: 'vertical', tabStyle: 'outline', urlStyle: 'outline', font: 'mono', clock: 'analog', card: 'outline', cardRad: 4, uiRad: 4, glow: 56, css: 'neon', shader: 'blueprint', soundPack: 'cyber', cursor: 'crosshair' },
  { re: /\b(batman|gotham|dark knight|stealth)\b/, name: 'Gotham Stealth', theme: 'dark', accent: '#facc15', accent2: '#71717a', sbGradA: '#27272a', sbGradB: '#09090b', bgA: '#111114', bgB: '#040406', wp: 'obsidian', pat: 'none', tabLayout: 'vertical', tabStyle: 'minimal', urlStyle: 'solid', font: 'condensed', clock: 'bold', card: 'outline', cardRad: 2, uiRad: 4, glow: 14, css: 'none', shader: 'none' },
  { re: /\b(darth ?vader|sith|empire)\b/, name: 'Sith Obsidian', theme: 'dark', accent: '#ff1e42', accent2: '#7f1d1d', sbGradA: '#7f1d1d', sbGradB: '#090406', bgA: '#1d050a', bgB: '#050406', wp: 'stars', pat: 'none', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'outline', font: 'condensed', clock: 'bold', card: 'outline', cardRad: 4, uiRad: 4, glow: 72, css: 'neon', shader: 'none' },
  { re: /\b(star ?wars|jedi|galactic|lightsaber)\b/, name: 'Galactic Starfield', theme: 'dark', accent: '#38bdf8', accent2: '#facc15', sbGradA: '#1d4ed8', sbGradB: '#070b1a', bgA: '#0b1429', bgB: '#04050c', wp: 'stars', pat: 'none', tabLayout: 'horizontal', tabStyle: 'glowbar', urlStyle: 'glass', font: 'geometric', clock: 'stacked', card: 'glass', cardRad: 12, uiRad: 8, glow: 46, css: 'neon', shader: 'none' },
  { re: /\b(minecraft|blocky|voxel)\b/, name: 'Minecraft Overworld', theme: 'dark', accent: '#4ade80', accent2: '#a16207', sbGradA: '#2d6a27', sbGradB: '#4a2e16', bgA: '#1c4018', bgB: '#26170b', wp: 'gradient', pat: 'grid', tabLayout: 'horizontal', tabStyle: 'outline', urlStyle: 'solid', font: 'mono', clock: 'mono', card: 'brutal', cardRad: 0, uiRad: 0, pageRad: 0, floating: false, glow: 0, css: 'brutal', shader: 'none', soundPack: 'arcade' },
  { re: /\b(zelda|hyrule|triforce)\b/, name: 'Hyrule Wild', theme: 'dark', accent: '#d4af37', accent2: '#34d399', sbGradA: '#155e43', sbGradB: '#0b221a', bgA: '#12382b', bgB: '#081712', wp: 'pine', pat: 'none', tabLayout: 'vertical', tabStyle: 'underline', urlStyle: 'glass', font: 'editorial', clock: 'serif', card: 'glass', cardRad: 12, uiRad: 8, glow: 22, css: 'luxury', shader: 'none' },
  { re: /\b(mario|super mario|nintendo)\b/, name: 'Super Nintendo Pop', theme: 'light', accent: '#e60012', accent2: '#2563eb', sbGradA: '#fca5a5', sbGradB: '#93c5fd', bgA: '#fff1f2', bgB: '#dbeafe', wp: 'gradient', pat: 'dots', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'solid', font: 'rounded', clock: 'bold', card: 'solid', cardRad: 20, uiRad: 14, glow: 15, css: 'none', shader: 'none', soundPack: 'arcade' },
  { re: /\b(pokemon|pokémon|pikachu)\b/, name: 'Electric Pokéball', theme: 'dark', accent: '#facc15', accent2: '#ef4444', sbGradA: '#991b1b', sbGradB: '#713f12', bgA: '#292108', bgB: '#1a0b0b', wp: 'gradient', pat: 'dots', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'glass', font: 'rounded', clock: 'bold', card: 'glass', cardRad: 22, uiRad: 14, glow: 36, css: 'none', shader: 'none' },
  { re: /\b(valorant|tactical|esports)\b/, name: 'Valorant Tactical', theme: 'dark', accent: '#ff4655', accent2: '#ece8e1', sbGradA: '#881326', sbGradB: '#0f1923', bgA: '#1c2b3a', bgB: '#0b121a', wp: 'grid', pat: 'diag', tabLayout: 'horizontal', tabStyle: 'glowbar', urlStyle: 'outline', font: 'condensed', clock: 'bold', card: 'outline', cardRad: 2, uiRad: 2, pageRad: 0, glow: 48, css: 'neon', cursor: 'crosshair', shader: 'none' },
  { re: /\b(persona ?5|persona)\b/, name: 'Phantom Crimson', theme: 'dark', accent: '#e60012', accent2: '#ffffff', sbGradA: '#b91c1c', sbGradB: '#0a0a0c', bgA: '#260409', bgB: '#08080a', wp: 'gradient', pat: 'diag', tabLayout: 'horizontal', tabStyle: 'outline', urlStyle: 'solid', font: 'condensed', clock: 'bold', card: 'brutal', cardRad: 0, uiRad: 2, pageRad: 0, glow: 35, css: 'brutal', shader: 'none' },
  { re: /\b(fallout|pip-?boy)\b/, name: 'Pip-Boy Phosphor', theme: 'dark', accent: '#1aff80', accent2: '#15803d', sbGradA: '#0b5c2e', sbGradB: '#04140a', bgA: '#072b16', bgB: '#020d06', wp: 'matrix', pat: 'scan', tabLayout: 'vertical', tabStyle: 'outline', urlStyle: 'outline', font: 'mono', clock: 'mono', card: 'outline', cardRad: 2, uiRad: 2, pageRad: 0, glow: 54, css: 'neon', shader: 'crt', soundPack: 'arcade' },
  { re: /\b(hollow knight|elden ring|souls|bloodborne)\b/, name: 'Abyssal Tarnished', theme: 'dark', accent: '#c9a86a', accent2: '#818cf8', sbGradA: '#31385c', sbGradB: '#0b0d14', bgA: '#171b2b', bgB: '#07080e', wp: 'stars', pat: 'none', tabLayout: 'vertical', tabStyle: 'underline', urlStyle: 'outline', font: 'editorial', clock: 'serif', card: 'outline', cardRad: 6, uiRad: 6, glow: 18, grain: true, css: 'luxury', shader: 'none' },
  { re: /\b(animal crossing|stardew|cottagecore|cozy farm)\b/, name: 'Cottagecore Cozy', theme: 'light', accent: '#65a30d', accent2: '#f59e0b', sbGradA: '#d9ebb8', sbGradB: '#f5deb3', bgA: '#f7f4e8', bgB: '#e5efd3', wp: 'gradient', pat: 'dots', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'solid', font: 'rounded', clock: 'medium', card: 'solid', cardRad: 22, uiRad: 14, glow: 0, grain: true, css: 'none', shader: 'none' },
  { re: /\b(tron|legacy)\b/, name: 'Tron Grid', theme: 'dark', accent: '#00f0ff', accent2: '#f97316', sbGradA: '#08607a', sbGradB: '#020912', bgA: '#052030', bgB: '#02060c', wp: 'grid', pat: 'grid', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'outline', font: 'mono', clock: 'mono', card: 'outline', cardRad: 4, uiRad: 4, glow: 78, css: 'neon', shader: 'cyber', soundPack: 'cyber' },
  { re: /\b(gta|vice city|miami|vaporwave|synthwave|outrun)\b/, name: 'Miami Synthwave', theme: 'dark', accent: '#ff3ea5', accent2: '#00e5ff', sbGradA: '#a21caf', sbGradB: '#1d4ed8', bgA: '#36115c', bgB: '#0c1f4a', wp: 'waves', pat: 'scan', tabLayout: 'horizontal', tabStyle: 'glowbar', urlStyle: 'glass', font: 'geometric', clock: 'stacked', card: 'glass', cardRad: 14, uiRad: 10, glow: 68, css: 'neon', shader: 'bloom' },
  { re: /\b(blade ?runner|tokyo rain|cyber rain|cyberpunk 2077)\b/, name: 'Night City 2077', theme: 'dark', accent: '#fcee0a', accent2: '#00f0ff', sbGradA: '#701a75', sbGradB: '#0c2d48', bgA: '#240b36', bgB: '#08182b', wp: 'grid', pat: 'scan', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'outline', font: 'mono', clock: 'bold', card: 'outline', cardRad: 4, uiRad: 4, glow: 72, css: 'neon', shader: 'cyber', soundPack: 'cyber' },
  { re: /\b(stranger things|upside down)\b/, name: 'Upside Down 80s', theme: 'dark', accent: '#ef4444', accent2: '#3b82f6', sbGradA: '#7f1d1d', sbGradB: '#172554', bgA: '#210910', bgB: '#0a1024', wp: 'stars', pat: 'scan', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'outline', font: 'editorial', clock: 'serif', card: 'outline', cardRad: 6, uiRad: 6, glow: 50, grain: true, css: 'neon', shader: 'vhs' },
  { re: /\b(dune|arrakis|desert)\b/, name: 'Arrakis Dune', theme: 'dark', accent: '#e08e45', accent2: '#38bdf8', sbGradA: '#9a4e1c', sbGradB: '#26140a', bgA: '#3d210f', bgB: '#140c07', wp: 'sand', pat: 'none', tabLayout: 'vertical', tabStyle: 'underline', urlStyle: 'outline', font: 'condensed', clock: 'stacked', card: 'outline', cardRad: 6, uiRad: 6, glow: 24, grain: true, css: 'none', shader: 'night' },
  { re: /\b(samurai|katana|ronin|shogun)\b/, name: 'Crimson Samurai', theme: 'dark', accent: '#dc2626', accent2: '#f59e0b', sbGradA: '#7f1d1d', sbGradB: '#18181b', bgA: '#240b0e', bgB: '#0c0b0e', wp: 'dusk', pat: 'none', tabLayout: 'vertical', tabStyle: 'underline', urlStyle: 'outline', font: 'editorial', clock: 'serif', card: 'outline', cardRad: 4, uiRad: 4, glow: 26, grain: true, css: 'luxury', shader: 'none' },
  { re: /\b(anime|evangelion|naruto|one piece|dragon ball)\b/, name: 'Neo Anime Pop', theme: 'dark', accent: '#a855f7', accent2: '#4ade80', sbGradA: '#6d28d9', sbGradB: '#14532d', bgA: '#231042', bgB: '#0a1c16', wp: 'waves', pat: 'diag', tabLayout: 'horizontal', tabStyle: 'glowbar', urlStyle: 'glass', font: 'geometric', clock: 'bold', card: 'glass', cardRad: 14, uiRad: 10, glow: 56, css: 'neon', shader: 'none' },

  // OS, Browsers & Brands
  { re: /\b(liquid glass|vision ?pro|visionos|apple|macos|safari|glassmorphism|frosted glass)\b/, name: 'Apple Liquid Glass', theme: 'light', accent: '#007aff', accent2: '#5ac8fa', sbGradA: '#bfdbfe', sbGradB: '#e2e8f0', bgA: '#f5f8ff', bgB: '#e0eaf8', wp: 'mist', pat: 'none', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'glass', urlAlign: 'center', font: 'system', clock: 'thin', card: 'glass', cardRad: 22, uiRad: 12, glow: 10, css: 'glass', shader: 'none' },
  { re: /\b(windows ?95|win ?95|windows ?98|win ?98|classic windows)\b/, name: 'Windows 95 Classic', theme: 'light', accent: '#000080', accent2: '#008080', sbGradA: '#c0c0c0', sbGradB: '#b0b0b0', bgA: '#008080', bgB: '#006666', wp: 'gradient', pat: 'none', tabLayout: 'horizontal', tabStyle: 'outline', urlStyle: 'solid', font: 'mono', clock: 'mono', card: 'solid', cardRad: 0, uiRad: 0, pageRad: 0, floating: false, glow: 0, css: 'win95', shader: 'none' },
  { re: /\b(frutiger ?aero|vista|windows ?7|y2k|2000s|aqua)\b/, name: 'Frutiger Aero 2007', theme: 'light', accent: '#0ea5e9', accent2: '#22c55e', sbGradA: '#38bdf8', sbGradB: '#86efac', bgA: '#d4f3ff', bgB: '#dcfce7', wp: 'tide', pat: 'none', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'glass', urlAlign: 'center', font: 'rounded', clock: 'medium', card: 'glass', cardRad: 24, uiRad: 16, glow: 28, css: 'glass', shader: 'bloom' },
  { re: /\b(rainbow|rgb)\b/, name: 'RGB Spectrum', theme: 'dark', accent: '#ff2d55', accent2: '#06b6d4', sbGradA: '#7c3aed', sbGradB: '#0e7490', bgA: '#1c0f30', bgB: '#091826', wp: 'grid', pat: 'scan', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'outline', font: 'geometric', clock: 'bold', card: 'outline', cardRad: 8, uiRad: 8, glow: 75, css: 'rgb', shader: 'none', soundPack: 'cyber' },
  { re: /\b(opera ?gx|gamer|gaming)\b/, name: 'GX Carbon Neon', theme: 'dark', accent: '#fa1e4e', accent2: '#7c3aed', sbGradA: '#9f1239', sbGradB: '#1e1b4b', bgA: '#240917', bgB: '#0a0812', wp: 'grid', pat: 'scan', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'outline', font: 'geometric', clock: 'bold', card: 'outline', cardRad: 6, uiRad: 4, glow: 74, css: 'neon', shader: 'none', soundPack: 'cyber' },
  { re: /\b(rolex)\b/, name: 'Rolex Emerald Gold', theme: 'dark', accent: '#d4af37', accent2: '#10b981', sbGradA: '#065f46', sbGradB: '#071a14', bgA: '#063d2d', bgB: '#04120e', wp: 'pine', pat: 'none', tabLayout: 'horizontal', tabStyle: 'underline', urlStyle: 'outline', urlAlign: 'center', font: 'editorial', clock: 'analog', card: 'outline', cardRad: 10, uiRad: 8, glow: 20, css: 'luxury', shader: 'none' },
  { re: /\b(spaceship|cockpit|astronaut|sci-?fi)\b/, name: 'Starship Cockpit', theme: 'dark', accent: '#06b6d4', accent2: '#38bdf8', sbGradA: '#0e4f6b', sbGradB: '#081221', bgA: '#0a1f33', bgB: '#050a14', wp: 'stars', pat: 'cross', tabLayout: 'horizontal', tabStyle: 'outline', urlStyle: 'outline', font: 'mono', clock: 'analog', card: 'glass', cardRad: 10, uiRad: 8, glow: 45, css: 'neon', shader: 'none' },
  { re: /\b(notebook|school|journal|lined paper|ruled paper)\b/, name: 'Ruled Notebook', theme: 'light', accent: '#2563eb', accent2: '#ef4444', sbGradA: '#e2e8f0', sbGradB: '#f8fafc', bgA: '#fffdf7', bgB: '#f7f3e6', wp: 'gradient', pat: 'none', tabLayout: 'horizontal', tabStyle: 'underline', urlStyle: 'underline', font: 'editorial', clock: 'serif', card: 'outline', cardRad: 4, uiRad: 4, glow: 0, css: 'notebook', shader: 'none' },
  { re: /\b(coding|programmer|developer|code setup|ide)\b/, name: 'Night Coder IDE', theme: 'dark', accent: '#38bdf8', accent2: '#a855f7', sbGradA: '#1e293b', sbGradB: '#090d16', bgA: '#0f172a', bgB: '#060912', wp: 'obsidian', pat: 'dots', tabLayout: 'vertical', tabStyle: 'underline', urlStyle: 'solid', font: 'mono', clock: 'mono', card: 'solid', cardRad: 8, uiRad: 6, glow: 14, css: 'none', shader: 'none', soundPack: 'mechanical' },
  { re: /\b(spotify)\b/, name: 'Spotify Carbon', theme: 'dark', accent: '#1db954', accent2: '#1ed760', sbGradA: '#166534', sbGradB: '#090909', bgA: '#121212', bgB: '#080808', wp: 'obsidian', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'solid', font: 'geometric', clock: 'bold', card: 'solid', cardRad: 14, uiRad: 10, glow: 18, css: 'none', shader: 'none' },
  { re: /\b(discord)\b/, name: 'Discord Blurple', theme: 'dark', accent: '#5865f2', accent2: '#7289da', sbGradA: '#4338ca', sbGradB: '#1e1f22', bgA: '#2b2d31', bgB: '#1e1f22', wp: 'gradient', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'solid', font: 'rounded', clock: 'medium', card: 'solid', cardRad: 14, uiRad: 10, glow: 16, css: 'none', shader: 'none' },
  { re: /\b(netflix|cinema)\b/, name: 'Cinema Red', theme: 'dark', accent: '#e50914', accent2: '#f87171', sbGradA: '#7f1d1d', sbGradB: '#080808', bgA: '#1a080a', bgB: '#070707', wp: 'obsidian', pat: 'none', tabLayout: 'horizontal', tabStyle: 'underline', urlStyle: 'solid', font: 'condensed', clock: 'bold', card: 'solid', cardRad: 8, uiRad: 6, glow: 28, css: 'none', shader: 'none' },
  { re: /\b(twitch)\b/, name: 'Twitch Violet', theme: 'dark', accent: '#9146ff', accent2: '#c084fc', sbGradA: '#5b21b6', sbGradB: '#0e0e10', bgA: '#1c1033', bgB: '#0e0e10', wp: 'waves', pat: 'none', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'solid', font: 'geometric', clock: 'bold', card: 'solid', cardRad: 10, uiRad: 8, glow: 46, css: 'neon', shader: 'none' },
  { re: /\b(notion|linear|vercel|stripe)\b/, name: 'Modern Studio', theme: 'dark', accent: '#5e6ad2', accent2: '#94a3b8', sbGradA: '#272a3a', sbGradB: '#0c0d11', bgA: '#14161e', bgB: '#0a0b0e', wp: 'silk', pat: 'dots', tabLayout: 'vertical', tabStyle: 'minimal', urlStyle: 'outline', font: 'system', clock: 'thin', card: 'outline', cardRad: 12, uiRad: 8, glow: 0, css: 'none', shader: 'none' },
  { re: /\b(ferrari|porsche|lamborghini|f1|racing)\b/, name: 'Carbon Motorsport', theme: 'dark', accent: '#dc2626', accent2: '#facc15', sbGradA: '#7f1d1d', sbGradB: '#111114', bgA: '#1c191c', bgB: '#09090b', wp: 'obsidian', pat: 'diag', tabLayout: 'horizontal', tabStyle: 'glowbar', urlStyle: 'outline', font: 'condensed', clock: 'bold', card: 'outline', cardRad: 4, uiRad: 4, glow: 38, css: 'none', shader: 'none' },

  // Dev Schemes
  { re: /\b(dracula)\b/, name: 'Dracula', theme: 'dark', accent: '#bd93f9', accent2: '#ff79c6', sbGradA: '#5b4b8a', sbGradB: '#1e1f29', bgA: '#282a36', bgB: '#191a21', wp: 'gradient', pat: 'none', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'solid', font: 'mono', clock: 'mono', card: 'solid', cardRad: 10, uiRad: 8, glow: 34, css: 'none', shader: 'none' },
  { re: /\b(catppuccin)\b/, name: 'Catppuccin Mocha', theme: 'dark', accent: '#cba6f7', accent2: '#f5c2e7', sbGradA: '#45475a', sbGradB: '#181825', bgA: '#1e1e2e', bgB: '#11111b', wp: 'gradient', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'glass', font: 'rounded', clock: 'medium', card: 'glass', cardRad: 18, uiRad: 12, glow: 20, css: 'glass', shader: 'none' },
  { re: /\b(tokyo ?night)\b/, name: 'Tokyo Night', theme: 'dark', accent: '#7aa2f7', accent2: '#bb9af7', sbGradA: '#334173', sbGradB: '#16161e', bgA: '#1a1b26', bgB: '#13141c', wp: 'stars', pat: 'none', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'glass', font: 'mono', clock: 'stacked', card: 'glass', cardRad: 12, uiRad: 8, glow: 32, css: 'neon', shader: 'none' },
  { re: /\b(nord|nordic|scandinavian)\b/, name: 'Nordic Frost', theme: 'dark', accent: '#88c0d0', accent2: '#81a1c1', sbGradA: '#4c566a', sbGradB: '#2e3440', bgA: '#2e3440', bgB: '#1f242e', wp: 'tide', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'glass', font: 'geometric', clock: 'thin', card: 'glass', cardRad: 14, uiRad: 10, glow: 10, css: 'glass', shader: 'none' },
  { re: /\b(gruvbox)\b/, name: 'Gruvbox Warm', theme: 'dark', accent: '#fe8019', accent2: '#fabd2f', sbGradA: '#665c54', sbGradB: '#1d2021', bgA: '#282828', bgB: '#1d2021', wp: 'gradient', pat: 'none', tabLayout: 'vertical', tabStyle: 'underline', urlStyle: 'solid', font: 'mono', clock: 'mono', card: 'solid', cardRad: 6, uiRad: 6, glow: 14, grain: true, css: 'none', shader: 'none' },
  { re: /\b(solarized)\b/, name: 'Solarized', theme: 'dark', accent: '#268bd2', accent2: '#2aa198', sbGradA: '#0a4a5a', sbGradB: '#002b36', bgA: '#002b36', bgB: '#073642', wp: 'gradient', pat: 'none', tabLayout: 'horizontal', tabStyle: 'underline', urlStyle: 'outline', font: 'mono', clock: 'thin', card: 'outline', cardRad: 8, uiRad: 6, glow: 8, css: 'none', shader: 'none' },
  { re: /\b(monokai)\b/, name: 'Monokai Pro', theme: 'dark', accent: '#f92672', accent2: '#a6e22e', sbGradA: '#545242', sbGradB: '#1e1f1c', bgA: '#272822', bgB: '#191a16', wp: 'gradient', pat: 'none', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'solid', font: 'mono', clock: 'bold', card: 'solid', cardRad: 8, uiRad: 6, glow: 28, css: 'none', shader: 'none' },
  { re: /\b(rose ?pine)\b/, name: 'Rosé Pine', theme: 'dark', accent: '#ebbcba', accent2: '#c4a7e7', sbGradA: '#524b75', sbGradB: '#191724', bgA: '#191724', bgB: '#1f1d2e', wp: 'atmo', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'glass', font: 'editorial', clock: 'serif', card: 'glass', cardRad: 16, uiRad: 10, glow: 18, css: 'glass', shader: 'none' },
  { re: /\b(everforest|ghibli|botanical|rainforest)\b/, name: 'Everforest Botanical', theme: 'dark', accent: '#a7c080', accent2: '#83c092', sbGradA: '#3d5244', sbGradB: '#1a211d', bgA: '#232e27', bgB: '#161c18', wp: 'pine', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'glass', font: 'editorial', clock: 'serif', card: 'glass', cardRad: 16, uiRad: 10, glow: 12, grain: true, css: 'none', shader: 'none' },

  // Nature, Weather, Places & Seasons
  { re: /\b(coral reef|underwater|aquarium)\b/, name: 'Coral Reef', theme: 'dark', accent: '#fb7185', accent2: '#2dd4bf', sbGradA: '#0e7490', sbGradB: '#083344', bgA: '#0b4459', bgB: '#041a26', wp: 'waves', pat: 'dots', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'glass', urlAlign: 'center', font: 'rounded', clock: 'medium', card: 'glass', cardRad: 22, uiRad: 14, glow: 28, css: 'glass', shader: 'none' },
  { re: /\b(sunset|sunrise|golden hour|dusk)\b/, name: 'Golden Sunset', theme: 'dark', accent: '#f97316', accent2: '#ec4899', sbGradA: '#c2410c', sbGradB: '#581c87', bgA: '#5c1d0c', bgB: '#260b42', wp: 'waves', pat: 'none', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'glass', urlAlign: 'center', font: 'rounded', clock: 'stacked', card: 'glass', cardRad: 20, uiRad: 12, glow: 34, css: 'glass', shader: 'none' },
  { re: /\b(beach|tropical|hawaii|island|lagoon)\b/, name: 'Tropical Lagoon', theme: 'light', accent: '#0891b2', accent2: '#f97316', sbGradA: '#67e8f9', sbGradB: '#fdba74', bgA: '#ecfeff', bgB: '#fff7ed', wp: 'tide', pat: 'none', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'glass', urlAlign: 'center', font: 'rounded', clock: 'medium', card: 'glass', cardRad: 24, uiRad: 14, glow: 14, css: 'glass', shader: 'none' },
  { re: /\b(ocean|deep sea|abyss|submarine)\b/, name: 'Deep Ocean', theme: 'dark', accent: '#06b6d4', accent2: '#3b82f6', sbGradA: '#0e7490', sbGradB: '#082f49', bgA: '#083554', bgB: '#030d1a', wp: 'waves', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'glass', font: 'geometric', clock: 'thin', card: 'glass', cardRad: 18, uiRad: 12, glow: 26, css: 'glass', shader: 'none' },
  { re: /\b(winter|snow|ice|frozen|glacial|arctic)\b/, name: 'Glacial Arctic', theme: 'light', accent: '#0284c7', accent2: '#7dd3fc', sbGradA: '#7dd3fc', sbGradB: '#e0f2fe', bgA: '#f0f9ff', bgB: '#bae6fd', wp: 'tide', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'glass', urlAlign: 'center', font: 'geometric', clock: 'thin', card: 'glass', cardRad: 20, uiRad: 12, glow: 12, css: 'glass', shader: 'none' },
  { re: /\b(autumn|fall|maple|pumpkin spice)\b/, name: 'Autumn Maple', theme: 'dark', accent: '#ea580c', accent2: '#eab308', sbGradA: '#9a3412', sbGradB: '#26140b', bgA: '#3b180b', bgB: '#170b07', wp: 'sand', pat: 'none', tabLayout: 'vertical', tabStyle: 'underline', urlStyle: 'glass', font: 'editorial', clock: 'serif', card: 'solid', cardRad: 12, uiRad: 8, glow: 16, grain: true, css: 'none', shader: 'none' },
  { re: /\b(aurora|northern lights|polar)\b/, name: 'Northern Lights', theme: 'dark', accent: '#34d399', accent2: '#a855f7', sbGradA: '#059669', sbGradB: '#5b21b6', bgA: '#08332c', bgB: '#1d0b3d', wp: 'atmo', pat: 'none', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'glass', font: 'geometric', clock: 'stacked', card: 'glass', cardRad: 18, uiRad: 12, glow: 48, css: 'neon', shader: 'none' },
  { re: /\b(lava|volcano|magma|inferno|fire|flame)\b/, name: 'Molten Lava', theme: 'dark', accent: '#ff4500', accent2: '#facc15', sbGradA: '#b91c1c', sbGradB: '#1c0805', bgA: '#3d0d06', bgB: '#0f0504', wp: 'waves', pat: 'none', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'outline', font: 'condensed', clock: 'bold', card: 'outline', cardRad: 8, uiRad: 6, glow: 68, css: 'neon', shader: 'none' },
  { re: /\b(rain|storm|thunder|midnight rain|rainy)\b/, name: 'Midnight Rain', theme: 'dark', accent: '#60a5fa', accent2: '#94a3b8', sbGradA: '#1e40af', sbGradB: '#0f172a', bgA: '#132238', bgB: '#080c14', wp: 'drift', pat: 'none', tabLayout: 'vertical', tabStyle: 'minimal', urlStyle: 'glass', font: 'system', clock: 'thin', card: 'glass', cardRad: 16, uiRad: 10, glow: 14, grain: true, css: 'glass', shader: 'none' },
  { re: /\b(forest|jungle|nature|moss|woods|cabin)\b/, name: 'Deep Pine Cabin', theme: 'dark', accent: '#22c55e', accent2: '#d4a373', sbGradA: '#15803d', sbGradB: '#0a1c12', bgA: '#103320', bgB: '#07140d', wp: 'pine', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'glass', font: 'editorial', clock: 'serif', card: 'glass', cardRad: 14, uiRad: 10, glow: 10, grain: true, css: 'none', shader: 'none' },
  { re: /\b(space|galaxy|nebula|cosmic|astronomy|universe|interstellar|nasa|moon)\b/, name: 'Deep Space Nebula', theme: 'dark', accent: '#818cf8', accent2: '#f472b6', sbGradA: '#4c1d95', sbGradB: '#090d24', bgA: '#1a0e3b', bgB: '#050714', wp: 'stars', pat: 'none', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'glass', font: 'geometric', clock: 'stacked', card: 'glass', cardRad: 18, uiRad: 12, glow: 45, css: 'neon', shader: 'none' },

  // Aesthetics, Materials & Eras
  { re: /\b(luxury|marble|black and gold|gold and black|champagne|royal|expensive)\b/, name: 'Obsidian Gold', theme: 'dark', accent: '#d4af37', accent2: '#f5e1a4', sbGradA: '#785d19', sbGradB: '#0f0d09', bgA: '#241e11', bgB: '#0a0907', wp: 'obsidian', pat: 'none', tabLayout: 'horizontal', tabStyle: 'underline', urlStyle: 'outline', urlAlign: 'center', font: 'editorial', clock: 'serif', card: 'outline', cardRad: 8, uiRad: 6, glow: 22, css: 'luxury', shader: 'none' },
  { re: /\b(matcha|kyoto|tea|japanese cafe)\b/, name: 'Kyoto Matcha', theme: 'light', accent: '#5a8f5c', accent2: '#a3b18a', sbGradA: '#c4d9b2', sbGradB: '#edf2e4', bgA: '#f2f5ec', bgB: '#dce8cf', wp: 'gradient', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'solid', font: 'editorial', clock: 'serif', card: 'solid', cardRad: 12, uiRad: 8, glow: 0, grain: true, css: 'none', shader: 'none' },
  { re: /\b(coffee|espresso|cafe|paris|library|dark academia|harry potter|hogwarts|bookshop|jazz)\b/, name: 'Warm Cafe Study', theme: 'dark', accent: '#d99a5b', accent2: '#f5d0a9', sbGradA: '#6b3e21', sbGradB: '#1c110b', bgA: '#2e1c12', bgB: '#120b08', wp: 'sand', pat: 'none', tabLayout: 'vertical', tabStyle: 'underline', urlStyle: 'outline', font: 'editorial', clock: 'analog', card: 'solid', cardRad: 10, uiRad: 8, glow: 14, grain: true, css: 'luxury', shader: 'none' },
  { re: /\b(barbie|bubblegum|cotton candy|unicorn|kawaii|candy|cute)\b/, name: 'Bubblegum Pop', theme: 'light', accent: '#ff2e93', accent2: '#38bdf8', sbGradA: '#f472b6', sbGradB: '#7dd3fc', bgA: '#fff0f6', bgB: '#e0f2fe', wp: 'gradient', pat: 'dots', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'glass', urlAlign: 'center', font: 'rounded', clock: 'bold', card: 'glass', cardRad: 28, uiRad: 16, glow: 24, css: 'glass', shader: 'none' },
  { re: /\b(sakura|cherry blossom)\b/, name: 'Sakura Blossom', theme: 'light', accent: '#ec4899', accent2: '#f9a8d4', sbGradA: '#f9a8d4', sbGradB: '#fce7f3', bgA: '#fdf2f8', bgB: '#f5d0fe', wp: 'gradient', pat: 'dots', tabLayout: 'horizontal', tabStyle: 'pill', urlStyle: 'glass', urlAlign: 'center', font: 'rounded', clock: 'medium', card: 'glass', cardRad: 26, uiRad: 16, glow: 16, css: 'glass', shader: 'none' },
  { re: /\b(gameboy|pixel|8-?bit|retro arcade)\b/, name: 'Retro 8-Bit', theme: 'dark', accent: '#8bac0f', accent2: '#9bbc0f', sbGradA: '#3b7a3b', sbGradB: '#0f380f', bgA: '#134213', bgB: '#071c07', wp: 'grid', pat: 'scan', tabLayout: 'horizontal', tabStyle: 'outline', urlStyle: 'solid', font: 'mono', clock: 'mono', card: 'brutal', cardRad: 0, uiRad: 0, pageRad: 0, floating: false, glow: 18, css: 'brutal', shader: 'crt', soundPack: 'arcade' },
  { re: /\b(halloween|spooky|pumpkin)\b/, name: 'Midnight Harvest', theme: 'dark', accent: '#f97316', accent2: '#a855f7', sbGradA: '#9a3412', sbGradB: '#4c1d95', bgA: '#240f33', bgB: '#0e0812', wp: 'stars', pat: 'none', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'outline', font: 'editorial', clock: 'serif', card: 'outline', cardRad: 10, uiRad: 8, glow: 46, css: 'neon', shader: 'none' },
  { re: /\b(gothic|vampire|emo|crimson noir)\b/, name: 'Crimson Gothic', theme: 'dark', accent: '#dc2626', accent2: '#991b1b', sbGradA: '#7f1d1d', sbGradB: '#0c0507', bgA: '#24080c', bgB: '#080405', wp: 'dusk', pat: 'none', tabLayout: 'vertical', tabStyle: 'underline', urlStyle: 'outline', font: 'editorial', clock: 'serif', card: 'outline', cardRad: 4, uiRad: 4, glow: 34, grain: true, css: 'none', shader: 'none' },
  { re: /\b(cyberpunk|neon|futuristic)\b/, name: 'Cyberpunk Neon', theme: 'dark', accent: '#22d3ee', accent2: '#f43f5e', sbGradA: '#7e22ce', sbGradB: '#0e7490', bgA: '#1d0b36', bgB: '#07192e', wp: 'grid', pat: 'scan', tabLayout: 'vertical', tabStyle: 'glowbar', urlStyle: 'outline', font: 'mono', clock: 'bold', card: 'outline', cardRad: 6, uiRad: 4, glow: 68, css: 'neon', shader: 'cyber', soundPack: 'cyber' },
  { re: /\b(hacker|matrix|terminal|linux)\b/, name: 'Matrix Terminal', theme: 'dark', accent: '#22c55e', accent2: '#4ade80', sbGradA: '#15803d', sbGradB: '#041208', bgA: '#062110', bgB: '#020804', wp: 'matrix', pat: 'scan', tabLayout: 'vertical', tabStyle: 'outline', urlStyle: 'outline', font: 'mono', clock: 'mono', card: 'outline', cardRad: 2, uiRad: 2, pageRad: 0, floating: false, glow: 48, css: 'neon', shader: 'matrix', soundPack: 'mechanical' },
  { re: /\b(brutal|brutalist|bauhaus|comic|pop art)\b/, name: 'Neo-Brutalist', theme: 'light', accent: '#ff375f', accent2: '#facc15', sbGradA: '#fde047', sbGradB: '#f59e0b', bgA: '#f7f4eb', bgB: '#ebe5d5', wp: 'gradient', pat: 'none', tabLayout: 'horizontal', tabStyle: 'outline', urlStyle: 'solid', font: 'condensed', clock: 'bold', card: 'brutal', cardRad: 2, uiRad: 2, pageRad: 0, floating: false, glow: 0, css: 'brutal', shader: 'none' },
  { re: /\b(editorial|magazine|newspaper|writer)\b/, name: 'Editorial Press', theme: 'light', accent: '#b45309', accent2: '#78716c', sbGradA: '#dfd4c1', sbGradB: '#f5efe6', bgA: '#f7f4ec', bgB: '#ebe4d6', wp: 'sand', pat: 'none', tabLayout: 'vertical', sidebarRight: true, tabStyle: 'underline', urlStyle: 'outline', font: 'editorial', clock: 'serif', card: 'solid', cardRad: 4, uiRad: 4, glow: 0, grain: true, css: 'none', shader: 'none' },
  { re: /\b(blueprint|architect|cad|engineering)\b/, name: 'Blueprint CAD', theme: 'dark', accent: '#38bdf8', accent2: '#7dd3fc', sbGradA: '#1d4ed8', sbGradB: '#0a1f4a', bgA: '#0f2d63', bgB: '#081a3d', wp: 'gradient', pat: 'cross', tabLayout: 'horizontal', tabStyle: 'outline', urlStyle: 'outline', font: 'mono', clock: 'analog', card: 'outline', cardRad: 2, uiRad: 2, pageRad: 0, floating: false, glow: 24, css: 'neon', shader: 'blueprint' },
  { re: /\b(e-?ink|kindle|paper ink)\b/, name: 'E-Ink Paper', theme: 'light', accent: '#111111', accent2: '#52525b', sbGradA: '#e4e4e0', sbGradB: '#f7f7f4', bgA: '#f7f7f4', bgB: '#efefe9', wp: 'ink', pat: 'none', tabLayout: 'horizontal', tabStyle: 'underline', urlStyle: 'underline', font: 'editorial', clock: 'serif', card: 'outline', cardRad: 0, uiRad: 0, pageRad: 0, floating: false, glow: 0, grain: true, css: 'none', shader: 'ink' },
  { re: /\b(retro|80s|90s|vhs|vintage|nostalgic)\b/, name: 'Retro VHS Analog', theme: 'dark', accent: '#f59e0b', accent2: '#ef4444', sbGradA: '#92400e', sbGradB: '#1c1021', bgA: '#291519', bgB: '#0e0a12', wp: 'waves', pat: 'scan', tabLayout: 'horizontal', tabStyle: 'underline', urlStyle: 'outline', font: 'mono', clock: 'analog', card: 'solid', cardRad: 6, uiRad: 6, glow: 22, grain: true, css: 'none', shader: 'vhs' },
  { re: /\b(lofi|chill|study|relax|cozy)\b/, name: 'Lofi Night Study', theme: 'dark', accent: '#f472b6', accent2: '#fbbf24', sbGradA: '#6b21a8', sbGradB: '#1e1b4b', bgA: '#271738', bgB: '#120f24', wp: 'atmo', pat: 'none', tabLayout: 'vertical', tabStyle: 'pill', urlStyle: 'glass', font: 'rounded', clock: 'analog', card: 'glass', cardRad: 20, uiRad: 12, glow: 22, grain: true, css: 'glass', shader: 'none' },
  { re: /\b(minimal|minimalist|zen|clean|simple|calm|focus)\b/, name: 'Zen Minimal', theme: 'light', accent: '#18181b', accent2: '#71717a', sbGradA: '#d4d4d8', sbGradB: '#f4f4f5', bgA: '#f8f9fb', bgB: '#eceff4', wp: 'mist', pat: 'none', tabLayout: 'horizontal', tabStyle: 'minimal', urlStyle: 'underline', urlAlign: 'center', font: 'system', clock: 'thin', card: 'ghost', cardRad: 18, uiRad: 10, glow: 0, css: 'none', shader: 'none' },
];

// ── Live LLM JSON Theme Generator (Gemini / OpenAI / Local Ollama when available) ──
async function tryLlmThemeSynthesis(promptRaw, currentSettings, variation = 0) {
  const ai = currentSettings?.ai || {};
  const schemaHint = `You are Fray Theme Architect, an elite UI/UX designer for the Fray browser.
Design a DRAMATIC, cohesive, visually unforgettable browser theme (Homescreen + Tab Bar + Sidebar + URL Bar + Colors + Fonts + Shaders + optional tasteful custom CSS).
NEVER set showTabTitles to false unless the user explicitly asks for icon-only tabs. Keep customBgOn false so the custom 2-color sidebar gradient shines.
Return ONLY valid JSON (no markdown fences):
{
  "summary": "6-12 word description of the theme",
  "patch": {
    "theme": "dark"|"light",
    "accent": "#rrggbb",
    "tabLayout": "vertical"|"horizontal",
    "sidebarRight": boolean,
    "sidebarDensity": "compact"|"default"|"cozy",
    "sidebarWidth": 212..320,
    "sidebarGradient": "custom",
    "sidebarGradA": "#rrggbb",
    "sidebarGradB": "#rrggbb",
    "sidebarGradAngle": 0..360,
    "sidebarGradStrength": 0.7..1.0,
    "pageRadius": 0|8|12|16,
    "floatingContent": boolean,
    "home": {
      "layout": "center"|"left"|"split"|"bottom"|"compact"|"dock",
      "wallpaper": "silk"|"waves"|"grid"|"matrix"|"atmo"|"stars"|"tide"|"drift"|"obsidian"|"mist"|"dusk"|"slate"|"sand"|"pine"|"ink"|"gradient",
      "bgColorA": "#rrggbb", "bgColorB": "#rrggbb", "bgAngle": 0..360,
      "bgPattern": "none"|"dots"|"grid"|"diag"|"scan"|"cross",
      "grain": boolean, "vignette": 0..0.45, "dim": 0..0.35,
      "cardStyle": "glass"|"solid"|"outline"|"brutal"|"neumorph"|"ghost",
      "cardRadius": 0..30, "cardOpacity": 45..100,
      "font": "system"|"editorial"|"mono"|"rounded"|"geometric"|"condensed",
      "clockStyle": "thin"|"medium"|"bold"|"serif"|"mono"|"stacked"|"analog",
      "clockScale": 85..150, "clockGradient": boolean,
      "searchStyle": "glass"|"pill"|"minimal"|"outline"|"brutal"|"terminal",
      "shortcutStyle": "squircle"|"circle"|"square"|"pill"|"minimal"|"brutal",
      "shortcutHover": "lift"|"pop"|"tilt"|"glow"|"none",
      "customCss": ""
    },
    "studio": {
      "accent2": "#rrggbb", "glow": 0..85, "uiRadius": 0..18, "frameGap": 0..14,
      "uiFont": "system"|"geometric"|"mono"|"editorial"|"rounded",
      "tabStyle": "pill"|"underline"|"glowbar"|"minimal"|"outline",
      "urlBarStyle": "glass"|"solid"|"underline"|"outline",
      "urlAlign": "left"|"center",
      "showTabTitles": true,
      "customBgOn": false,
      "shader": "none"|"bloom"|"night"|"ink"|"crt"|"vhs"|"matrix"|"cyber"|"sepia"|"contrast"|"pastel"|"blueprint",
      "shaderIntensity": 0.25..0.8,
      "cursor": "native"|"ring"|"crosshair"|"dot",
      "customShellCss": ""
    }
  }
}`;

  const curBrief = JSON.stringify({
    theme: currentSettings?.theme, accent: currentSettings?.accent,
    tabLayout: currentSettings?.tabLayout, wallpaper: currentSettings?.home?.wallpaper,
    tabStyle: currentSettings?.studio?.tabStyle, shader: currentSettings?.studio?.shader,
  });
  const varNote = variation > 0 ? `\nCreate a bold fresh variation #${variation + 1} with different tab layout, backdrop, or accent twist.` : '';
  const userMsg = `Current theme: ${curBrief}\nUser prompt: "${String(promptRaw || '').trim()}"${varNote}`;

  let rawText = '';
  try {
    if (ai.provider === 'gemini' && ai.geminiKey) {
      const model = ai.geminiModel || 'gemini-flash-latest';
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(7000),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ai.geminiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: schemaHint }] },
          contents: [{ role: 'user', parts: [{ text: userMsg }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.85 },
        }),
      });
      if (r.ok) {
        const j = await r.json();
        rawText = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
      }
    } else if (ai.provider === 'openai' && (ai.openaiKey || !/openai\.com/.test(ai.openaiBase || ''))) {
      const base = (ai.openaiBase || 'https://api.openai.com/v1').replace(/\/$/, '');
      const r = await fetch(`${base}/chat/completions`, {
        method: 'POST', signal: AbortSignal.timeout(7000),
        headers: { 'Content-Type': 'application/json', ...(ai.openaiKey ? { Authorization: `Bearer ${ai.openaiKey}` } : {}) },
        body: JSON.stringify({
          model: ai.openaiModel || 'gpt-4o-mini', temperature: 0.85,
          messages: [{ role: 'system', content: schemaHint }, { role: 'user', content: userMsg }],
        }),
      });
      if (r.ok) {
        const j = await r.json();
        rawText = j.choices?.[0]?.message?.content || '';
      }
    } else {
      const base = (ai.ollamaUrl || 'http://localhost:11434').replace(/\/$/, '');
      const ping = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(600) }).catch(() => null);
      if (ping && ping.ok) {
        const tags = await ping.json().catch(() => ({}));
        const avail = (tags.models || []).map((m) => m.name);
        const model = avail.includes(ai.ollamaModel) ? ai.ollamaModel : avail[0];
        if (model) {
          const r = await fetch(`${base}/api/chat`, {
            method: 'POST', signal: AbortSignal.timeout(6000),
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model, stream: false, format: 'json',
              messages: [{ role: 'system', content: schemaHint }, { role: 'user', content: userMsg }],
            }),
          });
          if (r.ok) {
            const j = await r.json();
            rawText = j.message?.content || '';
          }
        }
      }
    }
  } catch { return null; }

  if (!rawText) return null;
  try {
    const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    const sIdx = cleaned.indexOf('{');
    const eIdx = cleaned.lastIndexOf('}');
    if (sIdx < 0 || eIdx <= sIdx) return null;
    const parsed = JSON.parse(cleaned.slice(sIdx, eIdx + 1));
    if (!parsed || typeof parsed.patch !== 'object') return null;
    const p = parsed.patch;
    const hexOk = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    const safeCss = (v) => (typeof v === 'string' && v.length < 2200 && !/@import|url\s*\(\s*['"]?https?:/i.test(v)) ? v : '';
    const safe = {};
    if (p.theme === 'dark' || p.theme === 'light') safe.theme = p.theme;
    if (hexOk(p.accent)) safe.accent = p.accent;
    if (p.tabLayout === 'vertical' || p.tabLayout === 'horizontal') safe.tabLayout = p.tabLayout;
    if (typeof p.sidebarRight === 'boolean') safe.sidebarRight = p.sidebarRight;
    if (['compact', 'default', 'cozy'].includes(p.sidebarDensity)) safe.sidebarDensity = p.sidebarDensity;
    if (typeof p.sidebarWidth === 'number') safe.sidebarWidth = Math.max(204, Math.min(340, Math.round(p.sidebarWidth)));
    if (['ocean', 'workspace', 'titanium', 'ember', 'forest', 'rose', 'coastal', 'custom', 'matte'].includes(p.sidebarGradient)) safe.sidebarGradient = p.sidebarGradient;
    if (hexOk(p.sidebarGradA)) safe.sidebarGradA = p.sidebarGradA;
    if (hexOk(p.sidebarGradB)) safe.sidebarGradB = p.sidebarGradB;
    if (typeof p.sidebarGradAngle === 'number') safe.sidebarGradAngle = Math.max(0, Math.min(360, Math.round(p.sidebarGradAngle)));
    if (typeof p.sidebarGradStrength === 'number') safe.sidebarGradStrength = Math.max(0.3, Math.min(1, p.sidebarGradStrength));
    if ([0, 8, 12, 16].includes(p.pageRadius)) safe.pageRadius = p.pageRadius;
    if (typeof p.floatingContent === 'boolean') safe.floatingContent = p.floatingContent;
    if (p.home && typeof p.home === 'object') {
      const h = {};
      const ok = (k, list) => { if (list.includes(p.home[k])) h[k] = p.home[k]; };
      ok('layout', ['center', 'left', 'split', 'bottom', 'compact', 'dock']);
      ok('wallpaper', ['silk', 'waves', 'grid', 'matrix', 'atmo', 'stars', 'tide', 'drift', 'obsidian', 'mist', 'dusk', 'slate', 'sand', 'pine', 'ink', 'gradient']);
      ok('bgPattern', ['none', 'dots', 'grid', 'diag', 'scan', 'cross']);
      ok('cardStyle', ['glass', 'solid', 'outline', 'brutal', 'neumorph', 'ghost']);
      ok('font', ['system', 'editorial', 'mono', 'rounded', 'geometric', 'condensed']);
      ok('clockStyle', ['thin', 'medium', 'bold', 'serif', 'mono', 'stacked', 'analog']);
      ok('searchStyle', ['glass', 'pill', 'minimal', 'outline', 'brutal', 'terminal']);
      ok('shortcutStyle', ['squircle', 'circle', 'square', 'pill', 'minimal', 'brutal']);
      ok('shortcutHover', ['lift', 'pop', 'tilt', 'glow', 'none']);
      if (hexOk(p.home.bgColorA)) h.bgColorA = p.home.bgColorA;
      if (hexOk(p.home.bgColorB)) h.bgColorB = p.home.bgColorB;
      if (typeof p.home.bgAngle === 'number') h.bgAngle = Math.max(0, Math.min(360, Math.round(p.home.bgAngle)));
      if (typeof p.home.cardRadius === 'number') h.cardRadius = Math.max(0, Math.min(32, Math.round(p.home.cardRadius)));
      if (typeof p.home.cardOpacity === 'number') h.cardOpacity = Math.max(0, Math.min(100, Math.round(p.home.cardOpacity)));
      if (typeof p.home.clockScale === 'number') h.clockScale = Math.max(60, Math.min(175, Math.round(p.home.clockScale)));
      if (typeof p.home.dim === 'number') h.dim = Math.max(0, Math.min(0.85, p.home.dim));
      if (typeof p.home.vignette === 'number') h.vignette = Math.max(0, Math.min(0.85, p.home.vignette));
      if (typeof p.home.customCss === 'string') h.customCss = safeCss(p.home.customCss);
      for (const bk of ['grain', 'clockGradient', 'showSeconds', 'clock24']) {
        if (typeof p.home[bk] === 'boolean') h[bk] = p.home[bk];
      }
      if (Object.keys(h).length) { h.wallpaperUrl = ''; safe.home = h; }
    }
    if (p.studio && typeof p.studio === 'object') {
      const st = { showTabTitles: true, customBgOn: false, videoWallpaperUrl: '' };
      if (hexOk(p.studio.accent2)) st.accent2 = p.studio.accent2;
      if (typeof p.studio.glow === 'number') st.glow = Math.max(0, Math.min(100, Math.round(p.studio.glow)));
      if (typeof p.studio.uiRadius === 'number') st.uiRadius = Math.max(0, Math.min(18, Math.round(p.studio.uiRadius)));
      if (typeof p.studio.frameGap === 'number') st.frameGap = Math.max(0, Math.min(18, Math.round(p.studio.frameGap)));
      if (['system', 'geometric', 'mono', 'editorial', 'rounded'].includes(p.studio.uiFont)) st.uiFont = p.studio.uiFont;
      if (['pill', 'underline', 'glowbar', 'minimal', 'outline'].includes(p.studio.tabStyle)) st.tabStyle = p.studio.tabStyle;
      if (['glass', 'solid', 'underline', 'outline'].includes(p.studio.urlBarStyle)) st.urlBarStyle = p.studio.urlBarStyle;
      if (['left', 'center'].includes(p.studio.urlAlign)) st.urlAlign = p.studio.urlAlign;
      if (['none', 'bloom', 'night', 'ink', 'crt', 'vhs', 'matrix', 'cyber', 'sepia', 'contrast', 'pastel', 'blueprint'].includes(p.studio.shader)) st.shader = p.studio.shader;
      if (typeof p.studio.shaderIntensity === 'number') st.shaderIntensity = Math.max(0.15, Math.min(1, p.studio.shaderIntensity));
      if (['native', 'ring', 'crosshair', 'dot'].includes(p.studio.cursor)) st.cursor = p.studio.cursor;
      if (typeof p.studio.customShellCss === 'string') st.customShellCss = safeCss(p.studio.customShellCss);
      safe.studio = st;
    }
    if (!Object.keys(safe).length) return null;
    return { patch: safe, summary: String(parsed.summary || 'AI-crafted custom theme').slice(0, 110), engine: 'llm' };
  } catch { return null; }
}

// ── Surgical Settings Compiler — Controls EVERY Fray setting without touching anything else! ──
function compileSurgicalSettings(promptRaw, currentSettings) {
  const raw = String(promptRaw || '').trim();
  const q = normalizePrompt(raw);
  const has = (re) => re.test(q);
  const cur = currentSettings || {};
  const curSt = cur.studio || {};
  const curHm = cur.home || {};
  const curAu = cur.audio || {};

  // 0) Factory Reset
  if (has(/\b(reset (all |my )?(settings|theme|browser|everything)|restore (factory )?defaults?|factory reset)\b/)) {
    return { reset: true, patch: {}, summary: 'Reset all settings to factory defaults', engine: 'surgical' };
  }

  const patch = {};
  const home = {};
  const studio = {};
  const privacy = {};
  const audio = {};
  const limiter = {};
  const tabs = {};
  const panic = {};
  const widgetsPatch = {};
  const bits = [];
  let audioAction = null;

  const isOff = (topicRe) => new RegExp(`\\b(turn off|disable|hide|remove|no|stop|off|deactivate)\\b[^,.;!?]{0,28}\\b(${topicRe})\\b|\\b(${topicRe})\\b[^,.;!?]{0,18}\\b(off|disabled|hidden|none)\\b`, 'i').test(q);
  const isOn = (topicRe) => new RegExp(`\\b(turn on|enable|show|add|activate|use|open)\\b[^,.;!?]{0,28}\\b(${topicRe})\\b|\\b(${topicRe})\\b[^,.;!?]{0,18}\\b(on|enabled|visible|active)\\b`, 'i').test(q);
  const numAfter = (topicRe, min, max) => {
    const m = new RegExp(`\\b(?:${topicRe})\\b[^\\d]{0,18}(\\d+(?:\\.\\d+)?)`, 'i').exec(q)
      || new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(?:px|%|deg|gb|mb)?\\s*(?:${topicRe})\\b`, 'i').exec(q);
    if (!m) return null;
    const n = parseFloat(m[1]);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : null;
  };

  // 1) Sidebar Color / Gradient / Preset / Angle / Strength / Grain
  const sidebarCols = findRoleColors(q, 'sidebar|side ?bar|tab ?bar|top ?bar|rail');
  if (sidebarCols.length) {
    const base = cur.theme === 'light' ? '#f4f6fa' : '#0b0c10';
    patch.sidebarGradient = 'custom';
    patch.sidebarGradA = sidebarCols[0].hex;
    patch.sidebarGradB = sidebarCols[1] ? sidebarCols[1].hex : mixHex(sidebarCols[0].hex, base, 0.45);
    patch.sidebarGradStrength = 0.96;
    studio.customBgOn = false;
    bits.push(sidebarCols[1] ? `Sidebar ${sidebarCols[0].name} → ${sidebarCols[1].name}` : `Sidebar ${sidebarCols[0].name}`);
  } else if (has(/\b(sidebar|side ?bar|tab ?bar)\b/)) {
    const gradPresets = [['ocean', 'ocean'], ['workspace', 'workspace'], ['titanium|silver', 'titanium'], ['ember', 'ember'], ['forest|pine', 'forest'], ['rose', 'rose'], ['coastal|arctic', 'coastal'], ['matte', 'matte']];
    let matchedPreset = false;
    for (const [re, id] of gradPresets) {
      if (new RegExp(`\\b(${re})\\b`, 'i').test(q)) {
        patch.sidebarGradient = id;
        studio.customBgOn = false;
        bits.push(`Sidebar gradient: ${id}`);
        matchedPreset = true;
        break;
      }
    }
    // If user asked "change sidebar color" without specifying a color, pick a fresh distinct color!
    if (!matchedPreset && has(/\b(color|gradient|tint|theme)\b/)) {
      const swatches = ['#0a84ff', '#ec4899', '#a855f7', '#10b981', '#f97316', '#ef4444', '#06b6d4', '#eab308'];
      const curA = (cur.sidebarGradA || '').toLowerCase();
      const avail = swatches.filter((c) => c !== curA);
      const chosen = avail[Math.floor(Math.random() * avail.length)] || swatches[0];
      const base = cur.theme === 'light' ? '#f4f6fa' : '#0b0c10';
      patch.sidebarGradient = 'custom';
      patch.sidebarGradA = chosen;
      patch.sidebarGradB = mixHex(chosen, base, 0.45);
      patch.sidebarGradStrength = 0.96;
      studio.customBgOn = false;
      bits.push(`Sidebar color ${chosen}`);
    }
  }
  const sbAng = numAfter('sidebar gradient angle|gradient angle', 0, 360);
  if (sbAng !== null) { patch.sidebarGradAngle = Math.round(sbAng); bits.push(`Gradient angle ${Math.round(sbAng)}°`); }
  const sbStr = numAfter('sidebar gradient (?:strength|intensity|opacity)|gradient (?:strength|intensity)', 20, 100);
  if (sbStr !== null) { patch.sidebarGradStrength = sbStr / 100; bits.push(`Gradient ${Math.round(sbStr)}%`); }
  if (isOff('grain')) { patch.sidebarGrain = false; home.grain = false; bits.push('Grain off'); }
  else if (isOn('grain|film grain')) { patch.sidebarGrain = true; home.grain = true; bits.push('Grain on'); }

  // 2) Accent, Secondary Accent, Shell Background, Surface & Text Colors
  const accentCols = findRoleColors(q, 'accents?|highlights?');
  if (accentCols.length) {
    patch.accent = accentCols[0].hex;
    if (accentCols[1]) studio.accent2 = accentCols[1].hex;
    bits.push(`Accent ${accentCols[0].name}`);
  }
  const bgCols = findRoleColors(q, 'background|backdrop|homescreen bg|bg');
  if (bgCols.length && !has(/\b(wallpaper to|background to)\s+(silk|waves|grid|matrix|atmo|stars|tide|drift|obsidian|mist|dusk|slate|sand|pine|ink)\b/)) {
    home.wallpaper = 'gradient';
    home.wallpaperUrl = '';
    home.bgColorA = bgCols[0].hex;
    home.bgColorB = bgCols[1] ? bgCols[1].hex : mixHex(bgCols[0].hex, cur.theme === 'light' ? '#e5e7eb' : '#050507', 0.42);
    studio.videoWallpaperUrl = '';
    bits.push(bgCols[1] ? `Background ${bgCols[0].name} → ${bgCols[1].name}` : `Background ${bgCols[0].name}`);
  }
  const textCols = findRoleColors(q, 'text|font color');
  if (textCols.length) {
    home.customTextOn = true; home.customTextColor = textCols[0].hex;
    studio.customFgOn = true; studio.customFg = textCols[0].hex;
    bits.push(`Text ${textCols[0].name}`);
  } else if (has(/\b(reset|default|clear)\s+(text|font|custom)\s+colors?\b/)) {
    home.customTextOn = false; home.customCardOn = false;
    studio.customBgOn = false; studio.customSurfaceOn = false; studio.customFgOn = false;
    bits.push('Custom colors reset');
  }
  const cardCols = findRoleColors(q, 'card|surface|tile');
  if (cardCols.length) {
    home.customCardOn = true; home.customCardColor = cardCols[0].hex;
    studio.customSurfaceOn = true; studio.customSurface = cardCols[0].hex;
    bits.push(`Cards ${cardCols[0].name}`);
  }

  // 3) Theme Mode (Dark / Light / Auto) — only when explicitly asked as a mode switch
  if (has(/\b(dark mode|dark theme|switch to dark|go dark|make it darker|darker)\b/)) {
    patch.theme = 'dark';
    if (has(/\bdarker\b/)) home.dim = Math.min(0.65, (curHm.dim ?? 0.15) + 0.14);
    bits.push('Dark mode');
  } else if (has(/\b(light mode|light theme|switch to light|go light|make it lighter|brighter)\b/)) {
    patch.theme = 'light';
    if (has(/\b(lighter|brighter)\b/)) home.dim = Math.max(0, (curHm.dim ?? 0.15) - 0.12);
    bits.push('Light mode');
  } else if (has(/\b(auto theme|system theme|match system)\b/)) {
    patch.theme = 'system';
    bits.push('Auto system theme');
  }

  // 4) Tab Bar, Sidebar Layout, Position, Width, Density, Styles & URL Bar
  if (has(/\b(horizontal tabs?|top tabs?|tabs? on top|horizontal tab ?bar|top tab ?bar|switch to horizontal|make (the )?(tab ?bar|sidebar|tabs?) horizontal)\b/)) {
    patch.tabLayout = 'horizontal'; bits.push('Horizontal top tabs');
  } else if (has(/\b(vertical tabs?|sidebar tabs?|vertical tab ?bar|vertical sidebar|switch to vertical|make (the )?(tab ?bar|tabs?) vertical)\b/)) {
    patch.tabLayout = 'vertical'; bits.push('Vertical sidebar tabs');
  }
  if (has(/\b(right sidebar|sidebar (on |to )(the )?right|tabs? on (the )?right|move sidebar right)\b/)) {
    patch.sidebarRight = true; bits.push('Sidebar on right');
  } else if (has(/\b(left sidebar|sidebar (on |to )(the )?left|tabs? on (the )?left|move sidebar left)\b/)) {
    patch.sidebarRight = false; bits.push('Sidebar on left');
  }
  const sbWidth = numAfter('sidebar width|width', 196, 360);
  if (sbWidth !== null && has(/\b(sidebar|width)\b/)) { patch.sidebarWidth = Math.round(sbWidth); bits.push(`Sidebar ${Math.round(sbWidth)}px`); }
  else if (has(/\b(wider sidebar|make sidebar wider)\b/)) { patch.sidebarWidth = Math.min(360, (cur.sidebarWidth || 256) + 40); bits.push(`Sidebar ${patch.sidebarWidth}px`); }
  else if (has(/\b(narrower sidebar|slimmer sidebar|thin sidebar|make sidebar (narrower|smaller|slimmer))\b/)) { patch.sidebarWidth = Math.max(196, (cur.sidebarWidth || 256) - 40); bits.push(`Sidebar ${patch.sidebarWidth}px`); }

  if (has(/\b(compact tabs?|slim tabs?|tab density compact)\b/)) { patch.sidebarDensity = 'compact'; bits.push('Slim tabs'); }
  else if (has(/\b(cozy tabs?|spacious tabs?|big tabs?|tab density cozy)\b/)) { patch.sidebarDensity = 'cozy'; bits.push('Cozy tabs'); }
  else if (has(/\b(default tabs?|comfortable tabs?|tab density default)\b/)) { patch.sidebarDensity = 'default'; bits.push('Default tab density'); }

  if (isOn('compact mode|auto[- ]?hide sidebar') || has(/\bhide (the )?sidebar\b/)) { patch.compact = true; bits.push('Auto-hide sidebar on'); }
  else if (isOff('compact mode|auto[- ]?hide sidebar') || has(/\bshow (the )?sidebar\b/)) { patch.compact = false; bits.push('Sidebar always visible'); }

  if (has(/\b(glow ?bar)\b/)) { studio.tabStyle = 'glowbar'; bits.push('Glow Bar tabs'); }
  else if (has(/\b(underline tabs?|tab style underline)\b/)) { studio.tabStyle = 'underline'; bits.push('Underline tabs'); }
  else if (has(/\b(outline tabs?|tab style outline)\b/)) { studio.tabStyle = 'outline'; bits.push('Outline tabs'); }
  else if (has(/\b(minimal tabs?|tab style minimal)\b/)) { studio.tabStyle = 'minimal'; bits.push('Minimal tabs'); }
  else if (has(/\b(pill tabs?|tab style pill)\b/)) { studio.tabStyle = 'pill'; bits.push('Pill tabs'); }

  if (has(/\b(solid (url|address) ?bar|(url|address) ?bar solid)\b/)) { studio.urlBarStyle = 'solid'; bits.push('Solid URL bar'); }
  else if (has(/\b(glass (url|address) ?bar|(url|address) ?bar glass)\b/)) { studio.urlBarStyle = 'glass'; bits.push('Glass URL bar'); }
  else if (has(/\b(underline (url|address) ?bar|(url|address) ?bar underline)\b/)) { studio.urlBarStyle = 'underline'; bits.push('Underline URL bar'); }
  else if (has(/\b(outline (url|address) ?bar|(url|address) ?bar outline)\b/)) { studio.urlBarStyle = 'outline'; bits.push('Outline URL bar'); }

  if (has(/\b(center(ed)? (url|address)|align (url|address) center)\b/)) { studio.urlAlign = 'center'; bits.push('Centered URL'); }
  else if (has(/\b(left (url|address)|align (url|address) left)\b/)) { studio.urlAlign = 'left'; bits.push('Left-aligned URL'); }
  if (isOn('full url')) { studio.urlFull = true; bits.push('Full URL on'); }
  else if (isOff('full url')) { studio.urlFull = false; bits.push('Clean domain URL'); }

  if (has(/\b(always show (tab )?close|close button always)\b/)) { studio.tabClose = 'always'; bits.push('Close button always'); }
  else if (has(/\b(close button on hover|hover close)\b/)) { studio.tabClose = 'hover'; bits.push('Close button on hover'); }
  if (isOff('favicons?|tab icons?')) { studio.showFavicons = false; bits.push('Favicons hidden'); }
  else if (isOn('favicons?|tab icons?')) { studio.showFavicons = true; bits.push('Favicons shown'); }
  if (has(/\b(icon[- ]?only tabs?)\b/) || isOff('tab titles?')) { studio.showTabTitles = false; bits.push('Icon-only tabs'); }
  else if (isOn('tab titles?')) { studio.showTabTitles = true; bits.push('Tab titles shown'); }

  // 5) Chrome & Toolbar Visibility Toggles
  if (isOn('bookmarks? bar')) { patch.bookmarksBar = true; bits.push('Bookmarks bar on'); }
  else if (isOff('bookmarks? bar')) { patch.bookmarksBar = false; bits.push('Bookmarks bar off'); }
  if (isOn('translucent|glass window|glass')) { patch.glass = true; bits.push('Glass on'); }
  else if (isOff('translucent|glass window|glass')) { patch.glass = false; bits.push('Glass off'); }
  if (isOn('floating (page )?frame')) { patch.floatingContent = true; bits.push('Floating frame on'); }
  else if (isOff('floating (page )?frame')) { patch.floatingContent = false; bits.push('Floating frame off'); }

  const tbMap = [
    ['nav(igation)? buttons?', 'showNav', 'Nav buttons'],
    ['essentials?( strip)?', 'showEssentials', 'Essentials'],
    ['workspace(s| switcher)?', 'showWorkspaces', 'Workspaces'],
    ['ai( assistant)? button', 'showAiBtn', 'AI button'],
    ['music button', 'showMusicBtn', 'Music button'],
    ['extensions? button', 'showExtBtn', 'Extensions button'],
    ['shield button', 'showShieldBtn', 'Shield button'],
    ['profile button', 'showProfileBtn', 'Profile button'],
  ];
  for (const [re, key, lbl] of tbMap) {
    if (isOff(re)) { studio[key] = false; bits.push(`${lbl} hidden`); }
    else if (isOn(re)) { studio[key] = true; bits.push(`${lbl} shown`); }
  }

  // 6) Geometry, Glow, Scale, Zoom, Fonts, Animation, Cursor, Gestures & Splash
  const glowN = numAfter('glow', 0, 100);
  if (glowN !== null) { studio.glow = Math.round(glowN); bits.push(`Glow ${Math.round(glowN)}%`); }
  else if (has(/\b(more glow|glowier|increase glow|add glow)\b/)) { studio.glow = Math.min(100, (curSt.glow ?? 15) + 35); bits.push(`Glow ${studio.glow}%`); }
  else if (isOff('glow') || has(/\bless glow\b/)) { studio.glow = has(/\bless glow\b/) ? Math.max(0, (curSt.glow ?? 30) - 25) : 0; bits.push(`Glow ${studio.glow}%`); }

  const radN = numAfter('corner radius|corners?|roundness|border radius', 0, 32);
  if (radN !== null) {
    studio.uiRadius = Math.min(18, Math.round(radN));
    home.cardRadius = Math.round(radN);
    patch.pageRadius = radN <= 2 ? 0 : radN <= 9 ? 8 : radN <= 13 ? 12 : 16;
    bits.push(`Corners ${Math.round(radN)}px`);
  } else if (has(/\b(rounder|more rounded|soft corners)\b/)) {
    studio.uiRadius = 16; home.cardRadius = 26; patch.pageRadius = 16; bits.push('Rounder corners');
  } else if (has(/\b(sharper|sharp corners|square corners|flat corners)\b/)) {
    studio.uiRadius = 0; home.cardRadius = 0; patch.pageRadius = 0; bits.push('Sharp 0px corners');
  }

  const gapN = numAfter('frame gap|gap', 0, 18);
  if (gapN !== null && has(/\bgap\b/)) { studio.frameGap = Math.round(gapN); bits.push(`Frame gap ${Math.round(gapN)}px`); }
  const scaleN = numAfter('ui scale|interface scale|scale', 85, 120);
  if (scaleN !== null && has(/\bscale\b/)) { studio.uiScale = Math.round(scaleN); bits.push(`UI scale ${Math.round(scaleN)}%`); }
  const zoomN = numAfter('zoom', 75, 150);
  if (zoomN !== null && has(/\bzoom\b/)) { studio.defaultZoom = Math.round(zoomN); bits.push(`Default zoom ${Math.round(zoomN)}%`); }

  if (has(/\b(mono|monospace)\s*(font)?\b|\bfont\s*(to\s*)?(mono|monospace)\b/)) { studio.uiFont = 'mono'; home.font = 'mono'; bits.push('Mono font'); }
  else if (has(/\b(serif|editorial)\s*(font)?\b|\bfont\s*(to\s*)?(serif|editorial)\b/)) { studio.uiFont = 'editorial'; home.font = 'editorial'; bits.push('Editorial serif font'); }
  else if (has(/\brounded\s*font\b|\bfont\s*(to\s*)?rounded\b/)) { studio.uiFont = 'rounded'; home.font = 'rounded'; bits.push('Rounded font'); }
  else if (has(/\bgeometric\s*font\b|\bfont\s*(to\s*)?geometric\b/)) { studio.uiFont = 'geometric'; home.font = 'geometric'; bits.push('Geometric font'); }
  else if (has(/\bsystem\s*font\b|\bfont\s*(to\s*)?(system|default|sf pro)\b/)) { studio.uiFont = 'system'; home.font = 'system'; bits.push('System font'); }

  if (has(/\b(turn off|disable|no)\s*animations?\b|\binstant animations?\b/)) { studio.animSpeed = 'instant'; bits.push('Animations off'); }
  else if (has(/\b(snappy|fast)\s*animations?\b/)) { studio.animSpeed = 'snappy'; bits.push('Snappy animations'); }
  else if (has(/\brelaxed\s*animations?\b/)) { studio.animSpeed = 'relaxed'; bits.push('Relaxed animations'); }
  else if (has(/\bsmooth\s*animations?\b/)) { studio.animSpeed = 'smooth'; bits.push('Smooth animations'); }

  if (has(/\b(ring|halo) cursor\b|\bcursor (to )?ring\b/)) { studio.cursor = 'ring'; bits.push('Ring cursor'); }
  else if (has(/\bcrosshair cursor\b|\bcursor (to )?crosshair\b/)) { studio.cursor = 'crosshair'; bits.push('Crosshair cursor'); }
  else if (has(/\bdot cursor\b|\bcursor (to )?dot\b/)) { studio.cursor = 'dot'; bits.push('Dot cursor'); }
  else if (has(/\b(native|default|normal) cursor\b|\bcursor (to )?(native|default)\b/)) { studio.cursor = 'native'; bits.push('Native cursor'); }

  if (isOn('mouse gestures?')) { studio.mouseGestures = true; bits.push('Mouse gestures on'); }
  else if (isOff('mouse gestures?')) { studio.mouseGestures = false; bits.push('Mouse gestures off'); }

  if (isOn('startup splash|splash screen|splash')) { studio.splash = true; bits.push('Startup splash on'); }
  else if (isOff('startup splash|splash screen|splash')) { studio.splash = false; bits.push('Startup splash off'); }
  const splashM = raw.match(/\bsplash\s+(?:text|wordmark|name)\s+(?:to\s+)?["']?([^"',.;!?]{1,24})["']?/i);
  if (splashM) { studio.splash = true; studio.splashText = splashM[1].trim(); bits.push(`Splash "${studio.splashText}"`); }

  // 7) Force Dark & All 12 Live GPU Web Shaders
  if (isOn('force dark')) { studio.forceDark = true; bits.push('Force Dark on'); }
  else if (isOff('force dark')) { studio.forceDark = false; bits.push('Force Dark off'); }
  const shaderList = [
    ['crt', 'crt'], ['vhs', 'vhs'], ['bloom', 'bloom'], ['warm night|night shader', 'night'],
    ['e-?ink|monochrome shader', 'ink'], ['matrix shader', 'matrix'], ['cyber shader', 'cyber'],
    ['sepia', 'sepia'], ['high contrast', 'contrast'], ['pastel shader', 'pastel'], ['blueprint shader', 'blueprint'],
  ];
  if (isOff('shaders?|web shaders?')) { studio.shader = 'none'; bits.push('Shader off'); }
  else {
    for (const [re, id] of shaderList) {
      if (new RegExp(`\\b(${re})\\b`, 'i').test(q)) { studio.shader = id; bits.push(`${id.toUpperCase()} shader`); break; }
    }
  }
  const shInt = numAfter('shader intensity|shader strength|shader', 15, 100);
  if (shInt !== null && has(/\bshader\b/)) { studio.shaderIntensity = shInt / 100; bits.push(`Shader ${Math.round(shInt)}%`); }

  // 8) Homescreen Wallpaper, Blur, Dim, Vignette, Patterns, Layout, Cards, Clock, Greeting & Widgets
  const wpNames = ['silk', 'waves', 'grid', 'matrix', 'atmo', 'stars', 'tide', 'drift', 'obsidian', 'mist', 'dusk', 'slate', 'sand', 'pine', 'ink'];
  if (has(/\b(wallpaper|backdrop|background)\b/)) {
    let matchedWp = false;
    for (const w of wpNames) {
      if (new RegExp(`\\b${w}\\b`, 'i').test(q)) {
        home.wallpaper = w; home.wallpaperUrl = ''; studio.videoWallpaperUrl = '';
        bits.push(`Wallpaper: ${w}`);
        matchedWp = true;
        break;
      }
    }
    if (!matchedWp && !bgCols.length && has(/\b(change|switch|new|random|different)\b[^,.;!?]{0,20}\b(wallpaper|backdrop)\b/)) {
      const avail = wpNames.filter((w) => w !== (curHm.wallpaper || 'silk'));
      const chosen = avail[Math.floor(Math.random() * avail.length)] || 'waves';
      home.wallpaper = chosen; home.wallpaperUrl = ''; studio.videoWallpaperUrl = '';
      bits.push(`Wallpaper: ${chosen}`);
    }
  }
  const blurN = numAfter('blur', 0, 28);
  if (blurN !== null && has(/\bblur\b/)) { home.blur = Math.round(blurN); bits.push(`Blur ${Math.round(blurN)}px`); }
  else if (has(/\b(blur background|blur wallpaper|add blur|more blur)\b/)) { home.blur = Math.min(28, (curHm.blur ?? 0) + 10); bits.push(`Blur ${home.blur}px`); }
  else if (isOff('blur')) { home.blur = 0; bits.push('Blur off'); }

  const dimN = numAfter('dim|dimming', 0, 85);
  if (dimN !== null && has(/\bdim/)) { home.dim = dimN / 100; bits.push(`Dimming ${Math.round(dimN)}%`); }
  const vigN = numAfter('vignette', 0, 85);
  if (vigN !== null && has(/\bvignette\b/)) { home.vignette = vigN / 100; bits.push(`Vignette ${Math.round(vigN)}%`); }

  const patMap = [['dots?|dotted', 'dots'], ['grid pattern', 'grid'], ['diagonal|hatch', 'diag'], ['scanlines?', 'scan'], ['crosshair pattern|blueprint pattern', 'cross']];
  if (isOff('pattern|overlay')) { home.bgPattern = 'none'; bits.push('Pattern off'); }
  else {
    for (const [re, id] of patMap) {
      if (new RegExp(`\\b(${re})\\b`, 'i').test(q) && (has(/\bpattern\b/) || id === 'dots' || id === 'scan')) {
        home.bgPattern = id; bits.push(`${id} pattern`); break;
      }
    }
  }

  if (has(/\b(center(ed)? layout|layout center)\b/)) { home.layout = 'center'; bits.push('Centered layout'); }
  else if (has(/\b(left layout|editorial layout|layout left)\b/)) { home.layout = 'left'; bits.push('Editorial Left layout'); }
  else if (has(/\b(split layout|2[- ]?col(umn)? split|two column)\b/)) { home.layout = 'split'; bits.push('2-Col Split layout'); }
  else if (has(/\b(bottom layout|bottom stage)\b/)) { home.layout = 'bottom'; bits.push('Bottom Stage layout'); }
  else if (has(/\b(compact layout)\b/)) { home.layout = 'compact'; bits.push('Compact Top layout'); }
  else if (has(/\b(floating dock|dock layout)\b/)) { home.layout = 'dock'; bits.push('Floating Dock layout'); }

  if (has(/\b(glass cards?|card style glass)\b/)) { home.cardStyle = 'glass'; bits.push('Glass cards'); }
  else if (has(/\b(solid cards?|card style solid)\b/)) { home.cardStyle = 'solid'; bits.push('Solid cards'); }
  else if (has(/\b(outline cards?|wireframe cards?|card style outline)\b/)) { home.cardStyle = 'outline'; bits.push('Outline cards'); }
  else if (has(/\b(brutal(ist)? cards?|card style brutal)\b/)) { home.cardStyle = 'brutal'; bits.push('Brutalist cards'); }
  else if (has(/\b(ghost cards?|transparent cards?|card style ghost)\b/)) { home.cardStyle = 'ghost'; bits.push('Ghost cards'); }

  if (has(/\banalog clock\b|\bclock (to )?analog\b/)) { home.clockStyle = 'analog'; bits.push('Analog clock'); }
  else if (has(/\bstacked clock\b|\bclock (to )?stacked\b/)) { home.clockStyle = 'stacked'; bits.push('Stacked clock'); }
  else if (has(/\bserif clock\b|\bclock (to )?serif\b/)) { home.clockStyle = 'serif'; bits.push('Serif clock'); }
  else if (has(/\bmono clock\b|\bclock (to )?mono\b/)) { home.clockStyle = 'mono'; bits.push('Mono clock'); }
  else if (has(/\bbold clock\b|\bclock (to )?bold\b/)) { home.clockStyle = 'bold'; bits.push('Bold clock'); }
  else if (has(/\bthin clock\b|\bclock (to )?thin\b/)) { home.clockStyle = 'thin'; bits.push('Thin clock'); }

  const clkScale = numAfter('clock size|clock scale', 60, 175);
  if (clkScale !== null) { home.clockScale = Math.round(clkScale); bits.push(`Clock ${Math.round(clkScale)}%`); }
  else if (has(/\b(bigger|larger|huge|giant) clock\b/)) { home.clockScale = Math.min(175, (curHm.clockScale ?? 100) + 30); bits.push(`Clock ${home.clockScale}%`); }
  else if (has(/\bsmaller clock\b/)) { home.clockScale = Math.max(60, (curHm.clockScale ?? 100) - 25); bits.push(`Clock ${home.clockScale}%`); }

  if (has(/\b24[- ]?hour\b/)) { home.clock24 = !has(/\b(off|disable|12[- ]?hour)\b/); bits.push(home.clock24 ? '24h clock' : '12h clock'); }
  else if (has(/\b12[- ]?hour\b/)) { home.clock24 = false; bits.push('12h clock'); }
  if (isOn('seconds')) { home.showSeconds = true; bits.push('Seconds on'); }
  else if (isOff('seconds')) { home.showSeconds = false; bits.push('Seconds off'); }
  if (isOn('gradient clock')) { home.clockGradient = true; bits.push('Gradient clock on'); }

  const greetM = raw.match(/\b(?:greeting|headline|mantra)\s+(?:to\s+)?(?:["']([^"'\n]{1,60})["']|([^,.;!?\n]{1,60}?)(?=\s+and\s+(?:analog|stacked|serif|mono|bold|thin|24|12|clock|sidebar|tab|accent|wallpaper|shader|adblock|hide|show|turn|play|set|make)\b|$))/i);
  const greetVal = (greetM?.[1] || greetM?.[2] || '').trim();
  if (greetVal && !/\b(hide|show|off|on)\b/i.test(greetVal)) {
    home.customGreeting = greetVal; home.showGreeting = true; bits.push(`Greeting "${home.customGreeting}"`);
  }
  const nameM = raw.match(/\b(?:my name|name)\s+(?:to|is)\s+["']?([^"',.;!?\n]{1,32})["']?/i);
  if (nameM) { home.name = nameM[1].trim(); home.showGreeting = true; bits.push(`Name: ${home.name}`); }

  // Widgets
  const widgetMap = [
    ['clock', 'clock', 'Clock'], ['search ?bar', 'search', 'Search'], ['shortcuts?', 'shortcuts', 'Shortcuts'],
    ['calendar', 'calendar', 'Calendar'], ['weather', 'weather', 'Weather'], ['news', 'news', 'News'],
    ['stats?|shield widget', 'stats', 'Shield stats'], ['pomodoro|focus timer|timer', 'timer', 'Focus Timer'],
    ['to-?do|tasks?', 'todo', 'Tasks'], ['notes?|scratchpad', 'notes', 'Scratchpad'],
    ['quotes?|daily focus', 'quote', 'Daily Quote'], ['world clocks?|timezones?', 'world', 'World Clocks'],
    ['bookmarks? widget', 'bookmarks', 'Bookmarks widget'],
  ];
  if (has(/\b(hide all widgets|no widgets|remove all widgets|clear widgets)\b/)) {
    Object.assign(widgetsPatch, { calendar: false, weather: false, news: false, stats: false, timer: false, todo: false, notes: false, quote: false, world: false, bookmarks: false });
    bits.push('All widgets hidden');
  } else if (has(/\b(show all widgets|enable all widgets|all widgets)\b/)) {
    Object.assign(widgetsPatch, { clock: true, search: true, shortcuts: true, calendar: true, weather: true, news: true, stats: true, timer: true, todo: true, notes: true, quote: true, world: true, bookmarks: true });
    bits.push('All widgets enabled');
  } else {
    for (const [re, key, lbl] of widgetMap) {
      if (isOff(re)) { widgetsPatch[key] = false; bits.push(`${lbl} hidden`); }
      else if (isOn(re)) { widgetsPatch[key] = true; bits.push(`${lbl} shown`); }
    }
  }

  // 9) Search Engine
  const engines = [
    ['duckduckgo|ddg', 'duckduckgo', 'DuckDuckGo'], ['brave search|brave', 'brave', 'Brave Search'],
    ['startpage', 'startpage', 'Startpage'], ['ecosia', 'ecosia', 'Ecosia'],
    ['searxng|searx', 'searxng', 'SearXNG'], ['mojeek', 'mojeek', 'Mojeek'],
    ['bing', 'bing', 'Bing'], ['google search|search( engine)? (to )?google|use google', 'google', 'Google'],
  ];
  for (const [re, id, lbl] of engines) {
    if (new RegExp(`\\b(${re})\\b`, 'i').test(q)) { patch.searchEngine = id; bits.push(`Search: ${lbl}`); break; }
  }

  // 10) Privacy & Ad Block
  if (isOff('ad ?block(er)?|flux shield|shield|ads? blocker')) { privacy.adblock = false; bits.push('Ad blocker off'); }
  else if (isOn('ad ?block(er)?|flux shield|shield|ads? blocker')) { privacy.adblock = true; bits.push('Ad blocker on'); }
  if (isOff('cookie banners?')) { privacy.cookieBanners = false; bits.push('Cookie banner blocker off'); }
  else if (isOn('cookie banners?')) { privacy.cookieBanners = true; bits.push('Cookie banner blocker on'); }
  if (isOn('https upgrade|force https')) { privacy.httpsUpgrade = true; bits.push('HTTPS upgrade on'); }
  else if (isOff('https upgrade|force https')) { privacy.httpsUpgrade = false; bits.push('HTTPS upgrade off'); }
  if (isOn('fingerprint shield')) { privacy.fingerprintShield = true; bits.push('Fingerprint shield on'); }
  else if (isOff('fingerprint shield')) { privacy.fingerprintShield = false; bits.push('Fingerprint shield off'); }
  if (isOn('cookie auto[- ]?destruct')) { privacy.cookieAutoDestruct = true; bits.push('Cookie auto-destruct on'); }
  else if (isOff('cookie auto[- ]?destruct')) { privacy.cookieAutoDestruct = false; bits.push('Cookie auto-destruct off'); }

  // 11) Sound Packs, Typing Sounds & Live Ambient Music
  if (has(/\b(mechanical|mech)\s*(keyboard\s*)?(sounds?|pack|switches?)\b/)) { audio.soundPack = 'mechanical'; audio.uiSounds = true; audio.keySounds = true; audio.tabSounds = true; bits.push('Mechanical sounds'); }
  else if (has(/\bcyber\s*(synth\s*)?(sounds?|pack)\b/)) { audio.soundPack = 'cyber'; audio.uiSounds = true; audio.keySounds = true; audio.tabSounds = true; bits.push('Cyber Synth sounds'); }
  else if (has(/\b(minimal|soft)\s*(ui\s*)?(sounds?|pack)\b/)) { audio.soundPack = 'minimal'; audio.uiSounds = true; audio.keySounds = true; audio.tabSounds = true; bits.push('Soft Minimal sounds'); }
  else if (has(/\b(arcade|8-?bit)\s*(sounds?|pack)\b/)) { audio.soundPack = 'arcade'; audio.uiSounds = true; audio.keySounds = true; audio.tabSounds = true; bits.push('Arcade sounds'); }
  else if (has(/\bcustom\s*sounds?\b/)) { audio.soundPack = 'custom'; audio.uiSounds = true; audio.keySounds = true; audio.tabSounds = true; bits.push('Custom sounds'); }
  else if (isOff('ui sounds?|keyboard sounds?|typing sounds?|sound effects?|sound pack|sounds?')) { audio.soundPack = 'off'; audio.uiSounds = false; audio.keySounds = false; audio.tabSounds = false; bits.push('UI sounds off'); }

  if (isOff('auto[- ]?duck|adaptive music')) { audio.adaptiveMusic = false; bits.push('Auto-duck off'); }
  else if (isOn('auto[- ]?duck|adaptive music')) { audio.adaptiveMusic = true; bits.push('Auto-duck on'); }
  const mVol = numAfter('music volume|volume', 0, 100);
  if (mVol !== null && has(/\b(music|audio|volume)\b/)) { audio.volume = mVol / 100; audioAction = { type: 'volume', value: mVol / 100 }; bits.push(`Music volume ${Math.round(mVol)}%`); }

  if (has(/\b(stop|pause|turn off|mute)\s*(background\s*)?(music|soundscape|audio)\b/)) {
    audioAction = { type: 'stop' }; bits.push('Music stopped');
  } else if (has(/\b(play|start|turn on)\b[^,.;!?]{0,24}\b(rain|deep focus|focus|ocean|wind|vinyl|brown noise)\b/)) {
    const pickAmb = has(/\brain\b/) ? 'rain' : has(/\bocean\b/) ? 'ocean' : has(/\bwind\b/) ? 'wind' : has(/\bvinyl\b/) ? 'vinyl' : has(/\bbrown noise\b/) ? 'noise' : 'focus';
    audioAction = { type: 'play', id: pickAmb }; bits.push(`Playing ${pickAmb}`);
  }

  // 12) RAM / CPU / Network Limiter
  const ramGb = /\b(\d+)\s*gb\b/i.exec(q);
  if (isOff('ram limiter')) { limiter.ramEnabled = false; bits.push('RAM limiter off'); }
  else if (isOn('ram limiter') || (has(/\bram\b/) && ramGb)) {
    limiter.ramEnabled = true;
    if (ramGb) limiter.ramLimitMb = Math.max(1024, Math.min(8192, parseInt(ramGb[1], 10) * 1024));
    bits.push(`RAM limiter ${Math.round((limiter.ramLimitMb || cur.limiter?.ramLimitMb || 2048) / 1024)} GB`);
  }
  if (has(/\bcpu saver\s*(strict|2 min)\b|\bstrict cpu\b/)) { limiter.cpuMode = 'strict'; bits.push('CPU saver: Strict'); }
  else if (has(/\bcpu saver\s*(eco|on|6 min)\b|\beco cpu\b/)) { limiter.cpuMode = 'eco'; bits.push('CPU saver: Eco'); }
  else if (isOff('cpu saver')) { limiter.cpuMode = 'off'; bits.push('CPU saver off'); }
  if (isOn('network limiter|bandwidth limiter')) { limiter.netEnabled = true; bits.push('Network limiter on'); }
  else if (isOff('network limiter|bandwidth limiter')) { limiter.netEnabled = false; bits.push('Network limiter off'); }

  if (!bits.length) return null;

  if (Object.keys(widgetsPatch).length) home.widgets = { ...(curHm.widgets || {}), ...widgetsPatch };
  if (Object.keys(home).length) patch.home = home;
  if (Object.keys(studio).length) patch.studio = studio;
  if (Object.keys(privacy).length) patch.privacy = privacy;
  if (Object.keys(audio).length) patch.audio = audio;
  if (Object.keys(limiter).length) patch.limiter = limiter;
  if (Object.keys(tabs).length) patch.tabs = tabs;
  if (Object.keys(panic).length) patch.panic = panic;

  return { patch, summary: bits.join(' · '), engine: 'surgical', audioAction };
}

// ── Multi-Concept Blending & Bespoke CSS Theme Architect ──
function isFullBrowserThemeRequest(q) {
  // Explicit full-browser theme/makeover language (ignore "sidebar theme blue" / "dark theme" / "light theme")
  const stripped = q.replace(/\b(sidebar|side ?bar|tab ?bar|dark|light|auto|system)\s+theme\b/g, '');
  if (/\b(theme|vibe|aesthetic|redesign|makeover|look like|style like|inspired by|whole browser|entire browser)\b/.test(stripped)) return true;
  return false;
}

function synthesizeThemeFromPrompt(promptRaw, currentSettings = null, variation = 0) {
  const q = normalizePrompt(promptRaw);
  const has = (re) => re.test(q);
  const colorsInOrder = extractColorsInOrder(q);

  // 1) Try Surgical Settings Compiler FIRST whenever user isn't explicitly asking for a full-browser theme/makeover!
  const asksFullTheme = isFullBrowserThemeRequest(q);
  if (variation === 0 && !asksFullTheme) {
    const surgical = compileSurgicalSettings(promptRaw, currentSettings);
    if (surgical) return surgical;
  }

  const sidebarRole = findRoleColor(q, 'sidebar|side ?bar|tab ?bar|tabs|rail|top ?bar');
  const bgRole = findRoleColor(q, 'background|backdrop|wallpaper|bg|canvas|window');
  const accentRole = findRoleColor(q, 'accents?|highlights?|buttons?|glow|icons?');
  const textRole = findRoleColor(q, 'text|font|letters?');

  // Find ALL matching worlds so multi-concept prompts blend cleanly (e.g. "cyberpunk sakura", "cozy rainy coffee shop", "rolex emerald gold")
  const matchedWorlds = WORLD_THEMES.filter((w) => w.re.test(q));
  const primaryWorld = matchedWorlds[0] || null;
  const secondaryWorld = matchedWorlds[1] || null;

  // 2) Full Multi-Concept Theme Synthesis
  const seed = hashStr(`${q}::v${variation}`);
  const pickVar = (arr, salt = 0) => arr[(seed + salt) % arr.length];

  // Light vs Dark detection
  const explicitLight = has(/\b(light|white|day|daylight|bright|snow|ivory|cream|pastel|paper|e-?ink|newspaper|sunlit|frosted light)\b/)
    && !has(/\b(white text|white accent|black and white|dark|black background|night|midnight|oled|obsidian|neon|cyber|matrix|hacker)\b/);
  const explicitDark = has(/\b(dark|black|night|midnight|oled|obsidian|neon|cyber|matrix|hacker|gothic|shadow|stealth)\b/);
  let theme = primaryWorld ? primaryWorld.theme : (secondaryWorld ? secondaryWorld.theme : 'dark');
  if (explicitLight) theme = 'light';
  else if (explicitDark) theme = 'dark';

  // Build Palette (blend primaryWorld + secondaryWorld + explicit user colors in word order!)
  const vividColors = colorsInOrder.filter((c) => !c.isNeutral);
  let accent, accent2, sbGradA, sbGradB, bgA, bgB;

  if (primaryWorld) {
    accent = primaryWorld.accent;
    accent2 = secondaryWorld ? secondaryWorld.accent : primaryWorld.accent2;
    sbGradA = primaryWorld.sbGradA;
    sbGradB = secondaryWorld ? secondaryWorld.sbGradA : primaryWorld.sbGradB;
    bgA = primaryWorld.bgA;
    bgB = secondaryWorld ? secondaryWorld.bgB : primaryWorld.bgB;
    // If prompt flipped light/dark vs the world's default (e.g. "futuristic white spaceship", "dark sakura")
    if (theme !== primaryWorld.theme) {
      if (theme === 'light') {
        sbGradA = mixHex(accent, '#ffffff', 0.58);
        sbGradB = mixHex(accent2, '#ffffff', 0.78);
        bgA = mixHex(accent, '#ffffff', 0.88);
        bgB = mixHex(accent2, '#ffffff', 0.82);
      } else {
        sbGradA = mixHex(accent, '#08090d', 0.35);
        sbGradB = mixHex(accent2, '#06070a', 0.65);
        bgA = mixHex(accent, '#07080d', 0.68);
        bgB = mixHex(accent2, '#05060a', 0.82);
      }
    }
    // If user also named explicit colors not in the primary world (e.g. "minimal dark green", "cyberpunk pink")
    if (vividColors.length && !accentRole && !sidebarRole && !bgRole) {
      const c1 = vividColors[0].hex;
      const c2 = vividColors[1]?.hex || accent2;
      if (c1 !== accent) {
        accent = c1;
        accent2 = c2;
        sbGradA = theme === 'light' ? mixHex(c1, '#ffffff', 0.52) : mixHex(c1, '#090a0f', 0.25);
        sbGradB = theme === 'light' ? mixHex(c2, '#ffffff', 0.74) : mixHex(c2, '#07080c', 0.62);
        bgA = theme === 'light' ? mixHex(c1, '#ffffff', 0.86) : mixHex(c1, '#07080d', 0.68);
        bgB = theme === 'light' ? mixHex(c2, '#ffffff', 0.78) : mixHex(c2, '#05060a', 0.84);
      }
    }
  } else if (vividColors.length > 0) {
    const c1 = vividColors[0].hex;
    const c2 = vividColors[1]?.hex || mixHex(c1, theme === 'light' ? '#ffffff' : '#6366f1', 0.35);
    accent = c1;
    accent2 = c2;
    if (theme === 'light') {
      sbGradA = mixHex(c1, '#ffffff', 0.52);
      sbGradB = mixHex(c2, '#ffffff', 0.76);
      bgA = mixHex(c1, '#ffffff', 0.86);
      bgB = mixHex(c2, '#ffffff', 0.76);
    } else {
      sbGradA = mixHex(c1, '#090a0f', 0.22);
      sbGradB = mixHex(c2, '#07080c', 0.62);
      bgA = mixHex(c1, '#07080d', 0.66);
      bgB = mixHex(c2, '#05060a', 0.84);
    }
  } else if (colorsInOrder.length > 0) {
    const isWhite = colorsInOrder[0].name.includes('white') || colorsInOrder[0].name.includes('snow');
    if (isWhite && !explicitDark) theme = 'light';
    accent = theme === 'light' ? '#18181b' : '#f4f4f6';
    accent2 = '#71717a';
    sbGradA = theme === 'light' ? '#d4d4d8' : '#2c2c34';
    sbGradB = theme === 'light' ? '#f4f4f6' : '#0b0b0e';
    bgA = theme === 'light' ? '#fafafa' : '#15151a';
    bgB = theme === 'light' ? '#e4e4e7' : '#050507';
  } else {
    const warmPrompt = has(/\b(warm|cozy|sun|heat|fire|spice|velvet|dream|jazz|romantic|vintage|sweet|autumn)\b/);
    const coolPrompt = has(/\b(cold|cool|tech|cyber|space|ocean|deep|alien|electric|frost|steel|future)\b/);
    const baseHue = warmPrompt ? ((seed % 65) + 345) % 360 : coolPrompt ? 175 + (seed % 105) : (seed % 360);
    const secondHue = (baseHue + pickVar([34, 52, 145, 205], 3)) % 360;
    accent = hslToHex(baseHue, 84, theme === 'light' ? 45 : 58);
    accent2 = hslToHex(secondHue, 80, theme === 'light' ? 50 : 66);
    sbGradA = theme === 'light' ? hslToHex(baseHue, 62, 80) : hslToHex(baseHue, 62, 34);
    sbGradB = theme === 'light' ? hslToHex(secondHue, 54, 88) : hslToHex(secondHue, 54, 15);
    bgA = theme === 'light' ? hslToHex(baseHue, 48, 94) : hslToHex(baseHue, 50, 16);
    bgB = theme === 'light' ? hslToHex(secondHue, 42, 86) : hslToHex(secondHue, 46, 7);
  }

  // Apply explicit spatial color roles cleanly
  if (sidebarRole) {
    sbGradA = theme === 'light' ? mixHex(sidebarRole.hex, '#ffffff', 0.32) : sidebarRole.hex;
    sbGradB = theme === 'light' ? mixHex(sidebarRole.hex, '#ffffff', 0.72) : mixHex(sidebarRole.hex, '#07080c', 0.58);
  }
  if (bgRole) {
    bgA = bgRole.hex;
    bgB = mixHex(bgRole.hex, theme === 'light' ? '#e2e8f0' : '#050507', 0.42);
  }
  if (accentRole) {
    accent = accentRole.hex;
    accent2 = mixHex(accentRole.hex, '#ffffff', 0.32);
  }

  // 3) Derive Tab Bar, Layout, Typography, Clock, Cards, Shaders & Bespoke CSS
  let tabLayout = primaryWorld?.tabLayout || secondaryWorld?.tabLayout || pickVar(['vertical', 'horizontal'], 1);
  let sidebarRight = !!(primaryWorld?.sidebarRight);
  let sidebarDensity = 'default';
  let sidebarWidth = 256;
  let tabStyle = primaryWorld?.tabStyle || pickVar(['pill', 'glowbar', 'underline', 'outline'], 2);
  let urlBarStyle = primaryWorld?.urlStyle || pickVar(['glass', 'solid', 'outline'], 3);
  let urlAlign = primaryWorld?.urlAlign || 'left';
  let showTabTitles = true;
  let tabClose = 'hover';
  let pageRadius = primaryWorld?.pageRad ?? 12;
  let floatingContent = primaryWorld?.floating ?? true;
  let uiRadius = primaryWorld?.uiRad ?? 10;
  let frameGap = floatingContent ? 8 : 0;
  let glow = primaryWorld?.glow ?? (theme === 'dark' ? 28 : 10);
  let shader = primaryWorld?.shader || secondaryWorld?.shader || 'none';
  let cursor = primaryWorld?.cursor || 'native';
  let soundPack = null;
  let cssStyle = primaryWorld?.css || secondaryWorld?.css || 'none';

  let layout = pickVar(['center', 'left', 'split', 'dock', 'bottom'], 4);
  if (primaryWorld) {
    if (primaryWorld.card === 'brutal' || primaryWorld.font === 'mono') layout = 'left';
    else if (primaryWorld.wp === 'stars') layout = 'bottom';
    else layout = 'center';
  }
  let wallpaper = bgRole ? 'gradient' : (primaryWorld?.wp || secondaryWorld?.wp || pickVar(['gradient', 'waves', 'atmo', 'silk', 'stars', 'grid'], 5));
  let bgPattern = primaryWorld?.pat || secondaryWorld?.pat || 'none';
  let cardStyle = primaryWorld?.card || (theme === 'light' ? 'glass' : pickVar(['glass', 'outline', 'solid'], 6));
  let cardRadius = primaryWorld?.cardRad ?? 17;
  let cardOpacity = cardStyle === 'solid' ? 94 : cardStyle === 'ghost' ? 40 : 74;
  let font = primaryWorld?.font || secondaryWorld?.font || pickVar(['system', 'geometric', 'rounded', 'editorial', 'mono'], 7);
  let clockStyle = primaryWorld?.clock || secondaryWorld?.clock || pickVar(['thin', 'medium', 'bold', 'stacked', 'analog', 'serif'], 8);
  let clockScale = 108;
  let clockGradient = glow >= 30 || clockStyle === 'stacked';
  let searchStyle = cardStyle === 'brutal' ? 'brutal' : font === 'mono' ? 'terminal' : cardRadius >= 20 ? 'pill' : 'glass';
  let shortcutStyle = cardStyle === 'brutal' ? 'brutal' : cardRadius <= 6 ? 'square' : cardRadius >= 22 ? 'circle' : 'squircle';
  let shortcutHover = glow >= 35 ? 'glow' : cardStyle === 'brutal' ? 'lift' : 'pop';
  let grain = !!(primaryWorld?.grain || secondaryWorld?.grain);
  let vignette = theme === 'dark' ? 0.18 : 0;
  let topBarMode = 'visible';
  let widgets = { clock: true, search: true, shortcuts: true, calendar: true, weather: true, news: true, stats: false, timer: false, todo: false, notes: false, quote: false, world: false, bookmarks: false };

  // Mood / Energy Modifiers
  if (has(/\b(loud|wild|crazy|extreme|neon|electric|vibrant|hyper)\b/)) {
    glow = Math.max(glow, 64); tabStyle = 'glowbar'; clockGradient = true; shortcutHover = 'glow';
    if (cssStyle === 'none') cssStyle = 'neon';
  }
  if (has(/\b(glass|frosted|liquid|glossy|crystal|bubble)\b/) && cssStyle === 'none') {
    cssStyle = 'glass'; cardStyle = 'glass';
  }
  if (has(/\b(sleek|clean|minimal|minimalist|simple|zen|calm|modern|professional)\b/)) {
    glow = Math.min(glow, 10); bgPattern = 'none';
    widgets = { ...widgets, calendar: false, weather: false, news: false };
  }
  if (has(/\b(cozy|warm|soft|dreamy|cute|pastel|kawaii|chill)\b/)) {
    cardRadius = Math.max(cardRadius, 24); uiRadius = Math.max(uiRadius, 14);
    font = 'rounded'; searchStyle = 'pill'; shortcutStyle = 'circle';
  }
  if (has(/\b(sharp|boxy|flat|industrial|brutal|tactical)\b/)) {
    cardRadius = 2; uiRadius = 2; pageRadius = 0; floatingContent = false; frameGap = 0; tabClose = 'always';
  }
  if (has(/\b(dashboard|productive|work|pro|all widgets|command|coding)\b/)) {
    layout = 'split'; tabLayout = 'vertical'; sidebarWidth = 276; sidebarDensity = 'compact';
    widgets = { clock: true, search: true, shortcuts: true, calendar: true, weather: true, news: true, stats: true, timer: true, todo: true, notes: true, quote: false, world: true, bookmarks: true };
  }

  // Creative Variation Perturbation (Try Variation button)
  if (variation > 0) {
    const varLayouts = ['center', 'left', 'split', 'dock', 'bottom'];
    const varClocks = ['analog', 'stacked', 'bold', 'thin', 'serif', 'mono'];
    const varTabStyles = ['pill', 'glowbar', 'underline', 'outline', 'minimal'];
    const varWps = ['gradient', 'waves', 'atmo', 'stars', 'grid', 'silk', 'tide'];
    tabLayout = (variation % 2 === 1) ? (tabLayout === 'vertical' ? 'horizontal' : 'vertical') : tabLayout;
    sidebarRight = tabLayout === 'vertical' && (variation % 3 === 2);
    tabStyle = varTabStyles[(seed + variation) % varTabStyles.length];
    layout = varLayouts[(seed + variation) % varLayouts.length];
    clockStyle = varClocks[(seed + variation * 2) % varClocks.length];
    if (!bgRole) wallpaper = varWps[(seed + variation) % varWps.length];
    if (variation % 2 === 1) {
      const tmp = accent; accent = accent2; accent2 = tmp;
      const ts = sbGradA; sbGradA = sbGradB; sbGradB = ts;
    }
  }

  // 4) Explicit Overrides Always Win
  if (has(/\b(horizontal|top tabs?|tabs? on top|top bar)\b/)) tabLayout = 'horizontal';
  if (has(/\b(vertical|sidebar tabs?)\b/)) tabLayout = 'vertical';
  if (has(/\b(right sidebar|tabs? on right)\b/)) { tabLayout = 'vertical'; sidebarRight = true; }
  if (has(/\b(left sidebar|tabs? on left)\b/)) { tabLayout = 'vertical'; sidebarRight = false; }
  if (has(/\b(slim tabs?|compact tabs?)\b/)) sidebarDensity = 'compact';
  if (has(/\b(cozy tabs?|big tabs?)\b/)) sidebarDensity = 'cozy';
  if (has(/\b(icon[- ]?only)\b/)) showTabTitles = false;
  if (has(/\b(center(ed)? url)\b/)) urlAlign = 'center';
  if (has(/\b(glow ?bar)\b/)) tabStyle = 'glowbar';
  if (has(/\b(underline tabs?)\b/)) tabStyle = 'underline';
  if (has(/\b(outline tabs?)\b/)) tabStyle = 'outline';
  if (has(/\b(pill tabs?)\b/)) tabStyle = 'pill';
  if (has(/\b(dock|floating dock)\b/)) layout = 'dock';
  if (has(/\b(split|2 column|two column)\b/)) layout = 'split';
  if (has(/\b(analog)\b/)) clockStyle = 'analog';
  if (has(/\b(stacked)\b/)) clockStyle = 'stacked';
  if (has(/\b(serif)\b/)) { font = 'editorial'; clockStyle = 'serif'; }
  if (has(/\b(mono|monospace)\b/)) { font = 'mono'; clockStyle = 'mono'; }
  if (has(/\b(rounded)\b/)) font = 'rounded';
  if (has(/\b(giant|huge|big clock)\b/)) clockScale = 148;
  if (has(/\b(hide clock|no clock)\b/)) widgets.clock = false;
  if (has(/\b(matrix)\b/)) wallpaper = 'matrix';
  else if (has(/\b(waves)\b/)) wallpaper = 'waves';
  else if (has(/\b(stars|starfield|starry)\b/)) wallpaper = 'stars';
  else if (has(/\b(grid)\b/)) wallpaper = 'grid';
  else if (has(/\b(tide)\b/)) wallpaper = 'tide';
  else if (has(/\b(atmo)\b/)) wallpaper = 'atmo';
  else if (has(/\b(silk)\b/)) wallpaper = 'silk';
  if (has(/\b(crt)\b/)) shader = 'crt';
  if (has(/\b(vhs)\b/)) shader = 'vhs';
  if (has(/\b(no shader)\b/)) shader = 'none';
  if (has(/\b(dots|dotted)\b/)) bgPattern = 'dots';
  if (has(/\b(scanline|scanlines)\b/)) bgPattern = 'scan';
  if (has(/\b(timer|pomodoro)\b/)) widgets.timer = true;
  if (has(/\b(todo|tasks)\b/)) widgets.todo = true;
  if (has(/\b(notes|scratchpad)\b/)) widgets.notes = true;
  if (has(/\b(hide news|no news)\b/)) widgets.news = false;
  if (has(/\b(hide weather|no weather)\b/)) widgets.weather = false;
  if (has(/\b(no widgets|hide widgets)\b/)) {
    widgets = { ...widgets, calendar: false, weather: false, news: false, stats: false, timer: false, todo: false, notes: false, quote: false, world: false, bookmarks: false };
  }

  const { shellCss, homeCss } = buildStyleCss(cssStyle, { accent, accent2, theme });

  const patch = {
    theme,
    accent,
    tabLayout,
    sidebarRight,
    sidebarDensity,
    sidebarWidth,
    sidebarGradient: 'custom',
    sidebarGradA: sbGradA,
    sidebarGradB: sbGradB,
    sidebarGradAngle: 155,
    sidebarGradStrength: 0.96,
    sidebarGrain: grain || theme === 'dark',
    pageRadius,
    floatingContent,
    compact: false,
    home: {
      layout, wallpaper, wallpaperUrl: '', bgColorA: bgA, bgColorB: bgB, bgAngle: 145,
      bgPattern, bgHue: 0, bgSat: shader === 'ink' ? 0 : 100, grain, vignette,
      dim: theme === 'light' ? 0.03 : 0.14, blur: 0,
      cardStyle, cardRadius, cardOpacity,
      customTextOn: !!textRole, customTextColor: textRole?.hex || '#f4f4f6',
      customCardOn: false,
      font, topBarMode, clockStyle, clockScale, clockGradient,
      showSeconds: font === 'mono', clock24: font === 'mono', showGreeting: true,
      searchStyle, shortcutStyle, shortcutSize: 'md', shortcutHover, shortcutLabels: true, widgets,
      customCss: homeCss,
    },
    studio: {
      preset: 'custom', accent2, glow, uiRadius, frameGap,
      uiFont: font === 'condensed' ? 'geometric' : font,
      tabStyle, urlBarStyle, urlAlign, tabClose, showTabTitles, showFavicons: true,
      customBgOn: false, customSurfaceOn: false,
      customFgOn: !!textRole, customFg: textRole?.hex || '#f4f4f6',
      shader, shaderIntensity: 0.52, cursor, videoWallpaperUrl: '',
      customShellCss: shellCss,
    },
    ...(soundPack ? { audio: { soundPack, uiSounds: soundPack !== 'off' } } : {}),
  };

  let title = '';
  if (primaryWorld && secondaryWorld) title = `${primaryWorld.name} × ${secondaryWorld.name}`;
  else if (primaryWorld) title = primaryWorld.name;
  else if (vividColors.length) title = vividColors.slice(0, 2).map((c) => c.name.replace(/^\w/, (x) => x.toUpperCase())).join(' & ');
  else title = theme === 'light' ? 'Light Studio' : 'Dark Studio';

  const bits = [
    title,
    tabLayout === 'horizontal' ? 'Top bar' : (sidebarRight ? 'Right sidebar' : 'Left sidebar'),
    `${tabStyle} tabs`,
    `${wallpaper} backdrop`,
    cssStyle !== 'none' ? `${cssStyle} CSS` : null,
    shader !== 'none' ? `${shader} shader` : null,
  ].filter(Boolean);
  return { patch, summary: bits.join(' · '), engine: 'architect' };
}

async function generateTheme(promptInput, currentSettings) {
  const isObj = promptInput && typeof promptInput === 'object';
  const promptText = isObj ? String(promptInput.prompt || '') : String(promptInput || '');
  const variation = isObj ? Number(promptInput.variation || 0) : 0;
  const norm = normalizePrompt(promptText);
  // Always run Surgical Settings Compiler BEFORE any LLM so single-setting commands NEVER get hijacked into a full-browser redesign!
  if (variation === 0 && !isFullBrowserThemeRequest(norm)) {
    const surgical = compileSurgicalSettings(promptText, currentSettings);
    if (surgical) return surgical;
  }
  const llmRes = await tryLlmThemeSynthesis(promptText, currentSettings, variation);
  return llmRes || synthesizeThemeFromPrompt(promptText, currentSettings, variation);
}

module.exports = { generateTheme, synthesizeThemeFromPrompt };
