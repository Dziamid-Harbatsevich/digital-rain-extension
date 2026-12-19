import {
  createDigitalRain,
  type DigitalRainEngine,
  type RainTheme,
} from '../vendor/digital-rain-canvas/engine.js';
import { store } from './state.js';
import { initHud } from './hud.js';
import type { SyncSettings } from './storage.js';
import { initClockWidget } from './widgets/clock.js';
import { initSearchWidget } from './widgets/search.js';
import { initDockWidget } from './widgets/dock.js';
import { initGuide } from './widgets/guide.js';

let engine: DigitalRainEngine | null = null;
let statsEl: HTMLElement | null = null;
let hoverWakeTimer: number | null = null;

function wakeHoverReveal(): void {
  if (store.get().interfaceMode !== 'hover') return;
  document.documentElement.dataset.hoverActive = 'true';
  if (hoverWakeTimer !== null) window.clearTimeout(hoverWakeTimer);
  hoverWakeTimer = window.setTimeout(() => {
    delete document.documentElement.dataset.hoverActive;
    hoverWakeTimer = null;
  }, 3000);
}

function applyThemeCssVariables(theme: RainTheme): void {
  const root = document.documentElement;
  const [tr, tg, tb] = theme.trail;
  const [hr, hg, hb] = theme.head;
  const [vr, vg, vb] = theme.hover;

  root.style.setProperty('--dr-trail-rgb', `${tr}, ${tg}, ${tb}`);
  root.style.setProperty('--dr-head-rgb', `${hr}, ${hg}, ${hb}`);
  root.style.setProperty('--dr-hover-rgb', `${vr}, ${vg}, ${vb}`);
}

function resolveActiveTheme(state: SyncSettings): string | RainTheme {
  if (state.theme === 'Custom') {
    return {
      name: 'Custom',
      trail: state.customTheme.trail,
      head: state.customTheme.head,
      hover: state.customTheme.hover,
    };
  }
  return state.theme;
}

function resolveActiveChars(state: SyncSettings): string {
  if (state.charset === 'custom' && state.customChars.trim().length > 0) {
    return state.customChars;
  }
  return state.charset;
}

function mountEngine(canvas: HTMLCanvasElement, state: SyncSettings): void {
  if (engine) return;

  engine = createDigitalRain(canvas, {
    theme: resolveActiveTheme(state),
    speed: state.speed,
    density: state.density,
    backgroundColor: state.backgroundColor,
    pauseOffscreen: true,
    respectReducedMotion: true,
    config: {
      chars: resolveActiveChars(state),
    },
    onThemeChange: (nextTheme) => {
      applyThemeCssVariables(nextTheme);
    },
    onStats: ({ fps, frameTimeMs, cellCount }) => {
      if (!statsEl || !store.get().showStats) return;
      statsEl.textContent = `${fps} FPS · ${frameTimeMs.toFixed(1)} ms · ${cellCount} cells`;
    },
  });
}

function unmountEngine(): void {
  if (!engine) return;
  engine.destroy();
  engine = null;
  if (statsEl) {
    statsEl.textContent = '';
  }
}

function syncLayoutAttributes(state: SyncSettings): void {
  const root = document.documentElement;
  root.dataset.mode = state.interfaceMode;
  root.dataset.standby = state.standby ? 'true' : 'false';
  root.style.backgroundColor = state.backgroundColor;

  const standbyView = document.getElementById('standby-view');
  const overlayRoot = document.getElementById('overlay-root');
  if (standbyView) standbyView.hidden = !state.standby;
  if (overlayRoot) overlayRoot.hidden = state.standby;

  if (statsEl) {
    statsEl.hidden = !state.showStats || state.standby;
    if (statsEl.hidden) statsEl.textContent = '';
  }
}

function bindGlobalShortcuts(canvas: HTMLCanvasElement, signal: AbortSignal): void {
  window.addEventListener('pointermove', wakeHoverReveal, { passive: true, signal });

  signal.addEventListener('abort', () => {
    if (hoverWakeTimer !== null) {
      window.clearTimeout(hoverWakeTimer);
      hoverWakeTimer = null;
    }
  });

  canvas.addEventListener(
    'dblclick',
    () => {
      const current = store.get().interfaceMode;
      store.patch({ interfaceMode: current === 'zen' ? 'standard' : 'zen' });
    },
    { signal },
  );

  document.addEventListener(
    'visibilitychange',
    () => {
      if (!engine) return;
      if (document.hidden) {
        engine.setPaused(true);
      } else if (!store.get().standby) {
        engine.setPaused(false);
      }
    },
    { signal },
  );

  window.addEventListener(
    'keydown',
    (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        wakeHoverReveal();
        document.getElementById('search-input')?.focus();
        return;
      }

      if (isTyping) {
        if (event.key === 'Escape') {
          target.blur();
          canvas.focus();
        }
        return;
      }

      if (event.key === '/') {
        event.preventDefault();
        wakeHoverReveal();
        document.getElementById('search-input')?.focus();
      } else if (event.code === 'Space') {
        event.preventDefault();
        engine?.togglePause();
      } else if (event.key.toLowerCase() === 'h') {
        const current = store.get().interfaceMode;
        store.patch({ interfaceMode: current === 'zen' ? 'standard' : 'zen' });
      } else if (event.key === 'Escape') {
        const hudPanel = document.getElementById('hud-panel');
        const hudToggle = document.getElementById('hud-toggle');
        if (hudPanel && !hudPanel.hidden) {
          hudPanel.hidden = true;
          hudToggle?.setAttribute('aria-expanded', 'false');
        }
        canvas.focus();
      }
    },
    { signal },
  );
}

async function bootstrap(): Promise<void> {
  const controller = new AbortController();
  const { signal } = controller;

  window.addEventListener('pagehide', () => controller.abort(), { once: true });

  const canvas = document.getElementById('rain-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) return;

  statsEl = document.getElementById('stats-hud');

  const initialState = await store.init(signal);
  syncLayoutAttributes(initialState);

  if (!initialState.standby) {
    mountEngine(canvas, initialState);
  }

  document.getElementById('standby-activate')?.addEventListener(
    'click',
    () => {
      store.patch({ standby: false });
    },
    { signal },
  );

  store.subscribe((nextState, changedKeys) => {
    syncLayoutAttributes(nextState);

    if (changedKeys.includes('standby')) {
      if (nextState.standby) {
        unmountEngine();
        return;
      }
      mountEngine(canvas, nextState);
    }

    if (!engine) return;

    if (changedKeys.includes('theme') || changedKeys.includes('customTheme')) {
      engine.setTheme(resolveActiveTheme(nextState));
    }
    if (changedKeys.includes('speed')) {
      engine.setSpeed(nextState.speed);
    }
    if (changedKeys.includes('density')) {
      engine.setDensity(nextState.density);
    }
    if (changedKeys.includes('charset') || changedKeys.includes('customChars')) {
      engine.setChars(resolveActiveChars(nextState));
    }
    if (changedKeys.includes('backgroundColor')) {
      engine.setBackgroundColor(nextState.backgroundColor);
    }
  }, signal);

  const guide = await initGuide(document.body, signal, (prefill) => {
    const searchInput = document.getElementById('search-input');
    if (searchInput instanceof HTMLInputElement) {
      if (!store.get().widgets.search) {
        store.patch({
          widgets: {
            ...store.get().widgets,
            search: true,
          },
        });
      }
      wakeHoverReveal();
      if (prefill !== undefined) {
        searchInput.value = prefill;
      }
      searchInput.focus();
    }
  });

  initHud(() => engine, signal, () => guide.open());
  initClockWidget(() => engine, signal);
  initSearchWidget(() => engine, signal);
  initDockWidget(signal);
  bindGlobalShortcuts(canvas, signal);
}

void bootstrap();
