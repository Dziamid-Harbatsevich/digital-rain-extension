export type InterfaceMode = 'standard' | 'hover' | 'zen';
export type SearchEngineId = 'google' | 'duckduckgo' | 'brave' | 'perplexity';
export type BackgroundMode = 'solid' | 'vignette' | 'image';

export interface CustomThemeColors {
  trail: [number, number, number];
  head: [number, number, number];
  hover: [number, number, number];
}

export interface PinnedLink {
  id: string;
  label: string;
  url: string;
  icon: string;
}

export interface WidgetToggles {
  clock: boolean;
  search: boolean;
  dock: boolean;
  scratchpad: boolean;
}

export interface SyncSettings {
  theme: string;
  customTheme: CustomThemeColors;
  speed: number;
  density: number;
  charset: string;
  customChars: string;
  backgroundColor: string;
  backgroundMode: BackgroundMode;
  wallpaperDim: number;
  interfaceMode: InterfaceMode;
  standby: boolean;
  showStats: boolean;
  use24hClock: boolean;
  showSeconds: boolean;
  searchEngine: SearchEngineId;
  typingCharsetShift: boolean;
  widgets: WidgetToggles;
  pinnedLinks: PinnedLink[];
}

export interface LocalAssets {
  scratchpadText: string;
  customWallpaperDataUrl: string;
}

export const DEFAULT_SYNC_SETTINGS: SyncSettings = {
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
  backgroundColor: '#000000',
  backgroundMode: 'solid',
  wallpaperDim: 0.45,
  interfaceMode: 'standard',
  standby: false,
  showStats: false,
  use24hClock: true,
  showSeconds: false,
  searchEngine: 'google',
  typingCharsetShift: false,
  widgets: {
    clock: true,
    search: true,
    dock: true,
    scratchpad: true,
  },
  pinnedLinks: [
    { id: 'gh', label: 'GitHub', url: 'https://github.com', icon: 'github' },
    { id: 'npm', label: 'npm', url: 'https://npmjs.com', icon: 'package' },
    { id: 'mdn', label: 'MDN', url: 'https://mozilla.org', icon: 'book' },
  ],
};

export const DEFAULT_LOCAL_ASSETS: LocalAssets = {
  scratchpadText: '',
  customWallpaperDataUrl: '',
};

export const SYNC_STORAGE_KEY = 'dr_sync_settings_v1';
export const LOCAL_STORAGE_KEY = 'dr_local_assets_v1';

const MIRROR_BG_KEY = 'dr_boot_bg';
const MIRROR_STANDBY_KEY = 'dr_boot_standby';
const MIRROR_MODE_KEY = 'dr_boot_mode';
const MIRROR_BG_MODE_KEY = 'dr_boot_bg_mode';
const MIRROR_WALLPAPER_DIM_KEY = 'dr_boot_wallpaper_dim';
const MIRROR_WALLPAPER_URL_KEY = 'dr_boot_wallpaper_url';
const MIRROR_CLOCK_24H_KEY = 'dr_boot_clock_24h';
const MIRROR_CLOCK_SEC_KEY = 'dr_boot_clock_sec';
const GUIDE_DISMISSED_KEY = 'dre_guide_dismissed';

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.sync && chrome.storage?.local);
}

export function writeBootMirror(settings: Partial<SyncSettings>): void {
  try {
    if (settings.backgroundColor !== undefined) {
      localStorage.setItem(MIRROR_BG_KEY, settings.backgroundColor);
    }
    if (settings.standby !== undefined) {
      localStorage.setItem(MIRROR_STANDBY_KEY, settings.standby ? '1' : '0');
    }
    if (settings.interfaceMode !== undefined) {
      localStorage.setItem(MIRROR_MODE_KEY, settings.interfaceMode);
    }
    if (settings.backgroundMode !== undefined) {
      localStorage.setItem(MIRROR_BG_MODE_KEY, settings.backgroundMode);
    }
    if (settings.wallpaperDim !== undefined) {
      localStorage.setItem(MIRROR_WALLPAPER_DIM_KEY, String(settings.wallpaperDim));
    }
    if (settings.use24hClock !== undefined) {
      localStorage.setItem(MIRROR_CLOCK_24H_KEY, settings.use24hClock ? '1' : '0');
    }
    if (settings.showSeconds !== undefined) {
      localStorage.setItem(MIRROR_CLOCK_SEC_KEY, settings.showSeconds ? '1' : '0');
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function writeLocalBootMirror(assets: Partial<LocalAssets>): void {
  try {
    if (assets.customWallpaperDataUrl !== undefined) {
      if (assets.customWallpaperDataUrl.length > 0) {
        localStorage.setItem(MIRROR_WALLPAPER_URL_KEY, assets.customWallpaperDataUrl);
      } else {
        localStorage.removeItem(MIRROR_WALLPAPER_URL_KEY);
      }
    }
  } catch {
    // Ignore localStorage quota limits if an unusually large image is stored
  }
}

export async function loadSyncSettings(): Promise<SyncSettings> {
  let raw: Partial<SyncSettings> | null = null;

  if (hasChromeStorage()) {
    const result = await chrome.storage.sync.get(SYNC_STORAGE_KEY);
    raw = (result[SYNC_STORAGE_KEY] as Partial<SyncSettings>) ?? null;
  } else {
    try {
      const json = localStorage.getItem(SYNC_STORAGE_KEY);
      raw = json ? (JSON.parse(json) as Partial<SyncSettings>) : null;
    } catch {
      raw = null;
    }
  }

  const merged: SyncSettings = {
    ...DEFAULT_SYNC_SETTINGS,
    ...raw,
    customTheme: {
      ...DEFAULT_SYNC_SETTINGS.customTheme,
      ...(raw?.customTheme ?? {}),
    },
    widgets: {
      ...DEFAULT_SYNC_SETTINGS.widgets,
      ...(raw?.widgets ?? {}),
    },
    pinnedLinks: Array.isArray(raw?.pinnedLinks)
      ? raw.pinnedLinks
      : DEFAULT_SYNC_SETTINGS.pinnedLinks,
  };

  writeBootMirror(merged);
  return merged;
}

export async function saveSyncSettings(settings: SyncSettings): Promise<void> {
  writeBootMirror(settings);

  if (hasChromeStorage()) {
    await chrome.storage.sync.set({ [SYNC_STORAGE_KEY]: settings });
    return;
  }

  try {
    localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore fallback errors
  }
}

export async function loadLocalAssets(): Promise<LocalAssets> {
  let raw: Partial<LocalAssets> | null = null;

  if (hasChromeStorage()) {
    const result = await chrome.storage.local.get(LOCAL_STORAGE_KEY);
    raw = (result[LOCAL_STORAGE_KEY] as Partial<LocalAssets>) ?? null;
  } else {
    try {
      const json = localStorage.getItem(LOCAL_STORAGE_KEY);
      raw = json ? (JSON.parse(json) as Partial<LocalAssets>) : null;
    } catch {
      raw = null;
    }
  }

  const merged: LocalAssets = {
    ...DEFAULT_LOCAL_ASSETS,
    ...(raw ?? {}),
  };

  writeLocalBootMirror(merged);
  return merged;
}

export async function saveLocalAssets(assets: LocalAssets): Promise<void> {
  writeLocalBootMirror(assets);

  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [LOCAL_STORAGE_KEY]: assets });
    return;
  }

  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(assets));
  } catch {
    // Ignore fallback errors
  }
}

export async function getGuideDismissed(): Promise<boolean> {
  if (hasChromeStorage()) {
    const result = await chrome.storage.local.get({ [GUIDE_DISMISSED_KEY]: false });
    return Boolean(result[GUIDE_DISMISSED_KEY]);
  }
  try {
    return localStorage.getItem(GUIDE_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export async function setGuideDismissed(dismissed: boolean): Promise<void> {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [GUIDE_DISMISSED_KEY]: dismissed });
    return;
  }
  try {
    localStorage.setItem(GUIDE_DISMISSED_KEY, dismissed ? '1' : '0');
  } catch {
    // Ignore fallback errors
  }
}
