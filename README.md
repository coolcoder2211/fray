<div align="center">

# Fray Browser

**An open-source, hackable desktop browser for macOS (Apple Silicon) & Windows 10/11.**

Built on **Electron 39 / Chromium 142** with a **zero-framework vanilla JS & CSS shell** — no Webpack bundle, no obfuscated binaries, no telemetry, and full Chrome Web Store extension support.

[Website](https://fraybrowser.github.io/) · [macOS Apple Silicon DMG](https://github.com/coolcoder2211/fray/releases/download/v1.0.0/Fray-1.0.0-arm64.dmg) · [Windows x64 Installer](https://github.com/coolcoder2211/fray/releases/download/v1.0.0/Fray-Setup-1.0.0-x64.exe) · [Benchmarks](https://fraybrowser.github.io/lightweight-mac-browser) · [Changelog](https://fraybrowser.github.io/changelog)

<br />

<a href="https://fraybrowser.github.io/">
  <img src="https://fraybrowser.github.io/light-arctic.jpg" alt="Fray Browser running on macOS" width="880" />
</a>

</div>

---

## Screenshots & Live Demos

| Arctic Light & Vertical Sidebar | Multi-AI Sidebar + Local Ollama |
| :---: | :---: |
| ![Fray Browser Arctic Light](https://fraybrowser.github.io/light-arctic.jpg) | ![Multi-AI Sidebar](https://fraybrowser.github.io/light-ai-sidebar.jpg) |

| Fray Shield (Ad, Tracker & Port-Scan Defense) | Wali AI Agent (Closed Beta) |
| :---: | :---: |
| ![Fray Shield](https://fraybrowser.github.io/light-shield.jpg) | ![Wali AI Agent](https://fraybrowser.github.io/light-wali-poster.jpg) |

| AI Theme Architect & Homescreen Studio | Command Palette (`⌘K` / `Ctrl+K`) |
| :---: | :---: |
| ![AI Theme Architect](https://fraybrowser.github.io/light-theme-architect.jpg) | ![Command Palette](https://fraybrowser.github.io/light-palette.jpg) |

> Watch full 60fps looping video captures of the live backdrops and Wali AI workflow on the [official site](https://fraybrowser.github.io/).

---

## What Makes Fray Different?

Fray is intentionally **not** a thin `WKWebView` wrapper and **not** a closed-source Chromium fork that takes 6 hours to compile:

1. **Chromium 142 Engine + Zero-Framework Vanilla UI Shell**
   - Uses Electron 39 (Chromium 142) instead of macOS `WKWebView`, which unlocks **real Chrome Web Store `.crx` extensions**, **network-level `webRequest` ad/tracker/port-scan blocking**, **hardware-accelerated WebGL/Canvas**, and **native cross-platform macOS + Windows support**.
   - The entire browser chrome (`src/shell/`) and internal pages (`src/pages/`) are written in **plain, unminified JavaScript & CSS** — zero React/Next/bundler overhead, instant startup, and every single line of code is directly readable right here in this repository.
2. **Deep Customization & Browser Morph**
   - **Browser Morph:** Switch Fray's entire chrome layout in one click between **Fray** (vertical sidebar + floating frame), **Google Chrome** (curved connected top tabs + pill omnibox), **Opera** (left vertical icon rail + crimson top tabs), **Microsoft Edge** (Fluent Mica + rounded frame), and **Apple Safari** (unified glass top toolbar + full-width bottom tab strip).
   - **Homescreen Studio & Theme Studio:** 20 live 60fps Canvas backdrops, custom MP4/WebM wallpapers, drag-reorderable Bento widgets, plain-English **AI Theme Architect**, and shareable `.fraymod` presets.
3. **Real Network-Level Security & Local Vault**
   - **Fray Shield ([`main/main.js`](main/main.js), [`main/adblock.js`](main/adblock.js)):** Blocks ad/tracker networks, strips tracking query parameters (`fbclid`, `gclid`, `utm_*`), upgrades HTTP to HTTPS, trims cross-origin `Referer` headers to origin-only, and blocks public sites from port-scanning `localhost` / LAN IPs.
   - **Local Password Vault ([`main/vault.js`](main/vault.js)):** Encrypted locally on disk with **AES-256-GCM** and protected by a salted `scrypt` **Custom PIN** and **macOS Touch ID** (`systemPreferences.promptTouchID`). Nothing leaves your machine unless you opt into cloud sync.
4. **Multi-AI Sidebar & Local Ollama Without Lock-In**
   - Keep **ChatGPT, Claude, Gemini, Perplexity, Grok, DeepSeek**, or **100% private local Ollama** side-by-side (`⌘E` / `Ctrl+E`), plus **Wali AI** (`fray://wali`) for parallel search and optional background browser actions that pause before sensitive actions.

---

## Architecture Overview

Fray uses Electron's multi-process security model with strict context isolation and sandboxed preloads:

```
┌──────────────────────────────────────────────────────────────────────┐
│  Main Process (main/) — Node.js + Electron 39 / Chromium 142         │
│  ├── main.js           Window lifecycle, fray:// protocol, IPC,      │
│  │                     Fray Shield webRequest hooks, --smoke-test    │
│  ├── adblock.js        Domain/URL ad, tracker & cryptominer filter   │
│  ├── vault.js          AES-256-GCM local vault, scrypt PIN, Touch ID │
│  ├── extensions.js     Chrome Web Store CRX downloader & loader      │
│  ├── flux-agent.js     Wali AI engine (Ollama/cloud + tool calls)    │
│  ├── theme-ai.js       Natural-language theme generator              │
│  ├── brain.js          Local workspace & AI memory store             │
│  └── updater.js        GitHub Releases update checker                │
├──────────────────────────────────────────────────────────────────────┤
│  Sandboxed Preload Bridges                                           │
│  ├── preload-shell.js  Typed IPC bridge for the browser chrome       │
│  └── preload-page.js   Scoped bridge for fray:// internal pages      │
├──────────────────────────────────────────────────────────────────────┤
│  Renderer — Zero-Framework Vanilla JS & CSS (src/)                   │
│  ├── shell/            Sidebar, horizontal/morph tab bars, palette,  │
│  │                     side panels, studio engine, downloads popover │
│  └── pages/            fray://home, fray://settings, fray://error    │
└──────────────────────────────────────────────────────────────────────┘
```

### Key Codebase Files to Inspect

| Path | Responsibility |
| :--- | :--- |
| [`main/main.js`](main/main.js) | App bootstrap, `fray://` protocol handler, Fray Shield `webRequest` pipeline, IPC handlers, automated `--smoke-test` |
| [`main/vault.js`](main/vault.js) | AES-256-GCM encrypted password vault, salted `scrypt` PIN verification, macOS Touch ID unlock |
| [`main/adblock.js`](main/adblock.js) & [`main/blocklist.js`](main/blocklist.js) | Network ad, tracker, phishing, and cryptominer blocking rules |
| [`main/extensions.js`](main/extensions.js) | Unpacked & Chrome Web Store `.crx` extension installer |
| [`main/flux-agent.js`](main/flux-agent.js) | Wali AI agent orchestration, parallel web search, Ollama & cloud providers |
| [`src/shell/js/studio.js`](src/shell/js/studio.js) & [`src/shell/shell.css`](src/shell/shell.css) | Browser Morph (Chrome/Opera/Edge/Safari/Fray), themes, shaders, and chrome styling |
| [`src/pages/home/`](src/pages/home/) | Homescreen Studio, 20 Canvas backdrops (`bg.js`), and interactive Bento widgets |
| [`scripts/benchmark-m2.js`](scripts/benchmark-m2.js) | Reproducible Apple Silicon RAM/CPU/GPU/disk benchmark script |

---

## Minimal Build & Run Guide

### Prerequisites
- **Node.js 20+** and **npm**
- **macOS 13+** (Apple Silicon `arm64`) or **Windows 10/11** (`x64`)

### 1. Run from Source (30 seconds)
```bash
git clone https://github.com/coolcoder2211/fray.git
cd fray
npm install
npm start
```

### 2. Run the Automated Smoke Test
Every CI build runs Fray's built-in smoke test (verifying shell boot, platform shortcuts, mixed-case `webRequest` header handling, and 302 redirects with zero console errors):
```bash
npx electron . --smoke-test
# Expected output: SMOKE_TEST_PASS {"platform":...,"webRequestOk":true,...,"errors":[]}
```

### 3. Build Native Installers Locally
```bash
# macOS Apple Silicon (.dmg + signed Fray.app)
npx electron-builder --mac dmg --arm64 --publish never

# Windows 10/11 64-bit NSIS installer (.exe)
npx electron-builder --win nsis --x64 --publish never
```

---

## Release Transparency, Signing & Verification

All downloadable installers in [GitHub Releases](https://github.com/coolcoder2211/fray/releases) are built **publicly from this repository** by GitHub Actions (inspect the exact build recipes in [`.github/workflows/build-release.yml`](.github/workflows/build-release.yml) and [`.github/workflows/build-windows.yml`](.github/workflows/build-windows.yml)) and gated on `SMOKE_TEST_PASS`:

- **macOS (`Fray-1.0.0-arm64.dmg`):** Built on GitHub's `macos-15` runner and **ad-hoc signed** (`codesign --force --deep --sign -` + verified with `codesign --verify --deep --strict`). Because Fray is an independent free open-source project without a paid Apple Developer ID notarization certificate yet, macOS Gatekeeper may ask for one-time approval on first launch (**System Settings → Privacy & Security → Open Anyway**, or `xattr -cr /Applications/Fray.app`).
- **Windows (`Fray-Setup-1.0.0-x64.exe`):** Built and smoke-tested on GitHub's `windows-latest` runner with a published `.sha256` checksum alongside the installer.

### Install Options
- **macOS Direct DMG:** Download [`Fray-1.0.0-arm64.dmg`](https://github.com/coolcoder2211/fray/releases/download/v1.0.0/Fray-1.0.0-arm64.dmg) and drag `Fray.app` to Applications.
- **macOS Homebrew:**
  ```bash
  brew install --cask --no-quarantine coolcoder2211/fray/fray
  ```
- **Windows 10/11:** Download [`Fray-Setup-1.0.0-x64.exe`](https://github.com/coolcoder2211/fray/releases/download/v1.0.0/Fray-Setup-1.0.0-x64.exe).

---

## Verified Apple M2 Benchmarks (10 Identical Live Tabs)

Measured side-by-side on the same Apple M2 Mac (`macOS 26.5`) with isolated clean profiles across the exact same 10 live URLs. Re-run yourself with [`scripts/benchmark-m2.js`](scripts/benchmark-m2.js):

| Metric | **Fray Browser** | Google Chrome | Opera GX (`v142.0`) |
| :--- | :--- | :--- | :--- |
| **Installed Disk Size** | **~215 MB** *(~97 MB DMG)* | 1.50 GB *(1,503 MB)* | 376 MB |
| **Idle RAM (10 live tabs)** | **1.84 GB** *(1,838 MB RSS)* | 2.36 GB *(2,355 MB)* | 3.32 GB *(3,322 MB)* |
| **Idle CPU %** | **3.6% CPU** *(0.6% at rest)* | 5.9% CPU | 11.4% CPU |
| **Idle GPU Helper %** | **< 1% GPU** *(0.0% settled)* | 3.1% GPU | 3.7% GPU |
| **Active Processes** | **16 processes** | 20 processes | 22 processes |

---

## Goals & Roadmap

### Project Goals
- **Own your browser:** Zero telemetry, zero mandatory accounts, local-first storage, and 100% readable source code.
- **Adapt to any workflow:** Move effortlessly between Arc/Zen-style vertical workspaces and classic Chrome, Opera, Edge, or Safari layouts without switching browsers.
- **Stay fast & inspectable:** Keep the UI layer framework-free so contributors can open any file, edit it, and run `npm start` immediately.

### Roadmap
- [x] macOS Apple Silicon (`arm64`) CI builds with automated `--smoke-test` gate
- [x] Windows 10/11 (`x64`) NSIS installer + native CI smoke tests
- [x] Local AES-256-GCM Password Vault with Custom PIN & macOS Touch ID
- [x] Browser Morph (Fray, Google Chrome, Opera, Microsoft Edge, Apple Safari)
- [x] Homescreen Studio V2 (20 live Canvas backdrops, Bento widgets, saved looks)
- [ ] Apple Developer ID signing & notarization (zero Gatekeeper prompt on macOS)
- [ ] Linux `.AppImage` / `.deb` CI builds
- [ ] Expanded Chrome Extension Manifest V3 API coverage (`chrome.tabs`, `chrome.storage.sync`)
- [ ] End-to-end encrypted optional self-hosted sync

---

## Contributing & Security

- **Report a bug or request a feature:** [Open an issue](https://github.com/coolcoder2211/fray/issues)
- **Security policy & architecture details:** See [`SECURITY.md`](SECURITY.md)
- **License:** Mozilla Public License 2.0 (`MPL-2.0`)
