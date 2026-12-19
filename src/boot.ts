(() => {
  const MIRROR_BG_KEY = 'dr_boot_bg';
  const MIRROR_STANDBY_KEY = 'dr_boot_standby';
  const MIRROR_MODE_KEY = 'dr_boot_mode';
  const MIRROR_BG_MODE_KEY = 'dr_boot_bg_mode';
  const MIRROR_WALLPAPER_DIM_KEY = 'dr_boot_wallpaper_dim';
  const MIRROR_WALLPAPER_URL_KEY = 'dr_boot_wallpaper_url';
  const MIRROR_CLOCK_24H_KEY = 'dr_boot_clock_24h';
  const MIRROR_CLOCK_SEC_KEY = 'dr_boot_clock_sec';

  const root = document.documentElement;
  const bg = localStorage.getItem(MIRROR_BG_KEY) || '#000000';
  root.style.backgroundColor = bg;

  const mode = localStorage.getItem(MIRROR_MODE_KEY);
  if (mode === 'standard' || mode === 'hover' || mode === 'zen') {
    root.dataset.mode = mode;
  }

  if (localStorage.getItem(MIRROR_STANDBY_KEY) === '1') {
    root.dataset.standby = 'true';
  }

  const bgMode = localStorage.getItem(MIRROR_BG_MODE_KEY);
  const wallpaperUrl = localStorage.getItem(MIRROR_WALLPAPER_URL_KEY) || '';
  const wallpaperDim = localStorage.getItem(MIRROR_WALLPAPER_DIM_KEY) || '0.45';
  const effectiveBgMode =
    bgMode === 'image' && wallpaperUrl.length === 0 ? 'solid' : bgMode || 'solid';

  root.dataset.bgMode = effectiveBgMode;
  root.style.setProperty('--wallpaper-dim', wallpaperDim);

  // Inject pre-paint CSS rule in <head> so #wallpaper-layer paints on frame 1 before <body> finishes parsing
  if (effectiveBgMode === 'image' && wallpaperUrl.startsWith('data:image/')) {
    const bootStyle = document.createElement('style');
    bootStyle.id = 'dr-boot-wallpaper-style';
    bootStyle.textContent = `#wallpaper-layer { background-image: url("${wallpaperUrl}"); }`;
    document.head.appendChild(bootStyle);
  }

  // Paint real clock immediately once DOM nodes exist (eliminates 00:00 flash)
  const paintInitialClock = () => {
    const timeEl = document.getElementById('clock-time');
    const dateEl = document.getElementById('clock-date');
    if (!timeEl || !dateEl) return;

    const now = new Date();
    const currentHour = now.getHours();
    const use24h = localStorage.getItem(MIRROR_CLOCK_24H_KEY) !== '0';
    const showSec = localStorage.getItem(MIRROR_CLOCK_SEC_KEY) === '1';

    const hours = use24h
      ? String(currentHour).padStart(2, '0')
      : String(currentHour % 12 || 12).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = showSec ? `:${String(now.getSeconds()).padStart(2, '0')}` : '';
    const suffix = use24h ? '' : currentHour >= 12 ? ' PM' : ' AM';

    timeEl.textContent = `${hours}:${minutes}${seconds}${suffix}`;
    dateEl.textContent = now.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', paintInitialClock, { once: true });
  } else {
    paintInitialClock();
  }
})();
