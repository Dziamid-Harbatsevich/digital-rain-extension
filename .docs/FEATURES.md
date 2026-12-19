# Digital Rain New Tab — Master Feature & Architecture Specification (v1.2.0)

**Project:** `digital-rain-extension` (Chrome/Firefox Manifest V3 + Wallpaper Engine Ready)  
**Core Engine:** [`digital-rain-canvas`](https://github.com/Dziamid-Harbatsevich/digital-rain-canvas/) (`v1.1.0+`)  
**Stack:** Zero-Dependency Vanilla TypeScript + Native Browser ES Modules (`ES2022` / `nodenext`) + Modern CSS  

---

## 1. Vision & Core Principles

Transform the `digital-rain-canvas` HTML5 Canvas engine into a **zero-permission-warning, instant-booting New Tab dashboard** (and Wallpaper Engine web scene) engineered for 60–120 FPS performance, clean multi-tab resource discipline, and distraction-free daily developer utility.

- **Sub-5ms Cold Start:** Zero UI frameworks (no React/Vue/bundlers), zero external fonts or CDNs, and synchronous pre-paint background initialization via local mirror keys to eliminate white flashes on `Cmd/Ctrl + T`.
- **Zero-Warning Store Compliance:** Declares only `"storage"` in `manifest.json` (triggers zero browser permission prompts). Uses active-tab `chrome.tabs.update({ url })` without requiring `"tabs"`, `"bookmarks"`, `"topSites"`, or `"history"` permissions.
- **Ergonomic Focus Architecture:** Respects the browser's built-in omnibox focus on standard `Cmd/Ctrl + T` tabs while providing a global **`Alt + Shift + D`** shortcut (`chrome.commands`) that opens `newtab.html?focus=search` via `chrome.tabs.create` for instant on-page search focus.
- **Multi-Tab Discipline:** Suspends background tabs cleanly and synchronizes setting changes live across all open New Tabs via `BroadcastChannel`.

---

## 2. Technical Architecture & Stack

### Runtime & Build Pipeline
- **Language & Module Resolution:** TypeScript compiled directly to native ES modules (`"module": "nodenext"`, `"moduleResolution": "nodenext"`, `"target": "ES2022"`) via `tsc`, enforcing explicit `.js` relative import extensions so compiled files execute natively in browsers with zero bundlers.
- **Engine Integration:** Imports `createDigitalRain` and `digital-rain-canvas/config` directly from vendored ES modules (`vendor/digital-rain-canvas/`).
- **Reactive State & Multi-Tab Sync (`src/state.ts`):** Typed pub/sub store bridging storage, DOM widgets, and live engine methods, paired with `BroadcastChannel('digital-rain-sync')` so updating a theme or preset in one tab updates every other open tab immediately.
- **Tiered Storage Adapter (`src/storage.ts`):**
  - **Sync Tier (`chrome.storage.sync`):** Lightweight settings (`theme`, `speed`, `density`, `charset`, `customTheme`, `backgroundMode`, `wallpaperDim`, `interfaceMode`, `searchEngine`, `use24hClock`, `showSeconds`, `typingCharsetShift`, `widgets`, `pinnedLinks`) kept well below the 8 KB per-item / 100 KB total sync quota.
  - **Local Tier (`chrome.storage.local`):** Per-device onboarding state (`dre_guide_dismissed`) and heavy payloads (`customWallpaperDataUrl`, `scratchpadText`) synced across tabs via `chrome.storage.onChanged`, paired with synchronous `localStorage` boot mirrors (`backgroundColor`, `standby`, `interfaceMode`, `backgroundMode`, `wallpaperDim`, `customWallpaperDataUrl`, `use24hClock`, `showSeconds`) for instant frame-1 rendering.
  - **Fallback Mode:** Gracefully degrades to `localStorage` when running outside an extension context.
- **Lifecycle & Cleanup:** Unified `AbortController` teardown across the engine and all New Tab widget listeners.

### Directory Layout (`v1.2.0`)
```text
digital-rain-extension/
├── manifest.json             # Cross-browser Manifest V3 ("permissions": ["storage"])
├── newtab.html               # Semantic New Tab shell (strict CSP, zero inline styles/scripts)
├── package.json              # Dev-only: typescript, @types/chrome, digital-rain-canvas
├── tsconfig.json             # Compiles src/*.ts -> dist/*.js (moduleResolution: nodenext)
├── scripts/
│   ├── generate-icons.mjs    # Zero-dependency PNG icon generator (16, 48, 128)
│   ├── sync-engine.mjs       # Vendors js/*.js + .d.ts from digital-rain-canvas
│   └── package.mjs           # Builds MV3 store zip, AMO source zip & Wallpaper Engine zip
├── src/
│   ├── background.ts         # MV3 service worker handling Alt+Shift+D focused tab command
│   ├── boot.ts               # Synchronous pre-paint background, wallpaper & clock guard
│   ├── main.ts               # Engine mount, dynamic canvas swap, AbortController lifecycle
│   ├── storage.ts            # Split sync/local storage adapter + localStorage boot mirrors
│   ├── state.ts              # Reactive store + BroadcastChannel & chrome.storage.onChanged sync
│   ├── hud.ts                # Extended Controls drawer, custom pickers, backdrop & presets
│   ├── wallpaper.ts          # Wallpaper Engine window.wallpaperPropertyListener bridge
│   ├── wallpaper-upload.ts   # Client-side 2560px WebP image downscaling & compression
│   └── widgets/
│       ├── clock.ts          # Monospace digital clock + hourly ripple trigger
│       ├── search.ts         # Quick-search bar + 16 bangs + internal browser URL routing
│       ├── dock.ts           # Minimalist local pinned-links dock (8 slots)
│       ├── guide.ts          # First-run hint pill + ? Quick Workflow Guide modal
│       └── scratchpad.ts     # Slide-over monospace quick-notes drawer (N)
├── styles/
│   ├── newtab.css            # Glassmorphic HUD, wallpaper layer, theme variables & visibility rules
│   ├── guide.css             # Quick Workflow Guide pill & modal styling
│   └── scratchpad.css        # Quick Scratchpad trigger pill & slide-over drawer styling
├── vendor/
│   └── digital-rain-canvas/  # Synced ES modules + .d.ts from digital-rain-canvas v1.1.0
└── icons/
    ├── icon-16.png
    ├── icon-48.png
    └── icon-128.png
```

---

## 3. Core Engine & HUD Enhancements

### 3.1 Simulation & Widget Controls (Extended HUD)
- **One-Click Focus Presets:**
  - *Classic:* `5.4` (`1x`) speed · `Normal (14px)` · `Classic` · `katakana`
  - *Focus:* `2.7` (`0.5x`) speed · `Large (18px)` · `Amber` · `binary`
  - *Overdrive:* `8.1` (`1.5x`) speed · `Dense (12px)` · `Cyber` · `hex`
- **Theme & Custom Palette Builder:**
  - Built-in themes (`Classic`, `Cyber`, `Amber`, `Crimson`) synced to UI CSS custom properties (`--dr-trail-rgb`, `--dr-head-rgb`, `--dr-hover-rgb`) via `onThemeChange`.
  - **Custom Theme Slot:** Three color pickers (`Trail`, `Head`, `Hover`) constructing a live `RainTheme` object passed to `rain.setTheme()`.
- **Charset Switcher & Custom Glyph Pool:**
  - Built-in preset selector (`Katakana`, `Binary`, `Hex`, `Symbols`) mapped to `rain.setChars()`.
  - **Custom Glyph Pool Input:** Runtime text field allowing custom characters (up to 128 chars) with live validation and safe index remapping.
- **Speed & Density Controls:** Cycle stream velocity (`0.5x`, `1x`, `1.5x`, `2x`) via `rain.setSpeed()` and grid resolution (`10px`–`22px`) via `rain.setDensity()`.
- **Search Engine, Clock Format & Widget Toggles:** Cycle default search engine (`Google`, `DuckDuckGo`, `Brave`, `Perplexity`), toggle `24h`/`12h` and seconds display, and independently toggle `Clock`, `Search`, and `Dock` visibility.
- **Telemetry & Snapshot:**
  - Live `FPS · frame-time (ms) · cell count` toggle via `onStats`.
  - Clean `1200×630` PNG frame export (`rain.snapshot()`).
- **Adaptive Power & Standby Mode:**
  - Automatic mobile/battery DPR capping, `IntersectionObserver` offscreen pausing, and `document.visibilitychange` background tab suspension.
  - **Disable (Off) Standby Mode:** Unloads the canvas and simulation modules completely, dropping the New Tab to an ultra-lightweight static dashboard until re-enabled.
- **Opt-In Transparent Background Layering (`v1.2`):** Defaults to opaque `transparent: false` for 4K performance; switches to `transparent: true` only when a CSS radial vignette or compressed local wallpaper image (`chrome.storage.local`) is active.

---

## 4. New Tab Daily Driver Widgets

### 4.1 Monospace Digital Clock & Date (`src/widgets/clock.ts`)
- Monospace `HH:MM` clock (with optional `SS` seconds and `12h / 24h` format toggle) plus localized date subtitle.
- Detonates a shockwave (`rain.triggerRipple(x, y)`) centered behind the clock on click and at the top of every hour, while pausing its 1-second interval when the tab is hidden.

### 4.2 Command / Quick-Search Bar (`src/widgets/search.ts`)
- Focused on demand via `/` or `Cmd/Ctrl + K`, or opened pre-focused in a new tab via `Alt + Shift + D`.
- Supports configurable search engines (`Google`, `DuckDuckGo`, `Brave`, `Perplexity`), direct URLs (`https://...`, `localhost:3000`, `example.com`), 16 developer bangs (`!gh`, `!gl`, `!so`, `!npm`, `!pkg`, `!crates`, `!pypi`, `!composer`, `!mdn`, `!caniuse`, `!rfc`, `!g`, `!ddg`, `!p`, `!yt`, `!w`) with both query and zero-argument home navigation, and zero-permission browser-internal routes (`chrome://`, `about:`, `edge://`, `brave://`, `file://`) via `chrome.tabs.update({ url })`.
- Optional **Typing Charset Shift**: temporarily switches falling rain to `binary` while typing in the search bar, restoring the active charset on blur.

### 4.3 Minimalist Pinned Links Dock (`src/widgets/dock.ts`)
- Compact bottom-center dock holding up to 8 user-defined shortcuts (monochrome SVG glyphs + short labels) persisted in `chrome.storage.sync` with zero `bookmarks` or `topSites` permissions.

### 4.4 Quick-Start & Power-User Guide (`src/widgets/guide.ts`)
- Non-intrusive bottom-left onboarding pill (`dre_guide_dismissed` in `chrome.storage.local`) plus an interactive `?` modal cheat-sheet with one-click bang trials.

### 4.5 Quick Scratchpad Drawer (`src/widgets/scratchpad.ts`)
- Slide-over monospace drawer toggled via `N` or the bottom-right `Notes (N)` trigger, persisted debounced (`300 ms`) into `chrome.storage.local` with immediate flush on `blur`, drawer close, and `pagehide` to avoid the 8 KB `chrome.storage.sync` per-item quota.
- Supports `2`-space `Tab` indentation, one-click `Copy` and `Clear`, live character/line counters, outside-click dismissal, and live cross-tab synchronization via `subscribeLocalAssets`.

---

## 5. Overlay Visibility & UX Modes

1. **Standard Mode (First-Boot Default):** Clock, search bar, pinned dock, and corner HUD trigger remain visible over the rain.
2. **Hover-Reveal Mode:** Overlays rest hidden until pointer movement, keyboard shortcut (`/` or `Cmd/Ctrl + K`), or search focus reveals them for 3 seconds.
3. **Zen Mode (`H` shortcut or canvas double-click):** Hides all widgets and corner HUD triggers completely for unobstructed ambient rain.

---

## 6. Keyboard Shortcuts

- **`Alt + Shift + D`** *(Global)*: Open a focused Digital Rain tab with cursor active in search
- **`/`** or **`Cmd/Ctrl + K`**: Focus search bar and wake Hover-Reveal overlays
- **`?`**: Open or close the Quick Workflow Guide modal
- **`Space`**: Toggle rain playback when focus is outside inputs
- **`H`** *(or Double-Click Canvas)*: Toggle Zen Mode
- **`N`**: Open or close the Quick Scratchpad drawer
- **`Esc`**: Close active Guide, HUD, or Scratchpad drawers and focus `<canvas>`

---

## 7. Phased Release Roadmap

- **`v1.0.0` (Released):** Core MV3 New Tab extension, synchronous `boot.ts`, split `sync`/`local` storage, `BroadcastChannel` tab sync, monospace clock with hourly ripples, 16-bang search bar, Standard/Hover/Zen modes, Standby Mode, icon generator, and release packager.
- **`v1.1.0` (Released):** 8-slot Pinned Links Dock, 3-color RGB Custom Theme Builder, Custom Glyph Pool input, Focus Presets, Typing Charset Shift, `Alt + Shift + D` global shortcut, expanded HUD widget/clock/search controls, and `?` Quick Workflow Guide.
- **`v1.2.0` (Current):** Opt-in `transparent: true` background layering (`Solid`, `Radial Vignette`, and compressed WebP `Custom Image` with adjustable dim scrim), Quick Scratchpad Drawer (`N`) with cross-tab sync, and Wallpaper Engine bridge (`?mode=wallpaper`) with triple-archive packaging.
- **`v1.3.0` (Planned):** Scratchpad Power Suite featuring versioned snapshots, custom snapshot tagging, `Ctrl/Cmd + Enter` quick-commit hotkey, CSP-safe live Markdown preview, snapshot search/export, and multi-tab notes.
