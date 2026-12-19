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
import { initScratchpadWidget } from './widgets/scratchpad.js';
import { initWallpaperBridge, isWallpaperMode } from './wallpaper.js';

let engine: DigitalRainEngine | null = null;
let statsEl: HTMLElement | null = null;
let hoverWakeTimer: number | null = null;
let activeTransparent = false;

function isSafeImageDataUrl(value: string): boolean {
  return /^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i.test(value);
}

function hasBlockingOverlayOpen(): boolean {
  const hudPanel = document.getElementById('hud-panel');
  if (hudPanel && !hudPanel.hidden) return true;
  const scratchpadDrawer = document.getElementById('scratchpad-drawer');
  if (scratchpadDrawer && !scratchpadDrawer.hidden) return true;
  const guideBackdrop = document.querySelector<HTMLElement>('.dre-guide-backdrop');
  if (guideBackdrop && !guideBackdrop.hidden) return true;
  return false;
}

function wakeHoverReveal(): void {
  if (store.get().interfaceMode !== 'hover') return;
  document.documentElement.dataset.hoverActive = 'true';
  if (hoverWakeTimer !== null) {
    window.clearTimeout(hoverWakeTimer);
    hoverWakeTimer = null;
  }
  if (hasBlockingOverlayOpen()) return;
  hoverWakeTimer = window.setTimeout(() => {
    if (!hasBlockingOverlayOpen()) {
      delete document.documentElement.dataset.hoverActive;
    }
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

function isTransparentMode(state: SyncSettings): boolean {
  if (state.backgroundMode === 'vignette') return true;
  if (state.backgroundMode === 'image') {
    return isSafeImageDataUrl(store.getLocalAssets().customWallpaperDataUrl);
  }
  return false;
}

function replaceCanvasElement(oldCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const freshCanvas = oldCanvas.cloneNode(false) as HTMLCanvasElement;
  oldCanvas.replaceWith(freshCanvas);
  return freshCanvas;
}

function syncBackgroundLayer(state: SyncSettings): void {
  const root = document.documentElement;
  const layer = document.getElementById('wallpaper-layer');
  const rawUrl = store.getLocalAssets().customWallpaperDataUrl;
  const safeUrl = isSafeImageDataUrl(rawUrl) ? rawUrl : '';
  const effectiveMode =
    state.backgroundMode === 'image' && safeUrl.length === 0 ? 'solid' : state.backgroundMode;

  root.dataset.bgMode = effectiveMode;
  root.style.setProperty('--wallpaper-dim', String(state.wallpaperDim));

  document.getElementById('dr-boot-wallpaper-style')?.remove();

  if (!layer) return;

  if (effectiveMode === 'image' && safeUrl.length > 0) {
    layer.style.backgroundImage = `url("${safeUrl}")`;
  } else {
    layer.style.backgroundImage = '';
  }
}

function mountEngine(canvas: HTMLCanvasElement, state: SyncSettings): void {
  if (engine) return;
  activeTransparent = isTransparentMode(state);

  engine = createDigitalRain(canvas, {
    theme: resolveActiveTheme(state),
    speed: state.speed,
    density: state.density,
    backgroundColor: state.backgroundColor,
    transparent: activeTransparent,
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

function bindGlobalShortcuts(getCanvas: () => HTMLCanvasElement, signal: AbortSignal): void {
  window.addEventListener('pointermove', wakeHoverReveal, { passive: true, signal });

  signal.addEventListener('abort', () => {
    if (hoverWakeTimer !== null) {
      window.clearTimeout(hoverWakeTimer);
      hoverWakeTimer = null;
    }
  });

  document.addEventListener(
    'dblclick',
    (event: MouseEvent) => {
      if (event.target !== getCanvas()) return;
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
          getCanvas().focus();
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
        getCanvas().focus();
      }
    },
    { signal },
  );
}

async function bootstrapWallpaperScene(
  initialCanvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<void> {
  let canvas = initialCanvas;
  const clockEl = document.getElementById('clock-widget');
  if (clockEl) clockEl.hidden = true;

  const wpState = initWallpaperBridge(
    () => engine,
    (next) => {
      const nextTransparent = next.backgroundMode === 'vignette';
      document.documentElement.dataset.bgMode = next.backgroundMode;
      if (clockEl) clockEl.hidden = !next.showClock;

      if (nextTransparent !== activeTransparent) {
        unmountEngine();
        canvas = replaceCanvasElement(canvas);
        activeTransparent = nextTransparent;
        engine = createDigitalRain(canvas, {
          theme:
            next.theme === 'Custom'
              ? { name: 'Custom', ...next.customTheme }
              : next.theme,
          speed: next.speed,
          density: next.density,
          backgroundColor: '#000000',
          transparent: activeTransparent,
          pauseOffscreen: false,
          respectReducedMotion: false,
          config: {
            chars:
              next.charset === 'custom' && next.customChars.trim().length > 0
                ? next.customChars
                : next.charset,
          },
          onThemeChange: applyThemeCssVariables,
        });
      }
    },
  );

  activeTransparent = wpState.backgroundMode === 'vignette';
  engine = createDigitalRain(canvas, {
    theme: wpState.theme,
    speed: wpState.speed,
    density: wpState.density,
    backgroundColor: '#000000',
    transparent: activeTransparent,
    pauseOffscreen: false,
    respectReducedMotion: false,
    config: { chars: wpState.charset },
    onThemeChange: applyThemeCssVariables,
  });

  initClockWidget(() => engine, signal);
  signal.addEventListener('abort', unmountEngine);
}

async function bootstrap(): Promise<void> {
  const controller = new AbortController();
  const { signal } = controller;

  window.addEventListener('pagehide', () => controller.abort(), { once: true });

  const initialCanvas = document.getElementById('rain-canvas');
  if (!(initialCanvas instanceof HTMLCanvasElement)) return;

  if (isWallpaperMode()) {
    await bootstrapWallpaperScene(initialCanvas, signal);
    return;
  }

  let canvas = initialCanvas;
  statsEl = document.getElementById('stats-hud');

  const initialState = await store.init(signal);
  syncLayoutAttributes(initialState);
  syncBackgroundLayer(initialState);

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
    syncBackgroundLayer(nextState);

    if (changedKeys.includes('standby')) {
      if (nextState.standby) {
        unmountEngine();
        return;
      }
      mountEngine(canvas, nextState);
      return;
    }

    if (!engine) return;

    const nextTransparent = isTransparentMode(nextState);
    if (nextTransparent !== activeTransparent) {
      unmountEngine();
      canvas = replaceCanvasElement(canvas);
      mountEngine(canvas, nextState);
      return;
    }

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

  store.subscribeLocalAssets((_nextAssets, changedLocalKeys) => {
    if (!changedLocalKeys.includes('customWallpaperDataUrl')) return;
    const currentState = store.get();
    syncBackgroundLayer(currentState);

    if (!engine) return;
    const nextTransparent = isTransparentMode(currentState);
    if (nextTransparent !== activeTransparent) {
      unmountEngine();
      canvas = replaceCanvasElement(canvas);
      mountEngine(canvas, currentState);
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
  initScratchpadWidget(document.body, () => canvas, signal);
  bindGlobalShortcuts(() => canvas, signal);
}

void bootstrap();
