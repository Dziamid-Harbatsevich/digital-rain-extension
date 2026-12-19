# 🟩 Digital Rain New Tab (`v1.2.0`)

A zero-dependency Manifest V3 New Tab browser extension powered by the [`digital-rain-canvas`](https://github.com) HTML5 Canvas simulation engine. Built with native `ES2022` modules, strict TypeScript (`nodenext`), and modern CSS for a sub-5ms cold start and 60–120 FPS performance.

---

## ✨ Features (`v1.2.0`)

- **Hardware-Accelerated Digital Rain:** Stateful glyph decay, organic character mutation, parallax depth, tactile cursor repulsion, and click/tap shockwave ripples.
- **Zero-Flicker Cold Boot:** Pre-paint guard (`src/boot.ts`) caches background color, interface mode, and standby flags synchronously so opening a New Tab (`Ctrl/Cmd + T`) never flashes white.
- **Zero-Warning Privacy & Permissions:** Declares only `"storage"` in `manifest.json` (zero permission prompts on install). Navigates browser-internal URLs (`chrome://`, `about:`, `edge://`, `brave://`, `file://`) via active-tab `chrome.tabs.update()` without requiring the `"tabs"` permission.
- **Extended Controls HUD (`v1.1.0`):**
  - Apply one-click **Focus Presets** (*Classic*, *Focus*, *Overdrive*).
  - Cycle built-in themes (`Classic`, `Cyber`, `Amber`, `Crimson`) or build a **Custom** 3-color RGB palette (`Trail`, `Head`, `Hover`).
  - Switch character pools (`Katakana`, `Binary`, `Hex`, `Symbols`) or enter a **Custom** glyph string at runtime.
  - Configure stream velocity (`0.5x`–`2x`), grid density (`10px`–`22px`), **Search Engine** (`Google`, `DuckDuckGo`, `Brave`, `Perplexity`), **Clock Format** (`24h`/`12h` and seconds), individual **Widgets** (`Clock`, `Search`, `Dock`), and **Typing Charset Shift**.
  - View live FPS/frame-time telemetry, export `1200×630` PNG snapshots, open the **Quick Workflow Guide**, or enable **Standby Mode**.
- **Minimalist Pinned Links Dock (`v1.1.0`):** Up to 8 local shortcuts with monochrome SVG glyphs and inline add/remove controls stored in `chrome.storage.sync`.
- **Quick-Start & Power-User Guide (`v1.1.0`):** Dismissible first-run hint pill (`chrome.storage.local`) and interactive `?` shortcut modal with one-click bang trials.
- **Monospace Digital Clock:** Monospace `HH:MM` clock and date readout that detonates a shockwave ripple (`triggerRipple()`) on click and at the top of every hour, pausing background timers when tabs are hidden.
- **Developer Quick-Search Bar:** Focused on demand (`/` or `Ctrl/Cmd + K`) or opened in a self-focused tab via `Alt + Shift + D`. Supports direct URLs, internal browser schemes, and 16 developer bangs (`!gh`, `!gl`, `!so`, `!npm`, `!pkg`, `!crates`, `!pypi`, `!composer`, `!mdn`, `!caniuse`, `!rfc`, `!g`, `!ddg`, `!p`, `!yt`, `!w`) with both query and zero-argument home navigation.
- **Multi-Tab Live Sync & Visibility Modes:** Syncs settings live across open tabs via `BroadcastChannel` and supports **Standard**, **Hover-Reveal**, and **Zen Mode (`H`)**.
- **Opt-In Transparent Backdrop Layering (`v1.2.0`):** Switch between fast opaque rendering (`Solid`), a dynamic theme-synced `Radial Vignette`, or a compressed local WebP wallpaper (`Custom Image` with adjustable dim scrim) stored in `chrome.storage.local`.
- **Quick Scratchpad Drawer (`v1.2.0`):** Slide-over monospace notes drawer toggled via `N` with debounced `chrome.storage.local` persistence, cross-tab live sync, `Tab` indentation, and one-click copy/clear controls.
- **Wallpaper Scene Bridge (`v1.2.0`):** Load `newtab.html?mode=wallpaper` (bundled with `project.json` in `digital-rain-extension-v1.2.0-wallpaper.zip`) to drive themes, custom RGB colors, speed, density, charset, radial vignette, and clock visibility directly from desktop wallpaper hosts.

---

## ⌨️ Keyboard Shortcuts

- **`Alt + Shift + D`** (Global): Open a new Digital Rain tab with focus directly in the search bar
- **`/`** or **`Ctrl/Cmd + K`**: Focus the Quick-Search bar (and reveal overlays in Hover-Reveal mode)
- **`?`**: Open or close the **Quick Workflow Guide** (power-user shortcuts & developer bangs reference)
- **`Space`**: Pause or resume the digital rain simulation
- **`H`** (or **Double-Click Canvas**): Toggle **Zen Mode** (hide/show all widgets and HUD triggers)
- **`Esc`**: Close the Guide modal or Controls panel, blur search input, and return focus to `<canvas>`
- **`N`**: Toggle the **Quick Scratchpad** drawer

---

## 🚀 Installation, Local Development & Packaging

### Prerequisites
- Node.js `>= 22.0.0` and npm `>= 10.0.0`

### 1. Build & Package
```bash
npm install
npm run build
npm run package
```
Generates three archives in `release/`:
- `digital-rain-extension-v1.2.0-mv3.zip` (Chrome, Edge, and Firefox AMO store package)
- `digital-rain-extension-v1.2.0-source.zip` (Firefox AMO source review archive)
- `digital-rain-extension-v1.2.0-wallpaper.zip` (Desktop wallpaper scene archive with `project.json`)

### 2. Load in Chrome / Edge / Brave / Firefox (`140+`)
- **Chromium:** Open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked** on the project root.
- **Firefox (`140+`):** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on...**, and select `manifest.json`.

---

## 📜 License

MIT License. Inspired by *The Matrix*.
