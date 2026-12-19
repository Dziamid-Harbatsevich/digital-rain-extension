import { getGuideDismissed, setGuideDismissed } from '../storage.js';

export interface GuideController {
  open: () => void;
  close: () => void;
  toggle: () => void;
}

interface TipSection {
  title: string;
  items: Array<{
    keys: string[];
    label: string;
    detail: string;
  }>;
}

function isMacPlatform(): boolean {
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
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

export async function initGuide(
  root: HTMLElement,
  signal: AbortSignal,
  onTriggerSearch?: (prefill?: string) => void,
): Promise<GuideController> {
  const mod = isMacPlatform() ? 'Cmd' : 'Ctrl';

  const sections: TipSection[] = [
    {
      title: 'Instant Navigation & Bangs',
      items: [
        {
          keys: ['/', `${mod} + K`],
          label: 'Focus Quick-Search',
          detail: 'Jump straight to search or enter a direct domain/localhost URL.',
        },
        {
          keys: ['Alt + Shift + D'],
          label: 'Global Launcher',
          detail: 'Opens a focused Digital Rain tab from any active browser window.',
        },
        {
          keys: ['!gh', '!npm', '!mdn', '!pkg'],
          label: '16 Developer Bangs',
          detail: 'Also supports !gl, !so, !crates, !pypi, !composer, !caniuse, !rfc, !g, !ddg, !p, !yt, !w.',
        },
        {
          keys: ['chrome://', 'about:'],
          label: 'Internal Page Routing',
          detail: 'Open chrome://settings, chrome://flags, or about:config directly.',
        },
      ],
    },
    {
      title: 'Focus, Zen & Rain Controls',
      items: [
        {
          keys: ['H', 'Double-Click'],
          label: 'Toggle Zen Mode',
          detail: 'Hides widgets and HUD for distraction-free deep work.',
        },
        {
          keys: ['Space'],
          label: 'Pause / Resume Rain',
          detail: 'Freeze or resume glyph animation without entering Standby.',
        },
        {
          keys: ['Presets'],
          label: 'Classic · Focus · Overdrive',
          detail: 'One-click theme, speed, density, and charset presets in the HUD.',
        },
      ],
    },
    {
      title: 'Personalization & Sync',
      items: [
        {
          keys: ['Click Canvas'],
          label: 'Shockwave Ripples',
          detail: 'Click the rain field or clock to emit radial glyph ripples.',
        },
        {
          keys: ['Dock (+ / ×)'],
          label: 'Pinned Shortcuts',
          detail: 'Pin up to 8 daily tools synced automatically across open tabs & devices.',
        },
        {
          keys: ['?'],
          label: 'Toggle This Guide',
          detail: 'Open or close this quick reference from anywhere on the page.',
        },
        {
          keys: ['N'],
          label: 'Quick Scratchpad',
          detail: 'Slide-over local notes drawer with Tab indent & cross-tab sync.',
        },
      ],
    },
  ];

  let isOpen = false;
  let pillEl: HTMLDivElement | null = null;
  let previousFocus: HTMLElement | null = null;

  const modalBackdrop = document.createElement('div');
  modalBackdrop.className = 'dre-guide-backdrop';
  modalBackdrop.setAttribute('role', 'dialog');
  modalBackdrop.setAttribute('aria-modal', 'true');
  modalBackdrop.setAttribute('aria-labelledby', 'dre-guide-title');
  modalBackdrop.hidden = true;

  const sectionsHtml = sections
    .map(
      (section) => `
      <section class="dre-guide-section">
        <h3 class="dre-guide-section-title">${section.title}</h3>
        <ul class="dre-guide-list">
          ${section.items
            .map(
              (item) => `
            <li class="dre-guide-item">
              <div class="dre-guide-keys">
                ${item.keys.map((k) => `<kbd class="dre-kbd">${k}</kbd>`).join('')}
              </div>
              <div class="dre-guide-copy">
                <strong>${item.label}</strong>
                <span>${item.detail}</span>
              </div>
            </li>`,
            )
            .join('')}
        </ul>
      </section>`,
    )
    .join('');

  modalBackdrop.innerHTML = `
    <div class="dre-guide-modal">
      <header class="dre-guide-header">
        <div>
          <h2 id="dre-guide-title">Digital Rain · Quick Workflow Guide</h2>
          <p class="dre-guide-subtitle">Keyboard-first shortcuts &amp; power features</p>
        </div>
        <button type="button" class="dre-guide-close" aria-label="Close guide">Esc</button>
      </header>
      <div class="dre-guide-grid">
        ${sectionsHtml}
      </div>
      <footer class="dre-guide-footer">
        <button type="button" class="dre-guide-try" data-bang="!gh ">Try !gh search</button>
        <button type="button" class="dre-guide-done">Got it</button>
      </footer>
    </div>
  `;

  root.appendChild(modalBackdrop);

  const dismissPill = async (): Promise<void> => {
    if (pillEl) {
      pillEl.remove();
      pillEl = null;
    }
    await setGuideDismissed(true);
  };

  const open = (): void => {
    if (isOpen) return;
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    isOpen = true;
    modalBackdrop.hidden = false;
    void dismissPill();
    modalBackdrop.querySelector<HTMLButtonElement>('.dre-guide-close')?.focus();
  };

  const close = (): void => {
    if (!isOpen) return;
    isOpen = false;
    modalBackdrop.hidden = true;
    previousFocus?.focus();
    previousFocus = null;
  };

  const toggle = (): void => {
    if (isOpen) {
      close();
    } else {
      open();
    }
  };

  const dismissed = await getGuideDismissed();
  if (!dismissed && !signal.aborted) {
    pillEl = document.createElement('div');
    pillEl.className = 'dre-guide-pill';
    pillEl.setAttribute('role', 'status');
    pillEl.innerHTML = `
      <button type="button" class="dre-guide-pill-open">
        <span class="dre-guide-dot" aria-hidden="true"></span>
        <span>Tip: Press <kbd class="dre-kbd">/</kbd> to search or <kbd class="dre-kbd">?</kbd> for power shortcuts</span>
      </button>
      <button type="button" class="dre-guide-pill-dismiss" aria-label="Dismiss tip">&times;</button>
    `;
    root.appendChild(pillEl);

    pillEl.querySelector('.dre-guide-pill-open')?.addEventListener('click', open, { signal });
    pillEl.querySelector('.dre-guide-pill-dismiss')?.addEventListener(
      'click',
      (e) => {
        e.stopPropagation();
        void dismissPill();
      },
      { signal },
    );
  }

  modalBackdrop.addEventListener(
    'click',
    (e: MouseEvent) => {
      if (e.target === modalBackdrop) close();
    },
    { signal },
  );
  modalBackdrop.querySelector('.dre-guide-close')?.addEventListener('click', close, { signal });
  modalBackdrop.querySelector('.dre-guide-done')?.addEventListener('click', close, { signal });
  modalBackdrop.querySelector('.dre-guide-try')?.addEventListener(
    'click',
    () => {
      close();
      onTriggerSearch?.('!gh ');
    },
    { signal },
  );

  window.addEventListener(
    'keydown',
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        e.stopPropagation();
        close();
        return;
      }

      if (isEditableTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        toggle();
      }
    },
    { capture: true, signal },
  );

  signal.addEventListener('abort', () => {
    modalBackdrop.remove();
    pillEl?.remove();
  });

  return { open, close, toggle };
}
