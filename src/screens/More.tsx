import { setSettings, useSettings, useStored } from '../store';
import { locale, t } from '../i18n';
import { Card, Header, Icon, nav, Row, Switch, toast } from '../ui';
import { addDays, FAST_KINDS, fastFor, ymd } from '../data/liturgy';
import { MarksList } from './Bible';
import { TAB_IDS } from '../app';

export function More() {
  const s = useSettings();
  const hidden = s.tabOrder.filter((id) => TAB_IDS.includes(id) && s.hiddenTabs.includes(id));
  return (
    <div class="page">
      <Header title={t('more')} />
      <div class="list">
        <Row title={t('settings')} summary="Colours, tabs, the Today tab, reading options, Bibles, reminders, privacy, help — and the study settings from AndBible." onClick={() => nav('/settings')} right={<Icon name="settings" />} />
      </div>
      {hidden.length > 0 && (
        <>
          <h3 class="grp">Hidden tabs</h3>
          <div class="list">
            {hidden.map((id) => (
              <Row title={t(id)} summary="Tab is hidden · tap to open · show it in Settings → Tabs" onClick={() => nav('/' + id)} right={<Icon name={id} />} />
            ))}
          </div>
        </>
      )}
      <h3 class="grp">Other ways</h3>
      <div class="list">
        <Row title="Fasting timetables" summary="Church fast days, Wednesday & Friday, Ember days and more" onClick={() => nav('/fasting')} />
        <Row title={t('library')} summary="Bibles, commentaries and books that come with the app" onClick={() => nav('/books')} />
        <Row title={`${t('bookmarks')} & ${t('notes')}`} summary="Verses you bookmarked or wrote a note on" onClick={() => nav('/notes')} />
        <Row title="The Digital Rosary" onClick={() => nav('/rosary')} />
        <Row title={t('help')} summary="Questions, tutorials and tips" onClick={() => nav('/help')} />
        <Row title={t('about')} summary="Version 0.2.0 · public domain, free for everyone" onClick={() => nav('/about')} />
      </div>
    </div>
  );
}

export function Fasting() {
  const s = useSettings();
  const today = new Date();
  const upcoming: { d: Date; f: { label: string; detail: string } }[] = [];
  for (let i = 0; i < 400 && upcoming.length < 12; i++) {
    const d = addDays(today, i);
    const f = fastFor(d, s.fastKinds.filter((k) => k !== 'FRIDAY_ABSTINENCE' && k !== 'WEDNESDAY_FRIDAY'));
    if (f) upcoming.push({ d, f });
  }
  const exportIcs = () => {
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//New Spark Productions//KATHOLIKI//EN'];
    for (let i = 0; i < 730; i++) {
      const d = addDays(today, i);
      const f = fastFor(d, s.fastKinds);
      if (!f) continue;
      const dt = ymd(d).replace(/-/g, '');
      lines.push('BEGIN:VEVENT', `UID:fast-${dt}@katholiki`, `DTSTART;VALUE=DATE:${dt}`, `SUMMARY:${s.neutralNotifications ? 'Reminder' : f.label}`, `DESCRIPTION:${s.neutralNotifications ? '' : f.detail}`, 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
    a.download = 'katholiki-fasts.ics';
    a.click();
    toast('Calendar file saved');
  };
  return (
    <div class="page">
      <Header title="Fasting timetables" back />
      {!s.fastingSafetySeen && (
        <Card title="Safety first" accent>
          <p class="small">Fasting is a spiritual practice, not a health treatment. Do not fast (or only as your doctor allows) if you are pregnant or breastfeeding, under 18, elderly or frail, diabetic, on medication, have or had an eating disorder, or are unwell. Always drink water. Stop and eat if you feel faint, dizzy or ill. The Church does not bind the sick to fast (canon 1252); a confessor or priest can help you choose a penance.</p>
          <button class="btn" onClick={() => setSettings({ fastingSafetySeen: true })}>I understand</button>
        </Card>
      )}
      <Card title="Today">
        <p>{(() => { const f = fastFor(today, s.fastKinds); return f ? <><b>{f.label}.</b> {f.detail}</> : 'No fast or abstinence today.'; })()}</p>
      </Card>
      <h3 class="grp">Fasts you keep</h3>
      <p class="muted small">Tick the fasts you keep each year. They appear in Today and the coming days.</p>
      <div class="list">
        {FAST_KINDS.map((k) => (
          <Row title={k.name} summary={k.about} note={k.source} right={<Switch checked={s.fastKinds.includes(k.key)} onChange={(v) => setSettings({ fastKinds: v ? [...s.fastKinds, k.key] : s.fastKinds.filter((x) => x !== k.key) })} />} />
        ))}
      </div>
      <h3 class="grp">Coming days</h3>
      {upcoming.length === 0 && <p class="muted">No fast days chosen.</p>}
      <div class="list">
        {upcoming.map(({ d, f }) => (
          <Row title={d.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} summary={`${f.label} — ${f.detail}`} />
        ))}
      </div>
      <button class="btn-outline block" onClick={exportIcs}>Export to your calendar (.ics)</button>
      <p class="hint">Makes an .ics file you can import into Google Calendar, Proton Calendar, Etar, Outlook or any calendar.</p>
    </div>
  );
}

export function NotesScreen() {
  const [marks] = useStored<Record<string, { note?: string; at: number }>>('bookmarks', {});
  const s = useSettings();
  return (
    <div class="page">
      <Header title={`${t('bookmarks')} & ${t('notes')}`} back />
      <MarksList marks={marks} hidden={s.hiddenLabels} onPick={(k) => { const [b, c, v] = k.split('.'); nav(`/bible/${b}/${c}/${v}`); }} />
    </div>
  );
}

export function About() {
  return (
    <div class="page about">
      <Header title="About KATHOLIKI" back />
      <div class="about-head">
        <img src="./icon.png" alt="" width={72} height={72} />
        <div>
          <h2>KATHOLIKI 0.2.0</h2>
          <div class="muted">Version 0.2.0 · public domain, free for everyone</div>
        </div>
      </div>
      <p>A small, private companion for Catholic prayer and Scripture by New Spark Productions (NSP19). It is public domain: anyone may use, copy, change and share it, free of charge. No ads, no tracking, no account.</p>
      <h3 class="grp">New in 0.2.0</h3>
      <ul class="bullets">
        <li>Welcome screen with language and theme.</li>
        <li>New users start with four tabs: Today, Daily readings, Bible and Pray. Plans, Books, Meditate and Settings are under ⋮.</li>
        <li>More than 50 extra traditional prayers (litanies, chaplets, novenas, saints, Latin prayers, prayers for the dead, the sick, family and peace).</li>
        <li>All the settings of AndBible: dictionaries, behaviour, look &amp; feel, text display, colours, e-ink, persecution settings, progress &amp; memorization and advanced options.</li>
        <li>Bookmarks, notes, compare, speak and memorize on any verse.</li>
        <li>Stays under 20 MB in total.</li>
      </ul>
      <h3 class="grp">Texts included</h3>
      <ul class="bullets small">
        <li>King James Version with Apocrypha — public domain (text from eBible.org). In the United Kingdom the KJV is under Crown letters patent.</li>
        <li>Haydock Catholic Bible Commentary, Rev. George Leo Haydock, 1859 edition — public domain.</li>
        <li>Catena Aurea, St Thomas Aquinas, tr. under J. H. Newman, 1841–45 — public domain (CrossWire SWORD module by Tom Lemmens).</li>
        <li>JPS Tanakh (1917) and Weymouth New Testament (1903) — public domain.</li>
        <li>Berean Standard Bible — dedicated to the public domain (2023).</li>
        <li>The Imitation of Christ (Benham, 1886), Spiritual Exercises (Mullan, 1914), Catechism of St Pius X (Hagan, 1910) — public domain.</li>
        <li>Book outlines from the Berean Standard Bible — public domain.</li>
        <li>Prayers and litanies in traditional public-domain English translations.</li>
        <li>Settings layout inspired by AndBible (GPL-3.0); no AndBible code is used.</li>
      </ul>
      <h3 class="grp">Terms</h3>
      <p class="small">KATHOLIKI is released into the public domain under The Unlicense. The app is given freely, as it is, without any warranty. Always check important texts against an approved edition. KATHOLIKI is an independent project, not an official publication of the Catholic Church or any bishops' conference.</p>
      <p class="small">Privacy: KATHOLIKI has no account, no ads and no tracking. Your plans, notes, prayers and settings never leave this browser.</p>
      <p class="small">Questions or corrections: <a href="https://github.com/newsparkproductions-19/NSP19-apps/issues" target="_blank" rel="noopener">Report a problem on GitHub</a>.</p>
    </div>
  );
}

export function HelpScreen() {
  const s = useSettings();
  const qa: [string, string][] = [
    ['How do I get my tabs back?', 'Open ⋮ → Settings → Tabs, or hold any tab. Hidden tabs are also listed under ⋮ (More).'],
    ['Do I need the internet?', 'No. The Bibles, commentaries, books and prayers come with the app. Only the official USCCB readings and the daily reflection open other websites.'],
    ['Text too small or too bright?', 'Tap Aa while reading: text size, spacing, warm light, dimming and night mode.'],
    ['Where are my bookmarks?', 'In ⋮ → Bookmarks & notes, or ⋮ in the Bible tab.'],
    ['I forgot my disguise passcode.', "Clear this site's data in your browser settings. This also deletes your plans and notes."],
    ['How do I hold something?', 'Press and hold (or right-click with a mouse) on a card, plan, day, prayer or tab to see what else you can do with it.'],
  ];
  return (
    <div class="page">
      <Header title={t('help')} back />
      {qa.map(([q, a]) => (
        <Card title={q}><p>{a}</p></Card>
      ))}
      <div class="list">
        <Row title="Show a tip at the top of each page" right={<Switch checked={s.tips} onChange={(v) => setSettings({ tips: v })} />} />
        <Row title="Show all tips again" onClick={() => { setSettings({ seenTips: [], tips: true }); toast('Tips will show again on each page.'); }} />
        <Row title={t('takeTour')} summary="See the welcome screen again" onClick={() => setSettings({ firstRunDone: false })} />
      </div>
    </div>
  );
}
