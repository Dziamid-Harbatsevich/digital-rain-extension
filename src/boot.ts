const MIRROR_BG_KEY = 'dr_boot_bg';
const MIRROR_STANDBY_KEY = 'dr_boot_standby';
const MIRROR_MODE_KEY = 'dr_boot_mode';

const bg = localStorage.getItem(MIRROR_BG_KEY) || '#000000';
document.documentElement.style.backgroundColor = bg;

const mode = localStorage.getItem(MIRROR_MODE_KEY);
if (mode === 'standard' || mode === 'hover' || mode === 'zen') {
  document.documentElement.dataset.mode = mode;
}

if (localStorage.getItem(MIRROR_STANDBY_KEY) === '1') {
  document.documentElement.dataset.standby = 'true';
}
