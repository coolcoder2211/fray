// Flux Password Vault — encrypted local credential storage using OS Keychain (Electron safeStorage)
'use strict';
const { safeStorage } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function createVault(dataDir) {
  const file = path.join(dataDir, 'vault.json');

  function encrypt(plain) {
    if (safeStorage.isEncryptionAvailable()) {
      return { enc: 'safe', data: safeStorage.encryptString(String(plain)).toString('base64') };
    }
    return { enc: 'b64', data: Buffer.from(String(plain), 'utf8').toString('base64') };
  }

  function decrypt(obj) {
    if (!obj || !obj.data) return '';
    try {
      if (obj.enc === 'safe' && safeStorage.isEncryptionAvailable()) {
        return safeStorage.decryptString(Buffer.from(obj.data, 'base64'));
      }
      return Buffer.from(obj.data, 'base64').toString('utf8');
    } catch { return ''; }
  }

  function loadRaw() {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { items: [], never: [], addresses: [], cards: [], totps: [] }; }
  }

  function decodeBase32(str) {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const clean = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
    let bits = 0;
    let val = 0;
    const out = [];
    for (const ch of clean) {
      const idx = alphabet.indexOf(ch);
      if (idx < 0) continue;
      val = (val << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        out.push((val >>> (bits - 8)) & 0xff);
        bits -= 8;
      }
    }
    return Buffer.from(out);
  }

  function computeTotp(secret, step = 30, digits = 6) {
    const key = decodeBase32(secret);
    if (!key.length) return { code: '------', remaining: step };
    const nowSec = Math.floor(Date.now() / 1000);
    const counter = Math.floor(nowSec / step);
    const buf = Buffer.alloc(8);
    buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
    buf.writeUInt32BE(counter >>> 0, 4);
    const hmac = crypto.createHmac('sha1', key).update(buf).digest();
    const off = hmac[hmac.length - 1] & 0x0f;
    const bin = ((hmac[off] & 0x7f) << 24) | ((hmac[off + 1] & 0xff) << 16) | ((hmac[off + 2] & 0xff) << 8) | (hmac[off + 3] & 0xff);
    const code = String(bin % (10 ** digits)).padStart(digits, '0');
    return { code, remaining: step - (nowSec % step) };
  }
  function saveRaw(raw) {
    fs.writeFileSync(file, JSON.stringify(raw), 'utf8');
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    const s = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (inQuotes) {
        if (c === '"' && s[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') inQuotes = false;
        else field += c;
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ',') {
        row.push(field); field = '';
      } else if (c === '\n') {
        row.push(field); rows.push(row); row = []; field = '';
      } else {
        field += c;
      }
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function hostOf(urlOrHost) {
    try {
      const u = urlOrHost.includes('://') ? new URL(urlOrHost) : new URL(`https://${urlOrHost}`);
      return u.hostname.replace(/^www\./, '').toLowerCase();
    } catch { return String(urlOrHost || '').toLowerCase(); }
  }

  return {
    list() {
      const raw = loadRaw();
      return (raw.items || []).map((it) => ({
        id: it.id,
        host: it.host,
        url: it.url,
        username: it.username,
        password: decrypt(it.password),
        updated: it.updated,
      }));
    },
    forHost(url) {
      const h = hostOf(url);
      if (!h) return [];
      const raw = loadRaw();
      return (raw.items || [])
        .filter((it) => it.host === h)
        .map((it) => ({ id: it.id, host: it.host, username: it.username, password: decrypt(it.password) }));
    },
    isNever(url) {
      const h = hostOf(url);
      return (loadRaw().never || []).includes(h);
    },
    addNever(url) {
      const h = hostOf(url);
      if (!h) return;
      const raw = loadRaw();
      raw.never = [...new Set([...(raw.never || []), h])];
      saveRaw(raw);
    },
    save({ url, host, username, password }) {
      const h = hostOf(host || url);
      if (!h || !username || !password) return null;
      const raw = loadRaw();
      raw.items = raw.items || [];
      const idx = raw.items.findIndex((it) => it.host === h && it.username === username);
      const entry = {
        id: idx >= 0 ? raw.items[idx].id : crypto.randomBytes(6).toString('hex'),
        host: h,
        url: url || `https://${h}`,
        username: String(username),
        password: encrypt(password),
        updated: Date.now(),
      };
      if (idx >= 0) raw.items[idx] = entry;
      else raw.items.unshift(entry);
      raw.never = (raw.never || []).filter((x) => x !== h);
      saveRaw(raw);
      return { id: entry.id, host: entry.host, username: entry.username };
    },
    remove(id) {
      const raw = loadRaw();
      raw.items = (raw.items || []).filter((it) => it.id !== id);
      saveRaw(raw);
      return true;
    },
    generate(len = 20) {
      const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*-_=+';
      const bytes = crypto.randomBytes(len);
      let out = '';
      for (let i = 0; i < len; i++) out += chars[bytes[i] % chars.length];
      return out;
    },
    audit() {
      const items = this.list();
      const counts = {};
      items.forEach((it) => { counts[it.password] = (counts[it.password] || 0) + 1; });
      const weak = items.filter((it) => (it.password || '').length < 10).length;
      const reused = items.filter((it) => counts[it.password] > 1).length;
      return { total: items.length, weak, reused };
    },
    importCsvText(csvText) {
      const rows = parseCsv(csvText).filter((r) => r.some((c) => c.trim()));
      if (rows.length < 2) return { count: 0 };
      const hdr = rows[0].map((x) => x.trim().toLowerCase());
      const uIdx = hdr.findIndex((x) => /^(url|origin|website|login_uri|uri)$/.test(x));
      const userIdx = hdr.findIndex((x) => /^(username|login_username|user|email)$/.test(x));
      const pwIdx = hdr.findIndex((x) => /^(password|login_password|pass)$/.test(x));
      if (uIdx < 0 || pwIdx < 0) return { count: 0 };
      let count = 0;
      for (const r of rows.slice(1)) {
        const url = (r[uIdx] || '').trim();
        const username = (userIdx >= 0 ? (r[userIdx] || '') : '').trim() || 'account';
        const password = (r[pwIdx] || '').trim();
        if (url && password && this.save({ url, username, password })) count++;
      }
      return { count };
    },
    listAddresses() {
      const raw = loadRaw();
      return (raw.addresses || []).map((a) => ({ ...a }));
    },
    listTotps() {
      const raw = loadRaw();
      return (raw.totps || []).map((t) => {
        const sec = decrypt(t.secret);
        const { code, remaining } = computeTotp(sec);
        return { id: t.id, issuer: t.issuer, account: t.account, code, remaining };
      });
    },
    saveTotp({ issuer, account, secret }) {
      let rawSec = String(secret || '').trim();
      let iss = String(issuer || '').trim();
      let acc = String(account || '').trim();
      if (rawSec.startsWith('otpauth://')) {
        try {
          const u = new URL(rawSec);
          rawSec = u.searchParams.get('secret') || '';
          iss = iss || u.searchParams.get('issuer') || decodeURIComponent(u.pathname.replace(/^\/+/, '').split(':')[0] || '');
          acc = acc || decodeURIComponent(u.pathname.replace(/^\/+/, '').split(':').slice(1).join(':') || '');
        } catch { /* ignore */ }
      }
      const cleanSec = rawSec.toUpperCase().replace(/[^A-Z2-7]/g, '');
      if (cleanSec.length < 8) return null;
      const raw = loadRaw();
      raw.totps = raw.totps || [];
      const entry = {
        id: crypto.randomBytes(6).toString('hex'),
        issuer: iss || 'Account',
        account: acc || '',
        secret: encrypt(cleanSec),
        updated: Date.now(),
      };
      raw.totps.unshift(entry);
      saveRaw(raw);
      return { id: entry.id, issuer: entry.issuer, account: entry.account };
    },
    removeTotp(id) {
      const raw = loadRaw();
      raw.totps = (raw.totps || []).filter((t) => t.id !== id);
      saveRaw(raw);
      return true;
    },
    saveAddress(addr) {
      if (!addr || (!addr.name && !addr.street && !addr.email)) return null;
      const raw = loadRaw();
      raw.addresses = raw.addresses || [];
      const entry = {
        id: addr.id || crypto.randomBytes(6).toString('hex'),
        label: String(addr.label || addr.name || 'Address').trim(),
        name: String(addr.name || '').trim(),
        email: String(addr.email || '').trim(),
        phone: String(addr.phone || '').trim(),
        street: String(addr.street || '').trim(),
        city: String(addr.city || '').trim(),
        state: String(addr.state || '').trim(),
        zip: String(addr.zip || '').trim(),
        country: String(addr.country || '').trim(),
        updated: Date.now(),
      };
      const idx = raw.addresses.findIndex((x) => x.id === entry.id);
      if (idx >= 0) raw.addresses[idx] = entry;
      else raw.addresses.unshift(entry);
      saveRaw(raw);
      return entry;
    },
    removeAddress(id) {
      const raw = loadRaw();
      raw.addresses = (raw.addresses || []).filter((x) => x.id !== id);
      saveRaw(raw);
      return true;
    },
    listCards() {
      const raw = loadRaw();
      return (raw.cards || []).map((c) => {
        const num = decrypt(c.number);
        const last4 = num.replace(/\D/g, '').slice(-4);
        return {
          id: c.id,
          label: c.label,
          holder: c.holder,
          last4,
          number: num,
          exp: c.exp,
          cvc: decrypt(c.cvc),
          updated: c.updated,
        };
      });
    },
    saveCard(card) {
      const digits = String(card?.number || '').replace(/\D/g, '');
      if (!digits || digits.length < 12) return null;
      const raw = loadRaw();
      raw.cards = raw.cards || [];
      const entry = {
        id: card.id || crypto.randomBytes(6).toString('hex'),
        label: String(card.label || `Card •••• ${digits.slice(-4)}`).trim(),
        holder: String(card.holder || '').trim(),
        number: encrypt(digits),
        exp: String(card.exp || '').trim(),
        cvc: encrypt(String(card.cvc || '').trim()),
        updated: Date.now(),
      };
      const idx = raw.cards.findIndex((x) => x.id === entry.id);
      if (idx >= 0) raw.cards[idx] = entry;
      else raw.cards.unshift(entry);
      saveRaw(raw);
      return { id: entry.id, label: entry.label, last4: digits.slice(-4) };
    },
    removeCard(id) {
      const raw = loadRaw();
      raw.cards = (raw.cards || []).filter((x) => x.id !== id);
      saveRaw(raw);
      return true;
    },
  };
}

module.exports = { createVault };
