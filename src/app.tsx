import { useEffect, useState } from 'preact/hooks';
import { getSettings, setSettings, useSettings } from './store';
import { applyTheme } from './theme';
import { startReminderClock } from './reminders';
import { t } from './i18n';
import { Icon, nav, useHold, useRoute } from './ui';
import { Welcome } from './screens/Welcome';
import { Today } from './screens/Today';
import { Readings } from './screens/Readings';
import { BibleScreen } from './screens/Bible';
import { Pray, PrayerDetail, Rosary } from './screens/Pray';
import { Plans } from './screens/Plans';
import { BooksScreen, BookReader, Meditate } from './screens/Books';
import { More, Fasting, NotesScreen, About, HelpScreen } from './screens/More';
import { SettingsScreen } from './screens/Settings';
import { Disguise } from './screens/Disguise';

(window as any).__katholikiSettings = getSettings;
(window as any).__katholikiSeeTip = (id: string) => setSettings({ seenTips: [...getSettings().seenTips, id] });

export const TAB_IDS = ['today', 'readings', 'bible', 'pray', 'plans', 'books', 'meditate'];

function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: any;
    let alive = true;
    const req = async () => {
      try {
        lock = await (navigator as any).wakeLock.request('screen');
      } catch {
        /* not allowed */
      }
    };
    req();
    const vis = () => alive && document.visibilityState === 'visible' && req();
    document.addEventListener('visibilitychange', vis);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', vis);
      lock?.release?.();
    };
  }, [on]);
}

export function App() {
  const s = useSettings();
  const route = useRoute();
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem('katholiki.unlocked') === '1');
  const [splash, setSplash] = useState(s.welcomeAnimation && s.firstRunDone);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => applyTheme(s), [s]);
  useEffect(() => {
    const id = setInterval(() => applyTheme(getSettings()), 60000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => startReminderClock(), []);
  useEffect(() => {
    if (splash) {
      const id = setTimeout(() => setSplash(false), 1100);
      return () => clearTimeout(id);
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = s.language;
  }, [s.language]);
  useEffect(() => {
    const on = (e: Event) => setFullscreen((e as CustomEvent).detail);
    window.addEventListener('katholiki-fullscreen', on);
    return () => window.removeEventListener('katholiki-fullscreen', on);
  }, []);

  const tab = route[0] || s.startTab;
  useWakeLock(s.screenKeepOn || (tab === 'bible' && s.readingKeepAwake) || ((tab === 'pray' || tab === 'rosary') && s.prayKeepAwake));

  const disguised = s.disguise !== 'none' || (s.showCalculator && s.discreteMode);
  useEffect(() => {
    const fav = document.getElementById('favicon') as HTMLLinkElement | null;
    if (disguised && !unlocked) {
      document.title = s.disguise === 'notepad' ? 'Notes' : 'Calculator';
      if (fav) fav.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="${s.disguise === 'notepad' ? '#8a6d1f' : '#202124'}"/><path d="M6 7h12M6 12h12M6 17h8" stroke="#fff" stroke-width="2"/></svg>`);
    } else {
      document.title = s.discreteMode ? 'Calculator' : 'KATHOLIKI';
      if (fav) fav.href = './icon.png';
    }
  }, [disguised, unlocked, s.disguise, s.discreteMode]);

  if (disguised && !unlocked)
    return (
      <Disguise
        onUnlock={() => {
          sessionStorage.setItem('katholiki.unlocked', '1');
          setUnlocked(true);
        }}
      />
    );

  if (!s.firstRunDone) return <Welcome />;

  if (splash)
    return (
      <div class="splash">
        <img src="./icon.png" alt="" width={96} height={96} />
        <div class="splash-name">KATHOLIKI</div>
        <div class="splash-tag">{t('tagline')}</div>
      </div>
    );

  const visibleTabs = s.tabOrder.filter((id) => TAB_IDS.includes(id) && !s.hiddenTabs.includes(id));
  const PARENT: Record<string, string> = { prayer: 'pray', rosary: 'pray', book: 'books', settings: 'settings' };
  const parent = TAB_IDS.includes(tab) ? tab : PARENT[tab] || 'more';
  const hideBars = fullscreen && tab === 'bible';
  const title = t(parent);

  let screen;
  switch (tab) {
    case 'today': screen = <Today />; break;
    case 'readings': screen = <Readings date={route[1]} />; break;
    case 'bible': screen = <BibleScreen route={route.slice(1)} />; break;
    case 'pray': screen = <Pray />; break;
    case 'prayer': screen = <PrayerDetail id={route[1]} />; break;
    case 'rosary': screen = <Rosary />; break;
    case 'plans': screen = <Plans route={route.slice(1)} />; break;
    case 'books': screen = <BooksScreen />; break;
    case 'book': screen = <BookReader id={route[1]} section={route[2]} />; break;
    case 'meditate': screen = <Meditate />; break;
    case 'more': screen = <More />; break;
    case 'fasting': screen = <Fasting />; break;
    case 'notes': screen = <NotesScreen />; break;
    case 'about': screen = <About />; break;
    case 'help': screen = <HelpScreen />; break;
    case 'settings': screen = <SettingsScreen route={route.slice(1)} />; break;
    default: screen = <Today />;
  }

  const tabbar = (
    <nav class={'tabbar' + (s.tabPosition === 'top' ? ' top' : '')} aria-label="Tabs">
      {visibleTabs.map((id) => (
        <TabButton id={id} active={parent === id} labels={s.tabLabels} />
      ))}
    </nav>
  );

  return (
    <div class={'shell tabs-' + s.tabPosition + (hideBars ? ' fullscreen' : '')}>
      {!hideBars && (
        <header class="topbar">
          <img src="./icon.png" alt="" width={28} height={28} class="topbar-logo" />
          <h1>{s.discreteMode ? 'Calculator' : title}</h1>
          <div class="grow" />
          <button class="icon-btn" aria-label={t('settings')} title={t('settings')} onClick={() => nav('/settings')}>
            <Icon name="settings" />
          </button>
          <button class="icon-btn" aria-label={t('more')} title={t('more')} onClick={() => nav('/more')}>
            <Icon name="moreV" />
          </button>
        </header>
      )}
      {!hideBars && s.tabPosition === 'top' && tabbar}
      <main class="main" key={tab}>
        {screen}
      </main>
      {!hideBars && s.tabPosition === 'bottom' && tabbar}
      <div class="warm" style={{ opacity: s.warmth / 100 * 0.45 }} />
      <div class="dim" style={{ opacity: Math.max(s.dimming / 100 * 0.7, s.brightness ? (100 - s.brightness) / 100 * 0.6 : 0) }} />
    </div>
  );
}

function TabButton({ id, active, labels }: { id: string; active: boolean; labels: boolean }) {
  const hold = useHold(() => nav('/settings/tabs'));
  return (
    <button class={'tab' + (active ? ' active' : '')} aria-current={active ? 'page' : undefined} onClick={() => nav('/' + id)} {...hold} title={t(id)}>
      <Icon name={id} />
      {labels && <span>{t(id)}</span>}
    </button>
  );
}
