// Flux Shield — heavy-duty network ad & tracker blocker with community filter list sync
'use strict';
const fs = require('fs');
const path = require('path');
const BUILTIN_DOMAINS = require('./blocklist');

const AD_URL_PATTERNS = [
  /\/pagead\//i,
  /\/ads\/(api|js|ad|banner|promo|track)/i,
  /\/adserver\//i,
  /\/adservice\//i,
  /\/doubleclick\//i,
  /\/googlesyndication\//i,
  /\/prebid(\.min)?\.js/i,
  /\/gpt\/pubads_impl/i,
  /\/fbevents\.js/i,
  /\/gtm\.js\?id=/i,
  /\/gtag\/js\?id=/i,
  /\/analytics(\.min)?\.js/i,
  /\/youtubei\/v1\/(log_event|player\/ad_break)/i,
  /\/api\/stats\/ads/i,
  /\/ptracking\?/i,
  /\/get_midroll_info/i,
  /[?&](ad_type|adformat|adunit|ad_tag)=/i,
];

function createAdblocker(dataDir) {
  const filterFile = path.join(dataDir, 'filters.json');
  const domains = new Set(BUILTIN_DOMAINS);
  let lastUpdated = 0;

  try {
    const saved = JSON.parse(fs.readFileSync(filterFile, 'utf8'));
    if (Array.isArray(saved.domains)) saved.domains.forEach((d) => domains.add(d));
    lastUpdated = saved.updated || 0;
  } catch { /* built-in only */ }

  function isBlocked(urlObj, resourceType) {
    if (resourceType === 'mainFrame') return false;
    let h = urlObj.hostname;
    while (h && h.includes('.')) {
      if (domains.has(h)) return true;
      h = h.slice(h.indexOf('.') + 1);
    }
    const href = urlObj.pathname + urlObj.search;
    for (const rx of AD_URL_PATTERNS) {
      if (rx.test(href)) return true;
    }
    return false;
  }

  async function syncCommunityLists() {
    // Open-source StevenBlack unified adware + malware hosts list (MIT)
    const sources = [
      'https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts',
      'https://pgl.yoyo.org/adservers/serverlist.php?hostformat=hosts&showintro=0&mimetype=plaintext',
    ];
    const fetched = new Set();
    for (const src of sources) {
      try {
        const res = await fetch(src, { signal: AbortSignal.timeout(12000) });
        if (!res.ok) continue;
        const text = await res.text();
        for (const line of text.split('\n')) {
          const m = line.match(/^(?:0\.0\.0\.0|127\.0\.0\.1)\s+([a-z0-9.-]+\.[a-z]{2,})/i);
          if (m && m[1] !== 'localhost') fetched.add(m[1].toLowerCase());
        }
      } catch { /* continue */ }
    }
    if (fetched.size) {
      fetched.forEach((d) => domains.add(d));
      lastUpdated = Date.now();
      fs.writeFileSync(filterFile, JSON.stringify({ updated: lastUpdated, domains: [...fetched] }));
    }
    return { total: domains.size, added: fetched.size, updated: lastUpdated };
  }

  return {
    isBlocked,
    syncCommunityLists,
    info: () => ({ total: domains.size, updated: lastUpdated }),
  };
}

module.exports = { createAdblocker };
