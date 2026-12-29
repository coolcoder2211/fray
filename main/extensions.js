// Flux Chrome Extension Engine — unpacked folders, .crx/.zip files, and direct Chrome Web Store install
'use strict';
const { BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function extractExtensionId(input) {
  const s = String(input || '').trim();
  if (/^[a-p]{32}$/i.test(s)) return s.toLowerCase();
  const m = s.match(/\/([a-p]{32})(?:[/?#]|$)/i);
  return m ? m[1].toLowerCase() : null;
}

// Converts a CRX2 or CRX3 buffer into a standard ZIP buffer by slicing past the CRX header.
function crxToZip(buf) {
  if (buf[0] === 0x50 && buf[1] === 0x4b) return buf; // Already a ZIP
  if (buf.toString('utf8', 0, 4) !== 'Cr24') throw new Error('Invalid CRX archive header');
  const version = buf.readUInt32LE(4);
  if (version === 3) {
    const headerLen = buf.readUInt32LE(8);
    return buf.subarray(12 + headerLen);
  }
  if (version === 2) {
    const pubLen = buf.readUInt32LE(8);
    const sigLen = buf.readUInt32LE(12);
    return buf.subarray(16 + pubLen + sigLen);
  }
  throw new Error(`Unsupported CRX version ${version}`);
}

function unzipArchive(zipFile, destDir) {
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });
  if (process.platform === 'darwin') {
    execFileSync('/usr/bin/ditto', ['-x', '-k', zipFile, destDir]);
  } else if (process.platform === 'win32') {
    const safeZip = String(zipFile).replace(/'/g, "''");
    const safeDest = String(destDir).replace(/'/g, "''");
    execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', `Expand-Archive -Force -LiteralPath '${safeZip}' -DestinationPath '${safeDest}'`], { windowsHide: true });
  } else {
    execFileSync('unzip', ['-q', '-o', zipFile, '-d', destDir]);
  }
}

function readManifestMeta(extDir, ext, storeId = null) {
  let mf = {};
  try { mf = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8')); } catch { /* */ }
  const action = mf.action || mf.browser_action || mf.page_action || {};
  const popup = action.default_popup || '';
  const options = mf.options_page || mf.options_ui?.page || '';
  const icons = mf.icons || action.default_icon || {};
  const iconRel = typeof icons === 'string' ? icons : (icons['128'] || icons['48'] || icons['32'] || icons['16'] || '');
  let iconData = null;
  if (iconRel) {
    try {
      const p = path.join(extDir, iconRel);
      if (fs.existsSync(p)) {
        const extName = path.extname(p).slice(1).toLowerCase() || 'png';
        const mime = extName === 'svg' ? 'image/svg+xml' : `image/${extName}`;
        iconData = `data:${mime};base64,${fs.readFileSync(p).toString('base64')}`;
      }
    } catch { /* */ }
  }
  // Resolve __MSG_...__ localized extension names
  let name = ext?.name || mf.name || path.basename(extDir);
  if (/^__MSG_(.+)__$/.test(name)) {
    const key = name.match(/^__MSG_(.+)__$/)[1];
    const loc = mf.default_locale || 'en';
    for (const candidate of [loc, 'en', 'en_US']) {
      try {
        const msgs = JSON.parse(fs.readFileSync(path.join(extDir, '_locales', candidate, 'messages.json'), 'utf8'));
        const found = msgs[key]?.message || Object.entries(msgs).find(([k]) => k.toLowerCase() === key.toLowerCase())?.[1]?.message;
        if (found) { name = found; break; }
      } catch { /* */ }
    }
  }
  const base = path.basename(extDir);
  const resolvedStoreId = storeId || (/^[a-p]{32}$/i.test(base) ? base.toLowerCase() : null);
  return {
    id: ext.id,
    storeId: resolvedStoreId,
    name,
    version: ext.version || mf.version || '1.0',
    description: /^__MSG_/.test(mf.description || '') ? '' : (mf.description || ''),
    dir: extDir,
    popup: popup ? `chrome-extension://${ext.id}/${popup.replace(/^\//, '')}` : null,
    options: options ? `chrome-extension://${ext.id}/${options.replace(/^\//, '')}` : null,
    icon: iconData,
  };
}

function createExtensionManager(dataDir, getSession, chromeVersion) {
  const extRoot = path.join(dataDir, 'Extensions');
  const regFile = path.join(dataDir, 'extensions.json');
  fs.mkdirSync(extRoot, { recursive: true });
  const loaded = new Map(); // extId -> meta

  function readRegistry() {
    try { return JSON.parse(fs.readFileSync(regFile, 'utf8')); } catch { return { dirs: [] }; }
  }
  function saveRegistry(dirs) {
    fs.writeFileSync(regFile, JSON.stringify({ dirs: [...new Set(dirs)] }), 'utf8');
  }

  async function loadDir(dir, persist = true, storeId = null) {
    if (!fs.existsSync(path.join(dir, 'manifest.json'))) {
      throw new Error('No manifest.json found in extension folder.');
    }
    const ses = getSession();
    const loader = ses.extensions ? ses.extensions.loadExtension.bind(ses.extensions) : ses.loadExtension.bind(ses);
    const ext = await loader(dir, { allowFileAccess: true });
    const meta = readManifestMeta(dir, ext, storeId);
    loaded.set(ext.id, meta);
    if (persist) {
      const reg = readRegistry();
      saveRegistry([...(reg.dirs || []), dir]);
    }
    return meta;
  }

  async function restoreAll() {
    const reg = readRegistry();
    const validDirs = [];
    for (const dir of reg.dirs || []) {
      try {
        if (fs.existsSync(path.join(dir, 'manifest.json'))) {
          await loadDir(dir, false);
          validDirs.push(dir);
        }
      } catch (e) {
        console.warn('Failed to load extension at', dir, e.message);
      }
    }
    saveRegistry(validDirs);
  }

  async function downloadCrx(cwsId) {
    const os = process.platform === 'darwin' ? 'mac' : process.platform === 'win32' ? 'win' : 'linux';
    const arch = process.arch === 'arm64' ? 'arm64' : 'x86-64';
    const versions = [chromeVersion, '134.0.0.0'];
    const ua = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${(chromeVersion || '134.0.0.0').split('.')[0]}.0.0.0 Safari/537.36`;
    let lastStatus = 0;
    for (const ver of versions) {
      const crxUrl = `https://clients2.google.com/service/update2/crx?response=redirect&prod=chromecrx&prodchannel=unknown&prodversion=${encodeURIComponent(ver)}&os=${os}&arch=${arch}&nacl_arch=arm&acceptformat=crx2,crx3&x=id%3D${cwsId}%26installsource%3Dondemand%26uc`;
      const res = await fetch(crxUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': ua },
        signal: AbortSignal.timeout(25000),
      });
      lastStatus = res.status;
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length >= 64) return buf;
      }
    }
    throw new Error(`Chrome Web Store download failed (HTTP ${lastStatus || 'network error'}).`);
  }

  async function installFromWebStore(idOrUrl) {
    const cwsId = extractExtensionId(idOrUrl);
    if (!cwsId) throw new Error('Enter a valid Chrome Web Store URL or 32-character extension ID.');
    // If already installed by storeId, return existing
    for (const m of loaded.values()) {
      if (m.id === cwsId || m.storeId === cwsId) return m;
    }
    const buf = await downloadCrx(cwsId);
    const zipBuf = crxToZip(buf);
    const tmpZip = path.join(extRoot, `${cwsId}.zip`);
    const destDir = path.join(extRoot, cwsId);
    fs.writeFileSync(tmpZip, zipBuf);
    try {
      unzipArchive(tmpZip, destDir);
    } finally {
      fs.rmSync(tmpZip, { force: true });
    }
    return loadDir(destDir, true, cwsId);
  }

  async function installArchiveFile(filePath) {
    const buf = fs.readFileSync(filePath);
    const zipBuf = filePath.toLowerCase().endsWith('.crx') ? crxToZip(buf) : buf;
    const slug = `${path.basename(filePath, path.extname(filePath)).replace(/[^a-z0-9_-]/gi, '_')}_${Date.now().toString(36)}`;
    const tmpZip = path.join(extRoot, `${slug}.zip`);
    const destDir = path.join(extRoot, slug);
    fs.writeFileSync(tmpZip, zipBuf);
    try {
      unzipArchive(tmpZip, destDir);
    } finally {
      fs.rmSync(tmpZip, { force: true });
    }
    return loadDir(destDir, true);
  }

  async function remove(extIdOrStoreId) {
    let meta = loaded.get(extIdOrStoreId);
    if (!meta) {
      meta = [...loaded.values()].find((m) => m.storeId === extIdOrStoreId);
    }
    const actualId = meta ? meta.id : extIdOrStoreId;
    const ses = getSession();
    try {
      if (ses.extensions?.removeExtension) ses.extensions.removeExtension(actualId);
      else if (ses.removeExtension) ses.removeExtension(actualId);
    } catch { /* */ }
    loaded.delete(actualId);
    if (meta) {
      const reg = readRegistry();
      saveRegistry((reg.dirs || []).filter((d) => d !== meta.dir));
      if (meta.dir.startsWith(extRoot)) {
        fs.rmSync(meta.dir, { recursive: true, force: true });
      }
    }
    return true;
  }

  let popupWin = null;
  function openPopup(extId, parentWin, partition) {
    const meta = loaded.get(extId) || [...loaded.values()].find((m) => m.storeId === extId);
    if (!meta || !meta.popup) return false;
    if (popupWin && !popupWin.isDestroyed()) popupWin.close();
    popupWin = new BrowserWindow({
      width: 440,
      height: 580,
      parent: parentWin || undefined,
      title: meta.name,
      resizable: true,
      minimizable: false,
      maximizable: true,
      autoHideMenuBar: true,
      backgroundColor: '#141416',
      webPreferences: {
        session: getSession(),
        contextIsolation: true,
        sandbox: true,
      },
    });
    popupWin.loadURL(meta.popup).catch(() => {});
    return true;
  }

  return {
    list: () => [...loaded.values()],
    restoreAll,
    loadDir,
    installFromWebStore,
    installArchiveFile,
    remove,
    openPopup,
    extractExtensionId,
  };
}

module.exports = { createExtensionManager, extractExtensionId };
