# Store Listing & Reviewer Compliance — Digital Rain New Tab

Shared submission copy, permission justifications, privacy disclosures, and store-specific checklists for **Chrome Web Store**, **Microsoft Edge Add-ons**, and **Firefox Add-ons (AMO)**.

---

## 1. Shared Store Metadata

- **Extension Name:** Digital Rain New Tab
- **Short Summary (≤ 132 chars):**
  > High-DPI HTML5 Canvas digital rain simulation for your New Tab page with a monospace clock, developer bang search, and Zen mode.
- **Category:** Productivity / Appearance & Themes
- **Primary Language:** English
- **Homepage / Source Repository:** `https://github.com`
- **Core Engine Repository:** `https://github.com`

### Detailed Description
> Transform every New Tab into a smooth, 60–120 FPS interactive digital rain simulation powered by the zero-dependency `digital-rain-canvas` engine.
>
> **Features:**
> - **Hardware-Accelerated Digital Rain:** Stateful glyph decay, organic character mutation, parallax depth, tactile cursor repulsion, and click/tap shockwave ripples.
> - **Deep Customization & Transparent Backdrops:** Apply one-click Focus Presets (*Classic*, *Focus*, *Overdrive*), switch color palettes (`Classic`, `Cyber`, `Amber`, `Crimson`, or a custom 3-color RGB palette), character sets (`Katakana`, `Binary`, `Hex`, `Symbols`, or custom glyph pools), stream velocity, grid density, and opt-in backdrop layers (`Solid`, `Radial Vignette`, or compressed local WebP wallpaper images with an adjustable dim slider).
> - **Minimalist Developer Utilities:** Optional monospace digital clock (with hourly shockwave ripples and 12h/24h formats), quick-search bar (`/` or `Cmd/Ctrl + K`, or global `Alt + Shift + D`) with 16 developer bangs (`!gh`, `!npm`, `!mdn`, `!so`, `!pkg`, `!crates`, `!pypi`), local 8-slot pinned links dock, slide-over monospace scratchpad drawer (`N`), and an interactive `?` Quick Workflow Guide.
> - **Focus & Power Modes:** Choose between **Standard**, **Hover-Reveal**, and **Zen Mode (`H`)**, or switch to **Standby Mode** to unload the canvas completely on battery power.
> - **100% Local & Private:** Zero external network calls, zero analytics, and zero tracking.

---

## 2. Single-Purpose & Permission Justifications

### Single-Purpose Statement
> Replaces the browser's New Tab page (`chrome_url_overrides.newtab`) with a customizable, interactive HTML5 Canvas digital rain simulation and lightweight New Tab utility overlay.

### Declared Permissions (`manifest.json`)

| Permission | Justification |
| :--- | :--- |
| **`storage`** | Used exclusively to persist user preferences (`theme`, `speed`, `density`, `charset`, `backgroundMode`, `interfaceMode`, `searchEngine`, `pinnedLinks`) via `chrome.storage.sync` and local data (`scratchpadText`, optional compressed local wallpaper Data URL, and `dre_guide_dismissed`) via `chrome.storage.local`. |

### Omitted Permissions (Explicit Non-Use)
- **No `tabs`, `bookmarks`, `topSites`, or `history` permissions:** Pinned links are entered manually by the user and stored locally; browser-internal routes (`chrome://`, `about:`) are opened via the active-tab `chrome.tabs.update({ url })` API, which requires zero extra permissions.
- **No host permissions (`<all_urls>`):** The extension runs strictly inside its own sandboxed `newtab.html` page and injects zero content scripts into external websites.

---

## 3. Privacy & Data Collection Disclosure

- **Data Collected:** None. All configuration settings, pinned shortcuts, scratchpad notes, and optional local wallpaper images remain strictly inside the user's browser storage (`chrome.storage.sync` / `chrome.storage.local`).
- **External Network Requests:** None. All scripts, stylesheets, icons, and engine modules are bundled locally inside the extension package.
- **Third-Party Analytics / Ads:** None.

---

## 4. Chrome Web Store & Edge Add-ons Checklist

- **Package Artifact:** `digital-rain-extension-v1.2.0-mv3.zip` (containing `manifest.json`, `newtab.html`, `dist/`, `styles/`, `vendor/`, and `icons/`—excluding `node_modules/`, `src/`, and `.git/`).
- **Content Security Policy:** Default Manifest V3 CSP (`script-src 'self'; object-src 'self';`). Zero inline `<script>` tags, zero `eval()`, and zero remote code loading.
- **Visual Assets Required:**
  - Store Icon: `128×128` PNG (`icons/icon-128.png`)
  - Screenshots (`1280×800` PNG):
    1. Standard Mode (`Classic` theme + monospace clock + search bar + pinned dock)
    2. Extended Controls HUD open (`Cyber` / `Amber` theme + telemetry)
    3. Quick Scratchpad Drawer (`N`) & Quick Workflow Guide (`?`)
    4. Radial Vignette / Custom Wallpaper Backdrop & Zen Mode (`H`)

---

## 5. Firefox Add-ons (AMO) Specific Requirements

### 5.1 Required `manifest.json` Gecko Metadata
Ensure `browser_specific_settings.gecko` in `manifest.json` declares both `strict_min_version` and `data_collection_permissions` (suppresses data-collection warnings in Firefox 140+):

```json
  "browser_specific_settings": {
    "gecko": {
      "id": "digital-rain-extension@dziamid-harbatsevich",
      "strict_min_version": "140.0",
      "data_collection_permissions": {
        "required": ["none"]
      }
    }
  }
```

### 5.2 AMO Reviewer Notes & Source Archive
Because `dist/*.js` is compiled from TypeScript (`src/*.ts`) and `vendor/` is copied from `digital-rain-canvas`, upload `digital-rain-extension-v1.2.0-source.zip` alongside `digital-rain-extension-v1.2.0-mv3.zip` on AMO with these exact build instructions:

> **Reviewer Build Instructions:**
> 1. Environment: Node.js `>= 22.0.0` and npm `>= 10.0.0` (tested on Node 24).
> 2. Install devDependencies (`typescript`, `@types/chrome`, `digital-rain-canvas`): `npm ci`
> 3. Generate icons, vendor `digital-rain-canvas`, and compile TypeScript (`src/*.ts` -> `dist/*.js`): `npm run build`
> 4. Note: TypeScript compiles directly to unminified, human-readable ES2022 modules with no bundler or obfuscation.
