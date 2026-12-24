# KATHOLIKI 0.2.0 (Android) — rules and values

The rules added in 0.2.0, with the source file where each lives. The web version of 0.2.0 was the reference for what 0.2.0 contains; the Android code is written separately.

## Checked against the original 0.1.0 app
The released `KATHOLIKI-0.1.0.apk` (sha256 `9e6648cdbe1fbf673b5243e97845802b64b4ac95c5c43b40dc825e55f9332c2c`) was opened and its Dalvik code read method by method. It is Kotlin bytecode, not native machine code, so the method listings come from the built-in DEX decoder (the native string and pseudocode tools refuse an Android app). Addresses below are `class->method @ code offset`. Every value that 0.2.0 reuses was compared with it.

| What | Original method @ offset | Value in the original | 0.2.0 |
|---|---|---|---|
| Tab order | `Lc/v;->l()` @0000–0002 | key `tabOrder`, default `"0,8,1,2,3,7,6,4,5"` | same (`Tabs.ORDER`) |
| Tab order parsing | `Lc/v;->l()` @004b–004f, @0055–0085 | keep ids with 0 ≤ id < 9, then add every missing id 0–8 at the end | same (`Tabs.parseOrder`; also drops repeats) |
| Hidden tabs | `Lc/v;->j()` @0000–0002 | key `hiddenTabs`, default `"6"` | 0.1.0 users keep it; new users get `2,4,5,6,7` |
| Settings tab | `Lc/v;->j()` @004a–004b | id 5 is always dropped from the hidden list (Settings can never be hidden) | Settings can be hidden now (needed for four starting tabs). For people updating, 5 is taken out of their saved list once (`Tabs.upgrade`), so their Settings tab stays visible as before |
| Today cards | `Lc/v;->k()`, `Lc/v;->i()` | `homeCards` default = all cards in `Lc/K;->a` order, unknown ones dropped, missing added; `hiddenCards` default `""` | unchanged |
| Prayer of the day | `Ld/P1;->h()` @064f–0667 | list = `Lc/G;->a` (prayers) + `Lc/G;->b` (litanies); index = epoch day `rem` size, plus size if negative; heading "A prayer for today · " | same (`Prayers.daily`, 37 entries); the 54 added prayers are left out so the daily prayer does not change |
| Theme default | `Lc/v;->m()` | key `theme`, default `"light"` | same |
| Night hours | `Ld/b2;-><init>` @000d–005c | `nightFrom` default −1 (off), `nightTo` default 360; minutes = hour×60 + minute; if from ≤ to night is from ≤ now < to, else now ≥ from or now < to; never for Grey; Black stays Black, others become Dark | same (`Reading.isNight`, `Reading.theme`); 0.2.0 adds a manual switch and "follow the phone" before the hours |
| Palettes (bg, surface, text, muted, divider, —, —, accent-red) | `Ld/b2;-><init>` @0077 sepia, @009e black, @00c3 grey, @00e2 light, @00ff dark | sepia F4ECD8 FBF5E6 3B2F20 7A6A55 E0D3B5 A8321E · black 000000 0E0E0E E0E0E0 9A9A9A 262626 FF6B6B · grey FFFFFF FFFFFF 000000 555555 999999 000000 · light F7F6F3 FFFFFF 1D1B18 6B675F E4E1DA B3261E · dark 121417 1E2126 E8E6E1 A5A29B 2E3238 FF7B72 | identical (`Ui.palette`), used by the welcome screen's theme swatches |
| Accent colours (light / dark) | `Ld/b2;-><init>` @018a–025e | key `accent`, default `marian`; marian 1E4F91 / 8AB4F8, gold 9A6B00 / E2B44F, crimson 9E1B32 / FF8A80, green 2E7D32 / 7BD389, purple 5E35B1 / C9A7F5, white 8A6D1F / E8E6E1; Grey theme → black; `custom` reads `accentColor` (default 1E4F91) | identical (`Ui.accent`), used by the welcome screen's accent dots |
| Text on accent | `Ld/b2;-><init>` @0261–0272 | black if the accent's luminance > 0.55, else white | unchanged |

Evidence: `ev_4426a4c5…` (`Lc/v;->l`), `ev_6f52c233…` (`Lc/v;->j`), `ev_acb5f3bc…` (`Lc/v;->k`), `ev_bb41a54a…` (`Lc/v;->i`), `ev_e7439708…` (`Lc/v;->m`), `ev_68825a45…` (`Ld/P1;->h`), `ev_039241d7…` (users of `Lc/G;`), `ev_18c5047f…` and `ev_4d72e159…` (`Ld/b2;-><init>`).

The welcome screen, languages, verse actions, memorizing and the new settings groups do not exist in 0.1.0, so there is nothing in the original to read for them; their rules below come from the web 0.2.0 reference and are our own code.

## Tabs and the upgrade from 0.1.0 (`core/Tabs.kt`)
| Rule | Value |
|---|---|
| Tab ids | 0 Today, 1 Bible, 2 Plans, 3 Pray, 4 More, 5 Settings, 6 Meditate, 7 Books, 8 Daily readings |
| Default order (0.1.0 and 0.2.0) | 0,8,1,2,3,7,6,4,5 |
| Hidden for new users | 2,4,5,6,7 → the bar shows Today, Daily readings, Bible, Pray |
| Hidden in 0.1.0 by default | 6 (Meditate) |
| Settings version | 2 (`settingsVersion`) |
| Upgrade | If any setting was already saved (an 0.1.0 user): write `tabOrder` / `hiddenTabs` with 0.1.0's defaults where missing, take Settings (5) out of a saved `hiddenTabs` (0.1.0 ignored it there, `Lc/v;->j()` @004a), set `welcomeDone`; always write `settingsVersion = 2`. Runs once, in `App.onCreate` before anything else writes. |
| Empty tab bar | Never: Today shows if every tab is hidden; Settings → Tabs refuses to hide the last one |
| Hidden tabs | Listed in the top bar's ⋮ menu (on a tab's first page; hold ⋮ anywhere) |

## Languages (`core/I18n.kt`)
Six languages (en, sw, es, fr, it, pt) with 88 words each, the same words as the web version's `src/i18n.ts`. A missing word falls back to English, then to the key. Date locales: en → the phone's locale, sw-KE, es-ES, fr-FR, it-IT, pt-PT.

## Prayers (`data/Prayers.kt`)
37 prayers and litanies from 0.1.0 + 54 added in 0.2.0 = 91. The prayer of the day still uses the 0.1.0 list (`Prayers.daily`, epoch day mod 37), so updating does not change it.

## Memorize (`core/Memorize.kt`)
Words = the verse split on spaces, plus the reference when "Include the reference" is on. First-letter mode matches the first letter or digit of the next word; whole-word mode compares words with case and punctuation removed; the scramble accepts any equal word. Words with no letters are skipped. Heat for the error heatmap: 0 errors → 0, else min(1, 0.35 + 0.2 × (errors − 1)).

## Bookmarks and notes (`core/Marks.kt`, `data/Store.kt` VerseStore)
Key = BOOK.chapter.verse (e.g. JHN.3.16), the same in every Bible. Files: `marks.tsv` (key, bookmarked, label, time, note; tab/newline/backslash escaped), `memorized.txt`, `read-chapters.txt` (BOOK.chapter). Labels: Favourite, Study, Prayer. Reading progress = verses up to the end of this chapter ÷ verses in the book.

## Reading settings (`core/Reading.kt`)
| Rule | Value |
|---|---|
| Night | manual switch, else the phone's dark mode (if chosen), else the hours from–to (automatic: 21:00–06:00) |
| Night theme | Dark, except Grey and Black stay; Black & white colour mode forces Grey |
| Page scroll amount | 30–100 % of the page height, default 85 % |
| Bible text size multiplier | 50–300 %, default 100 % |
| Speech | Android TextToSpeech, text split into parts of ≤ 3000 characters at sentence ends |
| Swipe | at least 80 dp sideways, twice as far sideways as up/down, 500 px/s |
| Full screen when scrolling | after 48 dp downwards |
| Auto-track reading | within 16 dp of the end of the chapter |
| Word lookup | dictionary entries titled exactly the word, or starting with "word," / "word " / "word (" |
