import { store } from '../state.js';
import type { PinnedLink } from '../storage.js';

const ICON_SVGS: Record<string, string> = {
  github: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>`,
  package: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
  book: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  terminal: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
};

const MAX_LINKS = 8;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function normalizeDockUrl(raw: string): string {
  const trimmed = raw.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function initDockWidget(signal: AbortSignal): void {
  const nav = document.getElementById('dock-widget');
  if (!nav) return;

  let isAdding = false;

  const render = () => {
    const state = store.get();
    nav.hidden = !state.widgets.dock;
    if (nav.hidden) return;

    const linksHtml = state.pinnedLinks
      .map((link) => {
        const safeLabel = escapeHtml(link.label);
        const safeUrl = escapeHtml(link.url);
        return `
          <div class="dock-item">
            <a href="${safeUrl}" class="dock-link" title="${safeUrl}">
              <span class="dock-icon">${ICON_SVGS[link.icon] ?? ICON_SVGS.globe}</span>
              <span class="dock-label">${safeLabel}</span>
            </a>
            <button type="button" class="dock-remove" data-remove-id="${escapeHtml(link.id)}" aria-label="Remove ${safeLabel}">×</button>
          </div>
        `;
      })
      .join('');

    const addBtnHtml =
      state.pinnedLinks.length < MAX_LINKS && !isAdding
        ? `<button type="button" class="dock-add-btn" data-action="open-add" title="Add shortcut">+</button>`
        : '';

    const formHtml = isAdding
      ? `
        <form class="dock-form" id="dock-add-form" autocomplete="off">
          <input type="text" name="label" placeholder="Label" maxlength="14" required />
          <input type="text" name="url" placeholder="https://..." required />
          <select name="icon" aria-label="Icon">
            <option value="globe">Web</option>
            <option value="github">Code</option>
            <option value="terminal">Term</option>
            <option value="package">Pkg</option>
            <option value="book">Docs</option>
          </select>
          <button type="submit">Save</button>
          <button type="button" data-action="cancel-add">Esc</button>
        </form>
      `
      : '';

    nav.innerHTML = `<div class="dock-bar">${linksHtml}${addBtnHtml}</div>${formHtml}`;

    if (isAdding) {
      nav.querySelector<HTMLInputElement>('input[name="label"]')?.focus();
    }
  };

  nav.addEventListener(
    'click',
    (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      const removeBtn = target.closest<HTMLButtonElement>('button[data-remove-id]');
      if (removeBtn) {
        const id = removeBtn.dataset.removeId;
        store.patch({
          pinnedLinks: store.get().pinnedLinks.filter((item) => item.id !== id),
        });
        return;
      }

      const actionBtn = target.closest<HTMLButtonElement>('button[data-action]');
      if (!actionBtn) return;

      if (actionBtn.dataset.action === 'open-add') {
        isAdding = true;
        render();
      } else if (actionBtn.dataset.action === 'cancel-add') {
        isAdding = false;
        render();
      }
    },
    { signal },
  );

  nav.addEventListener(
    'submit',
    (event: SubmitEvent) => {
      if (!(event.target instanceof HTMLFormElement) || event.target.id !== 'dock-add-form') return;
      event.preventDefault();

      const fd = new FormData(event.target);
      const label = String(fd.get('label') ?? '').trim();
      const rawUrl = String(fd.get('url') ?? '').trim();
      const icon = String(fd.get('icon') ?? 'globe');

      if (!label || !rawUrl) return;

      const newLink: PinnedLink = {
        id: crypto.randomUUID().slice(0, 8),
        label,
        url: normalizeDockUrl(rawUrl),
        icon,
      };

      store.patch({
        pinnedLinks: [...store.get().pinnedLinks, newLink],
      });
      isAdding = false;
      render();
    },
    { signal },
  );

  render();
  store.subscribe(render, signal);
}
