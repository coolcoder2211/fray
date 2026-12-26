// Generates build/icon.png (1024x1024) from the Flux vector mark using Electron's offscreen renderer.
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'build');
fs.mkdirSync(OUT, { recursive: true });

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#27272a"/>
      <stop offset="1" stop-color="#111113"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#g)" stroke="rgba(255,255,255,0.16)" stroke-width="1.2"/>
  <path d="M22 46V24.5C22 19.5 25.5 17 30.5 17H43" fill="none" stroke="#f5f5f7" stroke-width="5.2" stroke-linecap="round"/>
  <path d="M22 33.5c4.5-3.2 9-3.2 13.5 0s8.2 3.2 11.5 0" fill="none" stroke="#a1a1aa" stroke-width="4.4" stroke-linecap="round"/>
</svg>`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1024, height: 1024, show: false, transparent: true, frame: false,
    webPreferences: { offscreen: true },
  });
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html><style>html,body{margin:0;width:1024px;height:1024px;background:transparent;overflow:hidden}</style>${SVG}`)}`);
  await new Promise((r) => setTimeout(r, 200));
  const img = await win.webContents.capturePage({ x: 0, y: 0, width: 1024, height: 1024 });
  fs.writeFileSync(path.join(OUT, 'icon.png'), img.toPNG());
  console.log('Wrote build/icon.png');
  app.quit();
});
