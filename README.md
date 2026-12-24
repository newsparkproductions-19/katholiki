# KATHOLIKI 0.2.0 (web)

A small, private companion for Catholic prayer and Scripture by New Spark Productions (NSP19).
Public domain (The Unlicense). No ads, no tracking, no account — everything stays in your browser.

## What's new in 0.2.0

- Welcome screen for new users with language (English, Kiswahili, Español, Français, Italiano, Português) and theme (Light, Sepia, Dark, Black, Grey) and accent colour.
- New users start with four tabs: **Today, Daily readings, Bible, Pray**. Plans, Books, Meditate and Settings are under ⋮ in the top bar; any tab can be shown again in Settings → Tabs.
- More than 50 extra traditional prayers in public-domain wording (litanies, chaplets, novenas, saints, Latin prayers, prayers for the dead, the sick, family and peace).
- Every option from AndBible's settings (dictionaries, application behaviour, look & feel, text display, colours, e-ink, settings for the persecuted, features, progress & memorization, advanced), in their own groups under Settings.
- Bookmarks, notes, compare, speak and memorize on any verse.
- The build checks that the whole app stays under **20 MB** (currently about 9.8 MB).
- Theme colours, verse and prayer of the day, Rosary days, upcoming feasts, Ember days, reading-plan catch-up, the disguise passcode and the nine daily reminders (verse, plan, Rosary, three Angelus times, night prayer, fast days, menu — with the original's default times and wording; they ring while the site is open) and the reading options (text size 12–34, line spacing 1.35, paragraph spacing, margins, alignment, warm light and dimming limits), the Rosary steps and the reading-plan builder (tick what to read, read side by side in 4, 5 or 2–10 tracks, a daily Psalm or Proverb, lengths of 1 month to 3 years or 7–3650 days, six start choices, and readings balanced by verse count) now follow the original app's own code exactly. Each value and the routine it came from is listed in **MECHANICS.md**.

## Build

```
npm install
npm run build
```

The finished site is in `dist/`. Serve that folder with any static web server, for example:

```
npx serve dist
```

Opening `dist/index.html` straight from the disk may not work, because the Bibles and books are loaded as files.

## Texts

The Bibles (BSB, JPS 1917/Weymouth, KJV with Apocrypha), commentaries (Haydock, Catena Aurea), books (Imitation of Christ, Spiritual Exercises, Catechism of St Pius X) and BSB outlines in `public/data/` come from KATHOLIKI 0.1.0 and are public domain. They are stored as small gzip files and unpacked in the browser.
