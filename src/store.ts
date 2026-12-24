import { useEffect, useState } from 'preact/hooks';

/** Every setting KATHOLIKI keeps. Stored only in this browser (localStorage). */
export const DEFAULTS = {
  // first run
  firstRunDone: false,
  language: 'en',
  userName: '',
  greeting: 'Peace be with you',
  // appearance
  theme: 'light' as 'light' | 'sepia' | 'dark' | 'black' | 'grey',
  accent: 'marian',
  customAccent: '#1e4f91', // Ld/b2;-><init> @01a5 default "accentColor"
  customBackground: '',
  gradient: false,
  gradientHeader: true,
  gradientEnd: '#6a8fc7',
  gradientAngle: 'TL_BR',
  gradientCards: false,
  cornerRadius: 14,
  compactHome: false,
  // tabs — order from Lc/v;->l default "0,8,1,2,3,7,6,4,5" (Today, Daily readings, Bible, Plans, Pray,
  // Books, Meditate, More, Settings). 0.2.0: new users start with four tabs, so Plans and Books are hidden too.
  tabOrder: ['today', 'readings', 'bible', 'plans', 'pray', 'books', 'meditate'] as string[],
  hiddenTabs: ['plans', 'books', 'meditate'] as string[],
  startTab: 'today',
  tabPosition: 'bottom' as 'bottom' | 'top',
  tabLabels: true,
  // today tab
  // Lc/K;-><clinit>: filled-new-array/range v0..v10 = readings, verse, plan, reflection, book, rosary,
  // meditation, fasting, menu, season, prayer (Lc/v;->k uses it as the default "homeCards").
  // Web keys: book → spiritual, fasting → fast; angelus is this build's extra card, kept after the Rosary.
  homeCards: ['readings', 'verse', 'plan', 'spiritual', 'rosary', 'angelus', 'fast', 'season', 'prayer'] as string[],
  hiddenCards: [] as string[],
  dailyBook: 'imitation',
  // reading options
  fontFamily: 'serif', // Ld/b2;-><init> @0276 default "serif"
  fontSize: 18, // Ld/b2;-><init> @02d1 default 18
  // La/b;->Y (Reading options) and Ld/b2;->z / La/b;->V (how the text is drawn) — MECHANICS.md §13
  lineSpacing: 1.35, // getFloat("lineSpacing", 1.35f)
  letterSpacing: 0, // hundredths of an em, 0..20
  paragraphSpacing: 8, // 0..32
  readerMargin: 16, // 0..64; top 12, bottom 24
  textAlign: 'start' as 'start' | 'justify' | 'center',
  justify: false, // the original still honours this older switch as "justified"
  boldText: false,
  verseNumbers: true,
  versePerLine: true, // getBoolean("versePerLine", true)
  redLetters: true,
  outlineDepth: 3, // 0 Off … 6 All levels
  readingFullscreen: false,
  autoScroll: 0,
  readingKeepAwake: false,
  volumeKeysScroll: false,
  warmth: 0,
  dimming: 0,
  brightness: 0,
  nightAuto: false,
  nightFrom: 21, // hours; the original stores minutes and is off (-1) until set — Ld/b2;-><init> @000d
  nightTo: 6, // Ld/b2;-><init> @003d default 360 minutes = 6:00
  // bibles
  bibleId: 'bsb',
  readingsBible: 'bsb',
  deuterocanon: true,
  commentary: '',
  lastBook: 'JHN',
  lastChapter: 1,
  // prayer
  rosaryFatima: true,
  rosaryLitany: false,
  haptics: true,
  prayKeepAwake: false,
  favPrayers: [] as string[],
  customPrayers: [] as { id: string; title: string; text: string }[],
  // reminders / privacy / help
  reminders: [] as { id: string; label: string; time: string }[],
  // the original's nine reminder kinds (La/g;-><clinit>): which are on, and any changed times (minutes after midnight)
  reminderKinds: [] as string[],
  reminderTimes: {} as Record<string, number>,
  neutralNotifications: false,
  secureScreen: false,
  disguise: 'none' as 'none' | 'calculator' | 'notepad',
  passcodeHash: '',
  tips: true,
  seenTips: [] as string[],
  welcomeAnimation: true,
  // fasting
  fastKinds: ['CHURCH_FAST', 'FRIDAY_ABSTINENCE'] as string[],
  fastingSafetySeen: false,
  // ---- Settings copied from AndBible (0.2.0) ----
  strongsGreek: [] as string[],
  strongsHebrew: [] as string[],
  robinsonMorph: [] as string[],
  wordLookup: [] as string[],
  navigateToVerse: false,
  linksWindow: true,
  screenKeepOn: false,
  doubleTapFullscreen: true,
  autoFullscreen: false,
  toolbarButtonAction: 'menu',
  oneStepBookmarking: false,
  swipeMode: 'CHAPTER',
  nightModeSwitching: 'manual',
  nightMode: false,
  disableClickToEdit: false,
  notesFormat: 'HTML',
  fontSizeMultiplier: 100,
  hideStatusBar: false,
  hideButtonsFullscreen: true,
  hideWindowButtons: false,
  hideRefOverlay: false,
  activeWindowIndicator: true,
  oneTapBible: ['bookmark', 'bookmarkNote', 'paragraph', 'notes', 'share', 'compare', 'speak', 'memorize'] as string[],
  oneTapOther: ['bookmark', 'bookmarkNote', 'paragraph', 'speak'] as string[],
  colorMode: 'normal',
  einkMode: false,
  disableAnimations: false,
  discreteMode: false,
  showCalculator: false,
  calculatorPin: '1234',
  experimental: [] as string[],
  bluetoothButtons: true,
  manualDocuments: false,
  showErrorBox: false,
  openBibleLinks: false,
  // text display (AndBible "Global text options")
  workspaceColor: '#1f4e8c',
  textColorDay: '',
  bgColorDay: '',
  noiseDay: 0,
  bgImageOpacityDay: 100,
  textColorNight: '',
  bgColorNight: '',
  noiseNight: 0,
  bgImageOpacityNight: 100,
  maxTextWidth: 760,
  topMargin: 0,
  hyphenation: false,
  strongs: 'off',
  morph: false,
  italicAdded: true,
  footnotes: true,
  footnotesInline: false,
  xrefs: true,
  expandXrefs: false,
  sectionTitles: true,
  titleScrollButton: false,
  pageNumber: false,
  infiniteScroll: false,
  pageScrollAmount: 90,
  scrollHelperLines: false,
  helperLineStyle: 'dashed',
  pageButtons: false,
  ordinals: false,
  readingProgress: true,
  showBookmarks: true,
  myNotesIcons: true,
  aiDocMarkers: false,
  hiddenLabels: [] as string[],
  markAsReadButton: true,
  memorizationIndicators: true,
  autoTrackReading: false,
  // progress & memorization
  autoMarkMemorized: true,
  memorizeFullWords: false,
  memorizeVisibility: 'light',
  memorizeHeatmap: true,
  memorizeHideUsed: false,
  memorizeIncludeRef: true,
};

export type Settings = typeof DEFAULTS;
const KEY = 'katholiki.settings';

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s: Settings = { ...DEFAULTS, ...JSON.parse(raw) };
      // earlier web builds kept paragraph spacing in em (0–2); the original uses 0–32
      if (s.paragraphSpacing > 0 && s.paragraphSpacing <= 2 && !Number.isInteger(s.paragraphSpacing)) s.paragraphSpacing = Math.round(s.paragraphSpacing * 13);
      return s;
    }
  } catch {
    /* ignore */
  }
  return { ...DEFAULTS };
}

let state: Settings = load();
const listeners = new Set<() => void>();

export function getSettings() {
  return state;
}

export function setSettings(patch: Partial<Settings>) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked */
  }
  listeners.forEach((l) => l());
}

export function resetSettings(keys?: (keyof Settings)[]) {
  if (!keys) {
    state = { ...DEFAULTS, firstRunDone: true, language: state.language, theme: state.theme };
  } else {
    const patch: Partial<Settings> = {};
    keys.forEach((k) => ((patch as any)[k] = (DEFAULTS as any)[k]));
    state = { ...state, ...patch };
  }
  setSettings({});
}

export function useSettings(): Settings {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  return state;
}

/** Small JSON store for user data (plans, notes, bookmarks, progress). */
export function useStored<T>(key: string, initial: T): [T, (v: T) => void] {
  const full = 'katholiki.' + key;
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(full);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (d && d.key === full) setV(d.value);
    };
    window.addEventListener('katholiki-store', on);
    return () => window.removeEventListener('katholiki-store', on);
  }, [full]);
  const set = (nv: T) => {
    setV(nv);
    try {
      localStorage.setItem(full, JSON.stringify(nv));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new CustomEvent('katholiki-store', { detail: { key: full, value: nv } }));
  };
  return [v, set];
}

export function readStored<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem('katholiki.' + key);
    return raw ? (JSON.parse(raw) as T) : initial;
  } catch {
    return initial;
  }
}
