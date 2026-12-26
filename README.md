# Flux Browser

**Flux** is a sleek, macOS-native, AI-powered desktop browser built on Electron and Chromium — designed for effortless customization, privacy, speed, and local open-source autonomy.

---

## Highlights

- **Vertical & Horizontal Tab Layouts:** Arc-clean vertical sidebar with Workspaces, Favorites dock, and single-strip collapsible Tab Groups (`⌥⌘G`), plus an instant toggle to Horizontal Top Tabs.
- **Flux Autonomous AI + Shared Brain (`⌥⌘B`):**
  - **Dedicated Live Agent Browser:** Runs in an isolated Chromium session (`persist:flux-agent`) so Flux can search, navigate, click, type, scroll, inspect pages, and complete multi-step missions live.
  - **100% Free Local Open-Source Models (Zero API Keys):** Built-in local Ollama / LM Studio Model Hub with 1-click engine setup and curated open-weight models (`Qwen 3`, `Gemma 3 Vision`, `DeepSeek R1`, `Llama 3.1`, `Qwen 2.5 Coder`).
  - **Selective Account Vault:** Grant or revoke specific logged-in websites from your profile to Flux in one click.
  - **Shared AI Brain (`Memory` tab):** Cross-model persistent memory database shared across Flux Autonomous AI and the Web AI sidebar (`⌘E`).
- **Flux Studio (`⌥⌘S`):** 5-tab real-time customization suite (`Theme` · `Chrome` · `FX` · `Sound` · `System`) featuring 12 full skins, custom surface colors, tab/URL bar styles, toolbar visibility toggles, live GPU web shaders, Force Dark Pages, live Shell & Page Custom CSS editors, `.fluxmod` bundles, animated & live video wallpapers, 4 procedural Web Audio sound packs + adaptive music ducking, live RAM/CPU/Network Limiter, Hot Tabs Killer, and Panic Button (`⌘⇧X` / `F12`).
- **Chrome Extensions & Autofill Vault:** Install extensions from the Chrome Web Store, `.crx`/`.zip`, or unpacked folders; macOS Keychain-encrypted Password Vault with **Built-in 2FA (TOTP) Authenticator**, Addresses, Cards, and CSV import.
- **Privacy & Profiles:** Built-in **Flux Shield** ad & tracker blocker, clean URL copy, Reader Mode (`⌥⌘R`), Split View (`⌘\`), Glance previews (`⌥+Click`), Floating Mini-Browser, Focus Mode (`⌘⇧F`), and multi-profile Firebase Auth (Google, GitHub, Email/Password) + encrypted `.fluxsync` backups.

---

## Key Shortcuts

| Action | Shortcut |
| --- | --- |
| Command Palette | `⌘K` |
| New Tab / Reopen Closed Tab | `⌘T` / `⌘⇧T` |
| Flux Autonomous AI & Shared Brain | `⌥⌘B` |
| Web AI Sidebar | `⌘E` |
| Flux Studio (Customize Everything) | `⌥⌘S` |
| Panic Button (Mute & Hide Tabs) | `⌘⇧X` or `F12` |
| Split View | `⌘\` |
| New Tab Group | `⌥⌘G` |
| Zen Focus Mode | `⌘⇧F` |
| Reader Mode | `⌥⌘R` |
| Compact Sidebar Toggle | `⌘S` |
| Keyboard Shortcuts Cheat Sheet | `⌘/` |

---

## Development & Packaging

```bash
# Install dependencies
npm install

# Run in development mode
npm start

# Build macOS app bundle (dist/mac-arm64/Flux.app)
npm run dist

# Build macOS DMG installer
npm run dist:dmg
```

---

## Project Structure

- `main/` — Electron main process (`main.js`), local autonomous AI & Account Vault (`flux-agent.js`), Shared AI Brain (`brain.js`), Firebase Auth (`auth.js`), Keychain Password & 2FA Vault (`vault.js`), Adblocker (`adblock.js`), Chrome Extensions (`extensions.js`), and preloads.
- `src/shell/` — Browser chrome UI (`index.html`, `shell.css`) and modular JS (`app.js`, `tabs.js`, `sidebar.js`, `panels.js`, `flux-agent.js`, `studio.js`, `audio.js`, `palette.js`, `features.js`, `innovations.js`, `onboarding.js`).
- `src/pages/` — Internal `flux://` pages (`home/` animated & video wallpapers + widgets, `settings/` preferences, `shared/` base theme).
