import {
  DENSITY_PRESETS,
  SPEED_PRESETS,
  THEMES,
} from '../vendor/digital-rain-canvas/config.js';
import type { DigitalRainEngine } from '../vendor/digital-rain-canvas/engine.js';
import { store } from './state.js';
import type {
  BackgroundMode,
  CustomThemeColors,
  InterfaceMode,
  SearchEngineId,
  SyncSettings,
} from './storage.js';
import { compressWallpaperFile } from './wallpaper-upload.js';

const CHARSET_OPTIONS = [
  { id: 'katakana', label: 'Katakana' },
  { id: 'binary', label: 'Binary' },
  { id: 'hex', label: 'Hex' },
  { id: 'symbols', label: 'Symbols' },
  { id: 'custom', label: 'Custom' },
] as const;

const MODE_OPTIONS: Array<{ id: InterfaceMode; label: string }> = [
  { id: 'standard', label: 'Standard' },
  { id: 'hover', label: 'Hover-Reveal' },
  { id: 'zen', label: 'Zen (H)' },
];

const SEARCH_ENGINE_OPTIONS: Array<{ id: SearchEngineId; label: string }> = [
  { id: 'google', label: 'Google' },
  { id: 'duckduckgo', label: 'DuckDuckGo' },
  { id: 'brave', label: 'Brave' },
  { id: 'perplexity', label: 'Perplexity' },
];

const BG_MODE_OPTIONS: Array<{ id: BackgroundMode; label: string }> = [
  { id: 'solid', label: 'Solid (Fast)' },
  { id: 'vignette', label: 'Radial Vignette' },
  { id: 'image', label: 'Custom Image' },
];

interface FocusPreset {
  id: string;
  label: string;
  patch: Partial<SyncSettings>;
}

const FOCUS_PRESETS: FocusPreset[] = [
  {
    id: 'classic',
    label: 'Classic',
    patch: { theme: 'Classic', speed: 5.4, density: 14, charset: 'katakana' },
  },
  {
    id: 'focus',
    label: 'Focus',
    patch: { theme: 'Amber', speed: 2.7, density: 18, charset: 'binary' },
  },
  {
    id: 'overdrive',
    label: 'Overdrive',
    patch: { theme: 'Cyber', speed: 8.1, density: 12, charset: 'hex' },
  },
];

function rgbToHex(rgb: [number, number, number]): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16) || 0;
  const g = Number.parseInt(clean.slice(2, 4), 16) || 0;
  const b = Number.parseInt(clean.slice(4, 6), 16) || 0;
  return Array.of(r, g, b) as [number, number, number];
}

function escapeAttr(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

export function initHud(
  getEngine: () => DigitalRainEngine | null,
  signal: AbortSignal,
  onOpenGuide?: () => void,
): void {
  const toggleBtn = document.getElementById('hud-toggle');
  const closeBtn = document.getElementById('hud-close');
  const panel = document.getElementById('hud-panel');
  const container = document.getElementById('hud-controls');

  if (!toggleBtn || !closeBtn || !panel || !container) return;

  const setOpen = (open: boolean) => {
    panel.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
  };

  toggleBtn.addEventListener('click', () => setOpen(Boolean(panel.hidden)), { signal });
  closeBtn.addEventListener('click', () => setOpen(false), { signal });

  document.addEventListener(
    'pointerdown',
    (event: PointerEvent) => {
      if (panel.hidden) return;
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (!panel.contains(target) && !toggleBtn.contains(target)) {
        setOpen(false);
      }
    },
    { signal },
  );

  const render = () => {
    const activeEl = document.activeElement;
    if (
      activeEl instanceof HTMLInputElement &&
      activeEl.type !== 'range' &&
      container.contains(activeEl)
    ) {
      return;
    }

    const state = store.get();
    const hasCustomImage = store.getLocalAssets().customWallpaperDataUrl.length > 0;
    const currentSpeedLabel =
      SPEED_PRESETS.find((p) => p.value === state.speed)?.label ?? `${state.speed}x`;
    const currentDensityLabel =
      DENSITY_PRESETS.find((p) => p.size === state.density)?.label ?? `${state.density}px`;
    const currentCharsetLabel =
      CHARSET_OPTIONS.find((c) => c.id === state.charset)?.label ?? state.charset;
    const currentModeLabel =
      MODE_OPTIONS.find((m) => m.id === state.interfaceMode)?.label ?? state.interfaceMode;
    const currentEngineLabel =
      SEARCH_ENGINE_OPTIONS.find((e) => e.id === state.searchEngine)?.label ?? state.searchEngine;
    const currentBgLabel =
      BG_MODE_OPTIONS.find((b) => b.id === state.backgroundMode)?.label ?? state.backgroundMode;

    const presetsHtml = FOCUS_PRESETS.map(
      (preset) => `<button type="button" data-preset="${preset.id}">${preset.label}</button>`,
    ).join('');

    const customThemeHtml =
      state.theme === 'Custom'
        ? `
        <div class="hud-subpanel">
          <label class="hud-color-item">
            <span>Trail</span>
            <input type="color" data-color-key="trail" value="${rgbToHex(state.customTheme.trail)}" />
          </label>
          <label class="hud-color-item">
            <span>Head</span>
            <input type="color" data-color-key="head" value="${rgbToHex(state.customTheme.head)}" />
          </label>
          <label class="hud-color-item">
            <span>Hover</span>
            <input type="color" data-color-key="hover" value="${rgbToHex(state.customTheme.hover)}" />
          </label>
        </div>
      `
        : '';

    const customImageHtml =
      state.backgroundMode === 'image'
        ? `
        <div class="hud-subpanel hud-wallpaper-panel">
          <div class="hud-wallpaper-actions">
            <label class="hud-file-btn">
              <span>${hasCustomImage ? 'Replace Image' : 'Upload Image'}</span>
              <input type="file" accept="image/*" data-input="wallpaper-file" hidden />
            </label>
            ${
              hasCustomImage
                ? `<button type="button" data-action="clear-wallpaper">Clear</button>`
                : ''
            }
          </div>
          <label class="hud-slider-item">
            <span id="hud-dim-label">Dim (${Math.round(state.wallpaperDim * 100)}%)</span>
            <input
              type="range"
              min="0.1"
              max="0.85"
              step="0.05"
              data-input="wallpaper-dim"
              value="${state.wallpaperDim}"
            />
          </label>
        </div>
      `
        : '';

    const customCharsHtml =
      state.charset === 'custom'
        ? `
        <div class="hud-subpanel">
          <input
            type="text"
            class="hud-text-input"
            data-input="custom-chars"
            placeholder="Custom glyphs (e.g. 01АБВXYZ)"
            maxlength="128"
            value="${escapeAttr(state.customChars)}"
          />
        </div>
      `
        : '';

    container.innerHTML = `
      <div class="hud-row">
        <span>Presets</span>
        <div class="hud-pill-group">${presetsHtml}</div>
      </div>
      <div class="hud-row">
        <span>Theme</span>
        <button type="button" data-action="cycle-theme">${state.theme}</button>
      </div>
      ${customThemeHtml}
      <div class="hud-row">
        <span>Backdrop</span>
        <button type="button" data-action="cycle-bg-mode">${currentBgLabel}</button>
      </div>
      ${customImageHtml}
      <div class="hud-row">
        <span>Charset</span>
        <button type="button" data-action="cycle-charset">${currentCharsetLabel}</button>
      </div>
      ${customCharsHtml}
      <div class="hud-row">
        <span>Speed</span>
        <button type="button" data-action="cycle-speed">${currentSpeedLabel}</button>
      </div>
      <div class="hud-row">
        <span>Density</span>
        <button type="button" data-action="cycle-density">${currentDensityLabel}</button>
      </div>
      <div class="hud-row">
        <span>Interface</span>
        <button type="button" data-action="cycle-mode">${currentModeLabel}</button>
      </div>
      <div class="hud-row">
        <span>Search Engine</span>
        <button type="button" data-action="cycle-search-engine">${currentEngineLabel}</button>
      </div>
      <div class="hud-row">
        <span>Clock Format</span>
        <div class="hud-pill-group">
          <button type="button" data-action="toggle-24h">${state.use24hClock ? '24h' : '12h'}</button>
          <button type="button" data-action="toggle-seconds">${state.showSeconds ? 'Sec On' : 'Sec Off'}</button>
        </div>
      </div>
      <div class="hud-row">
        <span>Widgets</span>
        <div class="hud-pill-group">
          <button type="button" data-widget="clock">${state.widgets.clock ? 'Clock ✓' : 'Clock'}</button>
          <button type="button" data-widget="search">${state.widgets.search ? 'Search ✓' : 'Search'}</button>
          <button type="button" data-widget="dock">${state.widgets.dock ? 'Dock ✓' : 'Dock'}</button>
          <button type="button" data-widget="scratchpad">${state.widgets.scratchpad ? 'Notes ✓' : 'Notes'}</button>
        </div>
      </div>
      <div class="hud-row">
        <span>Typing Shift</span>
        <button type="button" data-action="toggle-typing-shift">${state.typingCharsetShift ? 'On' : 'Off'}</button>
      </div>
      <div class="hud-row">
        <span>Telemetry</span>
        <button type="button" data-action="toggle-stats">${state.showStats ? 'On' : 'Off'}</button>
      </div>
      <div class="hud-row">
        <span>Snapshot</span>
        <button type="button" data-action="snapshot">1200×630 PNG</button>
      </div>
      <div class="hud-row">
        <span>Guide</span>
        <button type="button" data-action="open-guide">Shortcuts (?)</button>
      </div>
      <div class="hud-row">
        <span>Defaults</span>
        <button type="button" data-action="restore-defaults" ${store.isDefault() ? 'disabled' : ''}>
          Restore
        </button>
      </div>
      <div class="hud-row">
        <span>Effect</span>
        <button type="button" data-action="standby">Disable (Off)</button>
      </div>
    `;
  };

  container.addEventListener(
    'click',
    (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      const presetBtn = target.closest<HTMLButtonElement>('button[data-preset]');
      if (presetBtn) {
        const preset = FOCUS_PRESETS.find((p) => p.id === presetBtn.dataset.preset);
        if (preset) store.patch(preset.patch);
        return;
      }

      const widgetBtn = target.closest<HTMLButtonElement>('button[data-widget]');
      if (widgetBtn) {
        const key = widgetBtn.dataset.widget as 'clock' | 'search' | 'dock' | 'scratchpad' | undefined;
        if (key) {
          const current = store.get().widgets;
          store.patch({
            widgets: {
              ...current,
              [key]: !current[key],
            },
          });
        }
        return;
      }

      const btn = target.closest<HTMLButtonElement>('button[data-action]');
      if (!btn) return;

      const state = store.get();
      const action = btn.dataset.action;

      if (action === 'cycle-theme') {
        const names = [...THEMES.map((t) => t.name), 'Custom'];
        const nextTheme = names[(names.indexOf(state.theme) + 1) % names.length];
        if (nextTheme) store.patch({ theme: nextTheme });
      } else if (action === 'cycle-bg-mode') {
        const idx = BG_MODE_OPTIONS.findIndex((b) => b.id === state.backgroundMode);
        const next = BG_MODE_OPTIONS[(idx + 1) % BG_MODE_OPTIONS.length];
        if (next) store.patch({ backgroundMode: next.id });
      } else if (action === 'clear-wallpaper') {
        void store.updateLocalAssets({ customWallpaperDataUrl: '' }).then(() => {
          store.patch({ backgroundMode: 'solid' });
        });
      } else if (action === 'cycle-charset') {
        const idx = CHARSET_OPTIONS.findIndex((c) => c.id === state.charset);
        const next = CHARSET_OPTIONS[(idx + 1) % CHARSET_OPTIONS.length];
        if (next) store.patch({ charset: next.id });
      } else if (action === 'cycle-speed') {
        const idx = SPEED_PRESETS.findIndex((p) => p.value === state.speed);
        const next = SPEED_PRESETS[(idx + 1) % SPEED_PRESETS.length];
        if (next) store.patch({ speed: next.value });
      } else if (action === 'cycle-density') {
        const idx = DENSITY_PRESETS.findIndex((p) => p.size === state.density);
        const next = DENSITY_PRESETS[(idx + 1) % DENSITY_PRESETS.length];
        if (next) store.patch({ density: next.size });
      } else if (action === 'cycle-mode') {
        const idx = MODE_OPTIONS.findIndex((m) => m.id === state.interfaceMode);
        const next = MODE_OPTIONS[(idx + 1) % MODE_OPTIONS.length];
        if (next) store.patch({ interfaceMode: next.id });
      } else if (action === 'cycle-search-engine') {
        const idx = SEARCH_ENGINE_OPTIONS.findIndex((e) => e.id === state.searchEngine);
        const next = SEARCH_ENGINE_OPTIONS[(idx + 1) % SEARCH_ENGINE_OPTIONS.length];
        if (next) store.patch({ searchEngine: next.id });
      } else if (action === 'toggle-24h') {
        store.patch({ use24hClock: !state.use24hClock });
      } else if (action === 'toggle-seconds') {
        store.patch({ showSeconds: !state.showSeconds });
      } else if (action === 'toggle-typing-shift') {
        store.patch({ typingCharsetShift: !state.typingCharsetShift });
      } else if (action === 'toggle-stats') {
        store.patch({ showStats: !state.showStats });
      } else if (action === 'snapshot') {
        getEngine()?.snapshot();
      } else if (action === 'open-guide') {
        setOpen(false);
        onOpenGuide?.();
      } else if (action === 'restore-defaults') {
        void store.resetDefaults();
      } else if (action === 'standby') {
        setOpen(false);
        store.patch({ standby: true });
      }
    },
    { signal },
  );

  container.addEventListener(
    'input',
    (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) return;

      const colorKey = target.dataset.colorKey as keyof CustomThemeColors | undefined;
      if (colorKey) {
        const current = store.get().customTheme;
        store.patch({
          customTheme: {
            ...current,
            [colorKey]: hexToRgb(target.value),
          },
        });
        return;
      }

      if (target.dataset.input === 'custom-chars') {
        store.patch({ customChars: target.value });
        return;
      }

      if (target.dataset.input === 'wallpaper-dim') {
        const dim = Number.parseFloat(target.value);
        if (!Number.isNaN(dim)) {
          document.documentElement.style.setProperty('--wallpaper-dim', String(dim));
          const label = document.getElementById('hud-dim-label');
          if (label) label.textContent = `Dim (${Math.round(dim * 100)}%)`;
        }
      }
    },
    { signal },
  );

  container.addEventListener(
    'change',
    (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) return;

      if (target.dataset.input === 'wallpaper-dim') {
        const dim = Number.parseFloat(target.value);
        if (!Number.isNaN(dim)) {
          store.patch({ wallpaperDim: dim });
        }
        return;
      }

      if (target.dataset.input !== 'wallpaper-file') {
        return;
      }
      const file = target.files?.item(0);
      if (!file) return;

      void compressWallpaperFile(file)
        .then(async (dataUrl) => {
          await store.updateLocalAssets({ customWallpaperDataUrl: dataUrl });
          store.patch({ backgroundMode: 'image' });
          render();
        })
        .catch((err: unknown) => {
          window.alert(err instanceof Error ? err.message : 'Failed to load wallpaper image.');
        });
    },
    { signal },
  );

  render();
  store.subscribe(render, signal);
}
