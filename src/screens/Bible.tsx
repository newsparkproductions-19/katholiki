import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { getSettings, setSettings, useSettings, useStored } from '../store';
import { t } from '../i18n';
import { copyText, Icon, nav, Select, Sheet, shareText, Slider, Switch, toast, Tip, useHold } from '../ui';
import { BOOK_BY_CODE, BOOKS, ORDER } from '../data/books';
import { cleanText, getBibleBook, getCatalog, getCommentaryBook, getOutlines, type Catalog, type Outline, type Verse } from '../data/loader';
import { Memorize } from './Memorize';

type Mark = { note?: string; at: number; label?: string };

export function BibleScreen({ route }: { route: string[] }) {
  const s = useSettings();
  const [cat, setCat] = useState<Catalog | null>(null);
  const book = route[0] && BOOK_BY_CODE[route[0]] ? route[0] : s.lastBook;
  const chapter = Math.max(1, parseInt(route[1] || '') || (route[0] ? 1 : s.lastChapter));
  const targetVerse = parseInt(route[2] || '') || 0;
  const [chapters, setChapters] = useState<{ c: number; verses: Verse[] }[]>([]);
  const [compareVerses, setCompareVerses] = useState<Map<number, Verse[]> | null>(null);
  const [notes, setNotes] = useState<Verse[] | null>(null);
  const [outlines, setOutlines] = useState<Outline[]>([]);
  const [sheet, setSheet] = useState<'' | 'book' | 'chapter' | 'verse' | 'bible' | 'menu' | 'aa' | 'search' | 'outline' | 'marks' | 'compare' | 'note' | 'memorize' | 'side'>('');
  const [selected, setSelected] = useState<{ c: number; v: number } | null>(null);
  const [side, setSide] = useState('');
  const [error, setError] = useState('');
  const [marks, setMarks] = useStored<Record<string, Mark>>('bookmarks', {});
  const [read, setRead] = useStored<string[]>('readChapters', []);
  const [memorized] = useStored<string[]>('memorized', []);
  const [paraBreaks, setParaBreaks] = useStored<string[]>('paragraphBreaks', []);
  const [page, setPage] = useState({ cur: 1, total: 1, pct: 0 });
  const [helper, setHelper] = useState(false);
  const [fullscreen, setFs] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastTap = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const bibleInfo = cat?.bibles.find((b) => b.id === s.bibleId) || cat?.bibles[0];
  const books = useMemo(() => {
    if (!bibleInfo) return [];
    return bibleInfo.books
      .filter((b) => s.deuterocanon || !['DC', 'AP'].includes(BOOK_BY_CODE[b.code]?.t))
      .sort((a, b) => (ORDER[a.code] ?? 999) - (ORDER[b.code] ?? 999));
  }, [bibleInfo, s.deuterocanon]);
  const bookInfo = books.find((b) => b.code === book);
  const chapterCount = bookInfo ? bookInfo.verses.length : 0;

  const setFullscreen = (v: boolean) => {
    setFs(v);
    window.dispatchEvent(new CustomEvent('katholiki-fullscreen', { detail: v }));
  };
  useEffect(() => () => window.dispatchEvent(new CustomEvent('katholiki-fullscreen', { detail: false })), []);
  useEffect(() => {
    if (s.readingFullscreen) setFullscreen(true);
  }, []);

  useEffect(() => {
    getCatalog().then(setCat).catch(() => setError('Could not load the list.'));
    getOutlines().then((m) => setOutlines(m.get(book) || [])).catch(() => setOutlines([]));
  }, [book]);

  // load the chapter
  useEffect(() => {
    if (!bibleInfo) return;
    if (!bookInfo) {
      if (books.length && !route[0]) nav(`/bible/${books.find((b) => b.code === 'JHN') ? 'JHN' : books[0].code}/1`);
      else if (books.length && route[0]) setError(`${BOOK_BY_CODE[book]?.name || book} is not in ${bibleInfo.name}.`);
      return;
    }
    setError('');
    getBibleBook(bibleInfo.id, book)
      .then((map) => {
        setChapters([{ c: chapter, verses: map.get(chapter) || [] }]);
        setSettings({ lastBook: book, lastChapter: chapter });
        const el = scrollEl();
        if (el) el.scrollTop = 0;
        if (targetVerse) setTimeout(() => document.getElementById(`v-${chapter}-${targetVerse}`)?.scrollIntoView({ block: 'center' }), 60);
      })
      .catch(() => setError('Could not load this book.'));
  }, [bibleInfo?.id, book, chapter, !!bookInfo]);

  useEffect(() => {
    if (s.commentary && cat?.commentaries.find((c) => c.id === s.commentary)?.books.includes(book)) {
      getCommentaryBook(s.commentary, book).then((m) => setNotes(m.get(chapter) || [])).catch(() => setNotes([]));
    } else setNotes(null);
  }, [s.commentary, book, chapter, cat]);

  useEffect(() => {
    if (side && cat?.bibles.find((b) => b.id === side)?.books.some((b) => b.code === book)) getBibleBook(side, book).then(setCompareVerses);
    else setCompareVerses(null);
  }, [side, book]);

  function scrollEl(): HTMLElement | null {
    return (scrollRef.current?.closest('.main') as HTMLElement) || null;
  }

  // scroll tracking: page number, progress, auto-track, infinite scroll, auto fullscreen
  useEffect(() => {
    const el = scrollEl();
    if (!el) return;
    let lastY = el.scrollTop;
    const on = () => {
      const total = Math.max(1, Math.ceil(el.scrollHeight / el.clientHeight));
      const cur = Math.min(total, Math.floor(el.scrollTop / el.clientHeight) + 1);
      const pct = bookInfo ? Math.round(((chapter - 1 + Math.min(1, el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight))) / chapterCount) * 100) : 0;
      setPage({ cur, total, pct });
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 40;
      if (atBottom && getSettings().autoTrackReading) markRead(chapters[chapters.length - 1]?.c ?? chapter, true);
      if (atBottom && getSettings().infiniteScroll) appendNext();
      if (getSettings().autoFullscreen && el.scrollTop - lastY > 30) setFullscreen(true);
      lastY = el.scrollTop;
    };
    el.addEventListener('scroll', on, { passive: true });
    on();
    return () => el.removeEventListener('scroll', on);
  }, [chapters, bookInfo]);

  // auto-scroll
  useEffect(() => {
    if (!s.autoScroll) return;
    const el = scrollEl();
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      if (el) el.scrollTop += ((now - last) / 1000) * s.autoScroll * 6;
      last = now;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [s.autoScroll]);

  // keyboard: page keys (stand-in for the volume keys on a phone)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' && s.swipeMode === 'CHAPTER') goChapter(1);
      if (e.key === 'ArrowLeft' && s.swipeMode === 'CHAPTER') goChapter(-1);
      if (s.volumeKeysScroll && (e.key === 'PageDown' || e.key === 'AudioVolumeDown')) { e.preventDefault(); pageScroll(1); }
      if (s.volumeKeysScroll && (e.key === 'PageUp' || e.key === 'AudioVolumeUp')) { e.preventDefault(); pageScroll(-1); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  async function appendNext() {
    const last = chapters[chapters.length - 1];
    if (!last || !bibleInfo || last.c >= chapterCount || chapters.length > 6) return;
    const map = await getBibleBook(bibleInfo.id, book);
    setChapters((cs) => (cs[cs.length - 1].c === last.c ? [...cs, { c: last.c + 1, verses: map.get(last.c + 1) || [] }] : cs));
  }

  function goChapter(d: number) {
    const n = chapter + d;
    if (n >= 1 && n <= chapterCount) return nav(`/bible/${book}/${n}`);
    const i = books.findIndex((b) => b.code === book);
    const nb = books[i + d];
    if (nb) nav(`/bible/${nb.code}/${d > 0 ? 1 : nb.verses.length}`);
  }

  function pageScroll(dir: number) {
    const el = scrollEl();
    if (!el) return;
    el.scrollBy({ top: dir * el.clientHeight * (s.pageScrollAmount / 100), behavior: s.disableAnimations || s.einkMode ? 'auto' : 'smooth' });
    if (s.scrollHelperLines) {
      setHelper(true);
      setTimeout(() => setHelper(false), 1500);
    }
  }

  function markRead(c: number, quiet = false) {
    const key = `${book}.${c}`;
    if (read.includes(key)) {
      if (!quiet) setRead(read.filter((k) => k !== key));
      return;
    }
    setRead([...read, key]);
    if (!quiet) toast(`${BOOK_BY_CODE[book].name} ${c} marked as read`);
  }

  const verseKey = (c: number, v: number) => `${book}.${c}.${v}`;
  const selText = () => {
    if (!selected) return '';
    const v = chapters.find((x) => x.c === selected.c)?.verses.find((x) => x.v === selected.v);
    return v ? `${cleanText(v.text)} — ${BOOK_BY_CODE[book].name} ${selected.c}:${selected.v} (${bibleInfo?.short})` : '';
  };

  function action(id: string) {
    if (!selected) return;
    const key = verseKey(selected.c, selected.v);
    if (id === 'bookmark') {
      const next = { ...marks };
      if (next[key]) delete next[key];
      else next[key] = { at: Date.now() };
      setMarks(next);
      toast(next[key] ? 'Bookmarked' : 'Bookmark removed');
      setSelected(null);
    } else if (id === 'bookmarkNote' || id === 'notes') {
      setSheet('note');
    } else if (id === 'paragraph') {
      setParaBreaks(paraBreaks.includes(key) ? paraBreaks.filter((k) => k !== key) : [...paraBreaks, key]);
      setSelected(null);
    } else if (id === 'share') {
      shareText('KATHOLIKI', selText());
    } else if (id === 'copy') {
      copyText(selText());
    } else if (id === 'compare') {
      setSheet('compare');
    } else if (id === 'speak') {
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
        speechSynthesis.speak(new SpeechSynthesisUtterance(selText()));
      } else toast('Speech is not available in this browser');
    } else if (id === 'memorize') {
      setSheet('memorize');
    }
  }

  const ACTIONS: Record<string, string> = { bookmark: '★ Bookmark', bookmarkNote: '✎ Bookmark with note', paragraph: '¶ Paragraph break', notes: '✎ My Notes', share: 'Share', compare: 'Compare', speak: '🔊 Speak', memorize: 'Memorize' };

  const fontStack: Record<string, string> = { serif: 'Georgia, "Times New Roman", serif', sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', condensed: '"Arial Narrow", "Roboto Condensed", sans-serif-condensed, sans-serif', mono: 'ui-monospace, Menlo, Consolas, monospace' };
  const readerStyle: JSX.CSSProperties = {
    fontFamily: fontStack[s.fontFamily] || fontStack.serif,
    fontSize: (s.fontSize * s.fontSizeMultiplier) / 100 + 'px',
    lineHeight: String(s.lineSpacing),
    letterSpacing: s.letterSpacing / 100 + 'em',
    textAlign: readerAlign(s),
    hyphens: s.hyphenation ? 'auto' : 'manual',
    paddingLeft: s.readerMargin + 'px',
    paddingRight: s.readerMargin + 'px',
    paddingTop: Math.max(12, s.topMargin) + 'px', // La/b;->V: top 12 (the bottom keeps room for the tab bar)
    ['--para' as any]: s.paragraphSpacing + 'px',
    maxWidth: s.maxTextWidth + 'px',
    fontWeight: s.boldText ? 600 : 400,
  };

  function renderText(text: string): (string | JSX.Element)[] {
    const out: (string | JSX.Element)[] = [];
    let mode: '' | 'red' | 'it' = '';
    let buf = '';
    const flush = () => {
      if (!buf) return;
      out.push(mode === 'red' && s.redLetters ? <span class="red">{buf}</span> : mode === 'it' && s.italicAdded ? <i>{buf}</i> : buf);
      buf = '';
    };
    for (const ch of text.replace(/¶\s?/g, '')) {
      if (ch === '\ue000') { flush(); mode = 'red'; }
      else if (ch === '\ue001') { flush(); mode = ''; }
      else if (ch === '\ue002') { flush(); mode = mode === 'red' ? 'red' : 'it'; }
      else if (ch === '\ue003') { flush(); if (mode === 'it') mode = ''; }
      else buf += ch;
    }
    flush();
    return out;
  }

  let ordinal = 0;
  if (bookInfo) for (let i = 0; i < chapter - 1; i++) ordinal += bookInfo.verses[i] || 0;

  const renderChapter = (ch: { c: number; verses: Verse[] }) => {
    const heads = s.sectionTitles ? outlines.filter((o) => o.c1 === ch.c && (s.outlineDepth >= 6 || o.level <= s.outlineDepth)) : [];
    type G = { kind: 'p' | 'el'; spans: JSX.Element[] };
    const groups: G[] = [];
    const push = (el: JSX.Element) => groups.push({ kind: 'el', spans: [el] });
    const sideMap = compareVerses?.get(ch.c) || [];
    for (const v of ch.verses) {
      ordinal++;
      for (const h of heads.filter((h) => h.v1 === v.v))
        push(
          <h4 class={'outline lvl' + h.level}>
            {h.title}
            {s.titleScrollButton && <button class="title-up" aria-label="Scroll to top" onClick={() => scrollEl()?.scrollTo({ top: 0 })}>↑</button>}
          </h4>
        );
      const key = verseKey(ch.c, v.v);
      const mark = marks[key];
      const newPara = s.versePerLine || /^¶/.test(v.text) || paraBreaks.includes(key);
      const isSel = selected && selected.c === ch.c && selected.v === v.v;
      const isMem = s.memorizationIndicators && memorized.includes(key);
      const span = (
        <span
          id={`v-${ch.c}-${v.v}`}
          class={'verse-span' + (isSel ? ' sel' : '') + (isMem ? ' mem' : '') + (targetVerse === v.v && ch.c === chapter ? ' target' : '')}
          onClick={(e) => {
            e.stopPropagation();
            setSelected(isSel ? null : { c: ch.c, v: v.v });
          }}
        >
          {s.verseNumbers && <sup class="vnum">{v.v === 1 && !s.versePerLine ? <b class="cnum">{ch.c}</b> : v.v}</sup>}
          {s.ordinals && <sub class="ord">#{ordinal}</sub>}
          {renderText(v.text)}
          {s.showBookmarks && mark && <span class="bm" title="Bookmark">★</span>}
          {s.myNotesIcons && mark?.note && <span class="bm" title={mark.note}>✎</span>}{' '}
        </span>
      );
      if (sideMap.length) {
        const sv = sideMap.find((x) => x.v === v.v);
        push(
          <div class="side-row">
            <p>{span}</p>
            <p class="side-col">{sv && <><sup class="vnum">{sv.v}</sup>{renderText(sv.text)}</>}</p>
          </div>
        );
      } else if (newPara || !groups.length || groups[groups.length - 1].kind !== 'p') groups.push({ kind: 'p', spans: [span] });
      else groups[groups.length - 1].spans.push(span);
    }
    return (
      <section class="chapter" key={ch.c}>
        {(chapters.length > 1 || !s.verseNumbers) && <h3 class="chapter-title">{BOOK_BY_CODE[book]?.name} {ch.c}</h3>}
        {groups.map((g) => (g.kind === 'p' ? <p class={s.versePerLine ? 'vpl' : ''}>{g.spans}</p> : g.spans[0]))}
        {s.markAsReadButton && (
          <button class={'btn-outline mark-read' + (read.includes(`${book}.${ch.c}`) ? ' done' : '')} onClick={() => markRead(ch.c)}>
            {read.includes(`${book}.${ch.c}`) ? '✓ Read' : t('markRead')}
          </button>
        )}
      </section>
    );
  };

  const onTouchStart = (e: TouchEvent) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY });
  const onTouchEnd = (e: TouchEvent) => {
    const st = touch.current;
    touch.current = null;
    if (!st || s.swipeMode === 'DISABLED') return;
    const dx = e.changedTouches[0].clientX - st.x;
    const dy = e.changedTouches[0].clientY - st.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) {
      if (s.swipeMode === 'CHAPTER') goChapter(dx < 0 ? 1 : -1);
      else pageScroll(dx < 0 ? 1 : -1);
    }
  };
  const onReaderClick = () => {
    const now = Date.now();
    if (s.doubleTapFullscreen && now - lastTap.current < 320) setFullscreen(!fullscreen);
    lastTap.current = now;
    setSelected(null);
  };

  const aaHold = useHold(() => setFullscreen(!fullscreen));
  const bookBtnHold = useHold(() => setSheet('bible'));
  const pressBible = () => {
    if (s.toolbarButtonAction === 'menu') setSheet('bible');
    else {
      const ids = cat?.bibles.map((b) => b.id) || [];
      setSettings({ bibleId: ids[(ids.indexOf(s.bibleId) + 1) % ids.length] });
    }
  };

  const oneTap = s.oneTapBible;
  const actions = s.oneStepBookmarking ? ['bookmark', ...oneTap.filter((a) => a !== 'bookmark'), 'copy'] : [...oneTap, 'copy'];

  return (
    <div class="bible" ref={scrollRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {!fullscreen || !s.hideButtonsFullscreen ? (
        <div class={'reader-bar' + (s.activeWindowIndicator ? ' indicator' : '')}>
          <button class="bar-btn" onClick={() => setSheet('book')}>{BOOK_BY_CODE[book]?.name || book} ▾</button>
          <button class="bar-btn" onClick={() => setSheet('chapter')}>{chapter} ▾</button>
          <button class="bar-btn bible-name" onClick={pressBible} {...bookBtnHold}>{bibleInfo?.short || '…'} ▾</button>
          <div class="grow" />
          {!s.hideWindowButtons && (
            <button class="icon-btn" aria-label="More options" onClick={() => setSheet('menu')}>
              <Icon name="moreV" />
            </button>
          )}
          {s.readingProgress && <div class="read-progress" title={`${page.pct}% of ${BOOK_BY_CODE[book]?.name}`}><span style={{ width: page.pct + '%' }} /></div>}
        </div>
      ) : null}
      {fullscreen && !s.hideRefOverlay && <div class="ref-overlay">{BOOK_BY_CODE[book]?.name} {chapter}</div>}
      <Tip id="bible">Tap the book, chapter or Bible name to jump or change translation, and ⋮ for commentaries, the book outline, search and more. Tap Aa for reading options; hold it (or double-tap the text) for full screen. Tap a verse to bookmark, note, compare, speak or memorize it.</Tip>
      {error && <div class="error">{error}</div>}
      <article class="reader" style={readerStyle} onClick={onReaderClick} data-noise={s.noiseDay || s.noiseNight ? '1' : '0'}>
        {chapters.map(renderChapter)}
        {notes && (
          <aside class="commentary">
            <h4>{cat?.commentaries.find((c) => c.id === s.commentary)?.name} · {BOOK_BY_CODE[book]?.name} {chapter}</h4>
            {notes.length === 0 && <p class="muted">No notes on this chapter.</p>}
            {notes.map((n) => (
              <p><b>{n.c}:{n.v}</b> {n.text}</p>
            ))}
          </aside>
        )}
        <div class="chapter-nav">
          <button class="btn-outline" onClick={(e) => { e.stopPropagation(); goChapter(-1); }}>{t('previous')}</button>
          <button class="btn-outline" onClick={(e) => { e.stopPropagation(); goChapter(1); }}>{t('nextCh')}</button>
        </div>
        {bibleInfo && <p class="licence">{bibleInfo.licence}</p>}
      </article>

      {selected && (
        <div class="verse-actions" role="toolbar" aria-label="Verse actions">
          <div class="va-ref">{BOOK_BY_CODE[book]?.name} {selected.c}:{selected.v}</div>
          {actions.map((a) => (
            <button class="chip" onClick={() => action(a)}>{a === 'copy' ? t('copy') : ACTIONS[a]}</button>
          ))}
        </div>
      )}

      {s.pageNumber && <div class="page-num">{page.cur}/{page.total}</div>}
      {helper && <div class={'helper-line ' + s.helperLineStyle} style={{ top: `${100 - s.pageScrollAmount}%` }} />}
      {(s.pageButtons || s.einkMode) && (
        <div class="page-buttons">
          <button aria-label="Page up" onClick={() => pageScroll(-1)}>▲</button>
          <button aria-label="Page down" onClick={() => pageScroll(1)}>▼</button>
        </div>
      )}
      <button class="fab-aa" aria-label={t('readingOptions')} onClick={() => setSheet('aa')} {...aaHold}>Aa</button>

      {/* ---------- sheets ---------- */}
      <Sheet open={sheet === 'book'} onClose={() => setSheet('')} title="Books">
        {(['OT', 'DC', 'NT', 'AP'] as const).map((grp) => {
          const list = books.filter((b) => BOOK_BY_CODE[b.code]?.t === grp);
          if (!list.length) return null;
          return (
            <div>
              <h4 class="grp">{{ OT: 'Old Testament', DC: 'Deuterocanonical books', NT: 'New Testament', AP: 'Appendix' }[grp]}</h4>
              <div class="book-grid">
                {list.map((b) => (
                  <button class={'book-btn' + (b.code === book ? ' on' : '')} onClick={() => { setSheet(''); nav(`/bible/${b.code}/1`); }}>
                    {BOOK_BY_CODE[b.code].name}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </Sheet>
      <Sheet open={sheet === 'chapter'} onClose={() => setSheet('')} title={`${BOOK_BY_CODE[book]?.name} · ${t('chapter')}`}>
        <div class="num-grid">
          {Array.from({ length: chapterCount }, (_, i) => (
            <button class={'num-btn' + (i + 1 === chapter ? ' on' : '') + (read.includes(`${book}.${i + 1}`) ? ' read' : '')} onClick={() => { if (s.navigateToVerse) { nav(`/bible/${book}/${i + 1}`); setSheet('verse'); } else { setSheet(''); nav(`/bible/${book}/${i + 1}`); } }}>
              {i + 1}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={sheet === 'verse'} onClose={() => setSheet('')} title={`${BOOK_BY_CODE[book]?.name} ${chapter} · Verse`}>
        <div class="num-grid">
          {Array.from({ length: bookInfo?.verses[chapter - 1] || 0 }, (_, i) => (
            <button class="num-btn" onClick={() => { setSheet(''); nav(`/bible/${book}/${chapter}/${i + 1}`); }}>{i + 1}</button>
          ))}
        </div>
      </Sheet>
      <Sheet open={sheet === 'bible'} onClose={() => setSheet('')} title={t('changeBible')}>
        {cat?.bibles.map((b) => (
          <button class={'list-btn' + (b.id === s.bibleId ? ' on' : '')} onClick={() => { setSettings({ bibleId: b.id }); setSheet(''); }}>
            <b>{b.name}</b>
            <span>{b.licence}</span>
          </button>
        ))}
        <p class="hint">More Bibles can be added in the next version: send the files and they will appear here.</p>
      </Sheet>
      <Sheet open={sheet === 'menu'} onClose={() => setSheet('')} title={t('more')}>
        <div class="menu-label">{t('commentary')}</div>
        <button class={'list-btn' + (!s.commentary ? ' on' : '')} onClick={() => { setSettings({ commentary: '' }); setSheet(''); }}><b>{t('none')}</b></button>
        {cat?.commentaries.map((c) => (
          <button class={'list-btn' + (s.commentary === c.id ? ' on' : '')} disabled={!c.books.includes(book)} onClick={() => { setSettings({ commentary: c.id }); setSheet(''); }}>
            <b>{c.name}</b>
            <span>{c.books.includes(book) ? c.about : `Not available for ${BOOK_BY_CODE[book]?.name}`}</span>
          </button>
        ))}
        <div class="menu-label">Tools</div>
        <button class="list-btn" onClick={() => setSheet('outline')}><b>Outline of {BOOK_BY_CODE[book]?.name}</b></button>
        <button class="list-btn" onClick={() => setSheet('search')}><b>{'Search the Bible'}</b></button>
        <button class="list-btn" onClick={() => setSheet('side')}><b>Read side by side</b><span>{side ? cat?.bibles.find((b) => b.id === side)?.name : 'Show a second Bible next to this one'}</span></button>
        <button class="list-btn" onClick={() => setSheet('marks')}><b>{t('bookmarks')} &amp; {t('notes')}</b></button>
        <button class="list-btn" onClick={() => { copyText(chapters[0].verses.map((v) => `${v.v} ${cleanText(v.text)}`).join('\n') + `\n— ${BOOK_BY_CODE[book].name} ${chapter} (${bibleInfo?.short})`); setSheet(''); }}><b>Copy this chapter</b></button>
        <button class="list-btn" onClick={() => { setSheet(''); setFullscreen(!fullscreen); }}><b>{fullscreen ? 'Leave full screen' : 'Full screen'}</b></button>
        <button class="list-btn" onClick={() => nav('/settings/text')}><b>Text display settings</b><span>Footnotes, headings, scrolling, bookmarks, colours</span></button>
      </Sheet>
      <Sheet open={sheet === 'side'} onClose={() => setSheet('')} title="Read side by side">
        <button class={'list-btn' + (!side ? ' on' : '')} onClick={() => { setSide(''); setSheet(''); }}><b>Off</b></button>
        {cat?.bibles.filter((b) => b.id !== s.bibleId).map((b) => (
          <button class={'list-btn' + (side === b.id ? ' on' : '')} onClick={() => { setSide(b.id); setSheet(''); }}><b>{b.name}</b></button>
        ))}
      </Sheet>
      <Sheet open={sheet === 'outline'} onClose={() => setSheet('')} title={`Outline of ${BOOK_BY_CODE[book]?.name}`}>
        {outlines.length === 0 && <p class="muted">No outline for this book.</p>}
        {outlines.map((o) => (
          <button class={'outline-btn lvl' + o.level} onClick={() => { setSheet(''); nav(`/bible/${book}/${o.c1}/${o.v1}`); }}>
            <span>{o.title}</span>
            <small>{o.c1}:{o.v1}</small>
          </button>
        ))}
        <p class="hint">Book outlines: Berean Standard Bible (BSB), public domain.</p>
      </Sheet>
      <Sheet open={sheet === 'search'} onClose={() => setSheet('')} title="Search the Bible">
        <BibleSearch bible={bibleInfo?.id || 'bsb'} books={books.map((b) => b.code)} onPick={(b, c, v) => { setSheet(''); nav(`/bible/${b}/${c}/${v}`); }} />
      </Sheet>
      <Sheet open={sheet === 'marks'} onClose={() => setSheet('')} title={`${t('bookmarks')} & ${t('notes')}`}>
        <MarksList marks={marks} hidden={s.hiddenLabels} onPick={(k) => { const [b, c, v] = k.split('.'); setSheet(''); nav(`/bible/${b}/${c}/${v}`); }} />
      </Sheet>
      <Sheet open={sheet === 'compare'} onClose={() => setSheet('')} title={selected ? `Compare ${BOOK_BY_CODE[book]?.name} ${selected.c}:${selected.v}` : 'Compare'}>
        {selected && <Compare cat={cat} book={book} c={selected.c} v={selected.v} />}
      </Sheet>
      <Sheet open={sheet === 'note'} onClose={() => setSheet('')} title={selected ? `Note on ${BOOK_BY_CODE[book]?.name} ${selected.c}:${selected.v}` : 'Note'}>
        {selected && (
          <NoteEditor
            initial={marks[verseKey(selected.c, selected.v)]?.note || ''}
            format={s.notesFormat}
            onSave={(note) => {
              const k = verseKey(selected.c, selected.v);
              setMarks({ ...marks, [k]: { ...(marks[k] || { at: Date.now() }), note } });
              setSheet('');
              setSelected(null);
              toast('Saved');
            }}
          />
        )}
      </Sheet>
      <Sheet open={sheet === 'memorize'} onClose={() => setSheet('')} title="Memorize">
        {selected && (() => {
          const v = chapters.find((x) => x.c === selected.c)?.verses.find((x) => x.v === selected.v);
          return v ? <Memorize text={cleanText(v.text)} reference={`${BOOK_BY_CODE[book].name} ${selected.c}:${selected.v}`} vkey={verseKey(selected.c, selected.v)} onDone={() => setSheet('')} /> : null;
        })()}
      </Sheet>
      <Sheet open={sheet === 'aa'} onClose={() => setSheet('')} title={t('readingOptions')}>
        <ReadingOptions />
      </Sheet>
    </div>
  );
}

function BibleSearch({ bible, books, onPick }: { bible: string; books: string[]; onPick: (b: string, c: number, v: number) => void }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<{ b: string; c: number; v: number; text: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [scope, setScope] = useState('all');
  const run = async () => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    setBusy(true);
    const out: { b: string; c: number; v: number; text: string }[] = [];
    const list = books.filter((b) => scope === 'all' || (scope === 'nt' ? BOOK_BY_CODE[b].t === 'NT' : BOOK_BY_CODE[b].t !== 'NT'));
    for (const b of list) {
      const map = await getBibleBook(bible, b);
      for (const [c, vs] of map)
        for (const v of vs) {
          const tx = cleanText(v.text);
          const low = tx.toLowerCase();
          if (words.every((w) => low.includes(w))) out.push({ b, c, v: v.v, text: tx });
          if (out.length >= 300) break;
        }
      if (out.length >= 300) break;
    }
    setRes(out);
    setBusy(false);
  };
  return (
    <div>
      <form class="search-row" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <input type="search" placeholder="Words to find, e.g. good shepherd" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        <button class="btn" type="submit">{t('search')}</button>
      </form>
      <Select value={scope} onChange={setScope} options={[{ value: 'all', label: 'Whole Bible' }, { value: 'ot', label: 'Old Testament' }, { value: 'nt', label: 'New Testament' }]} />
      {busy && <p class="muted">Searching…</p>}
      {res && <p class="muted">{res.length}{res.length >= 300 ? ' (first 300)' : ''} verses</p>}
      {res?.map((r) => (
        <button class="list-btn" onClick={() => onPick(r.b, r.c, r.v)}>
          <b>{BOOK_BY_CODE[r.b].name} {r.c}:{r.v}</b>
          <span>{r.text}</span>
        </button>
      ))}
    </div>
  );
}

function Compare({ cat, book, c, v }: { cat: Catalog | null; book: string; c: number; v: number }) {
  const [rows, setRows] = useState<{ name: string; text: string }[]>([]);
  useEffect(() => {
    if (!cat) return;
    Promise.all(
      cat.bibles.map(async (b) => {
        if (!b.books.some((x) => x.code === book)) return { name: b.name, text: '—' };
        const m = await getBibleBook(b.id, book);
        return { name: b.name, text: cleanText(m.get(c)?.find((x) => x.v === v)?.text || '—') };
      })
    ).then(setRows);
  }, [book, c, v]);
  return (
    <div>
      {rows.map((r) => (
        <div class="compare-row">
          <div class="muted small">{r.name}</div>
          <p>{r.text}</p>
        </div>
      ))}
    </div>
  );
}

function NoteEditor({ initial, onSave, format }: { initial: string; onSave: (n: string) => void; format: string }) {
  const [v, setV] = useState(initial);
  return (
    <div>
      <textarea class="note-area" rows={6} value={v} onInput={(e) => setV((e.target as HTMLTextAreaElement).value)} placeholder={format === 'Markdown' ? 'Write your note (Markdown)…' : 'Write your note…'} />
      <button class="btn block" onClick={() => onSave(v)}>{t('save')}</button>
    </div>
  );
}

export function MarksList({ marks, hidden = [], onPick }: { marks: Record<string, Mark>; hidden?: string[]; onPick: (k: string) => void }) {
  const keys = Object.keys(marks)
    .filter((k) => !(marks[k].label && hidden.includes(marks[k].label!)))
    .sort((a, b) => {
      const [ba, ca, va] = a.split('.');
      const [bb, cb, vb] = b.split('.');
      return (ORDER[ba] - ORDER[bb]) || (+ca - +cb) || (+va - +vb);
    });
  if (!keys.length) return <p class="muted">No bookmarks yet. Tap a verse in the Bible and choose ★ Bookmark.</p>;
  return (
    <div>
      {keys.map((k) => {
        const [b, c, v] = k.split('.');
        return (
          <button class="list-btn" onClick={() => onPick(k)}>
            <b>★ {BOOK_BY_CODE[b]?.name} {c}:{v}</b>
            {marks[k].note && <span>✎ {marks[k].note}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Ld/b2;->z @0070..009f: textAlign "justify" or the older justify switch → justified; "center" → centred; else start. */
export function readerAlign(s: { textAlign: string; justify: boolean }): 'justify' | 'center' | 'start' {
  return s.textAlign === 'justify' || s.justify ? 'justify' : s.textAlign === 'center' ? 'center' : 'start';
}

export function ReadingOptions() {
  const s = useSettings();
  return (
    <div class="aa">
      <div class="aa-row">
        <span>{t('textSize')}</span>
        <button class="btn-outline small" onClick={() => setSettings({ fontSize: Math.max(12, s.fontSize - 1) })}>A−</button>
        <b>{s.fontSize}</b>
        <button class="btn-outline small" onClick={() => setSettings({ fontSize: Math.min(34, s.fontSize + 1) })}>A+</button>
      </div>
      <div class="aa-row">
        <span>{t('font')}</span>
        <Select value={s.fontFamily} onChange={(v) => setSettings({ fontFamily: v })} options={[{ value: 'serif', label: 'Serif' }, { value: 'sans', label: 'Sans serif' }, { value: 'condensed', label: 'Condensed' }, { value: 'mono', label: 'Monospace' }]} />
      </div>
      <div class="aa-row">
        <span>{t('theme')}</span>
        <Select value={s.theme} onChange={(v) => setSettings({ theme: v as any })} options={['light', 'sepia', 'dark', 'black', 'grey'].map((v) => ({ value: v, label: t(v) }))} />
      </div>
      <label class="aa-col"><span>Line spacing</span><Slider value={Math.round(s.lineSpacing * 100)} min={100} max={220} step={5} onChange={(v) => setSettings({ lineSpacing: v / 100 })} unit="%" /></label>
      <label class="aa-col"><span>Space between paragraphs</span><Slider value={s.paragraphSpacing} min={0} max={32} onChange={(v) => setSettings({ paragraphSpacing: v })} /></label>
      <label class="aa-col"><span>Side margins</span><Slider value={s.readerMargin} min={0} max={64} onChange={(v) => setSettings({ readerMargin: v })} /></label>
      <div class="aa-row">
        <span>Alignment</span>
        <Select value={readerAlign(s)} onChange={(v) => setSettings({ textAlign: v as any, justify: false })} options={[{ value: 'start', label: 'Left' }, { value: 'justify', label: 'Justified' }, { value: 'center', label: 'Centred' }]} />
      </div>
      <label class="aa-col"><span>Warm light (blue-light filter)</span><Slider value={s.warmth} min={0} max={80} onChange={(v) => setSettings({ warmth: v })} unit="%" /></label>
      <label class="aa-col"><span>Extra dimming</span><Slider value={s.dimming} min={0} max={70} onChange={(v) => setSettings({ dimming: v })} unit="%" /></label>
      <label class="aa-col"><span>Auto-scroll speed (0 = off)</span><Slider value={s.autoScroll} min={0} max={10} onChange={(v) => setSettings({ autoScroll: v })} /></label>
      <div class="aa-row"><span>Night mode</span><Switch checked={s.nightMode} onChange={(v) => setSettings({ nightMode: v })} /></div>
      <div class="aa-row"><span>Words of Jesus in red</span><Switch checked={s.redLetters} onChange={(v) => setSettings({ redLetters: v })} /></div>
      <div class="aa-row"><span>Each verse on its own line</span><Switch checked={s.versePerLine} onChange={(v) => setSettings({ versePerLine: v })} /></div>
      <div class="aa-row"><span>Verse numbers</span><Switch checked={s.verseNumbers} onChange={(v) => setSettings({ verseNumbers: v })} /></div>
      <div class="aa-row"><span>Book outline headings in the text</span><Switch checked={s.sectionTitles} onChange={(v) => setSettings({ sectionTitles: v })} /></div>
      <p class="hint">Tip: Sepia or Dark with a little warm light is easiest on the eyes at night. Take a short break every 20 minutes.</p>
      <button class="btn-text" onClick={() => nav('/settings/reading')}>All reading options ›</button>
    </div>
  );
}

export { BOOKS };
