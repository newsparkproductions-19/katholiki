# KATHOLIKI 0.2.0 (Android) — rules and values

The rules added in 0.2.0, with the source file where each lives. The web version of 0.2.0 was the reference for what 0.2.0 contains; the Android code is written separately (no code was decompiled: this is our own source).

## Tabs and the upgrade from 0.1.0 (`core/Tabs.kt`)
| Rule | Value |
|---|---|
| Tab ids | 0 Today, 1 Bible, 2 Plans, 3 Pray, 4 More, 5 Settings, 6 Meditate, 7 Books, 8 Daily readings |
| Default order (0.1.0 and 0.2.0) | 0,8,1,2,3,7,6,4,5 |
| Hidden for new users | 2,4,5,6,7 → the bar shows Today, Daily readings, Bible, Pray |
| Hidden in 0.1.0 by default | 6 (Meditate) |
| Settings version | 2 (`settingsVersion`) |
| Upgrade | If any setting was already saved (an 0.1.0 user): write `tabOrder` / `hiddenTabs` with 0.1.0's defaults where missing, set `welcomeDone`; always write `settingsVersion = 2`. Runs once, in `App.onCreate` before anything else writes. |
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
