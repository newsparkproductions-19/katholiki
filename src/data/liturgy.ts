// Liturgical calendar helpers (Roman calendar, simplified), fast days and Rosary mysteries.

const DAY = 86400000;
export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function atNoon(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
}
export function addDays(d: Date, n: number) {
  return atNoon(new Date(atNoon(d).getTime() + n * DAY));
}
export function daysBetween(a: Date, b: Date) {
  return Math.round((atNoon(b).getTime() - atNoon(a).getTime()) / DAY);
}

export function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day, 12);
}

export function adventStart(y: number) {
  const xmas = new Date(y, 11, 25, 12);
  return addDays(xmas, -((xmas.getDay() || 7) + 21));
}

export type Season = { key: string; name: string; colour: string; week?: number; title: string; sundayCycle: string; weekdayCycle: string };

const ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-first', 'Twenty-second', 'Twenty-third', 'Twenty-fourth', 'Twenty-fifth', 'Twenty-sixth', 'Twenty-seventh', 'Twenty-eighth', 'Twenty-ninth', 'Thirtieth', 'Thirty-first', 'Thirty-second', 'Thirty-third', 'Thirty-fourth'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function season(date: Date): Season {
  const d = atNoon(date);
  const y = d.getFullYear();
  const adv = adventStart(y);
  const litYear = d >= adv ? y + 1 : y; // liturgical year ends in this calendar year
  const sundayCycle = ['C', 'A', 'B'][litYear % 3];
  const weekdayCycle = litYear % 2 === 1 ? 'I' : 'II';
  const e = easter(y);
  const ash = addDays(e, -46);
  const palm = addDays(e, -7);
  const holyThu = addDays(e, -3);
  const pent = addDays(e, 49);
  const epiphany = new Date(y, 0, 6, 12);
  const baptism = addDays(epiphany, 7 - epiphany.getDay() || 7);
  const wd = WEEKDAYS[d.getDay()];
  const base = { sundayCycle, weekdayCycle };
  const isSun = d.getDay() === 0;
  const named = (key: string, name: string, colour: string, title: string, week?: number): Season => ({ key, name, colour, title, week, ...base });

  const feasts: Record<string, string> = {
    '01-01': 'Mary, the Holy Mother of God', '03-19': 'Saint Joseph, Spouse of the Blessed Virgin Mary', '03-25': 'The Annunciation of the Lord',
    '06-29': 'Saints Peter and Paul, Apostles', '08-15': 'The Assumption of the Blessed Virgin Mary', '11-01': 'All Saints', '11-02': 'All Souls',
    '12-08': 'The Immaculate Conception', '12-25': 'The Nativity of the Lord (Christmas)', '01-06': 'The Epiphany of the Lord',
  };
  const md = ymd(d).slice(5);

  if (d >= adv) {
    if (d >= new Date(y, 11, 25, 0)) return named('CHRISTMAS', 'Christmas season', 'white', feasts[md] || `${wd} of the Christmas season`);
    const wk = Math.floor(daysBetween(adv, d) / 7) + 1;
    return named('ADVENT', 'Advent', 'violet', feasts[md] || (isSun ? `${ORD[wk]} Sunday of Advent` : `${wd} of the ${ORD[wk]} week of Advent`), wk);
  }
  if (d <= baptism) return named('CHRISTMAS', 'Christmas season', 'white', ymd(d) === ymd(baptism) ? 'The Baptism of the Lord' : feasts[md] || `${wd} of the Christmas season`);
  if (d < ash) {
    const wk = Math.floor(daysBetween(baptism, d) / 7) + 1;
    return named('ORDINARY', 'Ordinary Time', 'green', feasts[md] || (isSun ? `${ORD[wk]} Sunday in Ordinary Time` : `${wd} of the ${ORD[wk]} week in Ordinary Time`), wk);
  }
  if (d < holyThu) {
    if (ymd(d) === ymd(ash)) return named('LENT', 'Lent', 'violet', 'Ash Wednesday');
    if (ymd(d) === ymd(palm)) return named('LENT', 'Lent', 'red', 'Palm Sunday of the Passion of the Lord');
    const firstSun = addDays(ash, 4);
    const wk = d < firstSun ? 0 : Math.floor(daysBetween(firstSun, d) / 7) + 1;
    if (d > palm) return named('LENT', 'Holy Week', 'violet', `${wd} of Holy Week`);
    return named('LENT', 'Lent', 'violet', feasts[md] || (wk === 0 ? `${wd} after Ash Wednesday` : isSun ? `${ORD[wk]} Sunday of Lent` : `${wd} of the ${ORD[wk]} week of Lent`), wk);
  }
  if (d < e) {
    const t = ['Holy Thursday', 'Good Friday of the Passion of the Lord', 'Holy Saturday'][daysBetween(holyThu, d)];
    return named('TRIDUUM', 'The Easter Triduum', daysBetween(holyThu, d) === 1 ? 'red' : 'white', t);
  }
  if (d <= pent) {
    if (ymd(d) === ymd(pent)) return named('EASTER', 'Easter season', 'red', 'Pentecost Sunday');
    if (ymd(d) === ymd(e)) return named('EASTER', 'Easter season', 'white', 'Easter Sunday of the Resurrection of the Lord');
    if (ymd(d) === ymd(addDays(e, 39))) return named('EASTER', 'Easter season', 'white', 'The Ascension of the Lord');
    const wk = Math.floor(daysBetween(e, d) / 7) + 1;
    if (wk === 1) return named('EASTER', 'Easter season', 'white', `${wd} within the Octave of Easter`, 1);
    return named('EASTER', 'Easter season', 'white', isSun ? `${ORD[wk]} Sunday of Easter` : `${wd} of the ${ORD[wk]} week of Easter`, wk);
  }
  // Ordinary Time after Pentecost: count back from Christ the King (34th week).
  const wk = 34 - Math.floor(daysBetween(d, addDays(adv, -1)) / 7);
  const ck = addDays(adv, -7);
  if (ymd(d) === ymd(ck)) return named('ORDINARY', 'Ordinary Time', 'white', 'Our Lord Jesus Christ, King of the Universe');
  return named('ORDINARY', 'Ordinary Time', 'green', feasts[md] || (isSun ? `${ORD[wk]} Sunday in Ordinary Time` : `${wd} of the ${ORD[wk]} week in Ordinary Time`), wk);
}

// Ld/P1;->h "season" card @04de..05a7 — the next three of these dates (on or after today), soonest first.
export function upcomingFeasts(date: Date): { name: string; date: Date }[] {
  const d = atNoon(date);
  const y = d.getFullYear();
  const list = [
    { name: 'Ash Wednesday', date: addDays(easter(y), -46) },
    { name: 'Palm Sunday', date: addDays(easter(y), -7) },
    { name: 'Easter Sunday', date: easter(y) },
    { name: 'Pentecost', date: addDays(easter(y), 49) },
    { name: 'First Sunday of Advent', date: adventStart(y) },
    { name: 'Christmas', date: new Date(y, 11, 25, 12) },
    { name: 'Ash Wednesday', date: addDays(easter(y + 1), -46) },
    { name: 'Easter Sunday', date: easter(y + 1) },
  ];
  return list.filter((f) => f.date >= d).sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 3);
}

export const SEASON_COLOURS: Record<string, string> = { violet: '#6a3d9a', white: '#c9a227', green: '#2e7d32', red: '#b71c1c', rose: '#d81b60' };

// ---------- fast and abstinence ----------
export const FAST_KINDS: { key: string; name: string; about: string; source: string }[] = [
  { key: 'CHURCH_FAST', name: 'Lent: Church fast days', about: 'Ash Wednesday and Good Friday are days of fast and abstinence; every Friday of Lent is a day of abstinence. One full meal and two small meals that together are less than a full meal; no meat. Binds ages 18–59; abstinence from age 14.', source: 'Joel 2:12; Matthew 6:16–18; canons 1250–1253' },
  { key: 'FRIDAY_ABSTINENCE', name: 'No meat on Fridays', about: "Fridays recall the Lord's Passion. Abstain from meat (or, where your bishops allow, do another penance).", source: 'Canon 1251; Mark 2:20' },
  { key: 'WEDNESDAY_FRIDAY', name: 'Wednesday and Friday (Didache)', about: 'The early Christians fasted on Wednesdays and Fridays. Partial fast until evening.', source: 'Didache 8:1; Luke 18:12' },
  { key: 'EMBER_DAYS', name: 'Ember days', about: 'Wednesday, Friday and Saturday in four weeks of the year, praying for the seasons and for vocations.', source: 'Traditional Roman calendar; Zechariah 8:19' },
  { key: 'ADVENT_FRIDAYS', name: 'Advent Fridays', about: 'A voluntary penance on the Fridays of Advent while preparing for Christmas.', source: 'Traditional devotion; Isaiah 40:3' },
  { key: 'EUCHARISTIC', name: 'Eucharistic fast', about: 'No food or drink except water and medicine for one hour before Holy Communion.', source: 'Canon 919' },
];

export function fastFor(date: Date, kinds: string[]): { label: string; detail: string } | null {
  const d = atNoon(date);
  const y = d.getFullYear();
  const e = easter(y);
  const ash = addDays(e, -46);
  const gf = addDays(e, -2);
  const key = ymd(d);
  const isFri = d.getDay() === 5;
  const inLent = d >= ash && d < e;
  if (kinds.includes('CHURCH_FAST')) {
    if (key === ymd(ash)) return { label: 'Ash Wednesday', detail: 'Fast and abstinence. One full meal and two small meals; no meat.' };
    if (key === ymd(gf)) return { label: 'Good Friday', detail: 'Fast and abstinence. One full meal and two small meals; no meat.' };
    if (inLent && isFri) return { label: 'Friday of Lent', detail: 'Abstinence: no meat. Fish, eggs and dairy are allowed. From age 14.' };
  }
  if (kinds.includes('EMBER_DAYS')) {
    // Lb/x;->c case EMBER_DAYS + La/b;->o: the first Wednesday strictly after each anchor, then Friday and
    // Saturday. Anchors: first Sunday of Lent (Easter − 42), Pentecost, 14 September, 13 December.
    // The original marks them "Partial fast until noon" (Lb/w; UNTIL_NOON).
    for (const anchor of [addDays(e, -42), addDays(e, 49), new Date(y, 8, 14, 12), new Date(y, 11, 13, 12)]) {
      const wed = emberWednesday(anchor);
      for (const off of [0, 2, 3]) if (key === ymd(addDays(wed, off))) return { label: 'Ember day', detail: 'Partial fast until noon: water only until noon, then ordinary meals.' };
    }
  }
  if (kinds.includes('ADVENT_FRIDAYS') && isFri && d >= adventStart(y) && d.getMonth() === 11 && d.getDate() < 25)
    return { label: 'Friday of Advent', detail: 'A voluntary penance while preparing for Christmas.' };
  if (kinds.includes('FRIDAY_ABSTINENCE') && isFri) return { label: 'Friday', detail: 'Friday: no meat.' };
  if (kinds.includes('WEDNESDAY_FRIDAY') && (d.getDay() === 3 || isFri)) return { label: d.getDay() === 3 ? 'Wednesday' : 'Friday', detail: 'Partial fast until evening.' };
  return null;
}
function emberWednesday(anchor: Date) {
  let d = addDays(anchor, 1);
  while (d.getDay() !== 3) d = addDays(d, 1);
  return d;
}

// ---------- Rosary ----------
export type Mystery = { title: string; ref: string; fruit: string };
export const MYSTERIES: Record<string, { name: string; days: string; list: Mystery[] }> = {
  JOYFUL: { name: 'Joyful', days: 'Monday and Saturday', list: [
    { title: 'The Annunciation', ref: 'Luke 1:28', fruit: 'Humility' },
    { title: 'The Visitation', ref: 'Luke 1:42', fruit: 'Love of neighbour' },
    { title: 'The Nativity', ref: 'Luke 2:7', fruit: 'Poverty of spirit' },
    { title: 'The Presentation in the Temple', ref: 'Luke 2:22', fruit: 'Obedience' },
    { title: 'The Finding in the Temple', ref: 'Luke 2:46', fruit: 'Joy in finding Jesus' },
  ] },
  SORROWFUL: { name: 'Sorrowful', days: 'Tuesday and Friday', list: [
    { title: 'The Agony in the Garden', ref: 'Luke 22:44', fruit: 'Sorrow for sin' },
    { title: 'The Scourging at the Pillar', ref: 'John 19:1', fruit: 'Purity' },
    { title: 'The Crowning with Thorns', ref: 'Matthew 27:29', fruit: 'Courage' },
    { title: 'The Carrying of the Cross', ref: 'John 19:17', fruit: 'Patience' },
    { title: 'The Crucifixion', ref: 'Luke 23:46', fruit: 'Perseverance' },
  ] },
  GLORIOUS: { name: 'Glorious', days: 'Wednesday and Sunday', list: [
    { title: 'The Resurrection', ref: 'Mark 16:6', fruit: 'Faith' },
    { title: 'The Ascension', ref: 'Mark 16:19', fruit: 'Hope' },
    { title: 'The Descent of the Holy Spirit', ref: 'Acts 2:4', fruit: 'Love of God' },
    { title: 'The Assumption of Mary', ref: 'Revelation 12:1', fruit: 'Grace of a happy death' },
    { title: 'The Coronation of Mary', ref: 'Judith 15:9', fruit: "Trust in Mary's intercession" },
  ] },
  LUMINOUS: { name: 'Luminous', days: 'Thursday', list: [
    { title: 'The Baptism of the Lord', ref: 'Matthew 3:17', fruit: 'Openness to the Holy Spirit' },
    { title: 'The Wedding at Cana', ref: 'John 2:5', fruit: 'To Jesus through Mary' },
    { title: 'The Proclamation of the Kingdom', ref: 'Mark 1:15', fruit: 'Repentance and trust in God' },
    { title: 'The Transfiguration', ref: 'Matthew 17:5', fruit: 'Desire for holiness' },
    { title: 'The Institution of the Eucharist', ref: 'Matthew 26:26', fruit: 'Adoration' },
  ] },
};
// Ld/P1;->h "rosary" card @05e5: Mon/Sat Joyful, Tue/Fri Sorrowful, Thu Luminous, Sun/Wed Glorious.
export function mysteriesFor(d: Date) {
  return ['GLORIOUS', 'JOYFUL', 'SORROWFUL', 'GLORIOUS', 'LUMINOUS', 'SORROWFUL', 'JOYFUL'][d.getDay()];
}
