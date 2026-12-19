# Changelog

All notable changes to **Digital Rain New Tab** (`digital-rain-extension`) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com), and this project adheres to [Semantic Versioning](https://semver.org).

---

## [Unreleased]

### Planned (`v1.3.0` — Scratchpad Power Suite)
- **Versioned Snapshots (Commit History):** Save point-in-time states of active notes with restore support (`chrome.storage.local` quota-managed).
- **Scratchpad Snapshot Tagging:** Categorize and filter saved scratchpad commits by custom tags.
- **Scratchpad Quick-Commit Hotkey:** Press `Ctrl/Cmd + Enter` inside the scratchpad editor to save a versioned snapshot immediately.
- **Live Markdown Preview:** CSP-safe split/toggle preview rendering formatted notes without external libraries.
- **Snapshot Search & Local Export:** Instant keyword/tag filtering across saved commits with one-click `.md` / `.txt` file download.
- **Multi-Tab Scratchpads & Live Word Metrics:** Independent note tabs inside the scratchpad drawer with real-time word, character, and line counters.

---

## [1.2.0] - 2026-12-19

### Added
- **Opt-In Transparent Backdrop Layering (`src/wallpaper-upload.ts`, `src/main.ts`, `src/hud.ts`, `styles/newtab.css`):** Added `Solid (Fast)`, `Radial Vignette` (theme-synced phosphor glow), and `Custom Image` backdrop modes with client-side WebP compression (`2560px` max, stored in `chrome.storage.local`), an adjustable dim scrim slider (`10%`–`85%`), and dynamic `<canvas>` recreation when switching `{ alpha }` compositing.
- **Quick Scratchpad Drawer (`src/widgets/scratchpad.ts`, `styles/scratchpad.css`):** Added a slide-over monospace notes drawer toggled via `N` or the bottom-right `Notes (N)` pill with debounced `chrome.storage.local` persistence, `pagehide`/`blur` flush, live cross-tab sync, `Tab` indentation, and Copy/Clear actions.
- **Desktop Wallpaper Bridge & Dual-Target Packager (`src/wallpaper.ts`, `scripts/package.mjs`):** Added `?mode=wallpaper` (`window.wallpaperPropertyListener`) mapping normalized RGB floats, speed, density, charset, radial vignette, and clock visibility, plus automated `project.json` generation outputting `digital-rain-extension-v1.2.0-wallpaper.zip`.

### Fixed
- **Zero-Latency First-Frame Clock & Wallpaper Paint (`src/boot.ts`, `src/storage.ts`, `newtab.html`):** Mirrored `backgroundMode`, `wallpaperDim`, `customWallpaperDataUrl`, and clock format flags to `localStorage` and removed the hardcoded `00:00` placeholder so new tabs paint the real clock and wallpaper on frame 1.
- **Multi-Tab Local Asset Sync & Security Hardening (`src/state.ts`, `src/main.ts`, `src/hud.ts`):** Synced `chrome.storage.local` asset changes across open tabs via `chrome.storage.onChanged`, validated `data:image/` URLs before CSS interpolation, throttled `wallpaperDim` persistence to slider `change`, and kept Hover-Reveal active while HUD, Scratchpad, or Guide drawers are open.

---

## [1.1.0] - 2026-12-19

### Added
- **Minimalist Pinned Links Dock (`src/widgets/dock.ts`):** Local 8-slot Speed Dial with monochrome SVG glyphs (`github`, `package`, `book`, `terminal`, `globe`) and inline add/remove controls persisted to `chrome.storage.sync` (zero `bookmarks` permission required).
- **Quick-Start & Power-User Guide (`src/widgets/guide.ts`, `styles/guide.css`):** Dismissible first-run hint pill (`chrome.storage.local`) and interactive `?` shortcut cheat-sheet modal covering navigation bangs, Zen/Standby modes, and one-click `!gh` search trials.
- **Custom 3-Color RGB Theme Builder (`src/hud.ts`):** Live `Trail`, `Head`, and `Hover` color pickers under the `Custom` theme slot that update both the canvas palette and UI CSS custom properties immediately.
- **Custom Glyph Pool Input (`src/hud.ts`):** Runtime text input under the `Custom` charset option allowing arbitrary glyph sets (Cyrillic, symbols, code tokens) with safe index remapping.
- **One-Click Focus Presets (`src/hud.ts`):** Quick-apply *Classic*, *Focus*, and *Overdrive* preset pills configuring theme, velocity, density, and charset in one click.
- **Expanded HUD Widget & Format Controls (`src/hud.ts`):** Added Search Engine cycling (`Google`, `DuckDuckGo`, `Brave`, `Perplexity`), `24h`/`12h` clock toggle, seconds toggle, individual widget visibility toggles (`Clock`, `Search`, `Dock`), outside-click HUD dismissal, and a direct `Shortcuts (?)` launcher button.
- **Typing Charset Shift (`src/hud.ts`, `src/widgets/search.ts`):** Opt-in HUD toggle that shifts the falling rain to `binary` while typing in the search bar and restores the user's chosen charset on blur.
- **Global Self-Focused Tab Shortcut (`src/background.ts`, `manifest.json`):** Cross-browser `Alt + Shift + D` command (`chrome.commands`) opening `newtab.html?focus=search` via `chrome.tabs.create` so keyboard focus lands directly inside the search bar without fighting browser New Tab omnibox locking.
- **Zero-Argument Developer Bangs & `bfcache` Reset (`src/widgets/search.ts`):** Typing a standalone bang (e.g., `!gh`, `!npm`, `!mdn`) opens the target site root directly, and `pageshow` clears stale search input on back navigation.

### Fixed
- **MV3 Manifest Warning (`manifest.json`):** Removed redundant `background.scripts` entry in favor of cross-browser MV3 `background.service_worker` with `"type": "module"` (supported natively in Chromium and Firefox `140+`).
- **Background Tab Clock Efficiency (`src/widgets/clock.ts`):** Paused the 1-second clock interval when `document.hidden` is true and prevented stale top-of-hour ripples on tab wake.
- **CI Typecheck Pipeline (`.github/workflows/release.yml`, `package.json`):** Sync vendored `digital-rain-canvas` modules before running `tsc --noEmit` on fresh runners.
- **Select Dropdown Shortcut Isolation (`src/main.ts`):** Prevent global `Space` and `H` shortcuts from firing while selecting a pinned link icon.

---

## [1.0.0] - 2026-12-19

### Added
- **Core Digital Rain Engine (`digital-rain-canvas` v1.1.0):** Full-viewport 60–120 FPS HTML5 Canvas simulation featuring stateful glyph decay, organic character mutation, parallax depth, tactile cursor repulsion, and click/tap shockwave ripples.
- **Zero-Flicker Cold Boot (`src/boot.ts`):** Synchronous pre-paint guard caching background color, interface mode, and standby state in `localStorage` mirror keys so new tabs (`Ctrl/Cmd + T`) open with zero white flash.
- **Extended Controls HUD (`src/hud.ts`):** Live theme cycling (`Classic`, `Cyber`, `Amber`, `Crimson`), runtime character pool switching (`Katakana`, `Binary`, `Hex`, `Symbols`), stream velocity (`0.5x`–`2x`), grid density (`10px`–`22px`), live telemetry, `1200×630` PNG snapshot export, and **Standby Mode (`Disable (Off)`)**.
- **Monospace Digital Clock (`src/widgets/clock.ts`):** Monospace `HH:MM` clock and date readout that detonates a shockwave ripple (`triggerRipple()`) on click and at the top of every hour.
- **Developer Quick-Search Bar (`src/widgets/search.ts`):** Focused on demand (`/` or `Ctrl/Cmd + K`) with configurable search engines (`Google`, `DuckDuckGo`, `Brave`, `Perplexity`), direct URLs, developer bangs (`!gh`, `!gl`, `!so`, `!npm`, `!pkg`, `!crates`, `!pypi`, `!composer`, `!mdn`, `!caniuse`, `!rfc`, `!g`, `!ddg`, `!p`, `!yt`, `!w`), and zero-permission browser-internal routes (`chrome://`, `about:`, `edge://`, `brave://`, `file://`).
- **Interface Visibility Modes & Multi-Tab Sync:** Seamless switching between **Standard**, **Hover-Reveal**, and **Zen Mode (`H`)**, with live cross-tab state synchronization via `BroadcastChannel` and tiered `chrome.storage.sync` + `chrome.storage.local`.
- **Build, Packaging & CI Pipeline:** Native `ES2022` / `nodenext` TypeScript compilation, automated engine vendoring, built-in `zlib` PNG icon generation, store/source `.zip` packaging (`scripts/package.mjs`), and automated GitHub Releases.
