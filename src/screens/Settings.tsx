import { useEffect, useState } from 'preact/hooks';
import { DEFAULTS, resetSettings, setSettings, useSettings, type Settings } from '../store';
import { LANGUAGES, t } from '../i18n';
import { ACCENT_CHOICES } from '../theme';
import { checkNewPasscode, hashPasscode, normalise } from '../passcode';
import { hhmm, REMINDER_KINDS, showReminder, toMinutes } from '../reminders';
import { Header, Icon, nav, Row, Select, Sheet, Slider, Switch, toast } from '../ui';
import { CARD_NAMES } from './Today';
import { TAB_IDS } from '../app';
import { getCatalog, type Catalog } from '../data/loader';

type K = keyof Settings;
type Item =
  | { type: 'switch'; key: K; title: string; summary?: string; note?: string }
  | { type: 'select'; key: K; title: string; summary?: string; note?: string; options: [string, string][] }
  | { type: 'slider'; key: K; title: string; summary?: string; min: number; max: number; step?: number; unit?: string; note?: string }
  | { type: 'color'; key: K; title: string; summary?: string; note?: string }
  | { type: 'text'; key: K; title: string; summary?: string; placeholder?: string; note?: string }
  | { type: 'multi'; key: K; title: string; summary?: string; options: [string, string][]; note?: string; empty?: string }
  | { type: 'link'; title: string; summary?: string; to: string }
  | { type: 'info'; title: string; summary?: string }
  | { type: 'heading'; title: string };

const WEB_ONLY_NOTE = 'Saved with your settings; it takes effect in the Android app.';

// ---------------- groups ----------------
const GROUPS: Record<string, { title: string; from?: 'andbible'; items: Item[] }> = {
  personalise: { title: 'Personalise', items: [
    { type: 'text', key: 'userName', title: 'Your name for the welcome (optional)', placeholder: 'Jude' },
    { type: 'text', key: 'greeting', title: 'Greeting at the top (empty = none)', summary: 'e.g. “Peace be with you, Jude”' },
  ] },
  appearance: { title: 'Appearance', items: [
    { type: 'select', key: 'theme', title: 'Theme', options: [['light', 'Light'], ['sepia', 'Sepia'], ['dark', 'Dark'], ['black', 'Black (AMOLED)'], ['grey', 'Grey (e-ink, no colour)']] },
    { type: 'select', key: 'accent', title: 'Accent colour', options: ACCENT_CHOICES },
    { type: 'color', key: 'customAccent', title: 'Custom colour', summary: 'Pick any colour, or type a #hex code' },
    { type: 'color', key: 'customBackground', title: 'Background colour…', summary: 'Empty uses the theme\'s background' },
    { type: 'switch', key: 'gradient', title: 'Gradient on the top bar and tab bar' },
    { type: 'switch', key: 'gradientHeader', title: 'Gradient on the Today header' },
    { type: 'color', key: 'gradientEnd', title: 'Second gradient colour', summary: 'The gradient runs from the accent colour to this one' },
    { type: 'select', key: 'gradientAngle', title: 'Direction', options: [['TOP_BOTTOM', 'Top to bottom'], ['LEFT_RIGHT', 'Left to right'], ['TL_BR', 'Diagonal ↘'], ['TR_BL', 'Diagonal ↙']] },
    { type: 'slider', key: 'cornerRadius', title: 'Card corners', min: 0, max: 28, unit: 'px' },
    { type: 'switch', key: 'compactHome', title: 'Compact cards' },
    { type: 'switch', key: 'nightAuto', title: 'Automatic night mode', summary: 'Switches to Dark at night (not the Grey or Black themes)' },
    { type: 'select', key: 'nightFrom', title: 'Night from', options: [['19', 'From 7 pm'], ['20', 'From 8 pm'], ['21', 'From 9 pm'], ['22', 'From 10 pm'], ['23', 'From 11 pm']] },
    { type: 'select', key: 'nightTo', title: 'Night until', options: [['5', 'Until 5 am'], ['6', 'Until 6 am'], ['7', 'Until 7 am'], ['8', 'Until 8 am']] },
  ] },
  reading: { title: 'Reading options and eye comfort', items: [
    { type: 'select', key: 'fontFamily', title: 'Font', options: [['serif', 'Serif'], ['sans', 'Sans serif'], ['condensed', 'Condensed'], ['mono', 'Monospace']] },
    { type: 'slider', key: 'fontSize', title: 'Text size', min: 12, max: 34, unit: 'px' },
    { type: 'switch', key: 'boldText', title: 'Bold text' },
    { type: 'slider', key: 'letterSpacing', title: 'Letter spacing', min: 0, max: 20 },
    { type: 'slider', key: 'lineSpacing', title: 'Line spacing', min: 1, max: 2.2, step: 0.05 },
    { type: 'slider', key: 'paragraphSpacing', title: 'Space between paragraphs', min: 0, max: 32 },
    { type: 'slider', key: 'readerMargin', title: 'Side margins', min: 0, max: 64 },
    { type: 'select', key: 'textAlign', title: 'Alignment', options: [['start', 'Left'], ['justify', 'Justified'], ['center', 'Centred']] },
    { type: 'switch', key: 'verseNumbers', title: 'Verse numbers' },
    { type: 'switch', key: 'versePerLine', title: 'Each verse on its own line' },
    { type: 'switch', key: 'redLetters', title: 'Words of Jesus in red', summary: 'In Bibles that mark them (King James Version with Apocrypha)' },
    { type: 'select', key: 'outlineDepth', title: 'Outline headings', options: [['0', 'Off'], ['1', 'Main sections'], ['2', 'Sections and parts'], ['3', 'Three levels'], ['4', 'Four levels'], ['5', 'Five levels'], ['6', 'All levels']] },
    { type: 'switch', key: 'readingFullscreen', title: 'Full screen while reading (hide bars)' },
    { type: 'slider', key: 'autoScroll', title: 'Auto-scroll speed (0 = off)', min: 0, max: 10 },
    { type: 'switch', key: 'readingKeepAwake', title: 'Keep the screen on while reading' },
    { type: 'switch', key: 'volumeKeysScroll', title: 'Volume keys turn the page', summary: 'On a computer: Page Up / Page Down' },
    { type: 'slider', key: 'warmth', title: 'Warm light (blue-light filter)', min: 0, max: 80, unit: '%' },
    { type: 'slider', key: 'dimming', title: 'Extra dimming', min: 0, max: 70, unit: '%' },
    { type: 'slider', key: 'brightness', title: 'Brightness in the app (0 = follow phone)', min: 0, max: 100, unit: '%' },
    { type: 'link', title: 'Text display (AndBible)', summary: 'Footnotes, headings, scrolling, bookmarks, colours', to: 'text' },
  ] },
  bibles: { title: 'Bibles and languages', items: [
    { type: 'select', key: 'bibleId', title: 'My Bible', options: [] },
    { type: 'select', key: 'readingsBible', title: 'Choose Bible for the readings', options: [] },
    { type: 'switch', key: 'deuterocanon', title: 'Include the deuterocanonical books (Catholic Bible)' },
    { type: 'select', key: 'commentary', title: 'Commentary in the Bible tab', options: [] },
    { type: 'info', title: 'Adding Bibles', summary: 'Version 0.2.0 ships the three built-in Bibles. New Bibles you send will be added in the next version; there is room for them within the 20 MB limit.' },
  ] },
  prayer: { title: 'Prayer', items: [
    { type: 'switch', key: 'rosaryFatima', title: 'Fatima prayer after each decade' },
    { type: 'switch', key: 'rosaryLitany', title: 'Litany of Loreto at the end' },
    { type: 'switch', key: 'haptics', title: 'Vibrate on each bead' },
    { type: 'switch', key: 'prayKeepAwake', title: 'Keep the screen on while praying' },
  ] },
  reminders: { title: 'Reminders', items: [] },
  privacy: { title: 'Privacy and disguise', items: [] },
  help: { title: 'Help', items: [
    { type: 'switch', key: 'tips', title: 'Show a tip at the top of each page' },
    { type: 'switch', key: 'welcomeAnimation', title: 'Welcome animation when the app opens' },
    { type: 'link', title: 'Help and questions', to: '/help' },
  ] },

  // ---------------- from AndBible ----------------
  dictionaries: { title: 'Dictionaries', from: 'andbible', items: [
    { type: 'multi', key: 'strongsGreek', title: 'Strongs Greek dictionary', summary: 'Choose a Strongs dictionary for Greek word definitions', options: [], empty: 'No Greek dictionary is installed yet.' },
    { type: 'multi', key: 'strongsHebrew', title: 'Strongs Hebrew dictionary', summary: 'Choose a Strongs dictionary for Hebrew word definitions', options: [], empty: 'No Hebrew dictionary is installed yet.' },
    { type: 'multi', key: 'robinsonMorph', title: 'Robinson Greek morphology', summary: 'Choose a dictionary for Robinson Greek morphology definitions', options: [], empty: 'No morphology dictionary is installed yet.' },
    { type: 'multi', key: 'wordLookup', title: 'Word lookup dictionaries', summary: 'Choose dictionaries for looking up words', options: [], empty: 'No dictionaries are installed yet.' },
  ] },
  behaviour: { title: 'Application behaviour', from: 'andbible', items: [
    { type: 'switch', key: 'navigateToVerse', title: 'Navigate to verse', summary: 'Choose the verse (and chapter) when selecting a passage' },
    { type: 'switch', key: 'linksWindow', title: 'Links window', summary: 'Open links in a separate window, for quicker display of cross-references and Strongs' },
    { type: 'switch', key: 'screenKeepOn', title: 'Keep screen on', summary: 'Prevent the screen sleeping while using the app' },
    { type: 'switch', key: 'doubleTapFullscreen', title: 'Double-tap to fullscreen', summary: 'Enter fullscreen by double-tapping the text' },
    { type: 'switch', key: 'autoFullscreen', title: 'Fullscreen by scrolling', summary: 'Switch to fullscreen automatically when scrolling the text' },
    { type: 'select', key: 'toolbarButtonAction', title: 'Action for toolbar button press', summary: 'What pressing the Bible button in the Bible tab does', options: [['menu', 'Press to open the menu, hold for documents (default)'], ['next', 'Press to open the next Bible, hold to open the menu'], ['nextDocs', 'Press to open the next Bible, hold for documents']] },
    { type: 'switch', key: 'oneStepBookmarking', title: 'One-step bookmarking', summary: 'Show the bookmark button first when a verse is tapped' },
    { type: 'select', key: 'swipeMode', title: 'Action for swipe left / right gesture', summary: 'Swipe left or right to go to the next page or chapter', options: [['CHAPTER', 'Chapter'], ['PAGE', 'Page'], ['DISABLED', 'Disabled']] },
    { type: 'switch', key: 'volumeKeysScroll', title: 'Volume buttons scroll', summary: 'Use volume up/down to scroll Bible text (Page Up / Page Down on a computer)' },
    { type: 'select', key: 'nightModeSwitching', title: 'Night mode switching', summary: 'Switch to night mode manually, automatically at night, or with the device setting', options: [['manual', 'Manual'], ['automatic', 'Automatic'], ['system', 'System setting']] },
    { type: 'switch', key: 'nightMode', title: 'Night mode', summary: 'Manual night mode switch' },
  ] },
  lookfeel: { title: 'Look & feel', from: 'andbible', items: [
    { type: 'link', title: 'Global text options', summary: 'Default text display settings', to: 'text' },
    { type: 'select', key: 'language', title: 'Application language', summary: 'Select the user interface language', options: LANGUAGES.map((l) => [l.code, l.name] as [string, string]) },
    { type: 'switch', key: 'disableClickToEdit', title: 'Disable notes click-to-edit', summary: 'Require the edit button to edit notes' },
    { type: 'select', key: 'notesFormat', title: 'Format for new bookmark notes', summary: 'Text format used when creating new notes', options: [['HTML', 'Rich text (HTML)'], ['Markdown', 'Markdown']] },
    { type: 'slider', key: 'fontSizeMultiplier', title: 'Font size multiplier', min: 10, max: 500, step: 10, unit: '%' },
    { type: 'switch', key: 'hideStatusBar', title: 'Hide status bar', summary: 'Hide the phone status bar while keeping the app\'s own toolbar', note: WEB_ONLY_NOTE },
    { type: 'switch', key: 'hideButtonsFullscreen', title: 'Hide window button bar in fullscreen', summary: 'In fullscreen, hide the Bible tab\'s button bar too' },
    { type: 'switch', key: 'hideWindowButtons', title: 'Hide window buttons', summary: 'Hide the ⋮ button in the Bible tab (the menu is still under ⋮ → Bible options)' },
    { type: 'switch', key: 'hideRefOverlay', title: 'Hide Bible reference overlay', summary: 'Do not show the reference overlay in fullscreen' },
    { type: 'switch', key: 'activeWindowIndicator', title: 'Show active window indicator', summary: 'Highlight the edge of the active reading window' },
    { type: 'multi', key: 'oneTapBible', title: 'One-tap actions (Bibles)', summary: 'Which buttons show when a verse is tapped', options: [['bookmark', 'Create a new bookmark'], ['bookmarkNote', 'Create a new bookmark with a note'], ['paragraph', 'Paragraph break'], ['notes', 'My Notes'], ['share', 'Share selection'], ['compare', 'Compare'], ['speak', 'Speak'], ['memorize', 'Memorize']] },
    { type: 'multi', key: 'oneTapOther', title: 'One-tap actions (Other)', summary: 'Which buttons show when text in other documents is tapped', options: [['bookmark', 'Create a new bookmark'], ['bookmarkNote', 'Create a new bookmark with a note'], ['paragraph', 'Paragraph break'], ['speak', 'Speak']] },
  ] },
  text: { title: 'Text display (global text options)', from: 'andbible', items: [
    { type: 'heading', title: 'Font & colours' },
    { type: 'link', title: 'Colour settings', summary: 'Text and background colours and noise effect', to: 'colors' },
    { type: 'slider', key: 'fontSize', title: 'Font size', min: 12, max: 34, unit: 'px' },
    { type: 'select', key: 'fontFamily', title: 'Font family', options: [['serif', 'Serif'], ['sans', 'Sans serif'], ['condensed', 'Condensed'], ['mono', 'Monospace']] },
    { type: 'slider', key: 'lineSpacing', title: 'Line spacing', min: 1, max: 2.2, step: 0.05 },
    { type: 'switch', key: 'redLetters', title: 'Red letter', summary: 'Show words of Christ in red' },
    { type: 'heading', title: 'Text layout' },
    { type: 'slider', key: 'readerMargin', title: 'Margin size', summary: 'Left and right margin of the text', min: 0, max: 64 },
    { type: 'slider', key: 'maxTextWidth', title: 'Maximum text width', min: 400, max: 1400, step: 20, unit: 'px' },
    { type: 'slider', key: 'topMargin', title: 'Top margin', summary: 'Space at the top of the Bible text', min: 0, max: 120, unit: 'px' },
    { type: 'switch', key: 'justify', title: 'Justify-align text', summary: 'Left and right edges of the text in line' },
    { type: 'switch', key: 'hyphenation', title: 'Hyphenation', summary: 'Automatically hyphenate words, if the language is supported' },
    { type: 'switch', key: 'versePerLine', title: 'One verse per line', summary: 'Show each verse on its own line' },
    { type: 'heading', title: "Strong's & morphology" },
    { type: 'select', key: 'strongs', title: "Strong's numbers", summary: 'Links to Greek & Hebrew definitions', options: [['off', 'Off'], ['inline', 'Show inline'], ['links', 'Links only']], note: 'The built-in Bibles have no Strong\'s numbers.' },
    { type: 'switch', key: 'morph', title: 'Morphological codes', summary: "Show Robinson's Greek morphology", note: 'The built-in Bibles have no morphology codes.' },
    { type: 'switch', key: 'italicAdded', title: 'Italicize added words', summary: 'Words added by the translators in italics (King James Version)' },
    { type: 'heading', title: 'Footnotes & cross-references' },
    { type: 'switch', key: 'footnotes', title: 'Footnotes', summary: 'Show footnotes, if the document has them' },
    { type: 'switch', key: 'footnotesInline', title: 'Footnotes inline', summary: 'Show footnotes in the text instead of as links' },
    { type: 'switch', key: 'xrefs', title: 'Cross references', summary: 'Show cross references, if the document has them' },
    { type: 'switch', key: 'expandXrefs', title: 'Inline cross references', summary: 'Show cross reference text in the line instead of a pop-up' },
    { type: 'heading', title: 'Verses & headings' },
    { type: 'switch', key: 'verseNumbers', title: 'Chapter & verse numbers', summary: 'Show chapter and verse numbers' },
    { type: 'switch', key: 'sectionTitles', title: 'Section titles', summary: 'Show non-canonical section titles (book outline headings)' },
    { type: 'switch', key: 'titleScrollButton', title: 'Title scroll button', summary: 'Show a scroll-to-top button next to section titles' },
    { type: 'switch', key: 'pageNumber', title: 'Relative page number', summary: 'Show a page number overlay as current/total' },
    { type: 'heading', title: 'Page scrolling' },
    { type: 'switch', key: 'infiniteScroll', title: 'Infinite scroll', summary: 'Load the next chapters as you scroll' },
    { type: 'slider', key: 'pageScrollAmount', title: 'Page scroll amount', summary: 'How much of the page to scroll with page up/down', min: 30, max: 100, step: 5, unit: '%' },
    { type: 'switch', key: 'scrollHelperLines', title: 'Scroll helper lines', summary: 'Show a guide line where the last page ended' },
    { type: 'select', key: 'helperLineStyle', title: 'Helper line style', options: [['dashed', 'Dashed'], ['solid', 'Solid'], ['dotted', 'Dotted']] },
    { type: 'switch', key: 'pageButtons', title: 'Page scroll buttons', summary: 'Show page up/down buttons on screen' },
    { type: 'switch', key: 'ordinals', title: 'Show ordinal numbers', summary: 'Show the position of each verse in the book' },
    { type: 'switch', key: 'readingProgress', title: 'Reading progress', summary: 'Show how far through the book you are' },
    { type: 'heading', title: 'Bookmark & My Notes settings' },
    { type: 'switch', key: 'showBookmarks', title: 'Show bookmarks', summary: 'Untick to hide all bookmarks' },
    { type: 'switch', key: 'myNotesIcons', title: 'Show My Note icons', summary: 'Show an icon on verses with a note' },
    { type: 'switch', key: 'aiDocMarkers', title: 'Show AI document markers', summary: 'Markers for AI-generated pages linked to verses', note: 'KATHOLIKI has no AI documents.' },
    { type: 'multi', key: 'hiddenLabels', title: 'Hide specified labels', summary: 'Hide bookmarks marked with these labels', options: [['favourite', 'Favourite'], ['study', 'Study'], ['prayer', 'Prayer']] },
    { type: 'heading', title: 'Reading & memorization' },
    { type: 'switch', key: 'markAsReadButton', title: 'Mark as read button', summary: 'Show a button at the end of each chapter to mark it as read' },
    { type: 'switch', key: 'memorizationIndicators', title: 'Memorization indicators', summary: 'Show a coloured margin on memorized verses' },
    { type: 'switch', key: 'autoTrackReading', title: 'Auto-track reading', summary: 'Mark chapters as read when you scroll to their end' },
  ] },
  colors: { title: 'Colour settings', from: 'andbible', items: [
    { type: 'color', key: 'workspaceColor', title: 'Workspace colour' },
    { type: 'heading', title: 'Day mode' },
    { type: 'color', key: 'textColorDay', title: 'Text colour', summary: 'Empty uses the theme' },
    { type: 'color', key: 'bgColorDay', title: 'Background colour', summary: 'Empty uses the theme' },
    { type: 'slider', key: 'noiseDay', title: 'Background noise', summary: 'A little texture can be easier on the eyes', min: 0, max: 100, unit: '%' },
    { type: 'slider', key: 'bgImageOpacityDay', title: 'Background image opacity (day)', min: 0, max: 100, unit: '%' },
    { type: 'heading', title: 'Night mode' },
    { type: 'color', key: 'textColorNight', title: 'Text colour', summary: 'Empty uses the theme' },
    { type: 'color', key: 'bgColorNight', title: 'Background colour', summary: 'Empty uses the theme' },
    { type: 'slider', key: 'noiseNight', title: 'Background noise', min: 0, max: 100, unit: '%' },
    { type: 'slider', key: 'bgImageOpacityNight', title: 'Background image opacity (night)', min: 0, max: 100, unit: '%' },
  ] },
  eink: { title: 'E-ink settings', from: 'andbible', items: [
    { type: 'select', key: 'colorMode', title: 'Colour mode', summary: 'Normal, black & white, or colour e-ink', options: [['normal', 'Normal'], ['bw', 'Black & white'], ['colorEink', 'Colour e-ink']] },
    { type: 'switch', key: 'einkMode', title: 'E-ink features', summary: 'Page scroll buttons and helper lines, no animations' },
    { type: 'switch', key: 'disableAnimations', title: 'Disable animations', summary: 'No smooth scrolling or transitions' },
  ] },
  persecuted: { title: 'Settings for the persecuted', from: 'andbible', items: [
    { type: 'info', title: 'Read this first!', summary: 'The disguise hides the app behind a calculator or notepad that opens only with your passcode. It is a help for discretion, not encryption or a guarantee of safety. If you forget the passcode, clearing this site\'s data resets it (and deletes your plans and notes).' },
    { type: 'switch', key: 'discreteMode', title: 'Hide religious symbols', summary: 'Rename the app to “Calculator” in the title bar and tab' },
    { type: 'switch', key: 'showCalculator', title: 'Calculator', summary: 'Show a calculator first (works with “Hide religious symbols”)' },
    { type: 'text', key: 'calculatorPin', title: 'Calculator PIN', summary: 'PIN to enter the app when the calculator is shown (type it, then =)' },
    { type: 'link', title: 'Calculator or notepad disguise with passcode', summary: 'KATHOLIKI\'s own disguise', to: 'privacy' },
  ] },
  features: { title: 'Features', from: 'andbible', items: [
    { type: 'info', title: 'Device synchronization', summary: 'KATHOLIKI keeps everything on your device and has no account, so there is nothing to synchronize.' },
    { type: 'info', title: 'AI settings', summary: 'KATHOLIKI does not use AI services.' },
    { type: 'link', title: 'Progress & memorization', summary: 'Auto-tracking, memorization and typing practice settings', to: 'progress' },
  ] },
  progress: { title: 'Progress & memorization', from: 'andbible', items: [
    { type: 'switch', key: 'autoTrackReading', title: 'Auto-track reading', summary: 'Mark chapters as read when you scroll to their end' },
    { type: 'switch', key: 'autoMarkMemorized', title: 'Auto-mark as memorized', summary: 'Mark verses as memorized when an exercise is completed' },
    { type: 'switch', key: 'memorizeFullWords', title: 'Type full words', summary: 'Type the whole word instead of just the first letter' },
    { type: 'select', key: 'memorizeVisibility', title: 'Word visibility', summary: 'How visible untyped words are', options: [['light', 'Light'], ['dim', 'Dim'], ['hidden', 'Hidden']] },
    { type: 'switch', key: 'memorizeHeatmap', title: 'Error heatmap', summary: 'Words with more errors turn deeper red' },
    { type: 'switch', key: 'memorizeHideUsed', title: 'Hide used word buttons', summary: 'Hide word buttons once placed in word scramble' },
    { type: 'switch', key: 'memorizeIncludeRef', title: 'Include verse reference', summary: 'Add the reference (e.g. John 3:16) as the last item to memorize' },
  ] },
  advanced: { title: 'Advanced settings', from: 'andbible', items: [
    { type: 'multi', key: 'experimental', title: 'Experimental features', summary: 'Features still in development', options: [['bookmarkEdit', 'Bookmark edit actions'], ['paragraphBreak', 'Add paragraph break bookmark']] },
    { type: 'switch', key: 'bluetoothButtons', title: 'Enable Bluetooth media buttons', summary: 'Use media buttons to start/stop speaking', note: WEB_ONLY_NOTE },
    { type: 'switch', key: 'manualDocuments', title: 'Manually installed documents exist', summary: 'Use documents copied into the sword folder on the phone', note: WEB_ONLY_NOTE },
    { type: 'switch', key: 'showErrorBox', title: 'Show error box', summary: 'Show technical errors on screen (for developers)' },
    { type: 'switch', key: 'openBibleLinks', title: 'Open Bible links in KATHOLIKI', summary: 'Open supported Bible links in the app', note: WEB_ONLY_NOTE },
  ] },
};

const KATHOLIKI_MENU: [string, string, string][] = [
  ['personalise', 'personalise', 'Greeting and your name'],
  ['appearance', 'appearance', 'Theme, colour wheel, background, gradients'],
  ['language', 'language', 'Menus in English, Kiswahili, Español, Français, Italiano, Português'],
  ['tabs', 'tabs', 'Order, show or hide, first tab, position (also: hold any tab)'],
  ['today', 'todayTab', 'Choose and order the cards, greeting'],
  ['reading', 'readingOptions', 'Margins, full screen, auto-scroll, warm light, dimming, night mode'],
  ['bibles', 'biblesLanguages', 'Your Bible, deuterocanon, commentary'],
  ['prayer', 'pray', 'Rosary options, vibration, keep screen on'],
  ['reminders', 'reminders', 'Daily reminders and calendar export'],
  ['privacy', 'privacy', 'Hide the app as a calculator or notepad with a passcode'],
  ['storage', 'storage', 'How much space KATHOLIKI uses (limit 20 MB)'],
  ['help', 'help', 'Tips on each page, the welcome tour, welcome animation'],
];
const ANDBIBLE_MENU: [string, string][] = [
  ['dictionaries', 'Strongs Greek & Hebrew, morphology, word lookup'],
  ['behaviour', 'Navigate to verse, keep screen on, fullscreen, swipe, night mode'],
  ['lookfeel', 'Language, notes format, font size multiplier, window buttons, one-tap actions'],
  ['text', 'Font, layout, footnotes, headings, scrolling, bookmarks, reading'],
  ['colors', 'Text and background colours for day and night, noise'],
  ['eink', 'Colour mode, e-ink features, animations'],
  ['persecuted', 'Hide religious symbols, calculator and PIN'],
  ['features', 'Synchronization, AI, progress & memorization'],
  ['advanced', 'Experimental features and developer options'],
];

export function SettingsScreen({ route }: { route: string[] }) {
  const s = useSettings();
  const id = route[0];
  if (!id)
    return (
      <div class="page settings">
        <Header title={t('settings')} />
        <div class="list">
          {KATHOLIKI_MENU.map(([k, label, sum]) => (
            <Row title={t(label)} summary={sum} onClick={() => nav('/settings/' + k)} right={<span class="chev">›</span>} />
          ))}
          <Row title={t('about')} summary="Version 0.2.0 · public domain, privacy, licences" onClick={() => nav('/about')} right={<span class="chev">›</span>} />
        </div>
        <h3 class="grp">{t('fromAndBible')}</h3>
        <p class="muted small">New in 0.2.0: every option from the AndBible settings, in the same groups.</p>
        <div class="list">
          {ANDBIBLE_MENU.map(([k, sum]) => (
            <Row title={GROUPS[k].title} summary={sum} onClick={() => nav('/settings/' + k)} right={<span class="chev">›</span>} />
          ))}
        </div>
        <button class="btn-text center" onClick={() => { if (confirm('Reset all settings to their defaults? Plans, notes and bookmarks stay.')) { resetSettings(); toast('Settings reset'); } }}>Reset all settings</button>
      </div>
    );
  if (id === 'tabs') return <TabsSettings />;
  if (id === 'today') return <TodaySettings />;
  if (id === 'language') return <LanguageSettings />;
  if (id === 'privacy') return <PrivacySettings />;
  if (id === 'reminders') return <ReminderSettings />;
  if (id === 'storage') return <StorageSettings />;
  const g = GROUPS[id];
  if (!g) return <div class="page"><Header title={t('settings')} back="/settings" /></div>;
  return <GroupPage id={id} s={s} />;
}

function GroupPage({ id, s }: { id: string; s: Settings }) {
  const g = GROUPS[id];
  const [cat, setCat] = useState<Catalog | null>(null);
  useEffect(() => {
    if (id === 'bibles') getCatalog().then(setCat);
  }, [id]);
  const items = g.items.map((it): Item => {
    if (id === 'bibles' && cat && it.type === 'select') {
      if (it.key === 'bibleId' || it.key === 'readingsBible') return { ...it, options: cat.bibles.map((b) => [b.id, b.name] as [string, string]) };
      if (it.key === 'commentary') return { ...it, options: [['', 'None'] as [string, string], ...cat.commentaries.map((c) => [c.id, c.name] as [string, string])] };
    }
    return it;
  });
  return (
    <div class="page settings">
      <Header title={g.title} back="/settings" />
      {g.from === 'andbible' && <p class="muted small">From AndBible's settings.</p>}
      <div class="list">
        {items.map((it) => <SettingItem it={it} s={s} />)}
      </div>
      {g.items.some((i) => 'key' in i) && (
        <button class="btn-text center" onClick={() => resetSettings(g.items.filter((i) => 'key' in i).map((i) => (i as any).key))}>Reset this page</button>
      )}
    </div>
  );
}

function SettingItem({ it, s }: { it: Item; s: Settings }) {
  const [multi, setMulti] = useState(false);
  if (it.type === 'heading') return <h3 class="grp in-list">{it.title}</h3>;
  if (it.type === 'info') return <Row title={it.title} summary={it.summary} />;
  if (it.type === 'link') return <Row title={it.title} summary={it.summary} onClick={() => nav(it.to.startsWith('/') ? it.to : '/settings/' + it.to)} right={<span class="chev">›</span>} />;
  const val = s[it.key] as any;
  const set = (v: any) => setSettings({ [it.key]: v } as Partial<Settings>);
  switch (it.type) {
    case 'switch':
      return <Row title={it.title} summary={it.summary} note={it.note} onClick={() => set(!val)} right={<Switch checked={!!val} onChange={set} label={it.title} />} />;
    case 'select': {
      const numeric = typeof (DEFAULTS as any)[it.key] === 'number';
      return <Row title={it.title} summary={it.summary} note={it.note} right={<Select label={it.title} value={String(val)} onChange={(v) => set(numeric ? +v : v)} options={it.options.map(([v, l]) => ({ value: v, label: l }))} />} />;
    }
    case 'slider':
      return <Row title={it.title} summary={it.summary} note={it.note}><Slider value={val} min={it.min} max={it.max} step={it.step} unit={it.unit} onChange={set} /></Row>;
    case 'color':
      return (
        <Row title={it.title} summary={it.summary} note={it.note} right={
          <span class="color-pick">
            <input type="color" aria-label={it.title} value={val || '#ffffff'} onInput={(e) => set((e.target as HTMLInputElement).value)} />
            <input class="hex" value={val} placeholder="#RRGGBB" onChange={(e) => { const v = (e.target as HTMLInputElement).value.trim(); if (!v || /^#[0-9a-f]{6}$/i.test(v)) set(v); }} />
            {val && (DEFAULTS as any)[it.key] === '' && <button class="btn-text small" onClick={() => set('')}>Reset</button>}
          </span>
        } />
      );
    case 'text':
      return <Row title={it.title} summary={it.summary} note={it.note}><input class="text-input" value={val} placeholder={it.placeholder} onInput={(e) => set((e.target as HTMLInputElement).value)} /></Row>;
    case 'multi': {
      const arr = (val as string[]) || [];
      const sum = it.options.length ? (arr.length ? it.options.filter(([v]) => arr.includes(v)).map(([, l]) => l).join(', ') : 'None') : it.empty || 'None';
      return (
        <>
          <Row title={it.title} summary={it.summary} note={sum} onClick={() => setMulti(true)} right={<span class="chev">›</span>} />
          <Sheet open={multi} onClose={() => setMulti(false)} title={it.title}>
            {it.options.length === 0 && <p class="muted">{it.empty} Built-in texts don't include Strong's dictionaries; they can be added with new Bible modules in a later version.</p>}
            {it.options.map(([v, l]) => (
              <Row title={l} onClick={() => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])} right={<Switch checked={arr.includes(v)} onChange={(on) => set(on ? [...arr, v] : arr.filter((x) => x !== v))} />} />
            ))}
          </Sheet>
        </>
      );
    }
  }
}

function TabsSettings() {
  const s = useSettings();
  const order = [...s.tabOrder.filter((x) => TAB_IDS.includes(x)), ...TAB_IDS.filter((x) => !s.tabOrder.includes(x))];
  const move = (i: number, d: number) => {
    const o = [...order];
    const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    setSettings({ tabOrder: o });
  };
  return (
    <div class="page settings">
      <Header title={t('tabs')} back="/settings" />
      <p class="muted small">Use ▲ ▼ to reorder and the switch to show or hide a tab. Hidden tabs move to ⋮ (More). Settings is always in the top bar. Tip: press and hold any tab to come here.</p>
      <div class="list">
        {order.map((id, i) => (
          <Row title={t(id)} right={
            <span class="tab-edit">
              <button class="icon-btn small" aria-label="Move up" onClick={() => move(i, -1)}>▲</button>
              <button class="icon-btn small" aria-label="Move down" onClick={() => move(i, 1)}>▼</button>
              <Switch checked={!s.hiddenTabs.includes(id)} label={t('show')} onChange={(v) => setSettings({ hiddenTabs: v ? s.hiddenTabs.filter((x) => x !== id) : [...s.hiddenTabs, id] })} />
            </span>
          }><span class="tab-ic"><Icon name={id} size={18} /></span></Row>
        ))}
      </div>
      <div class="list">
        <Row title={t('firstTab')} right={<Select value={s.startTab} onChange={(v) => setSettings({ startTab: v })} options={order.map((id) => ({ value: id, label: t(id) }))} />} />
        <Row title="Tab bar position" right={<Select value={s.tabPosition} onChange={(v) => setSettings({ tabPosition: v as any })} options={[{ value: 'bottom', label: 'Bottom' }, { value: 'top', label: 'Top' }]} />} />
        <Row title="Show tab names" right={<Switch checked={s.tabLabels} onChange={(v) => setSettings({ tabLabels: v })} />} />
      </div>
      <button class="btn-outline block" onClick={() => setSettings({ tabOrder: [...DEFAULTS.tabOrder], hiddenTabs: [...DEFAULTS.hiddenTabs], startTab: 'today' })}>{t('resetTabs')}</button>
      <p class="hint">New users start with four tabs: Today, Daily readings, Bible and Pray.</p>
    </div>
  );
}

function TodaySettings() {
  const s = useSettings();
  const order = [...s.homeCards, ...Object.keys(CARD_NAMES).filter((c) => !s.homeCards.includes(c))];
  const move = (i: number, d: number) => {
    const o = [...order];
    const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    setSettings({ homeCards: o });
  };
  return (
    <div class="page settings">
      <Header title={t('todayTab')} back="/settings" />
      <p class="muted small">Choose what the Today tab shows and in which order. Press and hold a card on the Today tab to come here.</p>
      <div class="list">
        {order.map((c, i) => (
          <Row title={CARD_NAMES[c]} right={
            <span class="tab-edit">
              <button class="icon-btn small" aria-label="Move up" onClick={() => move(i, -1)}>▲</button>
              <button class="icon-btn small" aria-label="Move down" onClick={() => move(i, 1)}>▼</button>
              <Switch checked={!s.hiddenCards.includes(c)} onChange={(v) => setSettings({ hiddenCards: v ? s.hiddenCards.filter((x) => x !== c) : [...s.hiddenCards, c] })} />
            </span>
          } />
        ))}
      </div>
      <div class="list">
        <Row title="Greeting at the top (empty = none)"><input class="text-input" value={s.greeting} onInput={(e) => setSettings({ greeting: (e.target as HTMLInputElement).value })} /></Row>
        <Row title="Your name for the welcome (optional)"><input class="text-input" value={s.userName} onInput={(e) => setSettings({ userName: (e.target as HTMLInputElement).value })} /></Row>
        <Row title="Compact cards" right={<Switch checked={s.compactHome} onChange={(v) => setSettings({ compactHome: v })} />} />
      </div>
    </div>
  );
}

function LanguageSettings() {
  const s = useSettings();
  return (
    <div class="page settings">
      <Header title={t('language')} back="/settings" />
      <div class="list">
        {LANGUAGES.map((l) => (
          <Row title={l.name} summary={l.english} onClick={() => setSettings({ language: l.code })} right={s.language === l.code ? <b class="accent">✓</b> : null} />
        ))}
      </div>
      <p class="hint">Menus and main labels follow this language. Prayers, Bibles and longer help texts stay in English.</p>
    </div>
  );
}

function PrivacySettings() {
  const s = useSettings();
  const [kind, setKind] = useState<'calculator' | 'notepad'>(s.disguise === 'notepad' ? 'notepad' : 'calculator');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [err, setErr] = useState('');
  const save = async () => {
    // Ld/j1;->onClick: compare first (trimmed, lower-case), then check length / digits.
    if (normalise(a) !== normalise(b)) return setErr('The two entries differ. Try again.');
    const bad = checkNewPasscode(a, kind === 'calculator');
    if (bad) return setErr(bad);
    setSettings({ disguise: kind, passcodeHash: await hashPasscode(a) });
    sessionStorage.setItem('katholiki.unlocked', '1');
    setA(''); setB(''); setErr('');
    toast(`Your new passcode is set. The app now appears as “${kind === 'notepad' ? 'Notes' : 'Calculator'}”.`);
  };
  return (
    <div class="page settings">
      <Header title={t('privacy')} back="/settings" />
      <div class="list">
        <Row title="Disguise" summary={s.disguise === 'none' ? 'KATHOLIKI (no disguise)' : `Disguise on: ${s.disguise === 'notepad' ? 'Notes' : 'Calculator'}`} />
        <Row title="Neutral notifications (no religious words)" right={<Switch checked={s.neutralNotifications} onChange={(v) => setSettings({ neutralNotifications: v })} />} />
        <Row title="Hide content in recent apps and block screenshots" note="Browsers can't block screenshots; in the Android app this works fully." right={<Switch checked={s.secureScreen} onChange={(v) => setSettings({ secureScreen: v })} />} />
      </div>
      <h3 class="grp">Make KATHOLIKI look like a calculator or notepad</h3>
      <p class="muted small">For places where faith must be kept private, KATHOLIKI can look like an ordinary calculator or notepad. It opens only after you enter your passcode:</p>
      <ul class="bullets small"><li>Calculator: type your number code, then press =.</li><li>Notepad: type your passphrase in the search box and press Search.</li></ul>
      <div class="seg">
        <button class={kind === 'calculator' ? 'on' : ''} onClick={() => setKind('calculator')}>Calculator</button>
        <button class={kind === 'notepad' ? 'on' : ''} onClick={() => setKind('notepad')}>Notepad</button>
      </div>
      <label class="field"><span>{kind === 'calculator' ? 'Number code (4+ digits)' : 'Passphrase (4+ characters)'}</span><input type="password" inputMode={kind === 'calculator' ? 'numeric' : 'text'} value={a} onInput={(e) => setA((e.target as HTMLInputElement).value)} /></label>
      <label class="field"><span>Again</span><input type="password" inputMode={kind === 'calculator' ? 'numeric' : 'text'} value={b} onInput={(e) => setB((e.target as HTMLInputElement).value)} /></label>
      {err && <p class="error">{err}</p>}
      <button class="btn block" onClick={save}>{s.disguise === 'none' ? 'Set passcode' : 'Change passcode'}</button>
      {s.disguise !== 'none' && <button class="btn-outline block" onClick={() => setSettings({ disguise: 'none', passcodeHash: '' })}>Turn disguise off</button>}
      <p class="hint">Write the passcode down somewhere safe. If you forget it, clear this site's data in your browser settings (this also deletes your plans). The passcode is stored only as a scrambled hash. Disguise hides the app; it does not encrypt your device.</p>
    </div>
  );
}

function ReminderSettings() {
  const s = useSettings();
  const [time, setTime] = useState('07:00');
  const [label, setLabel] = useState('Morning prayer');
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  const ask = async () => {
    if (typeof Notification === 'undefined') { toast('Notifications are not available in this browser'); return false; }
    const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    setPerm(p);
    if (p !== 'granted') toast('Notifications are blocked for this site');
    return p === 'granted';
  };
  const test = async () => {
    if (await ask()) {
      const kind = s.reminderKinds[0] || 'night';
      if (!(await showReminder(kind, { title: 'Reminder', body: 'You have a reminder.' }))) toast('Nothing to remind you of right now');
    }
  };
  const toggle = async (id: string, on: boolean) => {
    if (on) await ask();
    setSettings({ reminderKinds: on ? [...s.reminderKinds.filter((x) => x !== id), id] : s.reminderKinds.filter((x) => x !== id) });
  };
  return (
    <div class="page settings">
      <Header title={t('reminders')} back="/settings" />
      <div class="list">
        {REMINDER_KINDS.map((k) => {
          const on = s.reminderKinds.includes(k.id);
          const m = s.reminderTimes[k.id] ?? k.minutes;
          return (
            <Row
              title={k.title}
              summary={on ? `Every day at ${hhmm(m)}` : 'Off'}
              right={
                <span class="field-row" style="margin:0;gap:8px">
                  {on && <input type="time" value={hhmm(m)} onInput={(e) => setSettings({ reminderTimes: { ...s.reminderTimes, [k.id]: toMinutes((e.target as HTMLInputElement).value) } })} />}
                  <Switch checked={on} onChange={(v) => toggle(k.id, v)} />
                </span>
              }
            />
          );
        })}
      </div>
      <h3 class="grp">Your own reminders</h3>
      <div class="list">
        {s.reminders.length === 0 && <Row title="No reminder" />}
        {s.reminders.map((r) => (
          <Row title={`⏰ ${r.time} · ${r.label}`} right={<button class="btn-text small" onClick={() => setSettings({ reminders: s.reminders.filter((x) => x.id !== r.id) })}>Remove</button>} />
        ))}
      </div>
      <div class="field-row">
        <input type="time" value={time} onInput={(e) => setTime((e.target as HTMLInputElement).value)} />
        <input class="text-input" value={label} onInput={(e) => setLabel((e.target as HTMLInputElement).value)} />
        <button class="btn" onClick={() => setSettings({ reminders: [...s.reminders, { id: 'r' + Date.now(), time, label }] })}>+ Add</button>
      </div>
      <div class="list">
        <Row title="Send a test reminder" summary={`Notifications: ${perm}`} onClick={test} />
        <Row title="Neutral notifications (no religious words)" right={<Switch checked={s.neutralNotifications} onChange={(v) => setSettings({ neutralNotifications: v })} />} />
        <Row title="Fasting timetables and calendar export" onClick={() => nav('/fasting')} right={<span class="chev">›</span>} />
      </div>
      <p class="hint">A website can only remind you while it is open in a tab. For reminders when it is closed, export plans or fast days to your calendar, or use the Android app.</p>
    </div>
  );
}

function StorageSettings() {
  const [usage, setUsage] = useState<{ used?: number; local: number }>({ local: 0 });
  useEffect(() => {
    let local = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith('katholiki.')) local += (localStorage.getItem(k) || '').length * 2;
    }
    if (navigator.storage?.estimate) navigator.storage.estimate().then((e) => setUsage({ used: e.usage, local }));
    else setUsage({ local });
  }, []);
  const LIMIT = 20 * 1024 * 1024;
  const APP = (window as any).__katholikiSize || 0;
  const mb = (n: number) => (n / 1024 / 1024).toFixed(2) + ' MB';
  return (
    <div class="page settings">
      <Header title={t('storage')} back="/settings" />
      <div class="list">
        <Row title="App and built-in texts" summary={APP ? `${mb(APP)} of 20 MB` : 'Under 20 MB (checked every time the app is built)'}>
          {APP > 0 && <div class="progress"><span style={{ width: Math.min(100, (APP / LIMIT) * 100) + '%' }} /></div>}
        </Row>
        <Row title="Your data (settings, plans, notes, bookmarks)" summary={mb(usage.local)} />
        {usage.used !== undefined && <Row title="Stored by this browser for KATHOLIKI" summary={mb(usage.used)} />}
      </div>
      <p class="hint">Version 0.2.0 keeps everything — three Bibles, two commentaries, three books, all prayers and every setting — under the 20 MB limit. The build stops if it ever goes over.</p>
      <button class="btn-outline block danger" onClick={() => { if (confirm('Delete all your plans, notes, bookmarks and settings?')) { Object.keys(localStorage).filter((k) => k.startsWith('katholiki.')).forEach((k) => localStorage.removeItem(k)); location.reload(); } }}>Delete my data</button>
    </div>
  );
}
