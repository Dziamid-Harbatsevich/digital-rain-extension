# 🟩 Digital Rain New Tab (`v1.0.0`)

A zero-dependency Manifest V3 New Tab browser extension powered by the [`digital-rain-canvas`](https://github.com/Dziamid-Harbatsevich/digital-rain-canvas/) HTML5 Canvas simulation engine. Built with native `ES2022` modules, strict TypeScript (`nodenext`), and modern CSS for a sub-5ms cold start and 60–120 FPS performance.

---

## ✨ Features (`v1.0.0`)

- **Hardware-Accelerated Digital Rain:** Stateful glyph decay, organic character mutation, parallax depth, tactile cursor repulsion, and click/tap shockwave ripples.
- **Zero-Flicker Cold Boot:** Pre-paint guard (`src/boot.ts`) caches background color, interface mode, and standby flags synchronously so opening a New Tab (`Ctrl/Cmd + T`) never flashes white.
- **Zero-Warning Privacy & Permissions:** Declares only `"storage"` in `manifest.json` (zero permission prompts on install). Navigates browser-internal URLs (`chrome://`, `about:`, `edge://`, `brave://`, `file://`) via active-tab `chrome.tabs.update()` without requiring the `"tabs"` permission.
- **Extended Controls HUD:**
  - Switch color themes (`Classic`, `Cyber`, `Amber`, `Crimson`) with live CSS custom property syncing (`onThemeChange`).
  - Switch character pools (`Katakana`, `Binary`, `Hex`, `Symbols`) at runtime via `setChars()`.
  - Adjust stream velocity (`0.5x`, `1x`, `1.5x`, `2x`) and grid density (`10px`–`22px`).
  - Toggle live `FPS · ms · cells` telemetry and export `1200×630` PNG snapshots.
  - **Standby Mode (`Disable (Off)`):** Unloads the canvas and simulation loop completely on constrained hardware or battery power.
- **Matrix Digital Clock:** Monospace `HH:MM` clock and date readout that detonates a shockwave ripple (`triggerRipple()`) on click and at the top of every hour.
- **Developer Quick-Search Bar:** Focused on demand (`/` or `Ctrl/Cmd + K`) without stealing browser omnibox focus. Supports configurable search engines (`Google`, `DuckDuckGo`, `Brave`, `Perplexity`), direct URLs, browser-internal schemes, and developer bangs (`!gh`, `!gl`, `!so`, `!npm`, `!pkg`, `!crates`, `!pypi`, `!composer`, `!mdn`, `!caniuse`, `!rfc`, `!g`, `!ddg`, `!p`, `!yt`, `!w`).
- **Multi-Tab Live Sync:** Uses `BroadcastChannel` and tiered `chrome.storage.sync` + `chrome.storage.local` storage so setting changes update across all open New Tabs immediately.
- **Interface Visibility Modes:** Switch seamlessly between **Standard**, **Hover-Reveal**, and **Zen Mode (`H`)**.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| **`/`** or **`Ctrl/Cmd + K`** | Focus the Quick-Search bar (and reveal overlays in Hover-Reveal mode) |
| **`Space`** | Pause or resume the digital rain simulation |
| **`H`** | Toggle **Zen Mode** (hide/show all widgets and HUD triggers) |
| **`Esc`** | Close the Controls panel, blur search input, and return focus to `<canvas>` |

---

## 🚀 Installation, Local Development & Packaging

### Prerequisites
- Node.js `>= 22.0.0` and npm `>= 10.0.0`

### 1. Build from Source
```bash
npm install
npm run build
```
`npm run build` executes three steps automatically:
1. `npm run icons` — generates `icons/icon-16.png`, `icons/icon-48.png`, and `icons/icon-128.png` using Node's built-in `zlib`.
2. `npm run sync` — vendors `digital-rain-canvas` ES modules and `.d.ts` definitions into `vendor/digital-rain-canvas/`.
3. `tsc` — compiles `src/**/*.ts` into unminified `dist/**/*.js` native ES modules.

### 2. Package Store & AMO Source Archives
```bash
npm run package
```
Generates two clean `.zip` archives inside `release/` (automated on `v*` tags via `.github/workflows/release.yml`):
- `release/digital-rain-extension-v1.0.0-mv3.zip` — ready for Chrome Web Store, Microsoft Edge Add-ons, and Firefox AMO.
- `release/digital-rain-extension-v1.0.0-source.zip` — clean source archive for Firefox AMO reviewer build verification.

### 3. Load in Chrome / Edge / Brave
1. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the project root directory.
4. Open a New Tab (`Ctrl/Cmd + T`).

### 4. Load in Firefox (`140+`)
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...** and select `manifest.json` in the project root.
3. Open a New Tab (`Ctrl/Cmd + T`).

---

## 🧬 Project Structure

```text
digital-rain-extension/
├── .github/
│   └── workflows/
│       └── release.yml       # Automated v* tag build and GitHub Release packaging
├── manifest.json             # Cross-browser Manifest V3 (Chromium + Firefox Gecko)
├── newtab.html               # Semantic New Tab shell (strict CSP, zero inline scripts)
├── package.json              # Build scripts & devDependencies
├── tsconfig.json             # TypeScript ES2022 / nodenext configuration
├── scripts/
│   ├── generate-icons.mjs    # Zero-dependency RGBA PNG icon generator
│   ├── sync-engine.mjs       # Vendors digital-rain-canvas ES modules & types
│   └── package.mjs           # Builds MV3 store & Firefox AMO source .zip archives
├── src/
│   ├── boot.ts               # Synchronous pre-paint background, mode & standby guard
│   ├── main.ts               # Engine mount, AbortController lifecycle & shortcuts
│   ├── storage.ts            # Tiered chrome.storage.sync + local adapter
│   ├── state.ts              # Reactive store + BroadcastChannel multi-tab sync
│   ├── hud.ts                # Extended Controls panel
│   └── widgets/
│       ├── clock.ts          # Monospace digital clock + hourly ripple pulse
│       └── search.ts         # Quick-search bar + developer bangs + internal URL routing
├── styles/
│   └── newtab.css            # Glassmorphic HUD, theme CSS variables & visibility modes
├── .docs/
│   ├── FEATURES.md           # Master feature specification & roadmap (v1.0–v1.2)
│   └── STORE_LISTING.md      # Chrome Web Store & Firefox AMO compliance metadata
├── CHANGELOG.md              # Release history (Keep a Changelog)
└── LICENSE                   # MIT License
```

---

## 📜 License

MIT License. Inspired by *The Matrix*.
