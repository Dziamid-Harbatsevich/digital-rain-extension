# Changelog

All notable changes to **Digital Rain New Tab** (`digital-rain-extension`) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com), and this project adheres to [Semantic Versioning](https://semver.org).

---

## [Unreleased]

### Added
- **Minimalist Pinned Links Dock (`src/widgets/dock.ts`):** Local 8-slot Speed Dial with monochrome SVG glyphs and inline add/remove controls persisted to `chrome.storage.sync` (zero `bookmarks` permission required).
- **Opt-In Search Autofocus (`autofocusSearch`):** Configurable setting in `src/storage.ts` and `src/widgets/search.ts` to focus the extension search bar automatically upon opening a New Tab.
- **Planned for `v1.1.0`:** One-click Focus Presets (*Matrix Classic*, *Deep Focus*, *Cyber Overdrive*), 3-color RGB Custom Theme Picker (`trail` / `head` / `hover`), Custom Glyph Pool input, and Typing Charset Shift toggle in Controls HUD.

---

## - 2026-12-19

### Added
- **Core Digital Rain Engine (`digital-rain-canvas` v1.1.0):** Full-viewport 60–120 FPS HTML5 Canvas simulation featuring stateful glyph decay, organic character mutation, parallax depth, tactile cursor repulsion, and click/tap shockwave ripples.
- **Zero-Flicker Cold Boot (`src/boot.ts`):** Synchronous pre-paint guard caching background color, interface mode, and standby state in `localStorage` mirror keys so new tabs (`Ctrl/Cmd + T`) open with zero white flash.
- **Extended Controls HUD (`src/hud.ts`):**
  - Live theme cycling (`Classic`, `Cyber`, `Amber`, `Crimson`) with CSS custom property syncing via `onThemeChange`.
  - Runtime character pool switching (`Katakana`, `Binary`, `Hex`, `Symbols`) via `setChars()`.
  - Stream velocity (`0.5x`, `1x`, `1.5x`, `2x`) and grid density (`10px`–`22px`) controls.
  - Real-time `FPS · ms · cells` telemetry readout and `1200×630` PNG snapshot export.
  - **Standby Mode (`Disable (Off)`):** Unloads the canvas and simulation loop completely to conserve CPU/GPU resources.
- **Matrix Digital Clock (`src/widgets/clock.ts`):** Monospace `HH:MM` clock and date readout that detonates a shockwave ripple (`triggerRipple()`) on click and at the top of every hour.
- **Developer Quick-Search Bar (`src/widgets/search.ts`):** Focused on demand (`/` or `Ctrl/Cmd + K`) without stealing browser omnibox focus. Supports configurable search engines (`Google`, `DuckDuckGo`, `Brave`, `Perplexity`), direct URLs, developer bangs (`!gh`, `!gl`, `!so`, `!npm`, `!pkg`, `!crates`, `!pypi`, `!composer`, `!mdn`, `!caniuse`, `!rfc`, `!g`, `!ddg`, `!p`, `!yt`, `!w`), and zero-permission browser-internal routes (`chrome://`, `about:`, `edge://`, `brave://`, `file://`) via active-tab `chrome.tabs.update()`.
- **Interface Visibility Modes:** Seamless switching between **Standard**, **Hover-Reveal**, and **Zen Mode (`H` or canvas double-click)**.
- **Multi-Tab Sync & Tiered Storage (`src/storage.ts`, `src/state.ts`):** Live cross-tab state synchronization via `BroadcastChannel` backed by `chrome.storage.sync` + `chrome.storage.local` (with `localStorage` fallback).
- **Zero-Dependency Build, Packaging & CI Pipeline:** Native `ES2022` / `nodenext` TypeScript compilation (`tsc`), automated engine vendoring (`scripts/sync-engine.mjs`), built-in `zlib` PNG icon generation (`scripts/generate-icons.mjs`), store/source `.zip` archive packaging (`scripts/package.mjs`), and automated GitHub Releases (`.github/workflows/release.yml`).
- **Cross-Browser Manifest V3 & Documentation:** Chromium/Firefox Manifest V3 configuration (`digital-rain-extension@dziamid-harbatsevich`, Firefox `140+` `data_collection_permissions`), MIT `LICENSE`, `README.md`, `.docs/FEATURES.md`, and `.docs/STORE_LISTING.md`.
