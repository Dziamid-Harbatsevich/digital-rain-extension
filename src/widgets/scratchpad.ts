import { store } from '../state.js';

export interface ScratchpadController {
  open: () => void;
  close: () => void;
  toggle: () => void;
  isOpen: () => boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function initScratchpadWidget(
  root: HTMLElement,
  getCanvas: () => HTMLCanvasElement,
  signal: AbortSignal,
): ScratchpadController {
  let openState = false;
  let saveTimer: number | null = null;
  let lastSavedValue = store.getLocalAssets().scratchpadText;

  const triggerBtn = document.createElement('button');
  triggerBtn.type = 'button';
  triggerBtn.id = 'scratchpad-toggle';
  triggerBtn.className = 'dre-scratchpad-toggle';
  triggerBtn.setAttribute('aria-expanded', 'false');
  triggerBtn.setAttribute('aria-controls', 'scratchpad-drawer');
  triggerBtn.textContent = 'Notes (N)';
  root.appendChild(triggerBtn);

  const drawer = document.createElement('aside');
  drawer.id = 'scratchpad-drawer';
  drawer.className = 'dre-scratchpad-drawer';
  drawer.setAttribute('aria-label', 'Quick Scratchpad');
  drawer.hidden = true;

  drawer.innerHTML = `
    <header class="dre-scratchpad-header">
      <div class="dre-scratchpad-title-wrap">
        <h2>Scratchpad</h2>
        <span class="dre-scratchpad-status" id="scratchpad-status">Saved</span>
      </div>
      <div class="dre-scratchpad-actions">
        <button type="button" data-action="copy" title="Copy all text">Copy</button>
        <button type="button" data-action="clear" title="Clear notes">Clear</button>
        <button type="button" data-action="close" aria-label="Close scratchpad">Esc</button>
      </div>
    </header>
    <textarea
      id="scratchpad-textarea"
      class="dre-scratchpad-textarea"
      placeholder="Jot down commands, snippets, or quick notes... (Tab inserts 2 spaces)"
      spellcheck="false"
    ></textarea>
    <footer class="dre-scratchpad-footer">
      <span id="scratchpad-meta">0 chars · 1 line</span>
      <span>Stored locally</span>
    </footer>
  `;

  root.appendChild(drawer);

  const textarea = drawer.querySelector<HTMLTextAreaElement>('#scratchpad-textarea')!;
  const statusEl = drawer.querySelector<HTMLElement>('#scratchpad-status')!;
  const metaEl = drawer.querySelector<HTMLElement>('#scratchpad-meta')!;

  const updateMeta = (text: string) => {
    const chars = text.length;
    const lines = text.length === 0 ? 1 : text.split('\n').length;
    metaEl.textContent = `${chars.toLocaleString()} chars · ${lines} ${lines === 1 ? 'line' : 'lines'}`;
  };

  const flushSave = async () => {
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
    }
    const current = textarea.value;
    if (current === lastSavedValue) {
      statusEl.textContent = 'Saved';
      return;
    }
    lastSavedValue = current;
    statusEl.textContent = 'Saving...';
    await store.updateLocalAssets({ scratchpadText: current });
    statusEl.textContent = 'Saved';
  };

  const scheduleSave = () => {
    statusEl.textContent = 'Editing...';
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
    }
    saveTimer = window.setTimeout(() => {
      void flushSave();
    }, 300);
  };

  const setOpen = (nextOpen: boolean) => {
    if (openState === nextOpen) return;
    openState = nextOpen;
    drawer.hidden = !nextOpen;
    triggerBtn.setAttribute('aria-expanded', String(nextOpen));
    document.documentElement.dataset.scratchpadOpen = nextOpen ? 'true' : 'false';

    if (nextOpen) {
      const hudPanel = document.getElementById('hud-panel');
      const hudToggle = document.getElementById('hud-toggle');
      if (hudPanel && !hudPanel.hidden) {
        hudPanel.hidden = true;
        hudToggle?.setAttribute('aria-expanded', 'false');
      }
      textarea.focus();
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    } else {
      void flushSave();
      getCanvas().focus();
    }
  };

  const open = () => setOpen(true);
  const close = () => setOpen(false);
  const toggle = () => setOpen(!openState);

  const syncVisibility = () => {
    const enabled = store.get().widgets.scratchpad;
    triggerBtn.hidden = !enabled;
    if (!enabled && openState) {
      setOpen(false);
    }
  };

  textarea.value = lastSavedValue;
  updateMeta(lastSavedValue);
  syncVisibility();

  triggerBtn.addEventListener('click', toggle, { signal });

  document.addEventListener(
    'pointerdown',
    (event: PointerEvent) => {
      if (!openState) return;
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (!drawer.contains(target) && !triggerBtn.contains(target)) {
        close();
      }
    },
    { signal },
  );

  textarea.addEventListener(
    'input',
    () => {
      updateMeta(textarea.value);
      scheduleSave();
    },
    { signal },
  );

  textarea.addEventListener(
    'blur',
    () => {
      void flushSave();
    },
    { signal },
  );

  textarea.addEventListener(
    'keydown',
    (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        event.preventDefault();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const value = textarea.value;
        textarea.value = `${value.slice(0, start)}  ${value.slice(end)}`;
        textarea.selectionStart = textarea.selectionEnd = start + 2;
        updateMeta(textarea.value);
        scheduleSave();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    },
    { signal },
  );

  drawer.addEventListener(
    'click',
    (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const btn = target.closest<HTMLButtonElement>('button[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      if (action === 'close') {
        close();
      } else if (action === 'copy') {
        void navigator.clipboard?.writeText(textarea.value).then(() => {
          const prev = btn.textContent;
          btn.textContent = 'Copied!';
          window.setTimeout(() => {
            btn.textContent = prev;
          }, 1200);
        });
      } else if (action === 'clear') {
        if (textarea.value.length === 0) return;
        textarea.value = '';
        updateMeta('');
        void flushSave();
        textarea.focus();
      }
    },
    { signal },
  );

  window.addEventListener(
    'keydown',
    (event: KeyboardEvent) => {
      if (event.key === 'Escape' && openState) {
        event.preventDefault();
        event.stopPropagation();
        close();
        return;
      }

      if (isEditableTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      if (event.key.toLowerCase() === 'n' && store.get().widgets.scratchpad && !store.get().standby) {
        event.preventDefault();
        if (store.get().interfaceMode === 'hover') {
          document.documentElement.dataset.hoverActive = 'true';
        }
        toggle();
      }
    },
    { capture: true, signal },
  );

  store.subscribeLocalAssets((assets, changedKeys) => {
    if (!changedKeys.includes('scratchpadText')) return;
    lastSavedValue = assets.scratchpadText;
    if (document.activeElement !== textarea && textarea.value !== assets.scratchpadText) {
      textarea.value = assets.scratchpadText;
      updateMeta(assets.scratchpadText);
      statusEl.textContent = 'Synced';
    }
  }, signal);

  store.subscribe(syncVisibility, signal);

  signal.addEventListener('abort', () => {
    void flushSave();
    triggerBtn.remove();
    drawer.remove();
  });

  return {
    open,
    close,
    toggle,
    isOpen: () => openState,
  };
}
