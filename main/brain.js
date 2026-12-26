// Flux AI Brain — profile-scoped shared memory database for every AI (local agent + web AIs)
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_MODELS = [
  { id: 'flux', name: 'Wali (Local Agent)', color: '#0a84ff', connected: true },
  { id: 'local', name: 'Local AI', color: '#30d158', connected: true },
  { id: 'chatgpt', name: 'ChatGPT', color: '#10a37f', connected: true },
  { id: 'claude', name: 'Claude', color: '#d97757', connected: true },
  { id: 'gemini', name: 'Gemini', color: '#8ab4f8', connected: true },
  { id: 'perplexity', name: 'Perplexity', color: '#20b8cd', connected: true },
  { id: 'grok', name: 'Grok', color: '#a1a1aa', connected: true },
  { id: 'deepseek', name: 'DeepSeek', color: '#4d6bfe', connected: true },
];
const CATS = ['fact', 'project', 'instruction', 'snippet', 'research'];

function createBrainManager(dataDir) {
  const cache = new Map();
  const fileFor = (pid) => path.join(dataDir, `brain-${String(pid || 'default').replace(/[^a-z0-9_-]/gi, '')}.json`);
  const uid = () => crypto.randomBytes(5).toString('hex');

  function load(pid) {
    const key = pid || 'default';
    if (cache.has(key)) return cache.get(key);
    let st = null;
    try { st = JSON.parse(fs.readFileSync(fileFor(key), 'utf8')); } catch { /* fresh */ }
    if (!st || typeof st !== 'object') st = {};
    st.items = Array.isArray(st.items) ? st.items : [];
    st.models = Array.isArray(st.models) ? st.models : [];
    for (const dm of DEFAULT_MODELS) if (!st.models.find((m) => m.id === dm.id)) st.models.push({ ...dm });
    if (st.autoInjectLocal === undefined) st.autoInjectLocal = true;
    cache.set(key, st);
    return st;
  }
  function save(pid, st) {
    cache.set(pid || 'default', st);
    try { fs.writeFileSync(fileFor(pid), JSON.stringify(st, null, 2), 'utf8'); } catch { /* ignore */ }
    return st;
  }
  const normTags = (t) => (Array.isArray(t) ? t : String(t || '').split(/[,#\s]+/)).map((x) => String(x).trim().toLowerCase()).filter(Boolean).slice(0, 8);

  function addItem(pid, p = {}) {
    const content = String(p.content || '').trim();
    if (!content) return null;
    const st = load(pid);
    const now = Date.now();
    const it = {
      id: uid(),
      title: String(p.title || '').trim().slice(0, 90) || content.split('\n')[0].slice(0, 60),
      content: content.slice(0, 6000),
      category: CATS.includes(p.category) ? p.category : 'fact',
      tags: normTags(p.tags),
      pinned: !!p.pinned,
      sourceModel: String(p.sourceModel || 'manual'),
      sourceUrl: String(p.sourceUrl || ''),
      createdAt: now,
      updatedAt: now,
    };
    st.items.unshift(it);
    st.items = st.items.slice(0, 600);
    save(pid, st);
    return it;
  }
  function updateItem(pid, id, patch = {}) {
    const st = load(pid);
    const it = st.items.find((x) => x.id === id);
    if (!it) return null;
    if (patch.title !== undefined) it.title = String(patch.title).slice(0, 90) || it.title;
    if (patch.content !== undefined) it.content = String(patch.content).slice(0, 6000);
    if (patch.category !== undefined && CATS.includes(patch.category)) it.category = patch.category;
    if (patch.tags !== undefined) it.tags = normTags(patch.tags);
    it.updatedAt = Date.now();
    save(pid, st);
    return it;
  }
  function removeItem(pid, id) {
    const st = load(pid);
    const n = st.items.length;
    st.items = st.items.filter((x) => x.id !== id);
    if (st.items.length !== n) { save(pid, st); return true; }
    return false;
  }
  function togglePin(pid, id) {
    const st = load(pid);
    const it = st.items.find((x) => x.id === id);
    if (!it) return null;
    it.pinned = !it.pinned;
    save(pid, st);
    return it;
  }
  function toggleModel(pid, modelId, patch = {}) {
    const st = load(pid);
    const m = st.models.find((x) => x.id === modelId);
    if (!m) return null;
    if (patch.connected !== undefined) m.connected = !!patch.connected;
    save(pid, st);
    return m;
  }
  function addModel(pid, p = {}) {
    const st = load(pid);
    if (!p.id || st.models.find((m) => m.id === p.id)) return st.models.find((m) => m.id === p.id) || null;
    const m = { id: String(p.id), name: String(p.name || 'Custom AI'), url: p.url || '', color: p.color || '#0a84ff', connected: true };
    st.models.push(m);
    save(pid, st);
    return m;
  }
  function removeModel(pid, modelId) {
    const st = load(pid);
    const n = st.models.length;
    st.models = st.models.filter((m) => m.id !== modelId);
    if (st.models.length !== n) { save(pid, st); return true; }
    return false;
  }
  function setAutoInjectLocal(pid, enabled) {
    const st = load(pid);
    st.autoInjectLocal = !!enabled;
    return save(pid, st);
  }

  function buildContext(pid, { query = '', modelId = '', maxItems = 10, itemIds = null } = {}) {
    const st = load(pid);
    let pool = st.items;
    if (Array.isArray(itemIds) && itemIds.length) pool = pool.filter((i) => itemIds.includes(i.id));
    const words = String(query).toLowerCase().split(/\W+/).filter((w) => w.length > 2);
    const scored = pool.map((it) => {
      let s = it.pinned ? 100 : 0;
      const hay = `${it.title} ${it.content} ${(it.tags || []).join(' ')}`.toLowerCase();
      for (const w of words) if (hay.includes(w)) s += 5;
      if (it.category === 'instruction') s += 8;
      s += Math.min(3, (it.updatedAt || 0) / 1e13);
      return { it, s };
    }).sort((a, b) => b.s - a.s);
    const chosen = (itemIds ? scored : scored.filter((x) => x.s >= 3 || x.it.pinned)).slice(0, maxItems).map((x) => x.it);
    const fallback = chosen.length || itemIds ? chosen : scored.slice(0, Math.min(4, maxItems)).map((x) => x.it);
    if (!fallback.length) return { text: '', count: 0, items: [] };
    const text = `Shared user memory (from Fray AI Brain):\n${fallback.map((i) => `- [${i.category}] ${i.title}: ${i.content.replace(/\s+/g, ' ').slice(0, 400)}`).join('\n')}`;
    const m = st.models.find((x) => x.id === modelId);
    if (m) { m.lastSynced = Date.now(); save(pid, st); }
    return { text, count: fallback.length, items: fallback.map((i) => i.id) };
  }

  const exportJson = (pid) => JSON.stringify({ fluxBrain: 1, ...load(pid) }, null, 2);
  function importJson(pid, text) {
    const j = JSON.parse(text);
    const st = load(pid);
    const seen = new Set(st.items.map((i) => i.id));
    let count = 0;
    for (const it of Array.isArray(j.items) ? j.items : []) {
      if (!it?.content || seen.has(it.id)) continue;
      st.items.push({ ...it, id: it.id || uid(), createdAt: it.createdAt || Date.now(), updatedAt: it.updatedAt || Date.now() });
      count++;
    }
    if (count) save(pid, st);
    return { ok: true, count };
  }
  function replaceState(pid, state) {
    cache.delete(pid || 'default');
    const base = { items: state?.items || [], models: state?.models || [], autoInjectLocal: state?.autoInjectLocal !== false };
    cache.set(pid || 'default', base);
    load(pid);
    return save(pid, cache.get(pid || 'default'));
  }

  return {
    getState: load, addItem, updateItem, removeItem, togglePin, toggleModel, addModel, removeModel,
    setAutoInjectLocal, buildContext, exportJson, importJson, replaceState,
  };
}

module.exports = { createBrainManager };
