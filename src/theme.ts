import type { Settings } from './store';
import { season } from './data/liturgy';

// Every number in this file is read from the original app's compiled code.
// See MECHANICS.md, sections 1–3 (palette builder Ld/b2;-><init>, luminance La/b;->C).

export type Palette = { bg: string; surface: string; text: string; muted: string; divider: string; red: string; dark: boolean };

// Ld/b2;-><init> @0077..011a — the five built-in palettes (bg, surface, text, sub, divider, red).
export const THEMES: Record<string, Palette> = {
  light: { bg: '#f7f6f3', surface: '#ffffff', text: '#1d1b18', muted: '#6b675f', divider: '#e4e1da', red: '#b3261e', dark: false },
  sepia: { bg: '#f4ecd8', surface: '#fbf5e6', text: '#3b2f20', muted: '#7a6a55', divider: '#e0d3b5', red: '#a8321e', dark: false },
  dark: { bg: '#121417', surface: '#1e2126', text: '#e8e6e1', muted: '#a5a29b', divider: '#2e3238', red: '#ff7b72', dark: true },
  black: { bg: '#000000', surface: '#0e0e0e', text: '#e0e0e0', muted: '#9a9a9a', divider: '#262626', red: '#ff6b6b', dark: true },
  grey: { bg: '#ffffff', surface: '#ffffff', text: '#000000', muted: '#555555', divider: '#999999', red: '#000000', dark: false },
};

// Ld/b2;-><init> @0200..025b — accent colour for light and dark palettes.
export const ACCENTS: Record<string, { name: string; light: string; dark: string }> = {
  marian: { name: 'Marian blue', light: '#1e4f91', dark: '#8ab4f8' },
  gold: { name: 'Gold', light: '#9a6b00', dark: '#e2b44f' },
  crimson: { name: 'Crimson', light: '#9e1b32', dark: '#ff8a80' },
  green: { name: 'Green', light: '#2e7d32', dark: '#7bd389' },
  purple: { name: 'Purple', light: '#5e35b1', dark: '#c9a7f5' },
};
// Ld/b2;-><clinit> — the accent list as the original shows it (season and custom are extra choices).
export const ACCENT_CHOICES: [string, string][] = [
  ['marian', 'Marian blue'], ['gold', 'Gold'], ['crimson', 'Crimson'], ['green', 'Green'], ['purple', 'Purple'],
  ['season', 'Liturgical season'], ['custom', 'My colour (colour wheel)'],
];
// Ld/b2;-><init> @01d0..01f9 — "Liturgical season" accent follows the season (La/b;->e0).
const SEASON_ACCENT: Record<string, string> = { ADVENT: 'purple', CHRISTMAS: 'gold', ORDINARY: 'green', LENT: 'purple', TRIDUUM: 'crimson', EASTER: 'gold' };

const ANGLES: Record<string, string> = {
  TOP_BOTTOM: '180deg', LEFT_RIGHT: '90deg', TL_BR: '135deg', TR_BL: '225deg',
};

function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hex(c: number[]) {
  return '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
// La/b;->C — relative luminance: 0.2126 R + 0.7152 G + 0.0722 B on linearised sRGB (La/b;->D).
export function luminance(color: string) {
  const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const [r, g, b] = rgb(color);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
// La/b;->d(IIF) — mix two colours by a ratio.
function blend(a: string, b: string, t: number) {
  const x = rgb(a), y = rgb(b);
  return hex(x.map((v, i) => v * (1 - t) + y[i] * t));
}

// Ld/b2;-><init> @000d..005c — night window in minutes after midnight.
// nightFrom < 0 means "off"; nightTo defaults to 360 (6:00). Grey and Black themes are never switched.
export function isNight(s: Settings, now = new Date()): boolean {
  if (s.nightModeSwitching === 'system' && window.matchMedia) return window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (s.nightAuto || s.nightModeSwitching === 'automatic') {
    const from = s.nightFrom * 60, to = s.nightTo * 60;
    const m = now.getHours() * 60 + now.getMinutes();
    if (from <= to ? m >= from && m < to : m >= from || m < to) return true;
  }
  return s.nightMode;
}

export function palette(s: Settings): Palette & { key: string; accent: string; onAccent: string } {
  let key = s.theme;
  if (isNight(s) && key !== 'grey' && key !== 'black') key = 'dark';
  if (s.colorMode === 'bw' || s.einkMode) key = 'grey';
  let p: Palette = { ...THEMES[key] };
  // Ld/b2;-><init> @011e..0186 — a custom background derives the rest of the palette.
  if (s.customBackground && key !== 'grey') {
    const bg = s.customBackground;
    const dark = luminance(bg) < 0.18;
    p = {
      ...p, dark, bg,
      surface: blend(bg, '#ffffff', dark ? 0.07 : 0.6),
      text: dark ? '#edebe6' : '#1d1b18',
      muted: dark ? '#a8a49c' : '#5f5b54',
      divider: blend(bg, dark ? '#ffffff' : '#000000', 0.12),
    };
  }
  // Ld/b2;-><init> @018a..025f — accent.
  let accent: string;
  if (key === 'grey') accent = '#000000';
  else if (s.accent === 'custom') accent = s.customAccent || '#1e4f91';
  else {
    const name = s.accent === 'season' ? SEASON_ACCENT[season(new Date()).key] || 'marian' : s.accent;
    accent = (ACCENTS[name] || ACCENTS.marian)[p.dark ? 'dark' : 'light'];
  }
  // Ld/b2;-><init> @0261..0272 — text on the accent is black when the accent is bright (luminance > 0.55).
  const onAccent = luminance(accent) > 0.55 ? '#000000' : '#ffffff';
  return { ...p, key, accent, onAccent };
}

export function applyTheme(s: Settings) {
  const night = isNight(s);
  const p = palette(s);
  const accent = p.accent;
  const r = document.documentElement.style;
  r.setProperty('--bg', p.bg);
  r.setProperty('--surface', p.surface);
  r.setProperty('--text', p.text);
  r.setProperty('--muted', p.muted);
  r.setProperty('--divider', p.divider);
  r.setProperty('--red', p.red);
  r.setProperty('--accent', accent);
  r.setProperty('--on-accent', p.onAccent);
  r.setProperty('--accent-soft', accent + (p.dark ? '33' : '1f'));
  r.setProperty('--radius', s.cornerRadius + 'px');
  const grad = `linear-gradient(${ANGLES[s.gradientAngle] || '135deg'}, ${accent}, ${s.gradientEnd})`;
  r.setProperty('--bar-bg', s.gradient && p.key !== 'grey' ? grad : accent);
  r.setProperty('--header-bg', s.gradientHeader && p.key !== 'grey' ? grad : accent);
  // Bible text colours (AndBible colour settings)
  r.setProperty('--reader-text', (night ? s.textColorNight : s.textColorDay) || p.text);
  r.setProperty('--reader-bg', (night ? s.bgColorNight : s.bgColorDay) || p.bg);
  r.setProperty('--noise', String(((night ? s.noiseNight : s.noiseDay) || 0) / 100));
  document.documentElement.dataset.dark = p.dark ? '1' : '0';
  document.documentElement.dataset.eink = p.key === 'grey' ? '1' : '0';
  document.documentElement.dataset.noanim = s.disableAnimations || s.einkMode ? '1' : '0';
  document.documentElement.dataset.bold = s.boldText ? '1' : '0';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', accent);
}
