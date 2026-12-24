import { useEffect, useState } from 'preact/hooks';
import { readStored, useSettings, useStored } from '../store';
import { locale } from '../i18n';
import { Card, Header, nav, Select, Sheet, Switch, toast, Tip, useHold } from '../ui';
import { BOOK_BY_CODE, ORDER } from '../data/books';
import { getCatalog, type Catalog } from '../data/loader';
import { addDays, atNoon, daysBetween, ymd } from '../data/liturgy';

export type Plan = { id: string; name: string; start: string; days: number; restDays: number[]; schedule: { date: string; units: string[] }[]; done: string[]; reminder?: string; spec?: PlanSpec };

/* ---------- Plan builder, as the original builds it (MECHANICS.md §15) ---------- */

/** What the person chose in "New reading plan" (Ld/U0;-><init> defaults). */
export type PlanSpec = {
  whole: boolean; ot: boolean; nt: boolean; gospels: boolean; dc: boolean;
  psalm: boolean; proverbs: boolean; books: string[];
  tracks: string; // 'each' | '4' | '5' | 'split:N'
  days: number; rest: number[];
};

type Unit = { id: string; w: number };
type Track = { title: string; cycle: boolean; units: Unit[] };

/** Bible chapters with weight = max(1, verses in the chapter) (Lc/z;->a → Lb/H). */
function chapterTable(cat: Catalog): Record<string, number[]> {
  const t: Record<string, number[]> = {};
  for (const id of ['bsb', 'kjva']) {
    const bib = cat.bibles.find((b) => b.id === id);
    if (bib) for (const b of bib.books) if (!t[b.code]) t[b.code] = b.verses;
  }
  return t;
}

/** Book codes in Catholic order; deuterocanon only when dc (Lb/g.a vs Lb/g.f + Lb/g.b). */
function codesOf(table: Record<string, number[]>, dc: boolean) {
  return Object.keys(table)
    .filter((c) => { const t = BOOK_BY_CODE[c]?.t; return t && t !== 'AP' && (dc || t !== 'DC'); })
    .sort((a, b) => ORDER[a] - ORDER[b]);
}

/** Lc/z;->b(from, to, dc): the books from `from` to `to`, both included. */
function range(codes: string[], from: string, to: string) {
  const a = codes.indexOf(from), b = codes.indexOf(to);
  return a < 0 || b < 0 ? [] : codes.slice(a, b + 1);
}

function chaptersOf(table: Record<string, number[]>, codes: string[]): Unit[] {
  return codes.flatMap((c) => table[c].map((v, i) => ({ id: `${c}.${i + 1}`, w: Math.max(1, v || 0) })));
}

/** Split one list into n parts of about equal weight (same half-weight rule as La/b;->d0). */
function splitEven(list: Unit[], n: number): Unit[][] {
  const W = list.reduce((s, u) => s + u.w, 0);
  const out: Unit[][] = [];
  let i = 0, cum = 0;
  for (let k = 0; k < n; k++) {
    const from = i;
    if (k === n - 1) i = list.length;
    else while (i < list.length && cum + list[i].w / 2 <= ((k + 1) * W) / n) cum += list[i++].w;
    out.push(list.slice(from, i));
  }
  return out;
}

export function buildTracks(cat: Catalog, s: PlanSpec): Track[] {
  const table = chapterTable(cat);
  const codes = codesOf(table, s.dc);
  const spread = (title: string, cs: string[]): Track => ({ title, cycle: false, units: chaptersOf(table, cs) });
  const tracks: Track[] = [];
  if (s.whole) {
    if (s.tracks === '4')
      tracks.push(spread('Law and history', range(codes, 'GEN', s.dc ? '2MA' : 'EST')), spread('Wisdom and prophets', range(codes, 'JOB', 'MAL')), spread('Gospels and Acts', range(codes, 'MAT', 'ACT')), spread('Letters and Revelation', range(codes, 'ROM', 'REV')));
    else if (s.tracks === '5')
      tracks.push(spread('Law', range(codes, 'GEN', 'DEU')), spread('History', range(codes, 'JOS', s.dc ? '2MA' : 'EST')), spread('Wisdom and poetry', range(codes, 'JOB', s.dc ? 'SIR' : 'SNG')), spread('Prophets', range(codes, 'ISA', 'MAL')), spread('New Testament', codes.filter((c) => BOOK_BY_CODE[c].t === 'NT')));
    else if (s.tracks.startsWith('split:')) {
      const n = +s.tracks.slice(6);
      splitEven(chaptersOf(table, codes), n).forEach((u, k) => tracks.push({ title: `Track ${k + 1}`, cycle: false, units: u }));
    } else tracks.push(spread('The whole Bible', codes));
  } else {
    if (s.ot) tracks.push(spread('Old Testament', codes.filter((c) => BOOK_BY_CODE[c].t !== 'NT')));
    if (s.nt) tracks.push(spread('New Testament', codes.filter((c) => BOOK_BY_CODE[c].t === 'NT')));
    if (s.gospels) tracks.push(spread('Gospels', range(codes, 'MAT', 'JHN')));
  }
  // Lc/z;->c: with a daily Psalm or Proverb, Psalms and Proverbs leave the other tracks.
  if (s.psalm || s.proverbs) for (const t of tracks) t.units = t.units.filter((u) => !/^(PSA|PRO)\./.test(u.id));
  if (s.psalm) tracks.push({ title: 'A Psalm every day', cycle: true, units: chaptersOf(table, ['PSA']) });
  if (s.proverbs) tracks.push({ title: 'A chapter of Proverbs every day', cycle: true, units: chaptersOf(table, ['PRO']) });
  for (const id of s.books) {
    const b = cat.books.find((x) => x.id === id);
    if (b) tracks.push({ title: b.title, cycle: false, units: Array.from({ length: b.count }, (_, i) => ({ id: `${b.id}#${i}`, w: 1 })) });
  }
  return tracks.filter((t) => t.units.length);
}

/** La/b;->X(start, days, rest, 1): calendar days 1..days from the start, rest days left out. */
function readingDates(start: Date, days: number, rest: number[]): string[] {
  const out: string[] = [];
  for (let i = 1; i <= days; i++) {
    const d = addDays(start, i - 1);
    if (!rest.includes(d.getDay())) out.push(ymd(d));
  }
  return out;
}

/**
 * La/b;->d0: every track gives something on each reading day.
 * CYCLE (daily Psalm / Proverb): day i reads unit i mod size.
 * SPREAD: weight W of all units; day k (not the last) ends where cum + w/2 > (k+1)·W/n; the last day takes the rest.
 */
export function buildSchedule(tracks: Track[], dates: string[]): { date: string; units: string[] }[] {
  const n = dates.length;
  const days: string[][] = dates.map(() => []);
  for (const t of tracks) {
    if (t.cycle) { for (let i = 0; i < n; i++) days[i].push(t.units[i % t.units.length].id); continue; }
    splitEven(t.units, n).forEach((part, k) => days[k].push(...part.map((u) => u.id)));
  }
  return dates.map((date, i) => ({ date, units: days[i] })).filter((d) => d.units.length);
}

/** Ld/U0 start choices. */
function startDate(choice: string, custom: string, now = new Date()): Date {
  const t = atNoon(now);
  switch (choice) {
    case 'tomorrow': return addDays(t, 1);
    case 'sunday': return addDays(t, 7 - t.getDay());
    case 'month': return new Date(t.getFullYear(), t.getMonth() + 1, 1, 12);
    case 'jan': return new Date(t.getFullYear() + 1, 0, 1, 12);
    case 'date': { const [y, m, d] = custom.split('-').map(Number); return y ? new Date(y, m - 1, d, 12) : t; }
    default: return t;
  }
}

/** Ld/U0 length choices: months (0 = "Number of days…"). Months count as calendar days from the start. */
const LENGTHS: [number, string][] = [[1, '1 month'], [3, '3 months'], [6, '6 months'], [12, '1 year'], [18, '18 months'], [24, '2 years'], [36, '3 years'], [0, 'Number of days…']];
const monthsToDays = (start: Date, n: number) => daysBetween(start, new Date(start.getFullYear(), start.getMonth() + n, start.getDate(), 12));

/** Even split by count, kept for plans made before 0.2.0 (they have no spec). */
function schedule(list: string[], start: Date, days: number, rest: number[]): { date: string; units: string[] }[] {
  const readingDates: string[] = [];
  let d = atNoon(start);
  let guard = 0;
  while (readingDates.length < days && guard++ < 20000) {
    if (!rest.includes(d.getDay())) readingDates.push(ymd(d));
    d = addDays(d, 1);
  }
  return readingDates.map((date, i) => ({ date, units: list.slice(Math.floor((i * list.length) / days), Math.floor(((i + 1) * list.length) / days)) }));
}

export function unitsLabel(us: string[], cat?: Catalog | null): string {
  if (!us.length) return 'Rest day';
  // Bible units are "GEN.1", library units "imitation#0"; runs of the same book are joined.
  const split = (u: string) => (u.includes('#') ? u.split('#') : u.split('.'));
  const parts: string[] = [];
  let i = 0;
  while (i < us.length) {
    const lib = us[i].includes('#');
    const [b, c] = split(us[i]);
    let j = i;
    while (j + 1 < us.length && us[j + 1].includes('#') === lib && split(us[j + 1])[0] === b && +split(us[j + 1])[1] === +split(us[j])[1] + 1) j++;
    const last = split(us[j])[1];
    if (lib) {
      const t = cat?.books.find((x) => x.id === b)?.title || b;
      parts.push(`${t} · part ${+c + 1}${j > i ? '–' + (+last + 1) : ''}`);
    } else parts.push(`${BOOK_BY_CODE[b]?.name || b} ${c}${j > i ? '–' + last : ''}`);
    i = j + 1;
  }
  return parts.join('; ');
}

const parseYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const sortedDays = (p: Plan) => [...p.schedule].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

/**
 * Plan position, as the original computes it (Ld/P1;->h "plan" card @00fc..0160):
 * current day c = first plan day that still has unread readings; today = days since the start + 1.
 * "N days behind" when c < today (N = today − c); "ahead of schedule" when c > today.
 */
export function planPosition(p: Plan, now = new Date()) {
  const start = parseYmd(p.start);
  const first = sortedDays(p).find((d) => d.units.some((u) => !p.done.includes(u)));
  const todayIdx = daysBetween(start, now) + 1;
  if (!first) return { finished: true, c: 0, todayIdx, behind: 0, ahead: false };
  const c = daysBetween(start, parseYmd(first.date)) + 1;
  return { finished: false, c, todayIdx, firstDate: first.date, behind: todayIdx >= 1 && c < todayIdx ? todayIdx - c : 0, ahead: todayIdx >= 1 && c > todayIdx };
}

export function planToday(): { id: string; name: string; label: string; pct: number; behind: number; ahead: boolean } | null {
  const plans = readStored<Plan[]>('plans', []);
  const cur = readStored<string>('currentPlan', '');
  const p = plans.find((x) => x.id === cur) || plans[0];
  if (!p) return null;
  const today = ymd(new Date());
  const day = p.schedule.find((d) => d.date === today);
  const all = p.schedule.flatMap((d) => d.units);
  const pct = all.length ? Math.round((p.done.length / all.length) * 100) : 0;
  const pos = planPosition(p);
  const label = pos.finished ? 'Finished. Thanks be to God!' : day ? `Today: ${unitsLabel(day.units)}` : p.schedule[0]?.date > today ? `Starts ${p.schedule[0].date}.` : 'Nothing to read today';
  return { id: p.id, name: p.name, label, pct, behind: pos.behind, ahead: pos.ahead };
}

/**
 * Catch up (Ld/b1;->h, KEEP_END_DATE / KEEP_DAILY_AMOUNT from Lb/J;):
 *   from = max(c, today); keep end date → total = max(total, from);
 *   keep daily amount → total = total + (from − c); never more than 7300 days.
 *   Days before c stay as they are; everything from day c on is spread again over the
 *   reading days from `from` to the new end (rest days skipped). If there are none, it all goes on `from`.
 */
export function catchUpPlan(plan: Plan, mode: 'KEEP_END_DATE' | 'KEEP_DAILY_AMOUNT', now = new Date()): Plan {
  const pos = planPosition(plan, now);
  if (pos.finished) return plan;
  const sorted = sortedDays(plan);
  const start = parseYmd(plan.start);
  const total = daysBetween(start, parseYmd(sorted[sorted.length - 1].date)) + 1;
  const from = Math.max(pos.c, pos.todayIdx);
  const newTotal = Math.min(7300, mode === 'KEEP_END_DATE' ? Math.max(total, from) : from - pos.c + total);
  const kept = sorted.filter((d) => d.date < pos.firstDate!);
  const rest = sorted.filter((d) => d.date >= pos.firstDate!).flatMap((d) => d.units);
  const dates: string[] = [];
  for (let i = from; i <= newTotal; i++) {
    const dt = addDays(start, i - 1);
    if (!plan.restDays.includes(dt.getDay())) dates.push(ymd(dt));
  }
  if (!dates.length) dates.push(ymd(addDays(start, from - 1)));
  const fresh = dates.map((date, i) => ({ date, units: rest.slice(Math.floor((i * rest.length) / dates.length), Math.floor(((i + 1) * rest.length) / dates.length)) }));
  return { ...plan, days: kept.length + fresh.length, schedule: [...kept, ...fresh] };
}

function openUnit(u: string) {
  if (u.includes('#')) {
    const [id, n] = u.split('#');
    nav(`/book/${id}/${n}`);
  } else {
    const [b, c] = u.split('.');
    nav(`/bible/${b}/${c}`);
  }
}

export function Plans({ route }: { route: string[] }) {
  const s = useSettings();
  const [plans, setPlans] = useStored<Plan[]>('plans', []);
  const [current, setCurrent] = useStored<string>('currentPlan', '');
  const [cat, setCat] = useState<Catalog | null>(null);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    getCatalog().then(setCat);
  }, []);

  if (route[0]) {
    const p = plans.find((x) => x.id === route[0]);
    if (!p) return <div class="page"><Header title="Plan" back="/plans" /><p>This plan was deleted.</p></div>;
    return <PlanDetail plan={p} cat={cat} isCurrent={current === p.id || (!current && plans[0]?.id === p.id)} save={(np) => setPlans(plans.map((x) => (x.id === np.id ? np : x)))} remove={() => { setPlans(plans.filter((x) => x.id !== p.id)); nav('/plans'); }} makeCurrent={() => setCurrent(p.id)} />;
  }

  return (
    <div class="page">
      <Tip id="plans">Plan to read the Bible or any book in any number of days. Hold a plan for options: reminder time, rename, start date, duplicate, export or delete.</Tip>
      {plans.length === 0 && <p class="muted">You have no reading plans yet. Build one for the Bible or any book in your library — any length, with rest days, catch-up and reminders.</p>}
      {plans.map((p) => {
        const all = p.schedule.flatMap((d) => d.units).length || 1;
        const pct = Math.round((p.done.length / all) * 100);
        return (
          <Card title={p.name + (current === p.id ? ' · ✓ Current plan' : '')} sub={`${p.days} days from ${p.start} · ${pct}% read`} onClick={() => nav('/plans/' + p.id)}>
            <div class="progress"><span style={{ width: pct + '%' }} /></div>
          </Card>
        );
      })}
      <button class="btn block" onClick={() => setCreating(true)}>+ New reading plan</button>
      <Sheet open={creating} onClose={() => setCreating(false)} title="Create a plan">
        {cat && (
          <NewPlan
            cat={cat}
            deutero={s.deuterocanon}
            onCreate={(p) => {
              setPlans([...plans, p]);
              if (!current) setCurrent(p.id);
              setCreating(false);
              nav('/plans/' + p.id);
            }}
          />
        )}
      </Sheet>
    </div>
  );
}

function NewPlan({ cat, deutero, onCreate }: { cat: Catalog; deutero: boolean; onCreate: (p: Plan) => void }) {
  // Defaults from Ld/U0;-><init>: whole Bible, deuterocanon, 1 year, today, no rest days, no reminder.
  const [name, setName] = useState('My reading plan');
  const [whole, setWhole] = useState(true);
  const [ot, setOt] = useState(false);
  const [nt, setNt] = useState(false);
  const [gospels, setGospels] = useState(false);
  const [dc, setDc] = useState(deutero);
  const [psalm, setPsalm] = useState(false);
  const [proverbs, setProverbs] = useState(false);
  const [books, setBooks] = useState<string[]>([]);
  const [tracks, setTracks] = useState('each');
  const [months, setMonths] = useState(12);
  const [custom, setCustom] = useState(120);
  const [startChoice, setStartChoice] = useState('today');
  const [startCustom, setStartCustom] = useState(ymd(new Date()));
  const [rest, setRest] = useState<number[]>([]);
  const [remind, setRemind] = useState('');
  const [error, setError] = useState<[string, string] | null>(null);

  const start = startDate(startChoice, startCustom);
  const days = months ? monthsToDays(start, months) : custom;
  const spec: PlanSpec = { whole, ot, nt, gospels, dc, psalm, proverbs, books, tracks, days, rest };
  const tr = buildTracks(cat, spec);
  const check = (label: string, on: boolean, set: (v: boolean) => void) => (
    <div class="aa-row"><span>{label}</span><Switch checked={on} onChange={set} /></div>
  );

  const create = () => {
    // La/b;->u checks, with the messages of Ld/p;->a.
    if (days < 1 || days > 7300) return setError(["Can't make this plan", 'A plan lasts 1 to 7300 days']);
    if (!tr.length) return setError(['Nothing to read', 'Choose at least one thing to read.']);
    if (rest.length >= 7) return setError(['No reading days', 'Leave at least one day of the week for reading.']);
    const sched = buildSchedule(tr, readingDates(start, days, rest));
    onCreate({ id: 'plan-' + Date.now(), name: name.trim() || 'My reading plan', start: ymd(start), days, restDays: rest, schedule: sched, done: [], reminder: remind || undefined, spec });
  };

  return (
    <div>
      <label class="field"><span>Plan name</span><input value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} /></label>

      <h3 class="grp">What to read</h3>
      {check('The whole Bible', whole, setWhole)}
      {!whole && check('Old Testament', ot, setOt)}
      {!whole && check('New Testament', nt, setNt)}
      {!whole && check('The four Gospels only', gospels, setGospels)}
      {check('Include the deuterocanonical books (Catholic Bible)', dc, setDc)}
      {check('A Psalm every day', psalm, setPsalm)}
      {check('A chapter of Proverbs every day', proverbs, setProverbs)}
      {cat.books.length > 0 && <p class="hint">From your library</p>}
      {cat.books.map((b) => check(b.title, books.includes(b.id), (v) => setBooks(v ? [...books, b.id] : books.filter((x) => x !== b.id))))}

      {whole && (
        <>
          <h3 class="grp">Read side by side</h3>
          <label class="field"><span>Tracks</span>
            <Select value={tracks} onChange={setTracks} options={[
              { value: 'each', label: 'One track for each choice' },
              { value: '4', label: '4 tracks: History · Wisdom & Prophets · Gospels & Acts · Letters' },
              { value: '5', label: '5 tracks: Law · History · Wisdom · Prophets · New Testament' },
              ...Array.from({ length: 9 }, (_, i) => ({ value: `split:${i + 2}`, label: `Split the Bible evenly into ${i + 2} tracks` })),
            ]} />
          </label>
          <p class="hint">Tracks are read in parallel: each day has a reading from every track, e.g. Old Testament, Wisdom, Gospels and Letters.</p>
        </>
      )}

      <h3 class="grp">How long</h3>
      <label class="field"><span>Length</span>
        <Select value={String(months)} onChange={(v) => setMonths(+v)} options={LENGTHS.map(([n, l]) => ({ value: String(n), label: l }))} />
      </label>
      {months === 0 && (
        <label class="field"><span>Days (7–3650)</span>
          <input type="number" min={7} max={3650} value={custom} onInput={(e) => setCustom(Math.max(7, Math.min(3650, +(e.target as HTMLInputElement).value || 7)))} />
        </label>
      )}

      <h3 class="grp">Start</h3>
      <Select value={startChoice} onChange={setStartChoice} options={[
        { value: 'today', label: 'Today' }, { value: 'tomorrow', label: 'Tomorrow' }, { value: 'sunday', label: 'Next Sunday' },
        { value: 'month', label: '1st of next month' }, { value: 'jan', label: '1 January' }, { value: 'date', label: 'Choose a date…' },
      ]} />
      {startChoice === 'date' && <label class="field"><span>Date</span><input type="date" value={startCustom} onInput={(e) => setStartCustom((e.target as HTMLInputElement).value)} /></label>}

      <div class="field"><span>Rest days (no readings)</span>
        <div class="chips">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
            <button class={'chip' + (rest.includes(i) ? ' on' : '')} onClick={() => setRest(rest.includes(i) ? rest.filter((x) => x !== i) : [...rest, i])}>{d}</button>
          ))}
        </div>
      </div>

      <h3 class="grp">Reminder</h3>
      <div class="aa-row">
        <span>{remind ? `Daily reminder at ${remind}` : 'No reminder'}</span>
        {remind ? <button class="btn-text" onClick={() => setRemind('')}>Remove reminder</button> : <button class="btn-text" onClick={() => setRemind('07:00')}>Set</button>}
      </div>
      {remind && <input type="time" value={remind} onInput={(e) => setRemind((e.target as HTMLInputElement).value)} />}

      <p class="muted small">{days} days{rest.length ? ` · rests ${rest.map((i) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]).join(', ')}` : ''} · from {start.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })}{tr.length > 1 ? ` · ${tr.length} tracks` : ''}</p>
      {error && <p class="error"><b>{error[0]}</b> — {error[1]}</p>}
      <button class="btn block" onClick={create}>Create plan</button>
    </div>
  );
}

function PlanDetail({ plan, cat, isCurrent, save, remove, makeCurrent }: { plan: Plan; cat: Catalog | null; isCurrent: boolean; save: (p: Plan) => void; remove: () => void; makeCurrent: () => void }) {
  const today = ymd(new Date());
  const months = Array.from(new Set(plan.schedule.map((d) => d.date.slice(0, 7))));
  const [month, setMonth] = useState(() => (months.includes(today.slice(0, 7)) ? today.slice(0, 7) : months[0]));
  const [menu, setMenu] = useState(false);
  const all = plan.schedule.flatMap((d) => d.units);
  const pct = all.length ? Math.round((plan.done.length / all.length) * 100) : 0;
  const behind = planPosition(plan).behind;

  const toggleDay = (d: { units: string[] }) => {
    const isDone = d.units.every((u) => plan.done.includes(u));
    save({ ...plan, done: isDone ? plan.done.filter((u) => !d.units.includes(u)) : Array.from(new Set([...plan.done, ...d.units])) });
  };
  const upTo = (date: string) => save({ ...plan, done: Array.from(new Set([...plan.done, ...plan.schedule.filter((d) => d.date <= date).flatMap((d) => d.units)])) });
  const catchUp = (mode: 'KEEP_END_DATE' | 'KEEP_DAILY_AMOUNT') => {
    save(catchUpPlan(plan, mode));
    toast('Spread the unread readings from today on.');
  };
  const exportIcs = () => {
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//New Spark Productions//KATHOLIKI//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    for (const d of plan.schedule) {
      if (!d.units.length) continue;
      const dt = d.date.replace(/-/g, '');
      lines.push('BEGIN:VEVENT', `UID:${plan.id}-${dt}@katholiki`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;VALUE=DATE:${dt}`, `SUMMARY:${plan.name}: ${unitsLabel(d.units, cat)}`, 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
    a.download = 'katholiki.ics';
    a.click();
    toast('Calendar file saved');
  };

  return (
    <div class="page">
      <Header title={plan.name} back="/plans" actions={<button class="icon-btn" aria-label="Plan options" onClick={() => setMenu(true)}>⋮</button>} />
      <div class="progress big"><span style={{ width: pct + '%' }} /></div>
      <p class="muted small">{pct}% read · {plan.days} days from {plan.start}{behind ? ` · ${behind} days behind` : ''}{isCurrent ? ' · ✓ Current plan' : ''}</p>
      {behind > 0 && (
        <Card accent title={`You are ${behind} days behind`}>
          <p class="small">Spread the unread readings from today on. Your start date and past days stay as they are.</p>
          <div class="row-actions">
            <button class="btn" onClick={() => catchUp('KEEP_END_DATE')}>Keep the end date</button>
            <button class="btn-outline" onClick={() => catchUp('KEEP_DAILY_AMOUNT')}>Keep the daily amount</button>
          </div>
        </Card>
      )}
      <div class="plan-nav">
        <Select value={month} onChange={setMonth} options={months.map((m) => ({ value: m, label: new Date(m + '-15').toLocaleDateString(locale(), { month: 'long', year: 'numeric' }) }))} />
        <button class="btn-text" onClick={() => setMonth(today.slice(0, 7))}>Today</button>
        <button class="btn-text" onClick={() => { const d = plan.schedule.find((x) => x.units.some((u) => !plan.done.includes(u))); if (d) setMonth(d.date.slice(0, 7)); }}>Next unread</button>
      </div>
      <p class="hint">Tip: press and hold a day to mark everything up to it as read.</p>
      {plan.schedule.filter((d) => d.date.startsWith(month)).map((d) => (
        <PlanDay d={d} done={d.units.every((u) => plan.done.includes(u))} today={d.date === today} cat={cat} onToggle={() => toggleDay(d)} onHold={() => upTo(d.date)} />
      ))}
      <Sheet open={menu} onClose={() => setMenu(false)} title={plan.name}>
        {!isCurrent && <button class="list-btn" onClick={() => { makeCurrent(); setMenu(false); }}><b>Make this my current plan</b></button>}
        <button class="list-btn" onClick={() => { const n = prompt('Rename plan', plan.name); if (n) save({ ...plan, name: n }); setMenu(false); }}><b>Rename…</b></button>
        <button class="list-btn" onClick={() => { const r = prompt('Reminder time (HH:MM, empty = none)', plan.reminder || '07:00'); save({ ...plan, reminder: r || undefined }); setMenu(false); }}><b>Reminder time…</b><span>{plan.reminder ? `Daily reminder at ${plan.reminder}` : 'No reminder'}</span></button>
        <button class="list-btn" onClick={() => { const d = prompt('Change start date (YYYY-MM-DD)', plan.start); if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) { const [y, m, dd] = d.split('-').map(Number); const st = new Date(y, m - 1, dd, 12); save({ ...plan, start: d, schedule: plan.spec && cat ? buildSchedule(buildTracks(cat, plan.spec), readingDates(st, plan.days, plan.restDays)) : schedule(all, st, plan.days, plan.restDays) }); } setMenu(false); }}><b>Change start date…</b></button>
        <button class="list-btn" onClick={() => { exportIcs(); setMenu(false); }}><b>Export to calendar (.ics)</b></button>
        <button class="list-btn" onClick={() => { if (confirm('Reset progress? All days will be marked unread.')) save({ ...plan, done: [] }); setMenu(false); }}><b>Reset progress</b></button>
        <button class="list-btn danger" onClick={() => { if (confirm(`Delete “${plan.name}”? Its progress will be lost.`)) remove(); }}><b>Delete plan</b></button>
      </Sheet>
    </div>
  );
}

function PlanDay({ d, done, today, cat, onToggle, onHold }: { d: { date: string; units: string[] }; done: boolean; today: boolean; cat: Catalog | null; onToggle: () => void; onHold: () => void }) {
  const hold = useHold(onHold);
  const dt = new Date(d.date + 'T12:00');
  return (
    <div class={'plan-day' + (today ? ' today' : '') + (done ? ' done' : '')} {...hold}>
      <button class={'check' + (done ? ' on' : '')} aria-label={done ? 'Mark this day unread' : 'Mark as read'} onClick={onToggle}>{done ? '✓' : ''}</button>
      <button class="pd-main" onClick={() => d.units[0] && openUnit(d.units[0])}>
        <span class="pd-date">{dt.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' })}{today ? ' · today' : ''}</span>
        <span class="pd-units">{unitsLabel(d.units, cat)}</span>
      </button>
    </div>
  );
}
