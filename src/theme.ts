import type { Settings } from './store';

// Light theme colours come from the app's own style (Theme.Katholiki: #faf8f3 / #1f4e8c / #163a69).
// The other themes and accents are close estimates (their exact numbers are hidden in compiled code).
export const THEMES: Record<string, { bg: string; surface: string; text: string; muted: string; divider: string; dark: boolean }> = {
  light: { bg: '#faf8f3', surface: '#ffffff', text: '#1d1b18', muted: '#6b665c', divider: '#e6e1d6', dark: false },
  sepia: { bg: '#f4ecd8', surface: '#fbf5e6', text: '#3b2f22', muted: '#7a6a55', divider: '#e2d5b8', dark: false },
  dark: { bg: '#15171b', surface: '#20232a', text: '#e8e6e1', muted: '#a09d96', divider: '#30343c', dark: true },
  black: { bg: '#000000', surface: '#0f0f10', text: '#e6e6e6', muted: '#9a9a9a', divider: '#232323', dark: true },
  grey: { bg: '#ffffff', surface: '#ffffff', text: '#000000', muted: '#444444', divider: '#bdbdbd', dark: false },
};

export const ACCENTS: Record<string, { name: string; light: string; dark: string }> = {
  marian: { name: 'Marian blue', light: '#1f4e8c', dark: '#8ab4f8' },
  crimson: { name: 'Crimson', light: '#9b1b30', dark: '#f28b98' },
  gold: { name: 'Gold', light: '#8a6d1f', dark: '#e2c46b' },
  green: { name: 'Green', light: '#2e6b3a', dark: '#8fd19e' },
  purple: { name: 'Purple', light: '#5b2a86', dark: '#c6a4ec' },
};

const ANGLES: Record<string, string> = {
  TOP_BOTTOM: '180deg', LEFT_RIGHT: '90deg', TL_BR: '135deg', TR_BL: '225deg',
};

export function isNight(s: Settings, now = new Date()): boolean {
  if (s.nightModeSwitching === 'automatic' || s.nightModeSwitching === 'system') {
    if (s.nightModeSwitching === 'system' && window.matchMedia) return window.matchMedia('(prefers-color-scheme: dark)').matches;
    const h = now.getHours();
    return h >= s.nightFrom || h < 6;
  }
  if (s.nightAuto) {
    const h = now.getHours();
    if (h >= s.nightFrom || h < 6) return true;
  }
  return s.nightMode;
}

export function applyTheme(s: Settings) {
  const night = isNight(s);
  let themeKey = s.theme;
  if (night && !THEMES[themeKey].dark) themeKey = 'dark';
  if (s.colorMode === 'bw' || s.einkMode) themeKey = 'grey';
  const th = THEMES[themeKey];
  const acc = s.accent === 'custom' ? s.customAccent : (ACCENTS[s.accent] || ACCENTS.marian)[th.dark ? 'dark' : 'light'];
  const accent = themeKey === 'grey' ? '#000000' : acc;
  const r = document.documentElement.style;
  const bg = s.customBackground && !th.dark ? s.customBackground : th.bg;
  r.setProperty('--bg', bg);
  r.setProperty('--surface', th.surface);
  r.setProperty('--text', th.text);
  r.setProperty('--muted', th.muted);
  r.setProperty('--divider', th.divider);
  r.setProperty('--accent', accent);
  r.setProperty('--on-accent', th.dark && s.accent !== 'custom' ? '#111' : '#fff');
  r.setProperty('--accent-soft', accent + (th.dark ? '33' : '1f'));
  r.setProperty('--radius', s.cornerRadius + 'px');
  const grad = `linear-gradient(${ANGLES[s.gradientAngle] || '135deg'}, ${accent}, ${s.gradientEnd})`;
  r.setProperty('--bar-bg', s.gradient && themeKey !== 'grey' ? grad : accent);
  r.setProperty('--header-bg', s.gradientHeader && themeKey !== 'grey' ? grad : accent);
  // Bible text colours (AndBible colour settings)
  r.setProperty('--reader-text', (night ? s.textColorNight : s.textColorDay) || th.text);
  r.setProperty('--reader-bg', (night ? s.bgColorNight : s.bgColorDay) || bg);
  r.setProperty('--noise', String(((night ? s.noiseNight : s.noiseDay) || 0) / 100));
  document.documentElement.dataset.dark = th.dark ? '1' : '0';
  document.documentElement.dataset.eink = themeKey === 'grey' ? '1' : '0';
  document.documentElement.dataset.noanim = s.disableAnimations || s.einkMode ? '1' : '0';
  document.documentElement.dataset.bold = s.boldText ? '1' : '0';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', accent);
}
