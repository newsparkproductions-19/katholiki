// Reminders, following the original's ReminderReceiver → La/g;->a(context, kind) (see MECHANICS.md §12).
import { getSettings } from './store';
import { readStored } from './store';
import { addDays, fastFor, mysteriesFor, MYSTERIES, season, ymd } from './data/liturgy';
import { verseOfDay } from './data/verses';
import { parseRef, refLabel } from './data/books';
import { getPassage } from './data/loader';
import { planPosition, unitsLabel, type Plan } from './screens/Plans';

/** La/g;-><clinit>: Kind(id, title, default minutes after midnight), in the original's order. */
export const REMINDER_KINDS: { id: string; title: string; minutes: number }[] = [
  { id: 'verse', title: 'Verse of the day', minutes: 420 }, // 07:00
  { id: 'plan', title: 'Reading plan', minutes: 390 }, // 06:30
  { id: 'rosary', title: 'Rosary', minutes: 1170 }, // 19:30
  { id: 'angelus6', title: 'Angelus (morning)', minutes: 360 }, // 06:00
  { id: 'angelus12', title: 'Angelus (noon)', minutes: 720 }, // 12:00
  { id: 'angelus18', title: 'Angelus (evening)', minutes: 1080 }, // 18:00
  { id: 'night', title: 'Night prayer and examen', minutes: 1290 }, // 21:30
  { id: 'fast', title: 'Fast and abstinence days', minutes: 1200 }, // 20:00
  { id: 'diet', title: "Today's menu", minutes: 405 }, // 06:45
];

export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const toMinutes = (s: string) => { const [h, m] = s.split(':').map(Number); return (h || 0) * 60 + (m || 0); };
export const kindMinutes = (id: string) => getSettings().reminderTimes[id] ?? REMINDER_KINDS.find((k) => k.id === id)?.minutes ?? 420;

/** La/g;->a — the title and text for one reminder, or null when there is nothing to say. */
export async function reminderContent(kind: string, now = new Date()): Promise<{ title: string; body: string } | null> {
  const s = getSettings();
  if (kind === 'verse') {
    const ref = verseOfDay(now);
    const r = parseRef(ref);
    const label = r ? refLabel(r) : ref;
    const text = r ? await getPassage(s.bibleId, r.book, r.chapter, r.v1, r.v2).catch(() => '') : '';
    return text ? { title: 'Verse of the day', body: `${text} — ${label}` } : null; // @002b..0053: null when the verse can't be read
  }
  if (kind === 'plan' || kind.startsWith('plan:')) {
    // @01e5..0295: "plan:<id>" uses that plan, "plan" the current one. Nothing when ahead of schedule or finished.
    const plans = readStored<Plan[]>('plans', []);
    const id = kind.startsWith('plan:') ? kind.slice(5) : readStored<string>('currentPlan', '') || plans[0]?.id;
    const p = plans.find((x) => x.id === id);
    if (!p) return null;
    const pos = planPosition(p, now);
    if (pos.finished || pos.c > pos.todayIdx) return null;
    const day = p.schedule.find((d) => d.date === pos.firstDate);
    if (!day) return null;
    const behind = pos.todayIdx - pos.c;
    return { title: p.name, body: `Day ${pos.c}: ${unitsLabel(day.units)}${behind > 0 ? ` (${behind} days behind)` : ''}` };
  }
  if (kind === 'rosary') return { title: 'Rosary', body: `Today: the ${MYSTERIES[mysteriesFor(now)].name} Mysteries.` }; // @007d..00b4
  if (kind === 'angelus6' || kind === 'angelus12' || kind === 'angelus18')
    // @01c7: Regina Caeli in the Easter season (Lb/F;->f EASTER), otherwise the Angelus.
    return season(now).key === 'EASTER'
      ? { title: 'Regina Caeli', body: 'Queen of Heaven, rejoice, alleluia.' }
      : { title: 'The Angelus', body: 'The Angel of the Lord declared unto Mary…' };
  if (kind === 'night') return { title: 'Night prayer', body: "Examine your day, give thanks, and rest in God's peace." };
  if (kind === 'fast') {
    // @00ee..01af: tomorrow's fast day from the chosen kinds; nothing when tomorrow is an ordinary day.
    const f = fastFor(addDays(now, 1), s.fastKinds);
    return f ? { title: `Tomorrow: ${f.label}`, body: f.detail } : null;
  }
  if (kind === 'diet') return { title: "Today's menu", body: "Open KATHOLIKI to see today's meals." };
  return null;
}

/** @02af..0336: neutral notifications, or any disguise, hide the words. */
export async function showReminder(kind: string, fallback?: { title: string; body: string }) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  const c = (await reminderContent(kind)) || fallback;
  if (!c) return false;
  const s = getSettings();
  const neutral = s.neutralNotifications || s.disguise !== 'none';
  new Notification(neutral ? 'Reminder' : c.title, { body: neutral ? 'You have a reminder.' : c.body, icon: neutral ? undefined : './icon.png', tag: kind });
  return true;
}

const FIRED = 'katholiki.remindersFired';

/** Checks once a minute while the site is open; each reminder fires at most once a day. */
export function startReminderClock() {
  const tick = () => {
    const s = getSettings();
    const now = new Date();
    const today = ymd(now);
    const mins = now.getHours() * 60 + now.getMinutes();
    let fired: { date: string; ids: string[] } = { date: today, ids: [] };
    try { const f = JSON.parse(localStorage.getItem(FIRED) || ''); if (f.date === today) fired = f; } catch { /* first run */ }
    const due: { id: string; at: number; fallback?: { title: string; body: string } }[] = [
      ...s.reminderKinds.map((id) => ({ id, at: kindMinutes(id) })),
      ...readStored<Plan[]>('plans', []).filter((p) => p.reminder).map((p) => ({ id: 'plan:' + p.id, at: toMinutes(p.reminder!) })),
      ...s.reminders.map((r) => ({ id: 'custom:' + r.id, at: toMinutes(r.time), fallback: { title: r.label, body: r.label } })),
    ];
    for (const d of due) {
      // fire when the time has come today, within the last 30 minutes (so a tab opened late still reminds)
      if (fired.ids.includes(d.id) || mins < d.at || mins - d.at > 30) continue;
      fired.ids.push(d.id);
      showReminder(d.id, d.fallback);
    }
    localStorage.setItem(FIRED, JSON.stringify(fired));
  };
  tick();
  const id = setInterval(tick, 60000);
  return () => clearInterval(id);
}
