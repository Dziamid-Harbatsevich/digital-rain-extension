import type { DigitalRainEngine } from '../../vendor/digital-rain-canvas/engine.js';
import { store } from '../state.js';
import type { SearchEngineId } from '../storage.js';

interface BangTarget {
  base: string;
  path: string;
}

const SEARCH_ENGINES: Record<SearchEngineId, BangTarget> = {
  google: { base: 'https://google.com', path: '/search?q=' },
  duckduckgo: { base: 'https://duckduckgo.com', path: '/?q=' },
  brave: { base: 'https://brave.com', path: '/search?q=' },
  perplexity: { base: 'https://perplexity.ai', path: '/search?q=' },
};

const BANG_ROUTES: Record<string, BangTarget> = {
  // Code & Repositories
  '!gh': { base: 'https://github.com', path: '/search?q=' },
  '!gl': { base: 'https://gitlab.com', path: '/search?search=' },
  '!so': { base: 'https://stackoverflow.com', path: '/search?q=' },

  // Packages & Registries
  '!npm': { base: 'https://npmjs.com', path: '/search?q=' },
  '!pkg': { base: 'https://go.dev', path: '/search?q=' },
  '!crates': { base: 'https://crates.io', path: '/search?q=' },
  '!pypi': { base: 'https://pypi.org', path: '/search/?q=' },
  '!composer': { base: 'https://packagist.org', path: '/search/?q=' },

  // Docs & Standards
  '!mdn': { base: 'https://mozilla.org', path: '/en-US/search?q=' },
  '!caniuse': { base: 'https://caniuse.com', path: '/?search=' },
  '!rfc': { base: 'https://ietf.org', path: '/doc/search/?name=' },

  // Search, AI & Media
  '!g': { base: 'https://google.com', path: '/search?q=' },
  '!ddg': { base: 'https://duckduckgo.com', path: '/?q=' },
  '!p': { base: 'https://perplexity.ai', path: '/search?q=' },
  '!yt': { base: 'https://youtube.com', path: '/results?search_query=' },
  '!w': { base: 'https://wikipedia.org', path: '/w/index.php?search=' },
};

const INTERNAL_SCHEMES = Array.of(
  'chrome://',
  'about:',
  'edge://',
  'brave://',
  'vivaldi://',
  'opera://',
  'firefox://',
  'chrome-extension://',
  'moz-extension://',
  'file://',
);

function isInternalBrowserUrl(input: string): boolean {
  const lower = input.toLowerCase();
  return INTERNAL_SCHEMES.some((scheme) => lower.startsWith(scheme));
}

function isExplicitUrl(input: string): boolean {
  if (/^https?:\/\//i.test(input)) return true;
  if (input.includes(' ') || !input.includes('.')) return false;

  try {
    const parsed = new URL(`https://${input}`);
    return parsed.hostname.includes('.') && !parsed.hostname.endsWith('.');
  } catch {
    return false;
  }
}

function resolveDestination(rawQuery: string, engineId: SearchEngineId): string {
  const query = rawQuery.trim();

  if (/^https?:\/\//i.test(query)) {
    return query;
  }

  if (/^localhost(:\d+)?(\/.*)?$/i.test(query) || isExplicitUrl(query)) {
    return `https://${query}`;
  }

  const spaceIdx = query.indexOf(' ');
  const prefix = (spaceIdx === -1 ? query : query.slice(0, spaceIdx)).toLowerCase();
  const target = BANG_ROUTES[prefix];

  if (target) {
    const rest = spaceIdx === -1 ? '' : query.slice(spaceIdx + 1).trim();
    return rest.length > 0 ? `${target.base}${target.path}${encodeURIComponent(rest)}` : target.base;
  }

  const engine = SEARCH_ENGINES[engineId];
  return `${engine.base}${engine.path}${encodeURIComponent(query)}`;
}

export function initSearchWidget(getEngine: () => DigitalRainEngine | null, signal: AbortSignal): void {
  const form = document.getElementById('search-widget');
  const input = document.getElementById('search-input');

  if (!(form instanceof HTMLFormElement) || !(input instanceof HTMLInputElement)) return;

  const syncVisibility = () => {
    form.hidden = !store.get().widgets.search;
  };

  window.addEventListener(
    'pageshow',
    (event: PageTransitionEvent) => {
      if (event.persisted) {
        input.value = '';
      }
    },
    { signal },
  );

  input.addEventListener(
    'focus',
    () => {
      if (store.get().typingCharsetShift) {
        getEngine()?.setChars('binary');
      }
    },
    { signal },
  );

  input.addEventListener(
    'blur',
    () => {
      const state = store.get();
      if (state.typingCharsetShift) {
        const restoreChars =
          state.charset === 'custom' && state.customChars.trim().length > 0
            ? state.customChars
            : state.charset;
        getEngine()?.setChars(restoreChars);
      }
    },
    { signal },
  );

  form.addEventListener(
    'submit',
    (event: SubmitEvent) => {
      event.preventDefault();
      const query = input.value.trim();
      if (!query) return;

      if (isInternalBrowserUrl(query)) {
        if (typeof chrome !== 'undefined' && chrome.tabs?.update) {
          void chrome.tabs.update({ url: query });
        } else {
          window.location.assign(query);
        }
        return;
      }

      window.location.assign(resolveDestination(query, store.get().searchEngine));
    },
    { signal },
  );

  syncVisibility();

  const params = new URLSearchParams(window.location.search);
  if (params.get('focus') === 'search' && store.get().widgets.search && !store.get().standby) {
    requestAnimationFrame(() => input.focus({ preventScroll: true }));
  }

  store.subscribe(syncVisibility, signal);
}
