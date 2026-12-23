import { useEffect, useState } from 'preact/hooks';
import { readStored, useSettings, useStored } from '../store';
import { locale } from '../i18n';
import { Card, Header, nav, Select, Sheet, Switch, toast, Tip, useHold } from '../ui';
import { BOOK_BY_CODE, ORDER } from '../data/books';
import { getCatalog, type Catalog } from '../data/loader';
import { addDays, atNoon, daysBetween, ymd } from '../data/liturgy';

export type Plan = { id: string; name: string; start: string; days: number; restDays: number[]; schedule: { date: string; units: string[] }[]; done: string[]; reminder?: string };

const PRESETS: { id: string; label: string; days: number }[] = [
  { id: 'bible', label: 'The whole Bible', days: 365 },
  { id: 'nt', label: 'New Testament only', days: 90 },
  { id: 'ot', label: 'Old Testament', days: 365 },
  { id: 'gospels', label: 'The four Gospels only', days: 30 },
  { id: 'gospels-acts', label: 'Gospels and Acts', days: 40 },
  { id: 'psalms', label: 'A Psalm a day', days: 150 },
  { id: 'proverbs', label: 'A chapter of Proverbs a day', days: 31 },
  { id: 'book:imitation', label: 'The Imitation of Christ', days: 115 },
  { id: 'book:piusx', label: 'Catechism of St Pius X', days: 64 },
  { id: 'book:exercises', label: 'The Spiritual Exercises', days: 97 },
];

function units(cat: Catalog, preset: string, deutero: boolean): string[] {
  if (preset.startsWith('book:')) {
    const b = cat.books.find((x) => x.id === preset.slice(5));
    return b ? Array.from({ length: b.count }, (_, i) => `${b.id}#${i}`) : [];
  }
  const chapters: Record<string, number> = {};
  for (const bib of [cat.bibles.find((b) => b.id === 'bsb')!, cat.bibles.find((b) => b.id === 'kjva')!])
    for (const b of bib.books) if (!chapters[b.code]) chapters[b.code] = b.verses.length;
  const pick = (code: string) => {
    const t = BOOK_BY_CODE[code]?.t;
    if (!t || t === 'AP') return false;
    if (t === 'DC' && !deutero) return false;
    switch (preset) {
      case 'nt': return t === 'NT';
      case 'ot': return t !== 'NT';
      case 'gospels': return ['MAT', 'MRK', 'LUK', 'JHN'].includes(code);
      case 'gospels-acts': return ['MAT', 'MRK', 'LUK', 'JHN', 'ACT'].includes(code);
      case 'psalms': return code === 'PSA';
      case 'proverbs': return code === 'PRO';
      default: return true;
    }
  };
  return Object.keys(chapters)
    .filter(pick)
    .sort((a, b) => ORDER[a] - ORDER[b])
    .flatMap((code) => Array.from({ length: chapters[code] }, (_, i) => `${code}.${i + 1}`));
}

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
  if (us[0].includes('#')) {
    const [id, n] = us[0].split('#');
    const b = cat?.books.find((x) => x.id === id);
    return `${b?.title || id} · part ${+n + 1}${us.length > 1 ? '–' + (+us[us.length - 1].split('#')[1] + 1) : ''}`;
  }
  const parts: string[] = [];
  let i = 0;
  while (i < us.length) {
    const [b, c] = us[i].split('.');
    let j = i;
    while (j + 1 < us.length && us[j + 1].split('.')[0] === b) j++;
    const last = us[j].split('.')[1];
    parts.push(`${BOOK_BY_CODE[b]?.name || b} ${c}${last !== c ? '–' + last : ''}`);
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
  const [preset, setPreset] = useState('bible');
  const [days, setDays] = useState(365);
  const [start, setStart] = useState(ymd(new Date()));
  const [rest, setRest] = useState<number[]>([]);
  const [dc, setDc] = useState(deutero);
  const [name, setName] = useState('');
  const pr = PRESETS.find((p) => p.id === preset)!;
  const list = units(cat, preset, dc);
  const valid = days >= 1 && days <= 7300 && rest.length < 7 && list.length > 0;
  return (
    <div>
      <p class="muted small">Choose what to read, how long, the start date (any date, past or future) and rest days. Then tap Create plan.</p>
      <label class="field"><span>What to read</span>
        <Select value={preset} onChange={(v) => { setPreset(v); setDays(PRESETS.find((p) => p.id === v)!.days); }} options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} />
      </label>
      {!preset.startsWith('book:') && !['psalms', 'proverbs', 'nt', 'gospels', 'gospels-acts'].includes(preset) && (
        <div class="aa-row"><span>With deuterocanonical (Catholic) books</span><Switch checked={dc} onChange={setDc} /></div>
      )}
      <label class="field"><span>How long (days, 1–7300)</span>
        <input type="number" min={1} max={7300} value={days} onInput={(e) => setDays(+(e.target as HTMLInputElement).value)} />
      </label>
      <div class="chips">
        {[[30, '1 month'], [90, '3 months'], [180, '6 months'], [365, '1 year'], [730, '2 years']].map(([n, l]) => (
          <button class={'chip' + (days === n ? ' on' : '')} onClick={() => setDays(n as number)}>{l}</button>
        ))}
      </div>
      <label class="field"><span>Start on</span><input type="date" value={start} onInput={(e) => setStart((e.target as HTMLInputElement).value)} /></label>
      <div class="field"><span>Rest days (no readings)</span>
        <div class="chips">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
            <button class={'chip' + (rest.includes(i) ? ' on' : '')} onClick={() => setRest(rest.includes(i) ? rest.filter((x) => x !== i) : [...rest, i])}>{d}</button>
          ))}
        </div>
      </div>
      <label class="field"><span>Plan name</span><input value={name} placeholder={pr.label} onInput={(e) => setName((e.target as HTMLInputElement).value)} /></label>
      <p class="muted small">{list.length} {preset.startsWith('book:') ? 'sections' : 'chapters'} · about {(list.length / Math.max(1, days)).toFixed(1)} a day</p>
      {rest.length >= 7 && <p class="error">Leave at least one day of the week for reading.</p>}
      <button
        class="btn block"
        disabled={!valid}
        onClick={() => {
          const [y, m, d] = start.split('-').map(Number);
          onCreate({ id: 'plan-' + Date.now(), name: name.trim() || pr.label, start, days, restDays: rest, schedule: schedule(list, new Date(y, m - 1, d, 12), days, rest), done: [] });
        }}
      >
        Create plan
      </button>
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
        <button class="list-btn" onClick={() => { const d = prompt('Change start date (YYYY-MM-DD)', plan.start); if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) { const [y, m, dd] = d.split('-').map(Number); save({ ...plan, start: d, schedule: schedule(all, new Date(y, m - 1, dd, 12), plan.days, plan.restDays) }); } setMenu(false); }}><b>Change start date…</b></button>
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
