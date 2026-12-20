// Book codes (USFM) in Catholic order, with names and short forms used for references.
export type BookDef = { code: string; name: string; short: string; t: 'OT' | 'DC' | 'NT' | 'AP'; aliases?: string[] };

export const BOOKS: BookDef[] = [
  { code: 'GEN', name: 'Genesis', short: 'Gen', t: 'OT' },
  { code: 'EXO', name: 'Exodus', short: 'Exod', t: 'OT' },
  { code: 'LEV', name: 'Leviticus', short: 'Lev', t: 'OT' },
  { code: 'NUM', name: 'Numbers', short: 'Num', t: 'OT' },
  { code: 'DEU', name: 'Deuteronomy', short: 'Deut', t: 'OT' },
  { code: 'JOS', name: 'Joshua', short: 'Josh', t: 'OT', aliases: ['Josue'] },
  { code: 'JDG', name: 'Judges', short: 'Judg', t: 'OT' },
  { code: 'RUT', name: 'Ruth', short: 'Ruth', t: 'OT' },
  { code: '1SA', name: '1 Samuel', short: '1 Sam', t: 'OT', aliases: ['1 Kings (Douay)'] },
  { code: '2SA', name: '2 Samuel', short: '2 Sam', t: 'OT' },
  { code: '1KI', name: '1 Kings', short: '1 Kgs', t: 'OT' },
  { code: '2KI', name: '2 Kings', short: '2 Kgs', t: 'OT' },
  { code: '1CH', name: '1 Chronicles', short: '1 Chr', t: 'OT', aliases: ['1 Paralipomenon'] },
  { code: '2CH', name: '2 Chronicles', short: '2 Chr', t: 'OT', aliases: ['2 Paralipomenon'] },
  { code: 'EZR', name: 'Ezra', short: 'Ezr', t: 'OT' },
  { code: 'NEH', name: 'Nehemiah', short: 'Neh', t: 'OT' },
  { code: 'TOB', name: 'Tobit', short: 'Tob', t: 'DC', aliases: ['Tobias'] },
  { code: 'JDT', name: 'Judith', short: 'Jdt', t: 'DC' },
  { code: 'EST', name: 'Esther', short: 'Esth', t: 'OT' },
  { code: 'ESG', name: 'Esther (Greek additions)', short: 'EsthGr', t: 'DC' },
  { code: '1MA', name: '1 Maccabees', short: '1 Macc', t: 'DC', aliases: ['1 Machabees'] },
  { code: '2MA', name: '2 Maccabees', short: '2 Macc', t: 'DC', aliases: ['2 Machabees'] },
  { code: 'JOB', name: 'Job', short: 'Job', t: 'OT' },
  { code: 'PSA', name: 'Psalms', short: 'Ps', t: 'OT', aliases: ['Psalm'] },
  { code: 'PRO', name: 'Proverbs', short: 'Prov', t: 'OT' },
  { code: 'ECC', name: 'Ecclesiastes', short: 'Eccl', t: 'OT', aliases: ['Qoheleth'] },
  { code: 'SNG', name: 'Song of Songs', short: 'Song', t: 'OT', aliases: ['Song of Solomon', 'Canticle of Canticles'] },
  { code: 'WIS', name: 'Wisdom', short: 'Wis', t: 'DC' },
  { code: 'SIR', name: 'Sirach', short: 'Sir', t: 'DC', aliases: ['Ecclesiasticus'] },
  { code: 'ISA', name: 'Isaiah', short: 'Isa', t: 'OT', aliases: ['Isaias'] },
  { code: 'JER', name: 'Jeremiah', short: 'Jer', t: 'OT', aliases: ['Jeremias'] },
  { code: 'LAM', name: 'Lamentations', short: 'Lam', t: 'OT' },
  { code: 'BAR', name: 'Baruch', short: 'Bar', t: 'DC' },
  { code: 'EZK', name: 'Ezekiel', short: 'Ezek', t: 'OT', aliases: ['Ezechiel'] },
  { code: 'DAN', name: 'Daniel', short: 'Dan', t: 'OT' },
  { code: 'S3Y', name: 'Song of the Three Young Men', short: 'S3Y', t: 'DC' },
  { code: 'SUS', name: 'Susanna', short: 'Sus', t: 'DC' },
  { code: 'BEL', name: 'Bel and the Dragon', short: 'Bel', t: 'DC' },
  { code: 'HOS', name: 'Hosea', short: 'Hos', t: 'OT', aliases: ['Osee'] },
  { code: 'JOL', name: 'Joel', short: 'Joel', t: 'OT' },
  { code: 'AMO', name: 'Amos', short: 'Amos', t: 'OT' },
  { code: 'OBA', name: 'Obadiah', short: 'Obad', t: 'OT', aliases: ['Abdias'] },
  { code: 'JON', name: 'Jonah', short: 'Jon', t: 'OT', aliases: ['Jonas'] },
  { code: 'MIC', name: 'Micah', short: 'Mic', t: 'OT', aliases: ['Micheas'] },
  { code: 'NAM', name: 'Nahum', short: 'Nah', t: 'OT' },
  { code: 'HAB', name: 'Habakkuk', short: 'Hab', t: 'OT', aliases: ['Habacuc'] },
  { code: 'ZEP', name: 'Zephaniah', short: 'Zeph', t: 'OT', aliases: ['Sophonias'] },
  { code: 'HAG', name: 'Haggai', short: 'Hag', t: 'OT', aliases: ['Aggeus'] },
  { code: 'ZEC', name: 'Zechariah', short: 'Zech', t: 'OT', aliases: ['Zacharias'] },
  { code: 'MAL', name: 'Malachi', short: 'Mal', t: 'OT', aliases: ['Malachias'] },
  { code: 'MAT', name: 'Matthew', short: 'Matt', t: 'NT' },
  { code: 'MRK', name: 'Mark', short: 'Mark', t: 'NT' },
  { code: 'LUK', name: 'Luke', short: 'Luke', t: 'NT' },
  { code: 'JHN', name: 'John', short: 'John', t: 'NT' },
  { code: 'ACT', name: 'Acts of the Apostles', short: 'Acts', t: 'NT', aliases: ['Acts'] },
  { code: 'ROM', name: 'Romans', short: 'Rom', t: 'NT' },
  { code: '1CO', name: '1 Corinthians', short: '1 Cor', t: 'NT' },
  { code: '2CO', name: '2 Corinthians', short: '2 Cor', t: 'NT' },
  { code: 'GAL', name: 'Galatians', short: 'Gal', t: 'NT' },
  { code: 'EPH', name: 'Ephesians', short: 'Eph', t: 'NT' },
  { code: 'PHP', name: 'Philippians', short: 'Phil', t: 'NT' },
  { code: 'COL', name: 'Colossians', short: 'Col', t: 'NT' },
  { code: '1TH', name: '1 Thessalonians', short: '1 Thess', t: 'NT' },
  { code: '2TH', name: '2 Thessalonians', short: '2 Thess', t: 'NT' },
  { code: '1TI', name: '1 Timothy', short: '1 Tim', t: 'NT' },
  { code: '2TI', name: '2 Timothy', short: '2 Tim', t: 'NT' },
  { code: 'TIT', name: 'Titus', short: 'Titus', t: 'NT' },
  { code: 'PHM', name: 'Philemon', short: 'Phlm', t: 'NT' },
  { code: 'HEB', name: 'Hebrews', short: 'Heb', t: 'NT' },
  { code: 'JAS', name: 'James', short: 'Jas', t: 'NT' },
  { code: '1PE', name: '1 Peter', short: '1 Pet', t: 'NT' },
  { code: '2PE', name: '2 Peter', short: '2 Pet', t: 'NT' },
  { code: '1JN', name: '1 John', short: '1 Jn', t: 'NT' },
  { code: '2JN', name: '2 John', short: '2 Jn', t: 'NT' },
  { code: '3JN', name: '3 John', short: '3 Jn', t: 'NT' },
  { code: 'JUD', name: 'Jude', short: 'Jude', t: 'NT' },
  { code: 'REV', name: 'Revelation', short: 'Rev', t: 'NT', aliases: ['Apocalypse'] },
  { code: '1ES', name: '1 Esdras', short: '1 Esd', t: 'AP' },
  { code: '2ES', name: '2 Esdras', short: '2 Esd', t: 'AP' },
  { code: 'MAN', name: 'Prayer of Manasseh', short: 'PrMan', t: 'AP' },
];

export const BOOK_BY_CODE: Record<string, BookDef> = Object.fromEntries(BOOKS.map((b) => [b.code, b]));
export const ORDER: Record<string, number> = Object.fromEntries(BOOKS.map((b, i) => [b.code, i]));

const NAME_INDEX: Record<string, string> = {};
for (const b of BOOKS) {
  for (const n of [b.name, b.short, b.code, ...(b.aliases || [])]) NAME_INDEX[n.toLowerCase().replace(/\s+/g, ' ')] = b.code;
}

export type Ref = { book: string; chapter: number; v1?: number; v2?: number };

/** Parse "John 3:16", "Psalm 121:1-2", "1 Corinthians 13:4". */
export function parseRef(s: string): Ref | null {
  const m = s.trim().match(/^((?:[1-3]\s*)?[A-Za-z][A-Za-z .]*?)\s+(\d+)(?::(\d+)(?:\s*[-–]\s*(\d+))?)?/);
  if (!m) return null;
  const code = NAME_INDEX[m[1].toLowerCase().replace(/\s+/g, ' ').trim()];
  if (!code) return null;
  return { book: code, chapter: +m[2], v1: m[3] ? +m[3] : undefined, v2: m[4] ? +m[4] : m[3] ? +m[3] : undefined };
}

export function refLabel(r: Ref) {
  const n = BOOK_BY_CODE[r.book]?.name ?? r.book;
  if (!r.v1) return `${n} ${r.chapter}`;
  return `${n} ${r.chapter}:${r.v1}${r.v2 && r.v2 !== r.v1 ? '–' + r.v2 : ''}`;
}
