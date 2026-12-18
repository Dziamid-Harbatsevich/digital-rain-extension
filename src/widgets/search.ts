import type { DigitalRainEngine } from '../../vendor/digital-rain-canvas/engine.js';
import { store } from '../state.js';
import type { SearchEngineId } from '../storage.js';

const SEARCH_ENGINES: Record<SearchEngineId, BangTarget> = {
  google: { base: 'https://www.google.com', path: '/search?q=' },
  duckduckgo: { base: 'https://duckduckgo.com', path: '/?q=' },
  brave: { base: 'https://brave.com', path: '/search?q=' },
  perplexity: { base: 'https://perplexity.ai', path: '/search?q=' },
};

interface BangTarget {
  base: string;
  path: string;
}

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
  if (spaceIdx > 1) {
    const prefix = query.slice(0, spaceIdx).toLowerCase();
    const rest = query.slice(spaceIdx + 1).trim();
    const target = BANG_ROUTES[prefix];
    if (target && rest.length > 0) {
      return `${target.base}${target.path}${encodeURIComponent(rest)}`;
    }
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
      window.location.assign(resolveDestination(query, store.get().searchEngine));
    },
    { signal },
  );

  syncVisibility();
  store.subscribe(syncVisibility, signal);
}
