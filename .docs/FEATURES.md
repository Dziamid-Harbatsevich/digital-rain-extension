# Digital Rain New Tab — Master Feature & Architecture Specification (v3)

**Project:** `digital-rain-extension` (Chrome/Firefox Manifest V3 + Wallpaper Engine Ready)  
**Core Engine:** [`digital-rain-canvas`](https://github.com/Dziamid-Harbatsevich/digital-rain-canvas/) (`v1.1.0+`)  
**Stack:** Zero-Dependency Vanilla TypeScript + Native Browser ES Modules (`ES2022` / `nodenext`) + Modern CSS  

---

## 1. Vision & Core Principles

Transform the `digital-rain-canvas` HTML5 Canvas engine into a **zero-permission-warning, instant-booting New Tab dashboard** (and Wallpaper Engine web scene) engineered for 60–120 FPS performance, clean multi-tab resource discipline, and distraction-free daily developer utility.

- **Sub-5ms Cold Start:** Zero UI frameworks (no React/Vue/bundlers), zero external fonts or CDNs, and synchronous pre-paint background initialization via local mirror keys to eliminate white flashes on `Cmd/Ctrl + T`.
- **Zero-Warning Store Compliance:** Declares only `"storage"` in `manifest.json` (triggers zero browser permission prompts). Uses active-tab `chrome.tabs.update({ url })` without requiring `"tabs"`, `"bookmarks"`, `"topSites"`, or `"history"` permissions.
- **Configurable Focus Ergonomics:** Respects the browser's built-in omnibox focus by default while offering an opt-in **Autofocus Search** toggle (`autofocusSearch`) for users who want immediate visual focus on the on-page search bar upon opening a New Tab.
- **Multi-Tab Discipline:** Suspends background tabs cleanly and synchronizes setting changes live across all open New Tabs via `BroadcastChannel`.

---

## 2. Technical Architecture & Stack

### Runtime & Build Pipeline
- **Language & Module Resolution:** TypeScript compiled directly to native ES modules (`"module": "nodenext"`, `"moduleResolution": "nodenext"`, `"target": "ES2022"`) via `tsc`, enforcing explicit `.js` relative import extensions so compiled files execute natively in browsers with zero bundlers.
- **Engine Integration:** Imports `createDigitalRain` and `digital-rain-canvas/config` directly from vendored ES modules (`vendor/digital-rain-canvas/`).
- **Reactive State & Multi-Tab Sync (`src/state.ts`):** Typed pub/sub store bridging storage, DOM widgets, and live engine methods, paired with `BroadcastChannel('digital-rain-sync')` so updating a theme or preset in one tab updates every other open tab immediately.
- **Tiered Storage Adapter (`src/storage.ts`):**
  - **Sync Tier (`chrome.storage.sync`):** Lightweight settings (`theme`, `speed`, `density`, `charset`, `customTheme`, `interfaceMode`, `autofocusSearch`, `widgetToggles`, `pinnedLinks`) kept well below the 8 KB per-item / 100 KB total sync quota.
  - **Local Tier (`chrome.storage.local`):** Heavy payloads (`customWallpaperDataUrl`, `scratchpadText`) + synchronous `localStorage` boot mirror (`backgroundColor`, `standby`, `interfaceMode`) for instant pre-paint rendering.
  - **Fallback Mode:** Gracefully degrades to `localStorage` when running outside an extension context.
- **Lifecycle & Cleanup:** Unified `AbortController` teardown across the engine and all New Tab widget listeners.

### Target Directory Layout
```text
digital-rain-extension/
├── manifest.json             # Cross-browser Manifest V3 ("permissions": ["storage"])
├── newtab.html               # Semantic New Tab shell (strict CSP, zero inline scripts)
├── package.json              # Dev-only: typescript, @types/chrome, digital-rain-canvas
├── tsconfig.json             # Compiles src/*.ts -> dist/*.js (moduleResolution: nodenext)
├── scripts/
│   ├── generate-icons.mjs    # Zero-dependency PNG icon generator (16, 48, 128)
│   ├── sync-engine.mjs       # Vendors js/*.js + .d.ts from digital-rain-canvas
│   └── package.mjs           # Builds MV3 store zip + Wallpaper Engine zip
├── src/
│   ├── boot.ts               # Synchronous pre-paint background, mode & standby guard
│   ├── main.ts               # Engine mount, AbortController lifecycle, visibility guard
│   ├── storage.ts            # Split sync/local storage adapter + localStorage fallback
│   ├── state.ts              # Reactive store + BroadcastChannel multi-tab sync
│   ├── hud.ts                # Extended Controls drawer, custom pickers & presets
│   ├── wallpaper.ts          # Wallpaper Engine window.wallpaperPropertyListener bridge
│   └── widgets/
│       ├── clock.ts          # Monospace digital clock + hourly ripple trigger
│       ├── search.ts         # Quick-search bar + bangs + internal browser URL routing
│       ├── dock.ts           # Minimalist local pinned-links dock
│       └── scratchpad.ts     # Slide-over monospace quick-notes drawer
├── styles/
│   └── newtab.css            # Glassmorphic HUD, theme CSS variables, Standard/Hover/Zen rules
├── vendor/
│   └── digital-rain-canvas/  # Synced ES modules + .d.ts from digital-rain-canvas v1.1.0
└── icons/
    ├── icon-16.png
    ├── icon-48.png
    └── icon-128.png
```

---

## 3. Core Engine & HUD Enhancements (Leveraging `v1.1.0`)

### 3.1 Simulation Controls (Extended HUD)
- **Speed Control:** Cycle stream velocity (`0.5x`, `1x`, `1.5x`, `2x`) via `rain.setSpeed()`.
- **Density Control:** Adjust glyph grid resolution (`Ultra 10px`, `Dense 12px`, `Normal 14px`, `Large 18px`, `XLarge 22px`) via `rain.setDensity()`.
- **Charset Switcher:**
  - Built-in preset selector (`Katakana`, `Binary`, `Hex`, `Symbols`) mapped to `rain.setChars()`.
  - **Custom Glyph Pool Input:** Text field allowing custom characters (e.g., Cyrillic, custom tokens, initials) with live validation and safe index remapping.
- **Theme & Custom Palette Builder:**
  - Built-in themes (`Classic`, `Cyber`, `Amber`, `Crimson`) synced to UI CSS custom properties via `onThemeChange`.
  - **Custom Theme Slot:** Three color pickers (`trail`, `head`, `hover`) constructing a live `RainTheme` object passed to `rain.setTheme()`.
- **Background & Transparency Layering (Opt-In `transparent: true`):**
  - Defaults to opaque `transparent: false` (`{ alpha: false }`) for maximum 4K GPU performance.
  - Dynamically switches to `transparent: true` only when the user selects a CSS radial vignette or uploads a local background image (stored in `chrome.storage.local` as a compressed Data URL).
- **One-Click Focus & Mood Presets:**
  - *Matrix Classic:* `1x` speed · `Normal (14px)` · `Classic` · `katakana`
  - *Deep Focus:* `0.5x` speed · `Large (18px)` · `Amber` · `binary`
  - *Cyber Overdrive:* `1.5x` speed · `Dense (12px)` · `Cyber` · `hex`
- **Telemetry & Snapshot:**
  - Live `FPS · frame-time (ms) · cell count` toggle via `onStats`.
  - Clean `1200×630` PNG frame export (`rain.snapshot()`).
- **Adaptive Power & Standby Mode:**
  - Automatic mobile/battery DPR capping, `IntersectionObserver` offscreen pausing, and `document.visibilitychange` background tab suspension.
  - **Disable (Off) Standby Mode:** Unloads the canvas and simulation modules completely, dropping the New Tab to an ultra-lightweight static dashboard until re-enabled.

---

## 4. New Tab Daily Driver Widgets

All widgets are independently toggleable in **Controls → Widgets**, rendered with pointer-safe glassmorphism, and dynamically styled using CSS custom properties synced via `onThemeChange`.

### 4.1 Matrix Digital Clock & Date (`src/widgets/clock.ts`)
- **Display:** High-contrast monospace `HH:MM` clock (with optional `SS` seconds and `12h / 24h` format toggle) plus minimal ISO/localized date subtitle.
- **Physics Integration:**
  - Automatically detonates a subtle shockwave (`rain.triggerRipple(x, y)`) centered behind the clock at the top of every hour.
  - Clicking the clock triggers an on-demand ripple pulse.

### 4.2 Command / Quick-Search Bar (`src/widgets/search.ts`)
- **Focus & Activation:**
  - Focused on demand via `/` or `Cmd/Ctrl + K` (or clicking the pill).
  - **Opt-In New Tab Autofocus (`autofocusSearch`):** Configurable toggle in Controls (`Off` by default to respect the browser omnibox; when `On`, focuses the extension search bar immediately on New Tab creation via `input.focus({ preventScroll: true })`).
- **Search, Bangs & Browser-Internal Route Resolution:**
  - Configurable default search engine (`Google`, `DuckDuckGo`, `Brave`, `Perplexity`).
  - Developer & reference bang prefixes: `!gh` (GitHub), `!gl` (GitLab), `!so` (Stack Overflow), `!npm` (npmjs), `!pkg` (pkg.go.dev), `!crates` (crates.io), `!pypi` (PyPI), `!composer` (Packagist), `!mdn` (MDN), `!caniuse` (Can I Use), `!rfc` (IETF RFCs), `!g` (Google), `!ddg` (DuckDuckGo), `!p` (Perplexity), `!yt` (YouTube), `!w` (Wikipedia).
  - Direct URL detection (`https://...`, `http://...`, `localhost:3000`, `example.com`).
  - **Browser-Internal Scheme Routing (Zero Extra Permissions):** Detects `chrome://`, `about:`, `edge://`, `brave://`, `vivaldi://`, `opera://`, `firefox://`, `chrome-extension://`, `moz-extension://`, and `file://` URLs and navigates the active tab via `chrome.tabs.update({ url })` (avoiding browser `Not allowed to load local resource` blocks without requiring the `"tabs"` permission).
- **Physics Integration:**
  - Optional **Typing Charset Shift**: temporarily switches the falling rain to `binary` or `hex` while typing in the search bar, then restores the user's active charset on blur.

### 4.3 Minimalist Pinned Links Dock (`src/widgets/dock.ts`)
- **Layout:** Compact bottom-center dock holding 4–8 user-defined shortcuts (monochrome SVG glyph + short label).
- **Zero-Warning Storage:** Stored in `chrome.storage.sync` with built-in inline add, edit, reorder, and delete controls—requiring **zero** `bookmarks` or `topSites` browser permissions.

### 4.4 Quick Scratchpad Drawer (`src/widgets/scratchpad.ts`)
- **Activation:** Slide-over monospace drawer toggled via `N` or a corner trigger.
- **Quota-Safe Persistence:** Debounced auto-save into **`chrome.storage.local`** (avoiding the 8 KB `chrome.storage.sync` per-item limit) so large terminal snippets or notes never fail to save.

---

## 5. Overlay Visibility & UX Modes

Users can switch between three overlay presentation modes in **Controls → Interface Mode**:

1. **Standard Mode (First-Boot Default):** Clock, search bar, pinned dock, and corner HUD trigger remain cleanly visible over the rain—preventing a confusing blank screen on initial install.
2. **Hover-Reveal Mode:** Overlays rest at ultra-low ambient opacity (`~8%` or hidden) so the New Tab looks like pure falling code, smoothly fading to `100%` opacity on pointer movement, keyboard shortcut (`/` or `Cmd/Ctrl + K`), or search focus.
3. **Zen Mode (`H` shortcut or canvas double-click):** Hides all widgets and corner HUD triggers completely for unobstructed ambient rain.

---

## 6. Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| **`/`** or **`Cmd/Ctrl + K`** | Focus the Quick-Search bar (and reveal overlays if in Hover-Reveal mode) |
| **`Space`** | Pause or resume the digital rain simulation (when not typing in an input) |
| **`H`** | Toggle **Zen Mode** (hide/show all widgets and HUD triggers) |
| **`N`** | Toggle the **Quick Scratchpad** drawer |
| **`Esc`** | Close active HUD/Scratchpad panels, blur search input, and return focus to `<canvas>` |

---

## 7. Cross-Browser & Dual-Target Readiness

- **Chromium & Firefox Manifest V3:** Single `manifest.json` declaring `"permissions": ["storage"]`, `chrome_url_overrides.newtab`, and `browser_specific_settings.gecko` so one build artifacts cleanly for Chrome Web Store, Edge Add-ons, and Firefox Add-ons.
- **Wallpaper Engine Bridge (`src/wallpaper.ts`):**
  - Activated automatically when loaded with `?mode=wallpaper` (configured in Wallpaper Engine's `project.json`).
  - Hides New Tab widgets and HUD controls by default and maps `window.wallpaperPropertyListener` events directly to `rain.setTheme()`, `rain.setSpeed()`, `rain.setDensity()`, and `rain.setChars()`.

---

## 8. Phased Release Roadmap

### v0.1 — Foundation & Vendoring Pipeline
- Standalone repo setup (`package.json`, `tsconfig.json` with `nodenext`, `manifest.json` with `"storage"` permission).
- `scripts/sync-engine.mjs` to copy `digital-rain-canvas` ES modules + `.d.ts` into `vendor/` and `scripts/generate-icons.mjs` for PNG icon generation.
- Synchronous pre-paint boot (`src/boot.ts`) eliminating white flashes on `Cmd/Ctrl + T`.

### v1.0 — Core MVP (Store-Ready New Tab)
- Tiered storage adapter (`src/storage.ts`: `sync` + `local` + `localStorage` fallback) and `BroadcastChannel` multi-tab state sync (`src/state.ts`).
- Extended Controls HUD (`Speed`, `Density`, `Theme`, `Charset` switcher, `Stats`, `Snapshot`, `Standby Mode`) + `visibilitychange` background tab suspension.
- **Digital Clock** (with hourly `triggerRipple`), **Quick-Search Bar** (`/` / `Cmd+K`, developer bangs, and `chrome://` / `about:` routing), and **Standard / Hover-Reveal / Zen (`H`)** interface modes.

### v1.1 — Deep Customization & Speed Dial
- **Custom Theme Builder** (3-color `trail / head / hover` RGB picker) & **Custom Glyph Pool** input.
- **One-Click Focus Presets** (*Matrix Classic*, *Deep Focus*, *Cyber Overdrive*).
- **Minimalist Pinned Links Dock** (local CRUD + monochrome SVG icons).
- **Typing Charset Shift** & opt-in **New Tab Search Autofocus** (`autofocusSearch`).

### v1.2 — Power Features & Automated Release CI
- **Opt-In Transparent Background Layering** (`transparent: true` + CSS radial vignettes / compressed local image in `chrome.storage.local`).
- **Quick Scratchpad Drawer** (`N` shortcut) backed by `chrome.storage.local`.
- Automated packaging (`scripts/package.mjs` + GitHub Actions) producing `digital-rain-extension-mv3.zip` and `digital-rain-wallpaper-engine.zip`.
