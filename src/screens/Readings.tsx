import { locale, t } from '../i18n';
import { Card, nav, Tip } from '../ui';
import { addDays, season, SEASON_COLOURS, ymd, fastFor } from '../data/liturgy';
import { useSettings } from '../store';

function parseDate(s?: string) {
  if (s && /^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d, 12);
  }
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12);
}

export function Readings({ date }: { date?: string }) {
  const s = useSettings();
  const d = parseDate(date);
  const sea = season(d);
  const go = (n: number) => nav('/readings/' + ymd(addDays(d, n)));
  const usccb = `https://bible.usccb.org/bible/readings/${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}${String(d.getFullYear() % 100).padStart(2, '0')}.cfm`;
  const isToday = ymd(d) === ymd(new Date());
  const fast = fastFor(d, s.fastKinds);

  return (
    <div class="page">
      <Tip id="readings">The Mass readings of any day, from the USCCB calendar. Use ‹ › or tap the date to move between days. “Read on USCCB” opens the official text.</Tip>
      <div class="date-nav">
        <button class="icon-btn big" aria-label="Previous day" onClick={() => go(-1)}>‹</button>
        <label class="date-pick">
          <span>{d.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}{isToday ? ' (today)' : ''}</span>
          <input type="date" value={ymd(d)} aria-label={t('goToDate')} onChange={(e) => nav('/readings/' + (e.target as HTMLInputElement).value)} />
        </label>
        <button class="icon-btn big" aria-label="Next day" onClick={() => go(1)}>›</button>
      </div>
      {!isToday && <button class="btn-text center" onClick={() => nav('/readings')}>{t('today')}</button>}

      <Card accent>
        <div class="season-line">
          <span class="season-dot inline" style={{ background: SEASON_COLOURS[sea.colour] }} />
          <b>{sea.title}</b>
        </div>
        <div class="card-sub">{sea.name} · Sunday cycle {sea.sundayCycle} · Weekday cycle {sea.weekdayCycle} · colour: {sea.colour}</div>
        {fast && <div class="card-sub">✝ {fast.label}: {fast.detail}</div>}
      </Card>

      <Card title={t('massReadings')}>
        <p>The readings for this day follow the USCCB lectionary. The official text opens on the USCCB website.</p>
        <a class="btn block" href={usccb} target="_blank" rel="noopener">Open on USCCB (official text)</a>
        <p class="hint">The Android app loads these readings into your chosen Bible. A website is not allowed to load another site's pages, so here they open on USCCB.</p>
      </Card>

      <Card title={t('reflection')}>
        <p>A short daily reflection on the Gospel from My Catholic Life! (personal, non-commercial use).</p>
        <a class="btn-outline block" href="https://catholic-daily-reflections.com/" target="_blank" rel="noopener">Open on catholic-daily-reflections.com ›</a>
      </Card>

      <Card title="Read in your Bible" sub="Open the Bible tab at the Gospels or the Psalms.">
        <div class="chips">
          <button class="chip" onClick={() => nav('/bible/MAT/1')}>Matthew</button>
          <button class="chip" onClick={() => nav('/bible/MRK/1')}>Mark</button>
          <button class="chip" onClick={() => nav('/bible/LUK/1')}>Luke</button>
          <button class="chip" onClick={() => nav('/bible/JHN/1')}>John</button>
          <button class="chip" onClick={() => nav('/bible/PSA/1')}>Psalms</button>
          <button class="chip" onClick={() => nav('/bible/ACT/1')}>Acts</button>
        </div>
      </Card>
    </div>
  );
}
