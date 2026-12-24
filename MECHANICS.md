# KATHOLIKI 0.1.0 — mechanics read from the original

These values, formulas and rules come from the original Android app
(`KATHOLIKI-0.1.0.apk`, sha256 `9e6648cd…2c2c`). It is a Kotlin/Dalvik app, so there
is no native machine code. Each function was read as Dalvik bytecode with Craft Anything's
Android method viewer. Addresses are written `Lclass;->method @offset`, and the offset is in
16-bit code units inside that method. The class names are R8-obfuscated names.

Where the web build uses a value, the source file is named in **bold**.

---

## 1. Theme palettes — `Ld/b2;-><init>(MainActivity, Lc/v;)`

`Ld/N0;` is the palette record. `Ld/N0;->toString` prints
`Palette(name=, dark=, bg=, surface=, text=, sub=, divider=, accent=, onAccent=, red=)`.

| theme (`theme` pref) | address | dark | bg | surface | text | sub | divider | red |
|---|---|---|---|---|---|---|---|---|
| light (default) | @00e2 | no | `#f7f6f3` | `#ffffff` | `#1d1b18` | `#6b675f` | `#e4e1da` | `#b3261e` |
| sepia | @0077 | no | `#f4ecd8` | `#fbf5e6` | `#3b2f20` | `#7a6a55` | `#e0d3b5` | `#a8321e` |
| dark | @00ff | yes | `#121417` | `#1e2126` | `#e8e6e1` | `#a5a29b` | `#2e3238` | `#ff7b72` |
| black | @009e | yes | `#000000` | `#0e0e0e` | `#e0e0e0` | `#9a9a9a` | `#262626` | `#ff6b6b` |
| grey | @00c3 | no | `#ffffff` | `#ffffff` | `#000000` | `#555555` | `#999999` | `#000000` |

An unknown theme name falls through to *light*.
→ **src/theme.ts `THEMES`**

### Night switching — @000d..005c
- `nightFrom` is in minutes after midnight. The default is **−1, which means off**. `nightTo` defaults to **360 (06:00)**.
- `now` = hour × 60 + minute. If `from ≤ to`, it is night when `from ≤ now < to`. Otherwise it is night when `now ≥ from` or `now < to`.
- At night the theme becomes `dark`, unless the theme is `grey` or `black`. Those two never change.

→ **src/theme.ts `isNight`, `palette`**. The web settings keep hour pickers: `nightFrom` (default 21) and the new `nightTo` (default 6). They feed the same window rule.

### Custom background — @011e..0186
The custom background is used when `Lc/v;->c()` is not 0 and the theme is not `grey`:
- `dark` = luminance(bg) < **0.18** (`0x3fc70a3d70a3d70a`)
- `surface` = blend(bg, white, dark ? **0.07** : **0.6**) (`La/b;->d(IIF)`)
- `text` = dark ? `#edebe6` : `#1d1b18`
- `sub` = dark ? `#a8a49c` : `#5f5b54`
- `divider` = blend(bg, dark ? white : black, **0.12**)

→ **src/theme.ts `palette`**

### Luminance — `La/b;->C(I)D`
`0.2126·R + 0.7152·G + 0.0722·B`, with each channel linearised by `La/b;->D`.
→ **src/theme.ts `luminance`**

## 2. Accent colours — `Ld/b2;-><init>` @018a..0272 and `Ld/b2;-><clinit>`

The accent list in the original's order is: `marian` Marian blue, `gold` Gold, `crimson` Crimson, `green` Green, `purple` Purple, `season` Liturgical season, and `custom` My colour (colour wheel). The default is `marian`.

| accent | light palette | dark palette | address |
|---|---|---|---|
| marian (and any unknown name) | `#1e4f91` | `#8ab4f8` | @019a / @0251 |
| crimson | `#9e1b32` | `#ff8a80` | @0210 / @020d |
| green | `#2e7d32` | `#7bd389` | @0234 / @0230 |
| gold | `#9a6b00` | `#e2b44f` | @0245 / @0241 |
| purple | `#5e35b1` | `#c9a7f5` | @025b / @0257 |
| (white, internal) | `#8a6d1f` | `#e8e6e1` | @0223 / @021f |

- The `grey` theme always uses a black accent (@01bc).
- `custom` reads `accentColor`, default `#1e4f91` (@01a5).
- `season` maps the season from §3 as follows: ADVENT → purple, CHRISTMAS → gold, ORDINARY → green, LENT → purple, TRIDUUM → crimson, EASTER → gold (@01d0..01f9).
- **onAccent** is black when luminance(accent) > **0.55** (`0x3fe199999999999a`) and white otherwise (@0261).

→ **src/theme.ts `ACCENTS`, `ACCENT_CHOICES`, `palette`**

### Fonts — @0276..02da
- `fontFamily` defaults to `serif`. The choices are `sans` (SANS_SERIF), `mono` (MONOSPACE) and `condensed` (`sans-serif-condensed`). Anything else uses SERIF.
- `fontSize` defaults to **18**.

→ **src/store.ts**: `fontSize: 18` (was 19).

## 3. Liturgical season — `La/b;->e0(Lb/h;)Lb/F;`

The enum `Lb/F;` holds ADVENT, CHRISTMAS, ORDINARY, LENT, TRIDUUM and EASTER. In the rules below, E is Easter (`La/b;->m`), A is the First Sunday of Advent (`La/b;->s`), and the date is d.

1. A ≤ d < 25 Dec → **ADVENT**
2. d ≥ 25 Dec → **CHRISTMAS**
3. d ≤ the Sunday after 6 Jan (6 Jan + ((8 − dow) mod 7, or 7 if that is 0), where dow runs Sun=1..Sat=7) → **CHRISTMAS**
4. E − 46 ≤ d < E − 3 → **LENT**
5. E − 3 ≤ d < E → **TRIDUUM**
6. E ≤ d ≤ E + 49 → **EASTER**
7. otherwise → **ORDINARY**

→ **src/data/liturgy.ts `season`** already followed these rules; I checked it against them.

### Upcoming dates on the season card — `Ld/P1;->h` @04de..05a7
The candidates are Ash Wednesday (E−46), Palm Sunday (E−7), Easter Sunday, Pentecost (E+49), First Sunday of Advent, Christmas (25 Dec), next year's Ash Wednesday and next year's Easter Sunday. The card keeps those on or after today, sorts them by date, and shows **the first 3**.
→ **src/data/liturgy.ts `upcomingFeasts`**, shown on the Today season card.

## 4. Today cards — `Ld/P1;->h(String, Lb/h;)`

The card is chosen by a hash switch at @001d.

### Verse of the day — `Lc/L;->a(Lb/h;)`
- index = (days from 1 January of the same year to today) **mod 226**.
- The list is `Lc/L;-><clinit>`: 226 references starting Genesis 1:1, Genesis 1:27, Genesis 28:15 … Revelation 22:13. The web build had them in alphabetical order with a made-up `(n·7) mod len` formula. Both are now fixed.
- The card shows “text”, then “— reference”.

→ **src/data/verses.ts**

### A prayer for today — @064f..06c9
- list = `Lc/G;->a` (33 prayers) followed by `Lc/G;->b` (4 litanies).
- index = epochDay mod 37, made positive.
- The order is: sign, our-father, hail-mary, glory-be, apostles-creed, nicene-creed, morning-offering, guardian-angel, st-patrick, evening, eternal-rest, grace-before, grace-after, angelus, regina-caeli, hail-holy-queen, memorare, sub-tuum, magnificat, contrition, faith, hope, love, anima-christi, spiritual-communion, before-crucifix, come-holy-spirit, st-michael, st-joseph, st-francis, suscipe, divine-praises, te-deum, litany-loreto, litany-holy-name, litany-sacred-heart, litany-st-joseph.
- The title is “A prayer for today · <title>”. The body is the **first 6 lines**, with “…” added if the prayer has more than 6.
- The 0.2.0 added prayers are not part of this rotation, which keeps the original's daily choice.

→ **src/data/prayers.ts `DAILY_PRAYER_ORDER`, `prayerOfDay`, `prayerPreview`**

### Holy Rosary — @05e5..0601
The weekday is Sun=1..Sat=7:
- Mon, Sat → Joyful
- Tue, Fri → Sorrowful
- Thu → Luminous
- Sun, Wed → Glorious

The card says “Today: the <name> Mysteries”. Mysteries, Scripture references and fruits come from `Lc/G;-><clinit>` @0412.
- The Descent of the Holy Spirit: the fruit is **Love of God**.
- The Coronation of Mary: the reference is **Judith 15:9**.

→ **src/data/liturgy.ts `MYSTERIES`, `mysteriesFor`**. The two items above were wrong in the web build before.

### Reading plan — @00b2..0192
- `c` is the first plan day with unread readings, and `today` = days since the start + 1.
- If today < 1, the card shows “Starts <date>.”
- If c < today, it adds “ · N days behind”, where N = today − c. If c > today, it adds “ · ahead of schedule”.
- If nothing is left, it shows “Finished. Thanks be to God!”.

→ **src/screens/Plans.tsx `planPosition`, `planToday`**, and the Today plan card.

## 5. Plan catch-up — `Ld/b1;->h(Lb/J;)`

`Ld/W0;->a` cases 2 and 3 call it with `Lb/J;` KEEP_END_DATE (0) or KEEP_DAILY_AMOUNT (1).

1. Days with keys below `c` are kept as they are (@001d..004a).
2. from = max(c, today) (@00ed..00f5).
3. KEEP_END_DATE gives total = max(total, from) (@010d). KEEP_DAILY_AMOUNT gives total = from − c + total (@0103).
4. total = min(total, **7300**) (`0x1c84`, @0111).
5. Everything from day c onward is laid out again over the reading days from `from` to `total`, skipping rest days (`La/b;->X`). If there are no reading days, it all goes on `from` (@011d..0131).

→ **src/screens/Plans.tsx `catchUpPlan`**. The web build used to compute a different “days per day” estimate.

## 6. Disguise passcode

Set — `Ld/j1;->onClick` @0000..00ec:
1. The passcode is trimmed and lower-cased (Locale.ROOT). If the two entries differ, it shows “Not the same / The two entries differ. Try again.”
2. The length must be 4–64 (`4 ≤ len < 0x41`). The calculator also needs digits only. Otherwise it shows “Too short” with “Use at least 4 digits.” or “Use at least 4 characters.”.
3. It makes a salt of 16 random bytes and runs **PBKDF2WithHmacSHA1** with **20000** iterations (`0x4e20`) and a **256-bit** key (`La/b;->k`, `0x100`).
4. It stores `passcodeHash` = `"20000:" + hex(salt) + ":" + hex(hash)`.

Check — `La/b;->k0(passcode, stored)`:
- It splits `stored` on “:” and needs exactly 3 parts.
- It parses the rounds and hex-decodes the salt and hash (`La/b;->j0`).
- It derives the key from trim + lower-case of the passcode and compares in constant time (`MessageDigest.isEqual`).

→ **src/passcode.ts**, used by Settings → Privacy and by the calculator/notepad screens. This replaces the earlier salted SHA-256.

## 7. Tabs — `Lc/v;->l`, `Lc/v;->j`, `MainActivity.<clinit>`

- The tab ids are 0 Today, 1 Bible, 2 Plans, 3 Pray, 4 More, 5 Settings, 6 Meditate, 7 Books and 8 Daily readings.
- The default `tabOrder` is `"0,8,1,2,3,7,6,4,5"`, which means Today, Daily readings, Bible, Plans, Pray, Books, Meditate, More, Settings.
- The default `hiddenTabs` is `"6"` (Meditate).

→ **src/store.ts** now uses the original order. Following the 0.2.0 request, new users start with four tabs: Plans, Books and Meditate are hidden, so the bar shows Today, Daily readings, Bible, Pray.

## 8. Fast days — `Lb/x;->c(Lb/v;, year, start, days, Lb/w;)`

The enum `Lb/v;` holds LENT_CHURCH, FRIDAY_ABSTINENCE, WEDNESDAY_FRIDAY, EMBER_DAYS, ADVENT_FRIDAYS, DANIEL_21, ESTHER_3, NINEVEH_1, FORTY_DAYS and CUSTOM (1–40 days).
The enum `Lb/w;` holds CHURCH_FAST, ABSTINENCE, UNTIL_NOON, UNTIL_EVENING, ONE_MEAL, DANIEL and EUCHARISTIC.

- **Lent (@0272):**
  - Ash Wednesday (E−46) is CHURCH_FAST.
  - Each Friday from E−44 that is before Good Friday is ABSTINENCE.
  - Good Friday (E−2) is CHURCH_FAST.
- **Every Friday (@024a)** is ABSTINENCE.
- **Wednesday and Friday (@0216)** is UNTIL_EVENING.
- **Ember days (@01b3, `La/b;->o`):**
  - Take the first Wednesday strictly after each anchor, plus the Friday and Saturday of that week.
  - The anchors are E−42 (the First Sunday of Lent), E+49 (Pentecost), 14 September and 13 December.
  - The kind is **UNTIL_NOON** (“Water only until noon, then ordinary meals”).
- **Advent Fridays (@0171):** every Friday from the first Friday of Advent until before 25 December.
- **Daniel (21 days), Esther (3), Nineveh (1), Forty days (Sundays skipped) and custom 1–40 days** are personal fast plans that start on a chosen date (@0130, @00f0, @00e4, @0082, @0032).

→ **src/data/liturgy.ts `fastFor`**. Ember days now use the original anchors and the “until noon” wording. Before, they used the Sunday after 14 September and the third Sunday of Advent. The Church-fast, Friday, Wednesday/Friday and Advent rules already matched. The personal fast plans (Daniel, Esther, Nineveh, Forty days, custom) are documented here but are **not yet in the web build**.

## 9. Today card order — `Lc/v;->k`, `Lc/K;-><clinit>`

`Lc/v;->k` reads `homeCards`. When nothing is saved, it uses `Lc/K;->a` joined with “,”. It keeps only the names it knows, then adds any missing card at the end.

`Lc/K;-><clinit>` builds that list with `filled-new-array/range {v0 .. v10}`. The strings are loaded into registers out of order (v9 = season, v10 = prayer), so the real order is:
**readings, verse, plan, reflection, book, rosary, meditation, fasting, menu, season, prayer**.

→ **src/store.ts `homeCards`** now uses that order. The web names are slightly different: book is called *spiritual* and fasting is called *fast*. This build has no reflection, meditation or menu cards, and it keeps its extra Angelus card after the Rosary.

## 10. How the list orders were checked
A small decoder followed every `aput-object` / `filled-new-array` together with the register that held each value (`const-string`, `new-instance` + `<init>`, `move-object*`). It confirmed index by index that:
- `Lc/G;->a` is the 33 prayers in the order of §4, and `Lc/G;->b` is the 4 litanies in the order of §4.
- `Lc/L;->a` (verses) is exactly the 226 references in **src/data/verses.ts**, Genesis 1:1 first.

## 11. About the tools
This app has **no native code**: the APK holds no `.so` libraries, only `classes.dex`. The native string search and the pseudocode tool refuse both the APK and `classes.dex` (“not native machine code”), and JEB is not set up on this computer. So every function above was read as Dalvik bytecode with Craft Anything's Android method viewer (`android_method_show`), and references were followed with `android_class_users_find`. Evidence ids for the main reads:
- palette builder: `ev_31ac504b…`, `ev_1070d4fc…`, `ev_f5f7e86b…`
- season: `ev_0d7e6e31…`
- Today cards: `ev_2ee3edfc…`, `ev_febb3d9f…`, `ev_bfaf184e…`, `ev_05c06eb5…`
- verse of the day: `ev_f96d2287…`
- passcode: `ev_c498d4aa…`, `ev_763d3662…`, `ev_028d2623…`
- catch-up: `ev_5adbecf6…`
- fast days: `ev_74907c6b…`, `ev_880aaeff…`, `ev_6eff3441…`
- home cards: `ev_27290e8d…`, `ev_502f84ec…`

## 12. Reminders — `ReminderReceiver.onReceive`, `La/g;-><clinit>`, `La/g;->a(Context, kind)`
`ReminderReceiver.onReceive`: on `BOOT_COMPLETED` / `MY_PACKAGE_REPLACED` it reschedules everything (`La/g;->d`); otherwise it calls `La/g;->a(context, kind)` to show one reminder.

**Kinds and default times** (`La/g;-><clinit>`, `La/f;` = Kind(minutes, id, title), in this order):

| id | title | minutes | time |
|---|---|---|---|
| verse | Verse of the day | 0x1a4 = 420 | 07:00 |
| plan | Reading plan | 0x186 = 390 | 06:30 |
| rosary | Rosary | 0x492 = 1170 | 19:30 |
| angelus6 | Angelus (morning) | 0x168 = 360 | 06:00 |
| angelus12 | Angelus (noon) | 0x2d0 = 720 | 12:00 |
| angelus18 | Angelus (evening) | 0x438 = 1080 | 18:00 |
| night | Night prayer and examen | 0x50a = 1290 | 21:30 |
| fast | Fast and abstinence days | 0x4b0 = 1200 | 20:00 |
| diet | Today's menu | 0x195 = 405 | 06:45 |

**What each says** (`La/g;->a`):
- verse @001d..0053: title "Verse of the day", text `<verse text> — <reference>` using the verse of §4. No notification if the verse can't be read.
- rosary @007d..00b4: "Rosary" / `Today: the <Joyful|Sorrowful|Glorious|Luminous> Mysteries.` The weekday rule matches §4 (Sunday = 1: 2, 7 Joyful; 3, 6 Sorrowful; 5 Luminous; others Glorious).
- angelus6/12/18 @01c7..01e0: if `La/b;->e0(today)` is `Lb/F;->f` (EASTER, from `Lb/F;-><clinit>`), it shows "Regina Caeli" / "Queen of Heaven, rejoice, alleluia."; otherwise "The Angelus" / "The Angel of the Lord declared unto Mary…".
- night @00db: "Night prayer" / "Examine your day, give thanks, and rest in God's peace."
- fast @00ee..01af: looks at **tomorrow** (`Lb/h;->j(1)`) across the chosen fast kinds. Title `Tomorrow: <name>`; text is the non-empty parts joined with " — ". No notification if tomorrow is not a fast day.
- diet @01bc: "Today's menu" / "Open KATHOLIKI to see today's meals."
- plan @01e5..0295: `plan:<id>` uses that plan; plain `plan` uses the current plan (`Lc/v;->b`). With c = current day and today = days since start + 1, there is **no notification when c > today** (ahead). Otherwise the title is the plan name and the text is `Day <c>: <readings joined ", ">`, plus ` (<today − c> days behind)` when behind.
- @02af..0336: when `neutralNotifications` is on **or `disguise` ≠ "none"**, the title becomes "Reminder" and the text "You have a reminder.".
- @0353..0382: the notification id is the kind's position + 1, or a hash for `plan:` ids. So each kind replaces its own earlier notification.

→ **src/reminders.ts** has `REMINDER_KINDS` with these times, and `reminderContent()` builds these texts. **Settings → Reminders** lists the nine kinds, each with an on/off switch and a time; the user's own reminders sit below them. A once-a-minute clock fires each reminder once a day while the site is open, and also within 30 minutes after its time, so a tab opened a little late still reminds. A browser tag per kind matches the "replace its own" rule.

Differences from the original:
- A website can't wake itself, so reminders only fire while a tab is open.
- The web version has no menu, so "Today's menu" only shows its fixed text.
- Fast-day text uses the fast's own label and detail from §8.
- Evidence: `ev_aec51938…` (kinds), `ev_9847bd83…`, `ev_d4cc4e08…` (texts), `ev_a7d48f48…` (season enum).

## 13. Reading options and text layout — `La/b;->Y`, `Ld/b2;->z`, `La/b;->V`, `Ld/k1;->a`
`La/b;->Y(MainActivity, isBible)` builds the "Reading options" sheet. Each slider is `Ld/b2;->w(label, min, max, value, …)`, and each value is read with `getInt` / `getFloat` / `getBoolean(key, default)`.

| setting | default | range / choices | where |
|---|---|---|---|
| fontSize | 18 | A−/A+ step 1, clamped **12–34** (`Lk/a;->f(v, 12, 34)`) | Y @0041, `Ld/k1;->a` @0035/@0066 |
| fontFamily | "serif" | serif, sans, condensed, mono | Y @0082..00ee |
| boldText | off | — | Y @0116 |
| letterSpacing | 0 | **0–20**, drawn as value / 100 em | Y @012c..0149, z @0054..005e |
| lineSpacing | **1.35** (0x3faccccd) | slider **100–220** = value × 100 | Y @0157..017f, z @0040..004e |
| paragraphSpacing | **8** | **0–32** | Y @0186..01a3 |
| readerMargin | **16** | **0–64**. Page padding: left/right = margin, top 12, bottom 24 | Y @01aa..01c7, V @0016..003a |
| textAlign | "start" | Left (start), Justified, Centred. The older `justify` switch also justifies | Y @01d0..024f, z @0070..009f |
| readingFullscreen / volumeKeysScroll / readingKeepAwake | off / off / off | — | Y @0256..0290 |
| autoScroll | 0 | **0–10** (0 = off) | Y @0297..02b6 |
| redLetters / verseNumbers / versePerLine | **on / on / on** | Bible only (`isBible`) | Y @02c6..02fe |
| outlineDepth | 3 | Off, Main sections, Sections and parts, Three, Four, Five, All levels (0–6) | Y @0305..032a |
| warmth | 0 | **0–80** | Y @03ef..040d |
| dimming | 0 | **0–70** | Y @0414..042f |
| brightness | −1 (shown as 0 = follow phone) | 0–100 | Y @0436..045a |
| nightFrom | −1 (Off) | Off, 7 pm (1140), 8 pm (1200), 9 pm (1260), 10 pm (1320) minutes; "dark until 6 am" | Y @0463..0515 |

The sheet ends with this tip: "Tip: Sepia or Dark with a little warm light is easiest on the eyes at night. Take a short break every 20 minutes."

→ **src/store.ts** now uses these defaults: line spacing 1.35, paragraph spacing 8, margins 16, alignment "start", each verse on its own line **on**, volume keys **off**. **Settings → Reading options** and the **Aa** sheet in the Bible use these ranges:
- text size 12–34
- letter spacing 0–20
- line spacing 100–220 %
- paragraph spacing 0–32
- margins 0–64
- warm light 0–80
- dimming 0–70
- outline depth from Off to All levels

The Aa sheet gains Alignment, Space between paragraphs and Verse numbers. The Bible reader and the book reader apply paragraph spacing, alignment and margins as `Ld/b2;->z` / `La/b;->V` do. Spacing saved by earlier web builds in em is converted once on load. Night-mode hours keep the wider web choice (also 11 pm, and a chosen end hour); see §1.

Evidence: `ev_a9c230cb…`, `ev_f6392440…`, `ev_269af904…`, `ev_6a18b34e…` (sheet), `ev_d6a2f4a9…` (`Ld/b2;->z`), `ev_9a4694fc…` (`La/b;->V`), `ev_a1357bf9…` (`Ld/k1;->a`).

## 14. The Digital Rosary — `Ld/y1;-><init>`, `Lc/G;->b(set, fatima, litany)`, `Ld/y1;->a`
**Options** (`Ld/y1;-><init>` @0020..0031): `rosaryFatima` defaults to **on**, `rosaryLitany` to **off**. The web defaults already match.

**Steps** (`Lc/G;->b`). Each step is `Step(title, text, bead, decade, mystery)`:
1. Sign of the Cross (bead 0) → Apostles' Creed (bead 0) → Our Father (bead 1).
2. Three times "Hail Mary (n of 3) — for faith, hope and charity" (beads 2–4). **The same title is used for all three** (@0039..005c).
3. Glory Be (bead 5).
4. For each of the five mysteries, with b = 5 at the start:
   - the announcement `"<First…Fifth> <Set> Mystery: <title>"`, with text **`Fruit of the mystery: <fruit>.`**, on bead b
   - Our Father on bead b
   - "Hail Mary (k of 10)" on bead b + k
   - Glory Be on bead **min(b + 11, 59)**
   - the Fatima Prayer on the same bead, if on
   - then b = b + 11
5. Hail, Holy Queen (with the V./R. lines) → Litany of Loreto (the last litany in `Lc/G;->b`'s list, if on) → Concluding prayer → Sign of the Cross.

That makes 75 steps, 80 with the Fatima Prayer, plus 1 with the Litany.

**Screen** (`Ld/y1;->a`):
- the step title, one size larger
- on an announcement step, the mystery's Scripture as `“<text>” — <reference>`, then the step text
- `Step <n> of <total>`
- the buttons "‹ Back" and "Next ›"; the last button reads **"Amen ✓"**
- when finished: "Rosary prayed" / "May the Blessed Virgin Mary keep you in her care." (`Ld/y1;->h`)

→ **src/screens/Pray.tsx `buildSteps` / `Rosary`** now:
- uses the single "faith, hope and charity" title
- shows "Fruit of the mystery: …." as the announcement text instead of an invented hint
- quotes the Scripture with “ ”
- shows "Step n of total"
- labels the buttons ‹ Back / Next › / Amen ✓

The web's bead strip still shows the current decade only.

Evidence: `ev_b95d796e…` (options), `ev_60602f79…` (steps), `ev_5c5254af…` (screen).

## 15. Reading plan builder — `Ld/U0;-><init>`, `Ld/U0;->a`, `La/b;->u`, `La/b;->X`, `La/b;->d0`, `Lc/z;->a/b/c`

**Defaults (`Ld/U0;-><init>`)**
- Name "My reading plan". The whole Bible and the deuterocanon are ticked.
- Length 1 year (index 3 of the list below). Custom length 120 days.
- Start: Today. No rest days. No reminder (−1).

**Choices (`Ld/U0;->a`)**
- What to read:
  - The whole Bible. When it's ticked, Old Testament, New Testament and The four Gospels only are hidden.
  - Include the deuterocanonical books (Catholic Bible)
  - A Psalm every day; A chapter of Proverbs every day
  - "From your library" books
  - The Catechism of the Catholic Church (§1–2865) is left out of the web build, because its text isn't in the web library.
- Read side by side (Tracks):
  - One track for each choice
  - 4 tracks (`Lc/z;->b` ranges): Law and history GEN..2MA (GEN..EST without the deuterocanon) · Wisdom and prophets JOB..MAL · Gospels and Acts MAT..ACT · Letters and Revelation ROM..REV
  - 5 tracks: Law GEN..DEU · History JOS..2MA/EST · Wisdom and poetry JOB..SIR/SNG · Prophets ISA..MAL · New Testament
  - Split the Bible evenly into N tracks, for N = 2..10
- How long: 1, 3, 6, 12, 18, 24 or 36 months, or "Number of days…" (7–3650). Months count as calendar days from the start date to the same date n months later.
- Start: Today, Tomorrow, Next Sunday, 1st of next month, 1 January, or Choose a date….
- Rest days. Reminder: "Daily reminder at HH:MM" / "No reminder" / "Remove reminder".

**Checks (`La/b;->u`, messages from `Ld/p;->a`)**
- Days must be 1–7300 ("Can't make this plan").
- At least one track is needed: "Nothing to read" / "Choose at least one thing to read."
- Fewer than 7 rest days: "No reading days" / "Leave at least one day of the week for reading."

**Reading days (`La/b;->X`)**
- Calendar days 1..days from the start, minus the rest days.
- So rest days make a plan denser; they don't make it longer.

**Schedule (`La/b;->d0`)** — every track gives a reading on each reading day:
- Unit weight = max(1, verses in the chapter) (`Lc/z;->a` → `Lb/H`). Library sections weigh 1.
- CYCLE tracks (daily Psalm / Proverb): day i reads unit i mod size.
- SPREAD tracks, with n reading days and total weight W:
  - On day k (not the last), keep adding units while cum + w/2 ≤ (k+1)·W/n.
  - The last day takes whatever is left.
- With a daily Psalm or Proverb, PSA and PRO are removed from every other track (`Lc/z;->c`).
- A day's readings are the tracks' readings in order. Days that end up with nothing are left out.

**Inferred, not read**
- "Split evenly into N" cuts the chapter list into N parts with the same half-weight rule.
- The Tracks choice applies only when The whole Bible is ticked.
- Changing a plan's start date rebuilds it with the same choices. Plans made before 0.2.0 keep the old even split.

Evidence:
- `ev_ab170ac8…` (defaults)
- `ev_3d94e324…`, `ev_fc16f208…`, `ev_4cf84d15…` (choices)
- `ev_3a2d3476…` (checks)
- `ev_f7340897…` (reading days)
- `ev_f4dffb4e…` (schedule)
- `ev_4b3423ea…` (weights)

## 16. Not read yet
- Nothing that the web build depends on. The Android-only parts (home-screen widget, boot receiver details) aren't needed for a website.
