// Loads the texts that ship with the app (small gzip files under data/), only when needed.

export type BibleInfo = { id: string; name: string; short: string; licence: string; books: { code: string; first: number; verses: number[] }[] };
export type CommentaryInfo = { id: string; name: string; about: string; books: string[] };
export type BookInfo = { id: string; title: string; kind: string; about: string; count: number };
export type Catalog = { bibles: BibleInfo[]; commentaries: CommentaryInfo[]; books: BookInfo[] };

const base = new URL('./data/', document.baseURI).href;
const cache = new Map<string, Promise<any>>();

async function fetchText(path: string): Promise<string> {
  const res = await fetch(base + path);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const buf = new Uint8Array(await res.arrayBuffer());
  // If a server already unpacked it (Content-Encoding: gzip) the bytes are plain text.
  if (buf[0] === 0x1f && buf[1] === 0x8b && 'DecompressionStream' in window) {
    const ds = new (window as any).DecompressionStream('gzip');
    const stream = new Blob([buf]).stream().pipeThrough(ds);
    return await new Response(stream).text();
  }
  return new TextDecoder().decode(buf);
}

function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (!cache.has(key)) {
    const p = fn().catch((e) => {
      cache.delete(key);
      throw e;
    });
    cache.set(key, p);
  }
  return cache.get(key)!;
}

export function getCatalog(): Promise<Catalog> {
  return once('catalog', async () => {
    const res = await fetch(base + 'catalog.json');
    return res.json();
  });
}

export type Verse = { c: number; v: number; text: string };

function parseVerses(text: string): Map<number, Verse[]> {
  const map = new Map<number, Verse[]>();
  for (const line of text.split('\n')) {
    const tab = line.indexOf('\t');
    if (tab < 0) continue;
    const [c, v] = line.slice(0, tab).split(':').map((n) => parseInt(n, 10));
    if (!c) continue;
    if (!map.has(c)) map.set(c, []);
    map.get(c)!.push({ c, v, text: line.slice(tab + 1) });
  }
  return map;
}

export function getBibleBook(bible: string, book: string): Promise<Map<number, Verse[]>> {
  return once(`b:${bible}:${book}`, async () => parseVerses(await fetchText(`bibles/${bible}/${book}.dat`)));
}

export function getCommentaryBook(id: string, book: string): Promise<Map<number, Verse[]>> {
  return once(`c:${id}:${book}`, async () => parseVerses(await fetchText(`commentary/${id}/${book}.dat`)));
}

export type Book = { title: string; kind: string; about: string; sections: [string, string][] };
export function getBook(id: string): Promise<Book> {
  return once(`k:${id}`, async () => JSON.parse(await fetchText(`books/${id}.dat`)));
}

export type Outline = { level: number; c1: number; v1: number; title: string };
export function getOutlines(): Promise<Map<string, Outline[]>> {
  return once('outlines', async () => {
    const text = await fetchText('outlines/bsb.dat');
    const map = new Map<string, Outline[]>();
    for (const line of text.split('\n')) {
      if (!line || line.startsWith('#')) continue;
      const [code, level, start, , title] = line.split('\t');
      const [c1, v1] = start.split(':').map(Number);
      if (!map.has(code)) map.set(code, []);
      map.get(code)!.push({ level: +level, c1, v1, title });
    }
    return map;
  });
}

/** Text of a reference such as John 3:16 in the chosen Bible (falls back to BSB, then KJVA). */
export async function getPassage(bible: string, book: string, chapter: number, v1?: number, v2?: number): Promise<string> {
  const cat = await getCatalog();
  const order = [bible, 'bsb', 'kjva'];
  for (const id of order) {
    const info = cat.bibles.find((b) => b.id === id);
    if (!info || !info.books.some((b) => b.code === book)) continue;
    const map = await getBibleBook(id, book);
    const verses = (map.get(chapter) || []).filter((x) => !v1 || (x.v >= v1 && x.v <= (v2 || v1)));
    if (verses.length) return verses.map((x) => cleanText(x.text)).join(' ');
  }
  return '';
}

/** Remove KJVA markers (words of Jesus / added words) and pilcrows for plain use. */
export function cleanText(s: string) {
  return s.replace(/[\ue000-\ue003]/g, '').replace(/¶\s?/g, '').trim();
}
