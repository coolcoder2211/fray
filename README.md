<div align="center">

# Fray Browser

**The open-source macOS browser you actually own.**

Lightweight, fast, and 100% open source (`MPL-2.0`) for Apple Silicon Macs — with native ad & port-scan defense, flexible Left/Right/Top layouts, 14 live 60fps backdrops, and a Multi-AI Sidebar with local Ollama support.

[Website](https://fraybrowser.github.io/) · [Download macOS DMG](https://github.com/coolcoder2211/fray/releases/download/v1.0.0/Fray-1.0.0-arm64.dmg) · [Arc Alternative](https://fraybrowser.github.io/arc-alternative) · [AI Browser for Mac](https://fraybrowser.github.io/ai-browser-mac) · [Apple M2 Benchmarks](https://fraybrowser.github.io/lightweight-mac-browser) · [Changelog](https://fraybrowser.github.io/changelog)

<br />

<a href="https://fraybrowser.github.io/">
  <img src="https://fraybrowser.github.io/light-arctic.jpg" alt="Fray Browser running in Arctic Silk Light Mode on macOS" width="880" />
</a>

</div>

---

## Why Fray Browser?

- **100% Open Source & Free Forever (`MPL-2.0`)** — Zero paywalls, zero required accounts, and **0 bytes of telemetry**.
- **Flexible Layouts & 60fps Customization** — Switch between **Left Sidebar**, **Right Rail**, or **Horizontal Top Tabs** in one click, choose from **14 live 60fps backdrops** or custom MP4 videos, redesign Fray in plain English with **AI Theme Architect**, and export setups as `.fraymod` files.
- **Hardened Security by Default (Fray Shield)** — Native network ad & tracker blocking, **Local Network Port-Scan Blocker** (stops public sites from probing `127.0.0.1` / LAN), **Phishing & Cryptominer Shield**, **WebRTC IP Leak & Fingerprint Guard**, Always-HTTPS upgrades, cross-site referrer trimming, and live URL tracker stripping (`fbclid`, `gclid`, `utm_*`).
- **Multi-AI Sidebar (`⌘E`) Without Vendor Lock-In** — Keep **ChatGPT, Claude, Gemini, Perplexity, Grok, DeepSeek**, or **100% private local Ollama** beside any webpage, attach page text with `+ Text`, or compare models with **Broadcast**.
- **Built-in Everyday Tools** — Chrome Web Store extensions, Command Palette (`⌘K`), Split View (`⌘\`), Glance Previews (`⌥+Click`), Container Tabs, Chrome-style Downloads popover, Screenshot Annotator & Designer X-Ray, Ambient Focus Audio with Auto-Duck, and live RAM/CPU/Network limiters.

---

## Verified Apple M2 Benchmarks (10 Identical Live Tabs)

Measured side-by-side on the same Apple M2 Mac (`macOS 26.5`) with isolated clean profiles across the exact same 10 live URLs. Re-run yourself with [`scripts/benchmark-m2.js`](https://github.com/coolcoder2211/fray/blob/main/scripts/benchmark-m2.js):

| Metric | **Fray Browser** | Google Chrome | Opera GX (`v142.0`) |
| :--- | :--- | :--- | :--- |
| **Installed Disk Size** | **~215 MB** *(~107 MB DMG)* | 1.50 GB *(1,503 MB)* | 376 MB |
| **Idle RAM (10 live tabs)** | **1.84 GB** *(1,838 MB RSS)* | 2.36 GB *(2,355 MB)* | 3.32 GB *(3,322 MB)* |
| **Idle CPU %** | **3.6% CPU** *(0.6% at rest)* | 5.9% CPU | 11.4% CPU |
| **Idle GPU Helper %** | **< 1% GPU** *(0.0% settled)* | 3.1% GPU | 3.7% GPU |
| **Active Processes** | **16 processes** | 20 processes | 22 processes |

---

## Install on macOS (Apple Silicon)

### 1. Direct macOS DMG (Recommended)
1. Download [`Fray-1.0.0-arm64.dmg`](https://github.com/coolcoder2211/fray/releases/download/v1.0.0/Fray-1.0.0-arm64.dmg) from [GitHub Releases](https://github.com/coolcoder2211/fray/releases).
2. Drag **Fray.app** into your **Applications** folder.
3. On first launch, if macOS displays a Gatekeeper warning (independent open-source release without paid Apple notarization yet), open **System Settings → Privacy & Security → Open Anyway** once.

### 2. Homebrew
```bash
brew install --cask --no-quarantine coolcoder2211/fray/fray
```

### 3. Build from Source
```bash
git clone https://github.com/coolcoder2211/fray.git
cd fray
npm install
npm start
```

---

## Links & Documentation
- **Official Website:** https://fraybrowser.github.io/
- **Open-Source Arc Alternative for Mac:** https://fraybrowser.github.io/arc-alternative
- **AI Browser for macOS with Ollama:** https://fraybrowser.github.io/ai-browser-mac
- **Apple Silicon M2 Benchmarks:** https://fraybrowser.github.io/lightweight-mac-browser
- **Changelog:** https://fraybrowser.github.io/changelog
- **Homebrew Tap:** https://github.com/coolcoder2211/homebrew-fray
- **Request a Feature:** https://github.com/coolcoder2211/fray/issues/new?labels=enhancement&title=%5BFeature%20Request%5D%20

## License
Licensed under the **Mozilla Public License 2.0 (MPL-2.0)**.
