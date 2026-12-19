import {
  DEFAULT_LOCAL_ASSETS,
  DEFAULT_SYNC_SETTINGS,
  LOCAL_STORAGE_KEY,
  loadLocalAssets,
  loadSyncSettings,
  saveLocalAssets,
  saveSyncSettings,
  writeBootMirror,
  type LocalAssets,
  type SyncSettings,
} from './storage.js';

export type StateListener = (state: SyncSettings, changedKeys: Array<keyof SyncSettings>) => void;
export type LocalAssetsListener = (
  assets: LocalAssets,
  changedKeys: Array<keyof LocalAssets>,
) => void;

interface SyncBroadcastMessage {
  sourceId: string;
  state: SyncSettings;
  changedKeys: Array<keyof SyncSettings>;
}

const CHANNEL_NAME = 'digital-rain-sync';

export class AppStateStore {
  private state: SyncSettings = { ...DEFAULT_SYNC_SETTINGS };
  private localAssets: LocalAssets = { ...DEFAULT_LOCAL_ASSETS };
  private listeners = new Set<StateListener>();
  private localListeners = new Set<LocalAssetsListener>();
  private channel: BroadcastChannel | null = null;
  private readonly tabId = crypto.randomUUID();
  private persistTimer: number | null = null;

  async init(signal?: AbortSignal): Promise<SyncSettings> {
    const [syncData, localData] = await Promise.all([loadSyncSettings(), loadLocalAssets()]);
    this.state = syncData;
    this.localAssets = localData;

    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.addEventListener(
        'message',
        (event: MessageEvent<SyncBroadcastMessage>) => {
          const payload = event.data;
          if (!payload || payload.sourceId === this.tabId) return;
          this.state = payload.state;
          writeBootMirror(this.state);
          this.notify(payload.changedKeys);
        },
        signal ? { signal } : undefined,
      );

      signal?.addEventListener('abort', () => {
        this.channel?.close();
        this.channel = null;
      });
    }

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      const handleStorageChanged = (
        changes: Record<string, chrome.storage.StorageChange>,
        areaName: string,
      ) => {
        if (areaName !== 'local' || !changes[LOCAL_STORAGE_KEY]) return;

        const nextRaw = changes[LOCAL_STORAGE_KEY].newValue as Partial<LocalAssets> | undefined;
        const nextAssets: LocalAssets = {
          ...DEFAULT_LOCAL_ASSETS,
          ...(nextRaw ?? {}),
        };

        const changedLocalKeys = (Object.keys(nextAssets) as Array<keyof LocalAssets>).filter(
          (key) => this.localAssets[key] !== nextAssets[key],
        );

        if (changedLocalKeys.length === 0) return;

        this.localAssets = nextAssets;
        this.notifyLocal(changedLocalKeys);
      };

      chrome.storage.onChanged.addListener(handleStorageChanged);
      signal?.addEventListener('abort', () => {
        chrome.storage.onChanged.removeListener(handleStorageChanged);
      });
    }

    return this.state;
  }

  get(): Readonly<SyncSettings> {
    return this.state;
  }

  getLocalAssets(): Readonly<LocalAssets> {
    return this.localAssets;
  }

  subscribe(listener: StateListener, signal?: AbortSignal): () => void {
    this.listeners.add(listener);
    const unsubscribe = () => this.listeners.delete(listener);
    signal?.addEventListener('abort', unsubscribe);
    return unsubscribe;
  }

  subscribeLocalAssets(listener: LocalAssetsListener, signal?: AbortSignal): () => void {
    this.localListeners.add(listener);
    const unsubscribe = () => this.localListeners.delete(listener);
    signal?.addEventListener('abort', unsubscribe);
    return unsubscribe;
  }

  patch(partial: Partial<SyncSettings>): void {
    const changedKeys = (Object.keys(partial) as Array<keyof SyncSettings>).filter(
      (key) => this.state[key] !== partial[key],
    );

    if (changedKeys.length === 0) return;

    this.state = {
      ...this.state,
      ...partial,
    };

    writeBootMirror(this.state);
    this.notify(changedKeys);
    this.broadcast(changedKeys);
    this.schedulePersist();
  }

  async updateLocalAssets(partial: Partial<LocalAssets>): Promise<void> {
    const changedKeys = (Object.keys(partial) as Array<keyof LocalAssets>).filter(
      (key) => this.localAssets[key] !== partial[key],
    );

    if (changedKeys.length === 0) return;

    this.localAssets = {
      ...this.localAssets,
      ...partial,
    };

    this.notifyLocal(changedKeys);
    await saveLocalAssets(this.localAssets);
  }

  async resetDefaults(): Promise<void> {
    const fresh: SyncSettings = {
      ...DEFAULT_SYNC_SETTINGS,
      customTheme: { ...DEFAULT_SYNC_SETTINGS.customTheme },
      widgets: { ...DEFAULT_SYNC_SETTINGS.widgets },
      pinnedLinks: DEFAULT_SYNC_SETTINGS.pinnedLinks.map((item) => ({ ...item })),
    };

    const allKeys = Object.keys(fresh) as Array<keyof SyncSettings>;
    this.state = fresh;
    writeBootMirror(this.state);
    this.notify(allKeys);
    this.broadcast(allKeys);
    await saveSyncSettings(this.state);
  }

  isDefault(): boolean {
    return JSON.stringify(this.state) === JSON.stringify(DEFAULT_SYNC_SETTINGS);
  }

  private notify(changedKeys: Array<keyof SyncSettings>): void {
    for (const listener of this.listeners) {
      listener(this.state, changedKeys);
    }
  }

  private notifyLocal(changedKeys: Array<keyof LocalAssets>): void {
    for (const listener of this.localListeners) {
      listener(this.localAssets, changedKeys);
    }
  }

  private broadcast(changedKeys: Array<keyof SyncSettings>): void {
    if (!this.channel) return;
    const message: SyncBroadcastMessage = {
      sourceId: this.tabId,
      state: this.state,
      changedKeys,
    };
    this.channel.postMessage(message);
  }

  private schedulePersist(): void {
    if (this.persistTimer !== null) {
      window.clearTimeout(this.persistTimer);
    }
    this.persistTimer = window.setTimeout(() => {
      this.persistTimer = null;
      void saveSyncSettings(this.state);
    }, 150);
  }
}

export const store = new AppStateStore();
