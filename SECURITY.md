# Security Policy

## Architecture & Privacy Guarantees

Fray Browser is 100% open source (`MPL-2.0`) and built directly from this repository via public GitHub Actions workflows.

- **Zero Telemetry:** Fray contains no analytics SDKs, crash-reporting beacons, or tracking endpoints.
- **Process Isolation:** All web pages render inside Chromium sandboxed processes with `contextIsolation: true` and `nodeIntegration: false`.
- **Network Protection (Fray Shield):** Inspect [`main/main.js`](main/main.js) and [`main/adblock.js`](main/adblock.js) for the exact `webRequest` rules covering ad/tracker blocking, HTTP-to-HTTPS upgrades, URL tracking-parameter stripping, cross-origin `Referer` trimming, and localhost/LAN port-scan blocking.
- **Local Password Vault:** Inspect [`main/vault.js`](main/vault.js). Credentials are encrypted locally on disk using `AES-256-GCM` with salted `scrypt` key derivation and optional macOS Touch ID unlocking.
- **Reproducible CI Releases:** Every macOS DMG and Windows installer on [GitHub Releases](https://github.com/coolcoder2211/fray/releases) is built from this repository by [`.github/workflows/build-release.yml`](.github/workflows/build-release.yml) and [`.github/workflows/build-windows.yml`](.github/workflows/build-windows.yml) and verified with `--smoke-test`.

## Code Signing Status

- **macOS:** Currently ad-hoc signed in CI (`codesign --force --deep --sign -` and verified with `codesign --verify --deep --strict`). Full Apple Developer ID notarization is planned on the roadmap.
- **Windows:** Published with a matching `.sha256` checksum generated during the GitHub Actions build.

## Reporting a Vulnerability

If you find a security issue in Fray Browser, please open a GitHub Security Advisory on this repository or file an issue with minimal reproduction details (avoid posting sensitive credentials or exploit payloads publicly).
