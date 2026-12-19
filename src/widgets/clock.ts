import type { DigitalRainEngine } from '../../vendor/digital-rain-canvas/engine.js';
import { store } from '../state.js';

export function initClockWidget(getEngine: () => DigitalRainEngine | null, signal: AbortSignal): void {
  const container = document.getElementById('clock-widget');
  const timeEl = document.getElementById('clock-time');
  const dateEl = document.getElementById('clock-date');

  if (!container || !timeEl || !dateEl) return;

  let lastHour = new Date().getHours();
  let intervalId: number | null = null;

  const triggerClockRipple = () => {
    if (document.hidden) return;
    const engine = getEngine();
    if (!engine) return;
    const rect = container.getBoundingClientRect();
    engine.triggerRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  const render = () => {
    const state = store.get();
    container.hidden = !state.widgets.clock;
    if (container.hidden) return;

    const now = new Date();
    const currentHour = now.getHours();

    if (currentHour !== lastHour) {
      lastHour = currentHour;
      triggerClockRipple();
    }

    const hours = state.use24hClock
      ? String(currentHour).padStart(2, '0')
      : String(currentHour % 12 || 12).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = state.showSeconds ? `:${String(now.getSeconds()).padStart(2, '0')}` : '';
    const suffix = state.use24hClock ? '' : currentHour >= 12 ? ' PM' : ' AM';

    timeEl.textContent = `${hours}:${minutes}${seconds}${suffix}`;
    dateEl.textContent = now.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const stopTicker = () => {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };

  const startTicker = () => {
    stopTicker();
    if (document.hidden || !store.get().widgets.clock) return;
    intervalId = window.setInterval(render, 1000);
  };

  container.addEventListener('click', triggerClockRipple, { signal });

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        stopTicker();
      } else {
        lastHour = new Date().getHours();
        render();
        startTicker();
      }
    },
    { signal },
  );

  signal.addEventListener('abort', stopTicker);

  render();
  startTicker();
  store.subscribe(() => {
    render();
    startTicker();
  }, signal);
}
