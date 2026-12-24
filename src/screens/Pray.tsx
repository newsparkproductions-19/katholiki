import { useEffect, useMemo, useState } from 'preact/hooks';
import { getSettings, setSettings, useSettings } from '../store';
import { t } from '../i18n';
import { Card, copyText, Header, nav, PrayerText, Select, Sheet, shareText, Tip, useHold } from '../ui';
import { CATEGORIES, PRAYER_BY_ID, PRAYERS, type Prayer } from '../data/prayers';
import { MYSTERIES, mysteriesFor, season } from '../data/liturgy';
import { parseRef, refLabel } from '../data/books';
import { getPassage } from '../data/loader';

function allPrayers(): Prayer[] {
  return [...PRAYERS, ...getSettings().customPrayers.map((p) => ({ ...p, cat: 'My prayers' }))];
}

export function Pray() {
  const s = useSettings();
  const [cat, setCat] = useState(() => sessionStorage.getItem('katholiki.prayCat') || '');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<{ id?: string; title: string; text: string } | null>(null);
  const [menu, setMenu] = useState<Prayer | null>(null);
  useEffect(() => sessionStorage.setItem('katholiki.prayCat', cat), [cat]);

  const list = allPrayers();
  const shown = useMemo(() => {
    const ql = q.toLowerCase();
    return list.filter((p) => {
      if (ql) return p.title.toLowerCase().includes(ql) || p.text.toLowerCase().includes(ql);
      if (cat === 'fav') return s.favPrayers.includes(p.id);
      if (cat === 'new') return p.added;
      if (cat) return p.cat === cat;
      return true;
    });
  }, [q, cat, s.favPrayers, s.customPrayers]);

  const groups = cat || q ? [{ name: '', items: shown }] : [...CATEGORIES, 'My prayers'].map((c) => ({ name: c, items: shown.filter((p) => p.cat === c) })).filter((g) => g.items.length);
  const easter = season(new Date()).key === 'EASTER';
  const myst = MYSTERIES[mysteriesFor(new Date())];

  return (
    <div class="page">
      <Tip id="pray">Open a category from the dropdown, or search. Hold a prayer to add it to favourites, copy, share or edit it. Add your own prayers at the bottom.</Tip>
      <div class="pray-tools">
        <Select
          label="Category"
          value={cat}
          onChange={setCat}
          options={[
            { value: '', label: t('allCategories') },
            { value: 'fav', label: t('favourites') },
            { value: 'new', label: 'New in 0.2.0' },
            ...CATEGORIES.map((c) => ({ value: c, label: c })),
            { value: 'My prayers', label: t('myPrayers') },
          ]}
        />
        <input type="search" class="search" placeholder={t('searchPrayers')} value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
      </div>

      {!cat && !q && (
        <div class="cards two">
          <Card title="The Digital Rosary" sub={`${myst.name} Mysteries today · tap the beads`} onClick={() => nav('/rosary')} accent />
          <Card title={easter ? 'Regina Caeli' : 'The Angelus'} sub="Morning, noon and evening" onClick={() => nav('/prayer/' + (easter ? 'regina-caeli' : 'angelus'))} />
        </div>
      )}

      {groups.map((g) => (
        <div class="prayer-group">
          {g.name && <h3 class="grp">{g.name}</h3>}
          {g.items.length === 0 && <p class="muted">{cat === 'fav' ? 'Hold a prayer to add it to favourites.' : 'Nothing here yet.'}</p>}
          {g.items.map((p) => (
            <PrayerRow p={p} fav={s.favPrayers.includes(p.id)} onHold={() => setMenu(p)} />
          ))}
        </div>
      ))}

      <button class="btn-outline block" onClick={() => setEdit({ title: '', text: '' })}>+ {t('addPrayer')}</button>
      <p class="hint">Prayers and litanies in traditional public-domain English translations. Prayers marked “new” were added in 0.2.0 from the traditional prayers listed on catholic.org.</p>

      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.title}>
        {menu && (
          <div>
            <button class="list-btn" onClick={() => { const f = s.favPrayers.includes(menu.id) ? s.favPrayers.filter((x) => x !== menu.id) : [...s.favPrayers, menu.id]; setSettings({ favPrayers: f }); setMenu(null); }}>
              <b>{s.favPrayers.includes(menu.id) ? 'Remove from favourites' : 'Add to favourites'}</b>
            </button>
            <button class="list-btn" onClick={() => { copyText(menu.title + '\n\n' + menu.text); setMenu(null); }}><b>{t('copy')}</b></button>
            <button class="list-btn" onClick={() => { shareText(menu.title, menu.title + '\n\n' + menu.text); setMenu(null); }}><b>Share prayer</b></button>
            <button class="list-btn" onClick={() => { setEdit(menu.cat === 'My prayers' ? { id: menu.id, title: menu.title, text: menu.text } : { title: menu.title + ' (copy)', text: menu.text }); setMenu(null); }}><b>{menu.cat === 'My prayers' ? 'Edit prayer' : 'Duplicate and edit'}</b></button>
            {menu.cat === 'My prayers' && (
              <button class="list-btn danger" onClick={() => { setSettings({ customPrayers: s.customPrayers.filter((x) => x.id !== menu.id) }); setMenu(null); }}><b>{t('delete')}</b></button>
            )}
          </div>
        )}
      </Sheet>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit prayer' : 'New prayer'}>
        {edit && (
          <div>
            <label class="field"><span>Title</span><input value={edit.title} onInput={(e) => setEdit({ ...edit, title: (e.target as HTMLInputElement).value })} /></label>
            <label class="field"><span>Prayer</span><textarea rows={8} value={edit.text} onInput={(e) => setEdit({ ...edit, text: (e.target as HTMLTextAreaElement).value })} /></label>
            <button
              class="btn block"
              disabled={!edit.title.trim() || !edit.text.trim()}
              onClick={() => {
                const list = edit.id ? s.customPrayers.map((p) => (p.id === edit.id ? { id: p.id, title: edit.title, text: edit.text } : p)) : [...s.customPrayers, { id: 'my-' + Date.now(), title: edit.title, text: edit.text }];
                setSettings({ customPrayers: list });
                setEdit(null);
              }}
            >
              {t('save')}
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function PrayerRow({ p, fav, onHold }: { p: Prayer; fav: boolean; onHold: () => void }) {
  const hold = useHold(onHold);
  return (
    <button class="prayer-row" onClick={() => nav('/prayer/' + p.id)} {...hold}>
      <span class="pr-title">{fav && '★ '}{p.title}</span>
      {p.added && <span class="badge">new</span>}
      <span class="pr-chev">›</span>
    </button>
  );
}

export function PrayerDetail({ id }: { id: string }) {
  const s = useSettings();
  const p = PRAYER_BY_ID[id] || allPrayers().find((x) => x.id === id);
  if (!p) return <div class="page"><Header title="Prayer" back /><p>Not found.</p></div>;
  const fav = s.favPrayers.includes(p.id);
  return (
    <div class="page prayer-page">
      <Header title={p.title} back="/pray" actions={
        <button class="icon-btn" aria-label={fav ? 'Remove from favourites' : 'Add to favourites'} onClick={() => setSettings({ favPrayers: fav ? s.favPrayers.filter((x) => x !== p.id) : [...s.favPrayers, p.id] })}>{fav ? '★' : '☆'}</button>
      } />
      <div class="muted small">{p.cat}{p.added ? ' · new in 0.2.0' : ''}</div>
      <article class="prayer-body" style={{ fontSize: s.fontSize + 'px', lineHeight: String(s.lineSpacing) }}>
        <PrayerText text={p.text} />
      </article>
      <div class="row-actions">
        <button class="btn" onClick={() => nav('/pray')}>Amen ✓</button>
        <button class="btn-outline" onClick={() => copyText(p.title + '\n\n' + p.text)}>{t('copy')}</button>
        <button class="btn-outline" onClick={() => shareText(p.title, p.title + '\n\n' + p.text)}>{t('share')}</button>
      </div>
    </div>
  );
}

// ---------------- Rosary ----------------
type Step = { label: string; prayer?: string; text?: string; bead?: 'big' | 'small' | 'none'; decade?: number; mystery?: number };

function buildSteps(set: string, fatima: boolean, litany: boolean): Step[] {
  const m = MYSTERIES[set];
  const st: Step[] = [
    { label: 'Sign of the Cross', prayer: 'sign', bead: 'none' },
    { label: "Apostles' Creed", prayer: 'apostles-creed', bead: 'none' },
    { label: 'Our Father', prayer: 'our-father', bead: 'big' },
    // Lc/G;->b @0039..005c: the same title on all three
    ...[1, 2, 3].map((n) => ({ label: `Hail Mary (${n} of 3) — for faith, hope and charity`, prayer: 'hail-mary', bead: 'small' as const })),
    { label: 'Glory Be', prayer: 'glory-be', bead: 'none' },
  ];
  m.list.forEach((my, d) => {
    // @0090..00e0: the announcement's text is "Fruit of the mystery: <fruit>."
    st.push({ label: `${['First', 'Second', 'Third', 'Fourth', 'Fifth'][d]} ${m.name} Mystery: ${my.title}`, text: `Fruit of the mystery: ${my.fruit}.`, bead: 'none', decade: d, mystery: d });
    st.push({ label: 'Our Father', prayer: 'our-father', bead: 'big', decade: d });
    for (let i = 1; i <= 10; i++) st.push({ label: `Hail Mary (${i} of 10)`, prayer: 'hail-mary', bead: 'small', decade: d });
    st.push({ label: 'Glory Be', prayer: 'glory-be', bead: 'none', decade: d });
    if (fatima) st.push({ label: 'Fatima Prayer', prayer: 'fatima', bead: 'none', decade: d });
  });
  st.push({ label: 'Hail, Holy Queen', prayer: 'hail-holy-queen', bead: 'none' });
  if (litany) st.push({ label: 'Litany of Loreto', prayer: 'litany-loreto', bead: 'none' });
  st.push({
    label: 'Concluding prayer',
    text: 'Let us pray. O God, whose only-begotten Son, by His life, death, and resurrection, has purchased for us the rewards of eternal life; grant, we beseech Thee, that meditating upon these mysteries of the Most Holy Rosary of the Blessed Virgin Mary, we may imitate what they contain and obtain what they promise, through the same Christ our Lord. Amen.',
    bead: 'none',
  });
  st.push({ label: 'Sign of the Cross', prayer: 'sign', bead: 'none' });
  return st;
}

export function Rosary() {
  const s = useSettings();
  const [set, setSet] = useState(mysteriesFor(new Date()));
  const steps = useMemo(() => buildSteps(set, s.rosaryFatima, s.rosaryLitany), [set, s.rosaryFatima, s.rosaryLitany]);
  const [i, setI] = useState(0);
  const [scripture, setScripture] = useState('');
  const step = steps[Math.min(i, steps.length - 1)];
  const myst = step.decade !== undefined ? MYSTERIES[set].list[step.decade] : null;
  const finished = i >= steps.length;

  useEffect(() => {
    if (!myst) return setScripture('');
    const r = parseRef(myst.ref);
    if (r) getPassage(s.bibleId, r.book, r.chapter, r.v1, r.v2).then((x) => setScripture(x ? `“${x}” — ${refLabel(r)}` : '')); // Ld/y1;->a @00f4..0103
  }, [myst?.ref, s.bibleId]);

  const next = () => {
    setI((n) => Math.min(steps.length, n + 1));
    if (s.haptics && 'vibrate' in navigator) navigator.vibrate?.(15);
  };
  const text = step.text || (step.prayer ? PRAYER_BY_ID[step.prayer]?.text : '');

  // bead strip for the current decade
  const beadsThisDecade = step.decade !== undefined ? steps.filter((x) => x.decade === step.decade && x.bead !== 'none') : steps.filter((x) => x.decade === undefined && x.bead !== 'none' && steps.indexOf(x) < 7);
  const doneInStrip = beadsThisDecade.filter((x) => steps.indexOf(x) < i).length;

  return (
    <div class="page rosary">
      <Header title="The Digital Rosary" back="/pray" />
      <Tip id="rosary">Tap the beads or Next to move through the Rosary. The mysteries for today are chosen for you; change them at the top. Scripture for each mystery is shown with it.</Tip>
      <Select value={set} onChange={(v) => { setSet(v); setI(0); }} options={Object.entries(MYSTERIES).map(([k, m]) => ({ value: k, label: `${m.name} Mysteries (${m.days})` }))} />
      {finished ? (
        <Card title="Rosary prayed" accent>
          <p>Finished. Thanks be to God!</p>
          <p class="muted">May the Blessed Virgin Mary keep you in her care.</p>
          <button class="btn" onClick={() => setI(0)}>Pray again</button>
        </Card>
      ) : (
        <>
          <div class="beads" role="button" aria-label="Rosary beads. Tap to go to the next prayer." onClick={next}>
            {beadsThisDecade.map((b, k) => (
              <span class={'bead ' + b.bead + (k < doneInStrip ? ' done' : '') + (steps.indexOf(b) === i ? ' now' : '')} />
            ))}
          </div>
          <div class="rosary-progress"><span style={{ width: (i / steps.length) * 100 + '%' }} /></div>
          {myst && (
            <Card class="mystery-card">
              <div class="muted small">{['First', 'Second', 'Third', 'Fourth', 'Fifth'][step.decade!]} {MYSTERIES[set].name} Mystery</div>
              <h3>{myst.title}</h3>
              {scripture && <blockquote class="verse small">{scripture}</blockquote>}
              <div class="muted small">Fruit of the mystery: {myst.fruit}</div>
            </Card>
          )}
          <Card title={step.label}>
            {text ? <PrayerText text={text} /> : null}
            <p class="hint">Step {i + 1} of {steps.length}</p>
          </Card>
          <div class="row-actions">
            <button class="btn-outline" disabled={i === 0} onClick={() => setI(i - 1)}>‹ {t('back')}</button>
            <button class="btn grow" onClick={next}>{i === steps.length - 1 ? 'Amen ✓' : `${t('next')} ›`}</button>
          </div>
        </>
      )}
      <p class="hint">Settings: Fatima prayer after each decade, Litany of Loreto at the end and vibration on each bead are in Settings → Prayer.</p>
    </div>
  );
}
