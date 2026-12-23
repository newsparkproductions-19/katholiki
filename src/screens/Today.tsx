import { useEffect, useState } from 'preact/hooks';
import { setSettings, useSettings } from '../store';
import { locale, t } from '../i18n';
import { Card, nav, Tip } from '../ui';
import { fastFor, MYSTERIES, mysteriesFor, season, SEASON_COLOURS, upcomingFeasts } from '../data/liturgy';
import { prayerOfDay, prayerPreview } from '../data/prayers';
import { verseOfDay } from '../data/verses';
import { parseRef, refLabel } from '../data/books';
import { getBook, getPassage } from '../data/loader';
import { planToday } from './Plans';

export const CARD_NAMES: Record<string, string> = {
  season: 'Liturgical season and feasts', verse: 'Verse of the day', readings: 'Daily Mass readings', prayer: 'A prayer for today',
  rosary: 'Holy Rosary', angelus: 'The Angelus', plan: 'Reading plan', spiritual: 'Spiritual reading for today', fast: 'Fast and abstinence',
};

export function dayIndex(d = new Date()) {
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
}

export function Today() {
  const s = useSettings();
  const now = new Date();
  const sea = season(now);
  const [verse, setVerse] = useState('');
  const [portion, setPortion] = useState<{ title: string; text: string; i: number } | null>(null);
  const vref = verseOfDay(now);

  useEffect(() => {
    const r = parseRef(vref);
    if (r) getPassage(s.bibleId, r.book, r.chapter, r.v1, r.v2).then(setVerse).catch(() => setVerse(''));
  }, [vref, s.bibleId]);
  useEffect(() => {
    getBook(s.dailyBook || 'imitation')
      .then((b) => {
        const i = dayIndex(now) % b.sections.length;
        setPortion({ title: b.title + ' · ' + b.sections[i][0], text: b.sections[i][1], i });
      })
      .catch(() => setPortion(null));
  }, [s.dailyBook]);

  const hour = now.getHours();
  const myst = MYSTERIES[mysteriesFor(now)];
  const fast = fastFor(now, s.fastKinds);
  const plan = planToday();
  const easterSeason = sea.key === 'EASTER';
  const greeting = s.greeting ? (s.userName ? `${s.greeting === 'Peace be with you' ? t('peace') : s.greeting}, ${s.userName}` : s.greeting === 'Peace be with you' ? t('peace') : s.greeting) : '';

  const cards: Record<string, any> = {
    season: (
      <Card title={sea.title} sub={`${sea.name} · Sunday cycle ${sea.sundayCycle} · Weekday cycle ${sea.weekdayCycle}`} onClick={() => nav('/readings')}>
        <div class="season-dot" style={{ background: SEASON_COLOURS[sea.colour] }} title={`Liturgical colour: ${sea.colour}`} />
        <ul class="feasts">
          {upcomingFeasts(now).map((f) => (
            <li>{f.name} · {f.date.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</li>
          ))}
        </ul>
      </Card>
    ),
    verse: (
      <Card title={t('verseOfDay')} onClick={() => { const r = parseRef(vref); if (r) nav(`/bible/${r.book}/${r.chapter}/${r.v1 || 1}`); }}>
        <blockquote class="verse">{verse || '…'}</blockquote>
        <div class="ref">— {(() => { const r = parseRef(vref); return r ? refLabel(r) : vref; })()}</div>
      </Card>
    ),
    readings: (
      <Card title={t('massReadings')} sub="Today's readings (USCCB calendar) and the daily Gospel reflection" onClick={() => nav('/readings')}>
        <div class="card-link">Tap to open today's readings.</div>
      </Card>
    ),
    prayer: (() => {
      const p = prayerOfDay(now);
      return (
        <Card title={t('prayerToday') + ' · ' + p.title} onClick={() => nav('/prayer/' + p.id)}>
          <p class="pre-line">{prayerPreview(p.text)}</p>
        </Card>
      );
    })(),
    rosary: (
      <Card title={t('rosary')} sub={`Pray the ${myst.name} Mysteries today, bead by bead.`} onClick={() => nav('/rosary')}>
        <ol class="mini-list">{myst.list.map((m) => <li>{m.title}</li>)}</ol>
      </Card>
    ),
    angelus: (
      <Card title={easterSeason ? 'Regina Caeli (Easter season)' : hour < 11 ? 'Angelus (morning)' : hour < 17 ? 'Angelus (noon)' : 'Angelus (evening)'} onClick={() => nav('/prayer/' + (easterSeason ? 'regina-caeli' : 'angelus'))}>
        <p class="clamp">{easterSeason ? 'Queen of Heaven, rejoice, alleluia…' : 'The Angel of the Lord declared unto Mary…'}</p>
      </Card>
    ),
    plan: plan ? (
      <Card title={t('readingPlan') + ' · ' + plan.name} sub={plan.label} onClick={() => nav('/plans/' + plan.id)}>
        <div class="progress"><span style={{ width: plan.pct + '%' }} /></div>
        <div class="card-sub">{plan.pct}% read{plan.behind > 0 ? ` · ${plan.behind} days behind` : plan.ahead ? ' · ahead of schedule' : ''}</div>
      </Card>
    ) : (
      <Card title={t('readingPlan')} sub="Make your own plan for the Bible or any book." onClick={() => nav('/plans')}>
        <div class="card-link">Create a plan ›</div>
      </Card>
    ),
    spiritual: portion && (
      <Card title={t('spiritual')} sub={portion.title} onClick={() => nav(`/book/${s.dailyBook}/${portion.i}`)}>
        <p class="clamp">{portion.text.replace(/_/g, '')}</p>
      </Card>
    ),
    fast: (
      <Card title={t('fasting')} onClick={() => nav('/fasting')}>
        <p>{fast ? <><b>{fast.label}.</b> {fast.detail}</> : 'No fast or abstinence today.'}</p>
      </Card>
    ),
  };

  const order = s.homeCards.filter((c) => !s.hiddenCards.includes(c) && cards[c]);

  return (
    <div class={'today' + (s.compactHome ? ' compact' : '')}>
      <div class="today-header">
        {greeting && <div class="greeting">{greeting}</div>}
        <div class="today-date">{now.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        <div class="today-season">{sea.title}</div>
      </div>
      <Tip id="today">The Today tab gathers the day's Mass readings, verse, reading plan, Rosary, spiritual reading and fasting. Tap a card to open it. Hold any card (or tap “Customise this page”) to choose and order the cards.</Tip>
      <div class="cards" onContextMenu={(e) => { e.preventDefault(); nav('/settings/today'); }}>
        {order.map((c) => cards[c])}
      </div>
      <button class="btn-text center" onClick={() => nav('/settings/today')}>{t('customise')}</button>
      {s.hiddenCards.length > 0 && (
        <button class="btn-text center small" onClick={() => setSettings({ hiddenCards: [] })}>Show all cards</button>
      )}
    </div>
  );
}
