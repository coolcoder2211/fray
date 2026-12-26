// Flux Profile Authentication Engine — Firebase Auth + Firestore Cloud Profiles + Local Fallback
// - Firebase Auth REST API (identitytoolkit.googleapis.com): Email/Password SignUp, Real Email Verification, SignIn, Password Reset, IdP Exchange (Google, Microsoft, Apple, Meta)
// - Cloud Firestore REST API (firestore.googleapis.com): Syncs Flux Profile metadata per Firebase UID
// - Sanctioned RFC 8252 System-Browser OAuth 2.0 + PKCE for Google, Microsoft, Apple, Meta
// - Seamless offline/local fallback (scrypt + macOS Keychain) when Firebase is not yet configured
'use strict';
const { app, Notification, safeStorage, shell, clipboard } = require('electron');
const crypto = require('crypto');
const http = require('http');
const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = require('./defaults');
const OAUTH_PORT = 43821;
const REDIRECT_URI = `http://127.0.0.1:${OAUTH_PORT}/oauth/callback`;
const FB_AUTH_BASE = 'https://identitytoolkit.googleapis.com/v1';

const PROVIDERS = {
  google: {
    id: 'google',
    fbProviderId: 'google.com',
    name: 'Google',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    userInfoUrl: 'https://www.googleapis.com/oauth2/v3/userinfo',
    scope: 'openid email profile',
    consoleUrl: 'https://console.cloud.google.com/apis/credentials',
    color: '#f4f4f6',
  },
  microsoft: {
    id: 'microsoft',
    fbProviderId: 'microsoft.com',
    name: 'Microsoft',
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    userInfoUrl: 'https://graph.microsoft.com/v1.0/me',
    scope: 'openid email profile User.Read',
    consoleUrl: 'https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade',
    color: '#16a34a',
  },
  apple: {
    id: 'apple',
    fbProviderId: 'apple.com',
    name: 'Apple',
    authUrl: 'https://appleid.apple.com/auth/authorize',
    tokenUrl: 'https://appleid.apple.com/auth/token',
    userInfoUrl: null,
    scope: 'name email',
    consoleUrl: 'https://developer.apple.com/account/resources/identifiers/list/serviceId',
    color: '#71717a',
  },
  github: {
    id: 'github',
    fbProviderId: 'github.com',
    name: 'GitHub',
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    userInfoUrl: 'https://api.github.com/user',
    scope: 'read:user user:email',
    consoleUrl: 'https://github.com/settings/applications/new',
    color: '#24292f',
  },
  meta: {
    id: 'meta',
    fbProviderId: 'facebook.com',
    name: 'Meta',
    authUrl: 'https://www.facebook.com/v20.0/dialog/oauth',
    tokenUrl: 'https://graph.facebook.com/v20.0/oauth/access_token',
    userInfoUrl: 'https://graph.facebook.com/me?fields=id,name,email,picture.type(large)',
    scope: 'email public_profile',
    consoleUrl: 'https://developers.facebook.com/apps/',
    color: '#0a84ff',
  },
};

function b64url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function hashPassword(password, saltHex = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), saltHex, 32).toString('hex');
  return { salt: saltHex, hash };
}

function verifyPassword(password, salt, expectedHash) {
  const { hash } = hashPassword(password, salt);
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
  } catch { return false; }
}

function parseJwtPayload(jwt) {
  try {
    const part = String(jwt || '').split('.')[1];
    if (!part) return null;
    const norm = part.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(Buffer.from(norm, 'base64').toString('utf8'));
  } catch { return null; }
}

function friendlyFirebaseError(code) {
  const map = {
    EMAIL_EXISTS: 'An account with this email already exists. Switch to Sign In.',
    EMAIL_NOT_FOUND: 'No Firebase account found for that email.',
    INVALID_PASSWORD: 'Incorrect password.',
    INVALID_LOGIN_CREDENTIALS: 'Invalid email or password.',
    WEAK_PASSWORD: 'Password should be at least 6 characters.',
    INVALID_EMAIL: 'Please enter a valid email address.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many attempts. Please try again in a few minutes.',
    OPERATION_NOT_ALLOWED: 'Enable Email/Password sign-in in your Firebase Console -> Authentication -> Sign-in method.',
    API_KEY_INVALID: 'Your Firebase Web API Key looks invalid. Check Settings -> Profiles & Sync.',
  };
  const key = String(code || '').split(' ')[0].trim();
  return map[key] || String(code || 'Firebase authentication failed.');
}

function parseFirebaseSnippet(raw) {
  const s = String(raw || '');
  const pick = (k) => {
    const m = s.match(new RegExp(`["']?${k}["']?\\s*[:=]\\s*["']([^"'\\n\\r]+)["']`));
    return m ? m[1].trim() : '';
  };
  const apiKey = pick('apiKey');
  const projectId = pick('projectId');
  const authDomain = pick('authDomain') || (projectId ? `${projectId}.firebaseapp.com` : '');
  if (apiKey && projectId && /^AIza[0-9A-Za-z_-]{20,}$/.test(apiKey)) {
    return { apiKey, projectId, authDomain };
  }
  return null;
}

function parseGoogleServicesJson(raw) {
  try {
    const j = JSON.parse(raw);
    const projectId = j?.project_info?.project_id || j?.projectId || '';
    const apiKey = j?.client?.[0]?.api_key?.[0]?.current_key || j?.apiKey || '';
    const authDomain = j?.authDomain || (projectId ? `${projectId}.firebaseapp.com` : '');
    if (apiKey && projectId) return { apiKey: String(apiKey).trim(), projectId: String(projectId).trim(), authDomain };
  } catch { /* ignore */ }
  return null;
}

function parseEnvFirebase(raw) {
  const map = {};
  for (const line of String(raw || '').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*["']?([^"'#\r\n]+)["']?/);
    if (m) map[m[1]] = m[2].trim();
  }
  const apiKey = map.FLUX_FIREBASE_API_KEY || map.FIREBASE_API_KEY || map.VITE_FIREBASE_API_KEY || '';
  const projectId = map.FLUX_FIREBASE_PROJECT_ID || map.FIREBASE_PROJECT_ID || map.VITE_FIREBASE_PROJECT_ID || '';
  const authDomain = map.FLUX_FIREBASE_AUTH_DOMAIN || map.FIREBASE_AUTH_DOMAIN || (projectId ? `${projectId}.firebaseapp.com` : '');
  if (apiKey && projectId) return { apiKey, projectId, authDomain };
  return null;
}

function createAuthManager(dataDir, getSettings, getProfiles, saveProfiles, onAutoFirebaseConfig) {
  const accountsFile = path.join(dataDir, 'accounts.json');
  const pendingLocalCodes = new Map();
  const pendingFbSignups = new Map(); // email -> { idToken, refreshToken, uid, name, color }
  let oauthServer = null;

  function fbCfg() {
    const f = getSettings()?.firebase || {};
    const def = DEFAULT_SETTINGS.firebase || {};
    const apiKey = String(f.apiKey || def.apiKey || '').trim();
    const projectId = String(f.projectId || def.projectId || '').trim();
    const authDomain = String(f.authDomain || def.authDomain || (projectId ? `${projectId}.firebaseapp.com` : '')).trim();
    return { configured: !!(apiKey && projectId), apiKey, projectId, authDomain };
  }

  function loadAccounts() {
    try {
      const raw = JSON.parse(fs.readFileSync(accountsFile, 'utf8'));
      return Array.isArray(raw) ? raw : [];
    } catch { return []; }
  }
  function saveAccounts(list) {
    fs.writeFileSync(accountsFile, JSON.stringify(list), 'utf8');
  }

  function sealSecret(str) {
    if (!str) return '';
    if (safeStorage.isEncryptionAvailable()) {
      return `safe:${safeStorage.encryptString(String(str)).toString('base64')}`;
    }
    return `plain:${Buffer.from(String(str), 'utf8').toString('base64')}`;
  }

  function unsealSecret(val) {
    const s = String(val || '');
    try {
      if (s.startsWith('safe:') && safeStorage.isEncryptionAvailable()) {
        return safeStorage.decryptString(Buffer.from(s.slice(5), 'base64'));
      }
      if (s.startsWith('plain:')) return Buffer.from(s.slice(6), 'base64').toString('utf8');
    } catch { /* ignore */ }
    return '';
  }

  async function refreshFirebaseToken(profileId) {
    const fb = fbCfg();
    if (!fb.configured) return { ok: false, error: 'Firebase not configured.' };
    const rec = loadAccounts().find((a) => a.profileId === profileId && a.refreshToken);
    if (!rec) return { ok: false, error: 'Sign in with Google, GitHub, or Email first to enable Cloud Sync.' };
    const rt = unsealSecret(rec.refreshToken);
    if (!rt) return { ok: false, error: 'Stored session expired — please sign in again.' };
    try {
      const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(fb.apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: rt }),
        signal: AbortSignal.timeout(12000),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.id_token) return { ok: false, error: j?.error?.message || 'Could not refresh Firebase session.' };
      return { ok: true, idToken: j.id_token, uid: j.user_id || rec.uid, projectId: fb.projectId };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  }

  async function cloudSyncPush(profileId, payload) {
    const tok = await refreshFirebaseToken(profileId);
    if (!tok.ok) return tok;
    try {
      const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(tok.projectId)}/databases/(default)/documents/flux_sync/${encodeURIComponent(tok.uid)}`;
      const jsonStr = JSON.stringify(payload).slice(0, 850000);
      const r = await fetch(docUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok.idToken}` },
        body: JSON.stringify({
          fields: {
            bundle: { stringValue: jsonStr },
            updatedAt: { integerValue: String(Date.now()) },
          },
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) return { ok: false, error: `Firestore sync failed (HTTP ${r.status})` };
      return { ok: true, updatedAt: Date.now() };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  }

  async function cloudSyncPull(profileId) {
    const tok = await refreshFirebaseToken(profileId);
    if (!tok.ok) return tok;
    try {
      const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(tok.projectId)}/databases/(default)/documents/flux_sync/${encodeURIComponent(tok.uid)}`;
      const r = await fetch(docUrl, {
        headers: { Authorization: `Bearer ${tok.idToken}` },
        signal: AbortSignal.timeout(15000),
      });
      if (r.status === 404) return { ok: false, empty: true, error: 'No cloud backup found yet — click Push to Sync first.' };
      if (!r.ok) return { ok: false, error: `Firestore pull failed (HTTP ${r.status})` };
      const doc = await r.json();
      const raw = doc?.fields?.bundle?.stringValue;
      if (!raw) return { ok: false, empty: true, error: 'Cloud backup is empty.' };
      return { ok: true, bundle: JSON.parse(raw), updatedAt: Number(doc?.fields?.updatedAt?.integerValue || 0) };
    } catch (err) {
      return { ok: false, error: String(err.message || err) };
    }
  }

  async function fbPost(endpoint, payload, apiKey) {
    const res = await fetch(`${FB_AUTH_BASE}/${endpoint}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(friendlyFirebaseError(json?.error?.message || `HTTP ${res.status}`));
    }
    return json;
  }

  // Sync profile document to Cloud Firestore (flux_profiles/{uid}) when Firebase is configured
  async function syncProfileToFirestore(uid, idToken, data) {
    const fb = fbCfg();
    if (!fb.configured || !uid || !idToken) return null;
    try {
      const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(fb.projectId)}/databases/(default)/documents/flux_profiles/${encodeURIComponent(uid)}`;
      const fields = {
        name: { stringValue: String(data.name || '') },
        email: { stringValue: String(data.email || '') },
        provider: { stringValue: String(data.provider || 'email') },
        color: { stringValue: String(data.color || '#0a84ff') },
        avatar: { stringValue: String(data.avatar || '') },
        updatedAt: { integerValue: String(Date.now()) },
      };
      await fetch(docUrl, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ fields }),
        signal: AbortSignal.timeout(8000),
      });
      return true;
    } catch { return false; }
  }

  async function fetchProfileFromFirestore(uid, idToken) {
    const fb = fbCfg();
    if (!fb.configured || !uid || !idToken) return null;
    try {
      const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(fb.projectId)}/databases/(default)/documents/flux_profiles/${encodeURIComponent(uid)}`;
      const res = await fetch(docUrl, {
        headers: { Authorization: `Bearer ${idToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const doc = await res.json();
      const f = doc.fields || {};
      return {
        name: f.name?.stringValue || '',
        email: f.email?.stringValue || '',
        provider: f.provider?.stringValue || '',
        color: f.color?.stringValue || '',
        avatar: f.avatar?.stringValue || '',
      };
    } catch { return null; }
  }

  function ensureProfileForAccount({ uid, name, email, provider, avatar, color, firebaseSynced = false, verified = true }) {
    const list = getProfiles();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const existing = list.find((p) => (uid && p.firebaseUid === uid)
      || (cleanEmail && p.email && p.email.toLowerCase() === cleanEmail));
    if (existing) {
      if (uid) existing.firebaseUid = uid;
      if (name) existing.name = name;
      if (cleanEmail) existing.email = cleanEmail;
      if (provider) existing.provider = provider;
      if (avatar) existing.avatar = avatar;
      if (color) existing.color = color;
      existing.verified = !!verified;
      existing.firebaseSynced = existing.firebaseSynced || !!firebaseSynced;
      saveProfiles(list);
      return existing;
    }
    const prof = {
      id: crypto.randomBytes(4).toString('hex'),
      firebaseUid: uid || null,
      firebaseSynced: !!firebaseSynced,
      name: String(name || cleanEmail.split('@')[0] || 'Fray User').trim().slice(0, 32),
      email: cleanEmail,
      provider: provider || 'email',
      avatar: avatar || null,
      verified: !!verified,
      color: color || PROVIDERS[provider]?.color || '#0a84ff',
      icon: 'home',
      createdAt: Date.now(),
    };
    saveProfiles([...list, prof]);
    return prof;
  }

  function storeTokenRecord(profileId, { uid, email, provider, refreshToken }) {
    const accounts = loadAccounts().filter((a) => a.profileId !== profileId);
    accounts.push({
      id: crypto.randomBytes(6).toString('hex'),
      profileId,
      uid: uid || null,
      email: String(email || '').toLowerCase(),
      provider: provider || 'email',
      refreshToken: sealSecret(refreshToken || ''),
      updatedAt: Date.now(),
    });
    saveAccounts(accounts);
  }

  // ── 1. Email + Password Sign-Up & Verification (Firebase Auth if configured, else Local Keychain) ──
  async function startEmailSignup({ name, email, password, color }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim() || cleanEmail.split('@')[0];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Enter a valid email address.' };
    }
    if (!password || String(password).length < 8) {
      return { ok: false, error: 'Password must be at least 8 characters.' };
    }

    const fb = fbCfg();
    if (fb.configured) {
      try {
        const up = await fbPost('accounts:signUp', {
          email: cleanEmail,
          password: String(password),
          returnSecureToken: true,
        }, fb.apiKey);

        // Set displayName on Firebase profile
        await fbPost('accounts:update', {
          idToken: up.idToken,
          displayName: cleanName,
          returnSecureToken: false,
        }, fb.apiKey).catch(() => {});

        // Trigger real Firebase Verification Email
        await fbPost('accounts:sendOobCode', {
          requestType: 'VERIFY_EMAIL',
          idToken: up.idToken,
        }, fb.apiKey);

        pendingFbSignups.set(cleanEmail, {
          idToken: up.idToken,
          refreshToken: up.refreshToken,
          uid: up.localId,
          name: cleanName,
          color: color || '#0a84ff',
        });

        return {
          ok: true,
          mode: 'firebase',
          email: cleanEmail,
        };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }

    // Local Keychain Fallback (when Firebase config has not been entered yet)
    const accounts = loadAccounts();
    if (accounts.some((a) => a.email === cleanEmail && a.provider === 'email' && a.salt)) {
      return { ok: false, error: 'An account with this email already exists. Switch to Sign In.' };
    }
    const code = String(crypto.randomInt(100000, 999999));
    pendingLocalCodes.set(cleanEmail, {
      code,
      expires: Date.now() + 10 * 60 * 1000,
      name: cleanName,
      password: String(password),
      color: color || '#0a84ff',
    });
    try {
      if (Notification.isSupported()) {
        new Notification({
          title: 'Fray Verification Code',
          body: `Your 6-digit code for ${cleanEmail} is ${code}`,
        }).show();
      }
    } catch { /* ignore */ }
    return { ok: true, mode: 'local', email: cleanEmail, localCode: code };
  }

  async function verifyEmail({ email, code }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const fb = fbCfg();

    // Firebase email link verification check
    if (fb.configured && pendingFbSignups.has(cleanEmail)) {
      const pend = pendingFbSignups.get(cleanEmail);
      try {
        const lookup = await fbPost('accounts:lookup', { idToken: pend.idToken }, fb.apiKey);
        const user = lookup?.users?.[0];
        if (!user?.emailVerified) {
          return { ok: false, error: 'Email not verified yet. Open the Firebase verification link in your inbox, then click again.' };
        }
        pendingFbSignups.delete(cleanEmail);
        const prof = ensureProfileForAccount({
          uid: pend.uid,
          name: pend.name,
          email: cleanEmail,
          provider: 'email',
          color: pend.color,
          firebaseSynced: true,
          verified: true,
        });
        storeTokenRecord(prof.id, { uid: pend.uid, email: cleanEmail, provider: 'email', refreshToken: pend.refreshToken });
        await syncProfileToFirestore(pend.uid, pend.idToken, prof);
        return { ok: true, profile: prof };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }

    // Local 6-digit verification code check
    const pending = pendingLocalCodes.get(cleanEmail);
    if (!pending) return { ok: false, error: 'No pending verification for this email. Request a new code.' };
    if (Date.now() > pending.expires) {
      pendingLocalCodes.delete(cleanEmail);
      return { ok: false, error: 'Verification code expired. Please request a new one.' };
    }
    if (String(code || '').trim() !== pending.code) {
      return { ok: false, error: 'Incorrect 6-digit verification code.' };
    }
    pendingLocalCodes.delete(cleanEmail);

    const { salt, hash } = hashPassword(pending.password);
    const prof = ensureProfileForAccount({
      name: pending.name,
      email: cleanEmail,
      provider: 'email',
      color: pending.color,
      firebaseSynced: false,
      verified: true,
    });
    const accounts = loadAccounts().filter((a) => !(a.email === cleanEmail && a.provider === 'email'));
    accounts.push({
      id: crypto.randomBytes(6).toString('hex'),
      profileId: prof.id,
      email: cleanEmail,
      name: prof.name,
      provider: 'email',
      salt,
      hash: sealSecret(hash),
      rawHash: hash,
      verified: true,
      createdAt: Date.now(),
    });
    saveAccounts(accounts);
    return { ok: true, profile: prof };
  }

  async function resendFirebaseVerification(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const fb = fbCfg();
    const pend = pendingFbSignups.get(cleanEmail);
    if (!fb.configured || !pend) return { ok: false, error: 'No pending Firebase verification.' };
    try {
      await fbPost('accounts:sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: pend.idToken }, fb.apiKey);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function sendPasswordReset(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const fb = fbCfg();
    if (!fb.configured) return { ok: false, error: 'Connect a Firebase project in Settings -> Profiles & Sync to send password reset emails.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, error: 'Enter your email address first.' };
    try {
      await fbPost('accounts:sendOobCode', { requestType: 'PASSWORD_RESET', email: cleanEmail }, fb.apiKey);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function signInEmail({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const fb = fbCfg();
    if (fb.configured) {
      try {
        const res = await fbPost('accounts:signInWithPassword', {
          email: cleanEmail,
          password: String(password || ''),
          returnSecureToken: true,
        }, fb.apiKey);
        const lookup = await fbPost('accounts:lookup', { idToken: res.idToken }, fb.apiKey).catch(() => null);
        const user = lookup?.users?.[0];
        if (user && user.emailVerified === false) {
          pendingFbSignups.set(cleanEmail, {
            idToken: res.idToken,
            refreshToken: res.refreshToken,
            uid: res.localId,
            name: res.displayName || cleanEmail.split('@')[0],
            color: '#0a84ff',
          });
          return { ok: false, needsVerify: true, mode: 'firebase', email: cleanEmail, error: 'Please verify your email link first.' };
        }
        const remote = await fetchProfileFromFirestore(res.localId, res.idToken);
        const prof = ensureProfileForAccount({
          uid: res.localId,
          name: remote?.name || res.displayName || cleanEmail.split('@')[0],
          email: cleanEmail,
          provider: 'email',
          avatar: remote?.avatar || user?.photoUrl || null,
          color: remote?.color || '#0a84ff',
          firebaseSynced: true,
          verified: true,
        });
        storeTokenRecord(prof.id, { uid: res.localId, email: cleanEmail, provider: 'email', refreshToken: res.refreshToken });
        await syncProfileToFirestore(res.localId, res.idToken, prof);
        return { ok: true, profile: prof };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }

    // Local Keychain fallback
    const acc = loadAccounts().find((a) => a.email === cleanEmail && a.provider === 'email' && a.salt);
    if (!acc) return { ok: false, error: 'No Fray account found for that email.' };
    let storedHash = acc.rawHash || '';
    if (!storedHash && acc.hash?.startsWith('safe:') && safeStorage.isEncryptionAvailable()) {
      try { storedHash = safeStorage.decryptString(Buffer.from(acc.hash.slice(5), 'base64')); } catch { /* */ }
    }
    if (!verifyPassword(String(password || ''), acc.salt, storedHash)) {
      return { ok: false, error: 'Incorrect password.' };
    }
    const prof = getProfiles().find((p) => p.id === acc.profileId)
      || ensureProfileForAccount({ name: acc.name, email: acc.email, provider: 'email' });
    return { ok: true, profile: prof };
  }

  // ── 2. Direct 1-Click Firebase Auth Website Flow (Zero Setup Forms) ──
  // - If Firebase is connected: opens localhost bridge -> immediately redirects to Firebase Hosted Auth (https://<authDomain>/__/auth/handler)
  //   and returns the signed-in Firebase user straight back to Flux automatically.
  // - If OAuth Client ID is manually configured without Firebase: runs RFC 8252 PKCE OAuth.
  // - Otherwise: immediately opens the Firebase Auth website with zero blocking config forms.
  const FIREBASE_AUTH_WEB = 'https://console.firebase.google.com/u/0/project/_/authentication';

  function openFirebaseWebsite() {
    shell.openExternal(FIREBASE_AUTH_WEB);
    return { ok: true, openedWebsite: true, url: FIREBASE_AUTH_WEB };
  }

  function startFirebaseHostedAuth(providerId) {
    const prov = PROVIDERS[providerId] || PROVIDERS.google;
    const fb = fbCfg();
    if (!fb.configured) {
      shell.openExternal(FIREBASE_AUTH_WEB);
      return Promise.resolve({ ok: true, openedWebsite: true, url: FIREBASE_AUTH_WEB, provider: prov.name });
    }

    if (oauthServer) {
      try { oauthServer.close(); } catch { /* */ }
      oauthServer = null;
    }

    const nonce = b64url(crypto.randomBytes(16));
    return new Promise((resolve) => {
      let settled = false;
      const done = (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (oauthServer) { try { oauthServer.close(); } catch { /* */ } oauthServer = null; }
        resolve(res);
      };
      const timeout = setTimeout(() => done({ ok: false, error: `${prov.name} sign-in timed out.` }), 240000);

      const bridgeHtml = `<!doctype html>
<html><head><meta charset="utf-8"><title>Fray — Sign in with ${prov.name}</title>
<style>
  body{margin:0;height:100vh;display:grid;place-items:center;background:#0e0e10;color:#f4f4f6;font:14px/1.5 -apple-system,BlinkMacSystemFont,sans-serif;}
  .card{padding:30px 34px;border-radius:18px;background:#18181c;border:1px solid rgba(255,255,255,.1);text-align:center;max-width:380px;width:90vw;box-shadow:0 24px 64px rgba(0,0,0,.5);}
  h2{margin:0 0 6px;font-size:19px;font-weight:620;letter-spacing:-.02em;}
  p{margin:0;color:rgba(244,244,246,.65);font-size:13px;line-height:1.5;}
  button{margin-top:18px;height:40px;padding:0 22px;border-radius:10px;border:0;font:600 13.5px/1 -apple-system,sans-serif;cursor:pointer;display:none;align-items:center;justify-content:center;gap:8px;width:100%;}
  button.show{display:inline-flex;}
  button.google{background:#ffffff;color:#14151a;}
  button.microsoft{background:#16a34a;color:#ffffff;}
  button.apple,button.github{background:#24292f;color:#ffffff;border:1px solid rgba(255,255,255,.16);}
  button.meta{background:#1877f2;color:#ffffff;}
</style>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js"></script>
</head><body>
<div class="card">
  <h2 id="st">Sign in with ${prov.name}</h2>
  <p id="sub">Opening ${prov.name} account picker…</p>
  <button id="go" class="${prov.id}">Continue with ${prov.name}</button>
</div>
<script>
(async () => {
  const st = document.getElementById('st');
  const sub = document.getElementById('sub');
  const goBtn = document.getElementById('go');
  const pId = ${JSON.stringify(prov.id)};
  const makeProvider = () => {
    const p = pId === 'google' ? new firebase.auth.GoogleAuthProvider()
      : pId === 'github' ? new firebase.auth.GithubAuthProvider()
      : pId === 'meta' ? new firebase.auth.FacebookAuthProvider()
      : new firebase.auth.OAuthProvider(${JSON.stringify(prov.fbProviderId)});
    if (pId === 'google') p.setCustomParameters({ prompt: 'select_account' });
    return p;
  };
  const finishUser = async (user) => {
    st.textContent = 'Signing into Fray…';
    sub.textContent = 'Syncing your Firebase profile back to Flux.';
    goBtn.classList.remove('show');
    const idToken = await user.getIdToken();
    await fetch('/firebase-complete?nonce=${nonce}', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: user.uid,
        name: user.displayName || '',
        email: user.email || '',
        avatar: user.photoURL || '',
        idToken,
        refreshToken: user.refreshToken || '',
      }),
    });
    sessionStorage.removeItem('flux_fb_nonce');
    st.textContent = 'Signed into Fray';
    sub.textContent = 'Welcome, ' + (user.displayName || user.email || 'back') + '. You can close this tab and return to Flux.';
  };

  try {
    firebase.initializeApp(${JSON.stringify({ apiKey: fb.apiKey, authDomain: fb.authDomain, projectId: fb.projectId })});
    const auth = firebase.auth();
    goBtn.onclick = async () => {
      try {
        st.textContent = 'Choose your ${prov.name} account';
        sub.textContent = 'Complete sign-in in the popup window.';
        const popRes = await auth.signInWithPopup(makeProvider());
        if (popRes && popRes.user) await finishUser(popRes.user);
      } catch (e) {
        st.textContent = 'Sign-in paused';
        sub.textContent = (e && e.message) ? e.message : 'Please try again.';
        goBtn.classList.add('show');
      }
    };

    const redir = await auth.getRedirectResult().catch(() => null);
    if (redir && redir.user) { await finishUser(redir.user); return; }

    const started = sessionStorage.getItem('flux_fb_nonce');
    if (started === ${JSON.stringify(nonce)}) {
      const existing = await new Promise((r) => {
        const unsub = auth.onAuthStateChanged((u) => { unsub(); r(u); });
        setTimeout(() => r(auth.currentUser), 1200);
      });
      if (existing) { await finishUser(existing); return; }
      // Browser privacy settings (e.g. Safari ITP) blocked redirect storage — offer instant popup button
      st.textContent = 'Continue with ${prov.name}';
      sub.textContent = 'Click below to open the ${prov.name} account picker.';
      goBtn.classList.add('show');
      return;
    }

    sessionStorage.setItem('flux_fb_nonce', ${JSON.stringify(nonce)});
    await auth.signOut().catch(() => {});
    await auth.signInWithRedirect(makeProvider());
  } catch (err) {
    st.textContent = 'Sign-in notice';
    sub.textContent = (err && err.message) ? err.message : 'Make sure ${prov.name} sign-in is enabled in Firebase Authentication.';
    goBtn.classList.add('show');
  }
})();
</script></body></html>`;

      oauthServer = http.createServer((req, res) => {
        const u = new URL(req.url, `http://localhost:${OAUTH_PORT}`);
        if (u.pathname === '/firebase-auth') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(bridgeHtml);
          return;
        }
        if (u.pathname === '/firebase-complete' && req.method === 'POST' && u.searchParams.get('nonce') === nonce) {
          let body = '';
          req.on('data', (c) => { body += c; });
          req.on('end', async () => {
            try {
              const d = JSON.parse(body || '{}');
              const remote = await fetchProfileFromFirestore(d.uid, d.idToken);
              const prof = ensureProfileForAccount({
                uid: d.uid,
                name: remote?.name || d.name || (d.email ? d.email.split('@')[0] : `${prov.name} User`),
                email: d.email || '',
                provider: prov.id,
                avatar: remote?.avatar || d.avatar || null,
                color: remote?.color || prov.color,
                firebaseSynced: true,
                verified: true,
              });
              storeTokenRecord(prof.id, { uid: d.uid, email: d.email, provider: prov.id, refreshToken: d.refreshToken });
              await syncProfileToFirestore(d.uid, d.idToken, prof);
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end('{"ok":true}');
              try { app.focus({ steal: true }); } catch { /* */ }
              done({ ok: true, profile: prof });
            } catch (e) {
              res.writeHead(400);
              res.end('{"ok":false}');
              done({ ok: false, error: String(e.message || e) });
            }
          });
          return;
        }
        res.writeHead(404);
        res.end();
      });

      oauthServer.on('error', () => {
        shell.openExternal(FIREBASE_AUTH_WEB);
        done({ ok: true, openedWebsite: true, url: FIREBASE_AUTH_WEB });
      });
      oauthServer.listen(OAUTH_PORT, () => {
        shell.openExternal(`http://localhost:${OAUTH_PORT}/firebase-auth`);
      });
    });
  }

  function startOAuth(providerId) {
    const prov = PROVIDERS[providerId];
    if (!prov) return Promise.resolve({ ok: false, error: 'Unknown provider.' });
    // Always try silent Firebase auto-connect first
    if (!fbCfg().configured) tryAutoConnect({ checkClipboard: true });
    // Prefer direct 1-click Firebase Hosted Auth whenever Firebase is configured
    if (fbCfg().configured) {
      return startFirebaseHostedAuth(providerId);
    }
    const oauthCfg = (getSettings()?.oauth || {})[providerId] || {};
    const clientId = String(oauthCfg.clientId || '').trim();
    const clientSecret = String(oauthCfg.clientSecret || '').trim();
    if (!clientId) {
      // Zero friction: no setup wall — go straight to the Firebase Auth website!
      shell.openExternal(FIREBASE_AUTH_WEB);
      return Promise.resolve({
        ok: true,
        openedWebsite: true,
        url: FIREBASE_AUTH_WEB,
        provider: prov.name,
      });
    }

    if (oauthServer) {
      try { oauthServer.close(); } catch { /* */ }
      oauthServer = null;
    }

    const state = b64url(crypto.randomBytes(16));
    const verifier = b64url(crypto.randomBytes(32));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());

    return new Promise((resolve) => {
      let settled = false;
      const done = (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (oauthServer) { try { oauthServer.close(); } catch { /* */ } oauthServer = null; }
        resolve(res);
      };

      const timeout = setTimeout(() => done({ ok: false, error: `${prov.name} sign-in timed out.` }), 180000);

      oauthServer = http.createServer(async (req, res) => {
        try {
          const u = new URL(req.url, `http://127.0.0.1:${OAUTH_PORT}`);
          if (u.pathname !== '/oauth/callback') { res.writeHead(404); res.end(); return; }
          const err = u.searchParams.get('error');
          const code = u.searchParams.get('code');
          const retState = u.searchParams.get('state');
          if (err || !code || retState !== state) {
            res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end('<html><body style="font-family:-apple-system,sans-serif;background:#0e0e10;color:#f4f4f6;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h2>Sign-in cancelled</h2><p style="opacity:.7">You can close this tab and return to Flux.</p></div></body></html>');
            return done({ ok: false, error: err || 'Sign-in cancelled or state mismatch.' });
          }

          const body = new URLSearchParams({
            client_id: clientId,
            code,
            redirect_uri: REDIRECT_URI,
            grant_type: 'authorization_code',
            code_verifier: verifier,
            ...(clientSecret ? { client_secret: clientSecret } : {}),
          });
          const tokenRes = await fetch(prov.tokenUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
            body,
          });
          const tokenJson = await tokenRes.json().catch(() => ({}));
          if (!tokenRes.ok || (!tokenJson.access_token && !tokenJson.id_token)) {
            res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end('<html><body style="font-family:-apple-system,sans-serif;background:#0e0e10;color:#f4f4f6;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h2>Token exchange failed</h2><p style="opacity:.7">Check your OAuth Client ID & Redirect URI in Fray Settings.</p></div></body></html>');
            return done({ ok: false, error: tokenJson.error_description || tokenJson.error || 'Token exchange failed.' });
          }

          let uid = null;
          let name = '';
          let email = '';
          let avatar = null;
          let fbSynced = false;

          // If Firebase is configured, exchange OAuth credential with Firebase Auth (signInWithIdp)
          const fb = fbCfg();
          if (fb.configured) {
            try {
              const postParams = new URLSearchParams({ providerId: prov.fbProviderId });
              if (tokenJson.id_token) postParams.set('id_token', tokenJson.id_token);
              if (tokenJson.access_token) postParams.set('access_token', tokenJson.access_token);
              const fbUser = await fbPost('accounts:signInWithIdp', {
                postBody: postParams.toString(),
                requestUri: REDIRECT_URI,
                returnIdpCredential: true,
                returnSecureToken: true,
              }, fb.apiKey);
              uid = fbUser.localId;
              name = fbUser.displayName || fbUser.fullName || '';
              email = fbUser.email || '';
              avatar = fbUser.photoUrl || null;
              fbSynced = true;
              const remote = await fetchProfileFromFirestore(uid, fbUser.idToken);
              const prof = ensureProfileForAccount({
                uid,
                name: remote?.name || name || (email ? email.split('@')[0] : `${prov.name} User`),
                email,
                provider: providerId,
                avatar: remote?.avatar || avatar,
                color: remote?.color || prov.color,
                firebaseSynced: true,
                verified: true,
              });
              storeTokenRecord(prof.id, { uid, email, provider: providerId, refreshToken: fbUser.refreshToken });
              await syncProfileToFirestore(uid, fbUser.idToken, prof);
              res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
              res.end(`<html><body style="font-family:-apple-system,sans-serif;background:#0e0e10;color:#f4f4f6;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h2>Signed into Flux via Firebase</h2><p style="opacity:.7">Welcome, ${String(prof.name).replace(/</g, '&lt;')}. You can close this tab and return to Flux.</p></div></body></html>`);
              return done({ ok: true, profile: prof });
            } catch (fbErr) {
              console.warn('Firebase IdP exchange fallback:', fbErr.message);
            }
          }

          if (tokenJson.id_token) {
            const claims = parseJwtPayload(tokenJson.id_token);
            if (claims) {
              email = claims.email || email;
              name = claims.name || claims.preferred_username || name;
              avatar = claims.picture || avatar;
            }
          }
          if (prov.userInfoUrl && tokenJson.access_token) {
            try {
              const uiRes = await fetch(prov.userInfoUrl, {
                headers: { Authorization: `Bearer ${tokenJson.access_token}` },
              });
              if (uiRes.ok) {
                const ui = await uiRes.json();
                email = ui.email || ui.mail || ui.userPrincipalName || email;
                name = ui.name || ui.displayName || name;
                avatar = ui.picture?.data?.url || ui.picture || avatar;
              }
            } catch { /* */ }
          }

          const prof = ensureProfileForAccount({
            uid,
            name: name || (email ? email.split('@')[0] : `${prov.name} User`),
            email,
            provider: providerId,
            avatar,
            color: prov.color,
            firebaseSynced: fbSynced,
            verified: true,
          });
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<html><body style="font-family:-apple-system,sans-serif;background:#0e0e10;color:#f4f4f6;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h2>Signed into Flux</h2><p style="opacity:.7">Welcome, ${String(prof.name).replace(/</g, '&lt;')}. You can close this tab and return to Flux.</p></div></body></html>`);
          done({ ok: true, profile: prof });
        } catch (e) {
          done({ ok: false, error: String(e.message || e) });
        }
      });

      oauthServer.on('error', (err) => done({ ok: false, error: `Could not bind OAuth callback port ${OAUTH_PORT}: ${err.message}` }));
      oauthServer.listen(OAUTH_PORT, '127.0.0.1', () => {
        const authU = new URL(prov.authUrl);
        authU.searchParams.set('client_id', clientId);
        authU.searchParams.set('redirect_uri', REDIRECT_URI);
        authU.searchParams.set('response_type', 'code');
        authU.searchParams.set('scope', prov.scope);
        authU.searchParams.set('state', state);
        if (providerId === 'google' || providerId === 'microsoft') {
          authU.searchParams.set('code_challenge', challenge);
          authU.searchParams.set('code_challenge_method', 'S256');
        }
        if (providerId === 'google') authU.searchParams.set('prompt', 'select_account');
        shell.openExternal(authU.toString());
      });
    });
  }

  function tryAutoConnect({ checkClipboard = true } = {}) {
    const cur = fbCfg();
    if (cur.configured) return { ok: true, alreadyConnected: true, projectId: cur.projectId, authDomain: cur.authDomain, source: 'settings' };

    const applyFound = (cfg, source) => {
      if (!cfg?.apiKey || !cfg?.projectId) return null;
      if (typeof onAutoFirebaseConfig === 'function') onAutoFirebaseConfig(cfg);
      return { ok: true, connected: true, source, projectId: cfg.projectId, authDomain: cfg.authDomain };
    };

    // 1. Environment variables
    const envApi = (process.env.FLUX_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY || '').trim();
    const envProj = (process.env.FLUX_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || '').trim();
    if (envApi && envProj) {
      const authDomain = (process.env.FLUX_FIREBASE_AUTH_DOMAIN || process.env.FIREBASE_AUTH_DOMAIN || `${envProj}.firebaseapp.com`).trim();
      return applyFound({ apiKey: envApi, projectId: envProj, authDomain }, 'env');
    }

    // 2. Local config files inside Flux dataDir or app root
    const appRoot = path.join(__dirname, '..');
    const candidates = [
      path.join(dataDir, 'firebase.config.json'),
      path.join(dataDir, 'firebaseConfig.json'),
      path.join(dataDir, 'google-services.json'),
      path.join(appRoot, 'firebase.config.json'),
      path.join(appRoot, 'firebaseConfig.json'),
      path.join(appRoot, 'google-services.json'),
      path.join(appRoot, '.env'),
      path.join(dataDir, '.env'),
    ];
    for (const file of candidates) {
      try {
        if (!fs.existsSync(file)) continue;
        const txt = fs.readFileSync(file, 'utf8');
        const found = file.endsWith('.env')
          ? parseEnvFirebase(txt)
          : (parseGoogleServicesJson(txt) || parseFirebaseSnippet(txt));
        if (found) return applyFound(found, path.basename(file));
      } catch { /* ignore */ }
    }

    // 3. Clipboard auto-detect (copy firebaseConfig from Firebase Console -> switch to Flux -> instant connect)
    if (checkClipboard) {
      try {
        const clip = clipboard.readText();
        const found = parseFirebaseSnippet(clip) || parseGoogleServicesJson(clip);
        if (found) return applyFound(found, 'clipboard');
      } catch { /* ignore */ }
    }

    return { ok: false, configured: false };
  }

  return {
    PROVIDERS,
    REDIRECT_URI,
    tryAutoConnect,
    getStatus: () => {
      const fb = fbCfg();
      return {
        firebaseConfigured: fb.configured,
        projectId: fb.projectId,
        authDomain: fb.authDomain,
        redirectUri: REDIRECT_URI,
        providers: PROVIDERS,
      };
    },
    startEmailSignup,
    verifyEmail,
    resendFirebaseVerification,
    sendPasswordReset,
    signInEmail,
    startOAuth,
    openFirebaseWebsite,
    cloudSyncPush,
    cloudSyncPull,
  };
}

module.exports = { createAuthManager, PROVIDERS, REDIRECT_URI };
