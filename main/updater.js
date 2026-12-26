// Fray Auto-Update Framework — zero-dependency manifest & GitHub Releases updater
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { app, shell } = require('electron');

const DEFAULT_GITHUB_REPO = 'coolcoder2211/fray';

function parseSemver(v) {
  const clean = String(v || '0.0.0').trim().replace(/^v/i, '');
  const [core, pre = ''] = clean.split('-');
  const [maj = 0, min = 0, pat = 0] = core.split('.').map((n) => parseInt(n, 10) || 0);
  return { maj, min, pat, pre };
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (pa.maj !== pb.maj) return pa.maj - pb.maj;
  if (pa.min !== pb.min) return pa.min - pb.min;
  if (pa.pat !== pb.pat) return pa.pat - pb.pat;
  if (pa.pre && !pb.pre) return -1;
  if (!pa.pre && pb.pre) return 1;
  return pa.pre.localeCompare(pb.pre);
}

function platformKey() {
  if (process.platform === 'darwin') return process.arch === 'arm64' ? 'darwin-arm64' : 'darwin-x64';
  if (process.platform === 'win32') return 'win32';
  return 'linux';
}

function createUpdater({ getSettings, broadcast }) {
  const currentVersion = (() => {
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
      return pkg.version || app.getVersion() || '1.0.0';
    } catch {
      return app.getVersion() || '1.0.0';
    }
  })();

  let state = {
    status: 'idle', // idle | checking | up-to-date | available | downloading | downloaded | error
    currentVersion,
    latestVersion: currentVersion,
    channel: 'stable',
    notes: '',
    releasedAt: '',
    downloadUrl: '',
    sha256: '',
    progress: 0,
    downloadedPath: '',
    checkedAt: 0,
    error: '',
  };

  let downloadCtrl = null;
  let timer = null;

  const emit = () => broadcast?.('updater:status', { ...state });
  const setState = (patch) => {
    state = { ...state, ...patch };
    emit();
    return { ...state };
  };

  function getUpdateConfig() {
    const u = getSettings?.()?.updates || {};
    return {
      autoCheck: u.autoCheck !== false,
      channel: u.channel === 'beta' ? 'beta' : 'stable',
      githubRepo: String(u.githubRepo || DEFAULT_GITHUB_REPO).trim(),
    };
  }

  async function fetchFromGitHub(repo) {
    const cleanRepo = repo.replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
    if (!/^[^/]+\/[^/]+$/.test(cleanRepo)) throw new Error('Invalid GitHub repo');
    const r = await fetch(`https://api.github.com/repos/${cleanRepo}/releases/latest`, {
      headers: { 'User-Agent': `FrayBrowser/${currentVersion}`, Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(7000),
    });
    if (!r.ok) throw new Error(`GitHub HTTP ${r.status}`);
    const j = await r.json();
    const version = String(j.tag_name || j.name || '').trim().replace(/^v/i, '');
    const assets = Array.isArray(j.assets) ? j.assets : [];
    const ext = process.platform === 'darwin' ? /\.dmg$/i : process.platform === 'win32' ? /\.exe$/i : /\.AppImage$/i;
    const asset = assets.find((a) => ext.test(a.name || '')) || assets[0];
    return {
      version,
      channel: j.prerelease ? 'beta' : 'stable',
      notes: String(j.body || '').trim(),
      releasedAt: String(j.published_at || '').slice(0, 10),
      downloadUrl: asset?.browser_download_url || j.html_url || '',
      sha256: '',
    };
  }

  async function checkForUpdates({ silent = false } = {}) {
    if (state.status === 'checking' || state.status === 'downloading') return { ...state };
    const cfg = getUpdateConfig();
    setState({ status: 'checking', channel: cfg.channel, error: '' });

    if (!cfg.githubRepo) {
      return setState({
        status: 'up-to-date',
        checkedAt: Date.now(),
        error: '',
      });
    }

    let manifest = null;
    let lastErr = '';
    try {
      manifest = await fetchFromGitHub(cfg.githubRepo);
    } catch (e) {
      lastErr = String(e.message || e);
    }

    if (!manifest) {
      return setState({
        status: silent ? 'idle' : 'error',
        checkedAt: Date.now(),
        error: silent ? '' : `Could not check for updates (${lastErr || 'offline'}).`,
      });
    }

    const isNewer = compareSemver(manifest.version, currentVersion) > 0;
    return setState({
      status: isNewer ? 'available' : 'up-to-date',
      latestVersion: manifest.version,
      channel: manifest.channel || cfg.channel,
      notes: manifest.notes,
      releasedAt: manifest.releasedAt,
      downloadUrl: manifest.downloadUrl,
      sha256: manifest.sha256,
      checkedAt: Date.now(),
      error: '',
    });
  }

  async function downloadUpdate() {
    const url = state.downloadUrl;
    if (!url || !/^https?:\/\//i.test(url)) {
      return setState({ status: 'error', error: 'No valid update download URL available yet.' });
    }
    const isBinary = /\.(dmg|zip|exe|msi|AppImage|pkg)(\?.*)?$/i.test(url);
    if (!isBinary) {
      shell.openExternal(url);
      return { ...state, openedExternal: true };
    }

    if (downloadCtrl) { try { downloadCtrl.abort(); } catch { /* ignore */ } }
    downloadCtrl = new AbortController();
    setState({ status: 'downloading', progress: 1, error: '', downloadedPath: '' });

    const fileName = path.basename(new URL(url).pathname) || `Fray-${state.latestVersion}.dmg`;
    const dest = path.join(app.getPath('downloads'), fileName);

    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': `FrayBrowser/${currentVersion}` },
        redirect: 'follow',
        signal: downloadCtrl.signal,
      });
      if (!r.ok) throw new Error(`Download failed (HTTP ${r.status})`);
      const total = Number(r.headers.get('content-length') || 0);
      const ws = fs.createWriteStream(dest);
      const hash = state.sha256 ? crypto.createHash('sha256') : null;
      const reader = r.body.getReader();
      let received = 0;
      let lastPct = 1;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const buf = Buffer.from(value);
        ws.write(buf);
        if (hash) hash.update(buf);
        received += buf.length;
        const pct = total ? Math.min(99, Math.max(1, Math.round((received / total) * 100))) : 50;
        if (pct !== lastPct) {
          lastPct = pct;
          setState({ progress: pct });
        }
      }
      await new Promise((resolve, reject) => { ws.on('finish', resolve); ws.on('error', reject); ws.end(); });

      if (hash && state.sha256) {
        const got = hash.digest('hex').toLowerCase();
        if (got !== state.sha256.toLowerCase()) {
          try { fs.unlinkSync(dest); } catch { /* ignore */ }
          throw new Error('Downloaded installer failed SHA-256 integrity verification.');
        }
      }

      return setState({ status: 'downloaded', progress: 100, downloadedPath: dest, error: '' });
    } catch (err) {
      try { if (fs.existsSync(dest)) fs.unlinkSync(dest); } catch { /* ignore */ }
      if (err?.name === 'AbortError') return setState({ status: 'available', progress: 0 });
      return setState({ status: 'error', progress: 0, error: String(err.message || err) });
    } finally {
      downloadCtrl = null;
    }
  }

  async function installUpdate() {
    if (state.downloadedPath && fs.existsSync(state.downloadedPath)) {
      const err = await shell.openPath(state.downloadedPath);
      if (err) shell.showItemInFolder(state.downloadedPath);
      return { ok: true, path: state.downloadedPath };
    }
    if (state.downloadUrl) {
      shell.openExternal(state.downloadUrl);
      return { ok: true, external: true };
    }
    return { ok: false, error: 'No update downloaded yet.' };
  }

  function startAutoCheck() {
    if (timer) clearInterval(timer);
    setTimeout(() => {
      if (getUpdateConfig().autoCheck) checkForUpdates({ silent: true }).catch(() => {});
    }, 10000);
    timer = setInterval(() => {
      if (getUpdateConfig().autoCheck) checkForUpdates({ silent: true }).catch(() => {});
    }, 4 * 60 * 60 * 1000);
  }

  return {
    getStatus: () => ({ ...state }),
    checkForUpdates,
    downloadUpdate,
    installUpdate,
    startAutoCheck,
  };
}

module.exports = { createUpdater, compareSemver, DEFAULT_GITHUB_REPO };
