import type { DigitalRainEngine, RainTheme } from '../vendor/digital-rain-canvas/engine.js';
import type { BackgroundMode } from './storage.js';

export interface WallpaperProperty {
  value?: string | number | boolean;
}

export interface WallpaperUserProperties {
  theme?: WallpaperProperty;
  customtrail?: WallpaperProperty;
  customhead?: WallpaperProperty;
  customhover?: WallpaperProperty;
  speed?: WallpaperProperty;
  density?: WallpaperProperty;
  charset?: WallpaperProperty;
  customchars?: WallpaperProperty;
  vignette?: WallpaperProperty;
  showclock?: WallpaperProperty;
}

interface WallpaperPropertyListener {
  applyUserProperties?: (properties: WallpaperUserProperties) => void;
  setPaused?: (isPaused: boolean) => void;
}

declare global {
  interface Window {
    wallpaperPropertyListener?: WallpaperPropertyListener;
  }
}

export interface WallpaperBridgeState {
  theme: string;
  customTheme: {
    trail: [number, number, number];
    head: [number, number, number];
    hover: [number, number, number];
  };
  speed: number;
  density: number;
  charset: string;
  customChars: string;
  backgroundMode: BackgroundMode;
  showClock: boolean;
}

export function isWallpaperMode(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.get('mode') === 'wallpaper';
}

function parseWallpaperColor(raw: unknown, fallback: [number, number, number]): [number, number, number] {
  if (typeof raw !== 'string') return fallback;
  const parts = raw.trim().split(/\s+/).map(Number);
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return fallback;
  const toByte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return Array.of(toByte(parts[0]!), toByte(parts[1]!), toByte(parts[2]!)) as [number, number, number];
}

export function initWallpaperBridge(
  getEngine: () => DigitalRainEngine | null,
  onStateChange: (state: WallpaperBridgeState) => void,
): WallpaperBridgeState {
  const state: WallpaperBridgeState = {
    theme: 'Classic',
    customTheme: {
      trail: Array.of(0, 255, 70) as [number, number, number],
      head: Array.of(210, 255, 220) as [number, number, number],
      hover: Array.of(255, 255, 255) as [number, number, number],
    },
    speed: 5.4,
    density: 14,
    charset: 'katakana',
    customChars: '',
    backgroundMode: 'solid',
    showClock: false,
  };

  document.documentElement.dataset.wallpaper = 'true';

  const applyToEngine = () => {
    const engine = getEngine();
    if (!engine) return;

    const activeTheme: string | RainTheme =
      state.theme === 'Custom'
        ? {
            name: 'Custom',
            trail: state.customTheme.trail,
            head: state.customTheme.head,
            hover: state.customTheme.hover,
          }
        : state.theme;

    engine.setTheme(activeTheme);
    engine.setSpeed(state.speed);
    engine.setDensity(state.density);
    engine.setChars(
      state.charset === 'custom' && state.customChars.trim().length > 0
        ? state.customChars
        : state.charset,
    );
  };

  window.wallpaperPropertyListener = {
    applyUserProperties(props: WallpaperUserProperties) {
      if (props.theme?.value !== undefined) {
        state.theme = String(props.theme.value);
      }
      if (props.customtrail?.value !== undefined) {
        state.customTheme.trail = parseWallpaperColor(
          props.customtrail.value,
          state.customTheme.trail,
        );
      }
      if (props.customhead?.value !== undefined) {
        state.customTheme.head = parseWallpaperColor(
          props.customhead.value,
          state.customTheme.head,
        );
      }
      if (props.customhover?.value !== undefined) {
        state.customTheme.hover = parseWallpaperColor(
          props.customhover.value,
          state.customTheme.hover,
        );
      }
      if (props.speed?.value !== undefined) {
        const speed = Number(props.speed.value);
        if (!Number.isNaN(speed) && speed > 0) state.speed = speed;
      }
      if (props.density?.value !== undefined) {
        const density = Number(props.density.value);
        if (!Number.isNaN(density) && density >= 8) state.density = density;
      }
      if (props.charset?.value !== undefined) {
        state.charset = String(props.charset.value);
      }
      if (props.customchars?.value !== undefined) {
        state.customChars = String(props.customchars.value);
      }
      if (props.vignette?.value !== undefined) {
        state.backgroundMode = Boolean(props.vignette.value) ? 'vignette' : 'solid';
      }
      if (props.showclock?.value !== undefined) {
        state.showClock = Boolean(props.showclock.value);
      }

      applyToEngine();
      onStateChange({ ...state });
    },
    setPaused(isPaused: boolean) {
      getEngine()?.setPaused(Boolean(isPaused));
    },
  };

  return state;
}
