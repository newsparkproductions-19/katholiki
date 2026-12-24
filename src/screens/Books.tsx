import { useEffect, useState } from 'preact/hooks';
import { setSettings, useSettings } from '../store';
import { Card, copyText, Header, nav, Select, Sheet, Tip } from '../ui';
import { getBook, getCatalog, type Book, type Catalog } from '../data/loader';
import { dayIndex } from './Today';
import { readerAlign } from './Bible';

export function BooksScreen() {
  const s = useSettings();
  const [cat, setCat] = useState<Catalog | null>(null);
  useEffect(() => {
    getCatalog().then(setCat);
  }, []);
  const di = dayIndex();
  return (
    <div class="page">
      <Tip id="books">Each book gives you a portion for each day. Tap a book to read; choose which book is the spiritual reading on the Today tab.</Tip>
      <h3 class="grp">Today's portions</h3>
      {cat?.books.map((b) => (
        <Card title={b.title} sub={`${b.count} sections · included with the app`} onClick={() => nav(`/book/${b.id}/${di % b.count}`)}>
          <p class="small muted">{b.about}</p>
          <div class="row-actions">
            <button class="btn-outline small" onClick={(e) => { e.stopPropagation(); nav(`/book/${b.id}/0`); }}>Contents</button>
            <button class={'btn-outline small' + (s.dailyBook === b.id ? ' on' : '')} onClick={(e) => { e.stopPropagation(); setSettings({ dailyBook: b.id }); }}>
              {s.dailyBook === b.id ? '✓ Today tab reading' : 'Use for the Today tab'}
            </button>
          </div>
        </Card>
      ))}
      <h3 class="grp">Classics to download (public domain)</h3>
      <Card title="Thousands of public-domain books" sub="Imitation of Christ, Dark Night of the Soul, Practice of the Presence of God…">
        <div class="chips">
          <a class="chip" href="https://www.gutenberg.org/ebooks/subject/2081" target="_blank" rel="noopener">Project Gutenberg</a>
          <a class="chip" href="https://ccel.org/" target="_blank" rel="noopener">Christian Classics Ethereal Library</a>
          <a class="chip" href="https://saintsbooks.com/" target="_blank" rel="noopener">Saints' Books</a>
        </div>
        <p class="hint">Adding your own EPUB, PDF or Word files is in the Android app.</p>
      </Card>
    </div>
  );
}

export function BookReader({ id, section }: { id: string; section?: string }) {
  const s = useSettings();
  const [book, setBook] = useState<Book | null>(null);
  const [toc, setToc] = useState(false);
  const i = Math.max(0, parseInt(section || '0') || 0);
  useEffect(() => {
    getBook(id).then(setBook).catch(() => setBook(null));
  }, [id]);
  useEffect(() => {
    (document.querySelector('.main') as HTMLElement | null)?.scrollTo({ top: 0 });
  }, [i]);
  if (!book) return <div class="page"><Header title="…" back /><p class="muted">Loading…</p></div>;
  const sec = book.sections[Math.min(i, book.sections.length - 1)];
  const go = (n: number) => n >= 0 && n < book.sections.length && nav(`/book/${id}/${n}`);
  return (
    <div class="page book-reader">
      <Header title={book.title} back actions={<button class="btn-text" onClick={() => setToc(true)}>Contents ▾</button>} />
      <article class="reader" style={{ fontSize: s.fontSize + 'px', lineHeight: String(s.lineSpacing), letterSpacing: s.letterSpacing / 100 + 'em', textAlign: readerAlign(s), paddingLeft: s.readerMargin + 'px', paddingRight: s.readerMargin + 'px', ['--para' as any]: s.paragraphSpacing + 'px' }}>
        <h3>{sec[0]}</h3>
        {sec[1].split('\n').map((p) => <p dangerouslySetInnerHTML={{ __html: p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/_([^_]+)_/g, '<i>$1</i>') }} />)}
      </article>
      <div class="chapter-nav">
        <button class="btn-outline" disabled={i === 0} onClick={() => go(i - 1)}>‹ Previous</button>
        <span class="muted small">{i + 1} / {book.sections.length}</span>
        <button class="btn-outline" disabled={i >= book.sections.length - 1} onClick={() => go(i + 1)}>Next ›</button>
      </div>
      <button class="btn-text center" onClick={() => copyText(sec[0] + '\n\n' + sec[1])}>Copy this section</button>
      <p class="licence">{book.about}</p>
      <Sheet open={toc} onClose={() => setToc(false)} title="Contents">
        {book.sections.map((x, n) => (
          <button class={'list-btn' + (n === i ? ' on' : '')} onClick={() => { setToc(false); go(n); }}><b>{x[0]}</b></button>
        ))}
      </Sheet>
    </div>
  );
}

export function Meditate() {
  const s = useSettings();
  const [cat, setCat] = useState<Catalog | null>(null);
  const [book, setBook] = useState<Book | null>(null);
  const [which, setWhich] = useState(s.dailyBook || 'imitation');
  useEffect(() => {
    getCatalog().then(setCat);
  }, []);
  useEffect(() => {
    getBook(which).then(setBook);
  }, [which]);
  const n = book ? dayIndex() % book.sections.length : 0;
  return (
    <div class="page">
      <Tip id="meditate">Read the meditation for today from a book that comes with the app. The works of St Josemaría Escrivá can be downloaded in the Android app.</Tip>
      <Select value={which} onChange={setWhich} options={(cat?.books || []).map((b) => ({ value: b.id, label: b.title }))} />
      {book && (
        <Card title="Meditation for today" sub={book.sections[n][0]} onClick={() => nav(`/book/${which}/${n}`)}>
          <p class="clamp6">{book.sections[n][1].replace(/_/g, '')}</p>
          <div class="card-link">Continue reading ›</div>
        </Card>
      )}
      <Card title="St Josemaría Escrivá" sub="The Way, Furrow, The Forge… in 30 languages">
        <p class="small">Free from escriva.org (copyright: St Josemaría's heirs, so they can't be built into the app).</p>
        <a class="btn-outline block" href="https://escriva.org/" target="_blank" rel="noopener">Open escriva.org ›</a>
      </Card>
    </div>
  );
}
