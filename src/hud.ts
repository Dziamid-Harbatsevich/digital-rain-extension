import {
  DENSITY_PRESETS,
  SPEED_PRESETS,
  THEMES,
} from '../vendor/digital-rain-canvas/config.js';
import type { DigitalRainEngine } from '../vendor/digital-rain-canvas/engine.js';
import { store } from './state.js';
import type { InterfaceMode } from './storage.js';

const CHARSET_OPTIONS = [
  { id: 'katakana', label: 'Katakana' },
  { id: 'binary', label: 'Binary' },
  { id: 'hex', label: 'Hex' },
  { id: 'symbols', label: 'Symbols' },
] as const;

const MODE_OPTIONS: Array<{ id: InterfaceMode; label: string }> = [
  { id: 'standard', label: 'Standard' },
  { id: 'hover', label: 'Hover-Reveal' },
  { id: 'zen', label: 'Zen (H)' },
];

export function initHud(getEngine: () => DigitalRainEngine | null, signal: AbortSignal): void {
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

  const render = () => {
    const state = store.get();
    const themeNames = [...THEMES.map((t) => t.name), 'Custom'];
    const currentSpeedLabel =
      SPEED_PRESETS.find((p) => p.value === state.speed)?.label ?? `${state.speed}x`;
    const currentDensityLabel =
      DENSITY_PRESETS.find((p) => p.size === state.density)?.label ?? `${state.density}px`;
    const currentCharsetLabel =
      CHARSET_OPTIONS.find((c) => c.id === state.charset)?.label ?? state.charset;
    const currentModeLabel =
      MODE_OPTIONS.find((m) => m.id === state.interfaceMode)?.label ?? state.interfaceMode;

    container.innerHTML = `
      <div class="hud-row">
        <span>Theme</span>
        <button type="button" data-action="cycle-theme">${state.theme}</button>
      </div>
      <div class="hud-row">
        <span>Charset</span>
        <button type="button" data-action="cycle-charset">${currentCharsetLabel}</button>
      </div>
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
        <span>Telemetry</span>
        <button type="button" data-action="toggle-stats">${state.showStats ? 'On' : 'Off'}</button>
      </div>
      <div class="hud-row">
        <span>Snapshot</span>
        <button type="button" data-action="snapshot">1200×630 PNG</button>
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

    container.dataset.themeNames = JSON.stringify(themeNames);
  };

  container.addEventListener(
    'click',
    (event: MouseEvent) => {
      const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
      if (!btn) return;

      const state = store.get();
      const action = btn.dataset.action;

      if (action === 'cycle-theme') {
        const names = [...THEMES.map((t) => t.name), 'Custom'];
        const nextTheme = names[(names.indexOf(state.theme) + 1) % names.length];
        if (nextTheme) store.patch({ theme: nextTheme });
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
      } else if (action === 'toggle-stats') {
        store.patch({ showStats: !state.showStats });
      } else if (action === 'snapshot') {
        getEngine()?.snapshot();
      } else if (action === 'restore-defaults') {
        void store.resetDefaults();
      } else if (action === 'standby') {
        setOpen(false);
        store.patch({ standby: true });
      }
    },
    { signal },
  );

  render();
  store.subscribe(render, signal);
}
