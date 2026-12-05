/**
 * Цвета для библиотек, которым нужна готовая строка цвета (ECharts, MapLibre, three.js, canvas).
 * Значения читаются из CSS-переменных :root, так что палитра живёт в одном месте (shared/styles/index.css).
 */
const read = (name: string) =>
  (typeof document === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(name).trim()) || 'transparent';

export const P = {
  get text() { return read('--color-text'); },
  get muted() { return read('--color-text-muted'); },
  get accent() { return read('--color-accent'); },
  get bg() { return read('--color-bg'); },
  get bg2() { return read('--color-bg-2'); },
  get extra() { return read('--color-extra'); },
  get alert() { return read('--color-alert'); },
  get warn() { return read('--color-warn'); },
  get ok() { return read('--color-ok'); },
};
