/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.ui

import android.os.Build
import android.view.View
import com.nsp.katholiki.core.I18n
import com.nsp.katholiki.core.Marks
import com.nsp.katholiki.data.Settings
import com.nsp.katholiki.data.VERSE_ACTIONS
import java.io.File

/**
 * The settings groups added in 0.2.0. Each item is wired to something the app really does; options
 * that KATHOLIKI cannot honour (Strong's numbers, footnotes, sync, AI…) are left out on purpose.
 */
sealed class SettingItem {
    /** Saved keys, for "Reset this page". */
    open val keys: List<String> = emptyList()

    class Heading(val title: String) : SettingItem()
    class Info(val title: String, val summary: String) : SettingItem()
    class Link(val title: String, val summary: String?, val open: (MainActivity) -> Unit) : SettingItem()
    class Switch(val title: String, val summary: String?, val key: String, val get: (Settings) -> Boolean, val set: (Settings, Boolean) -> Unit, val restart: Boolean = false) : SettingItem() {
        override val keys get() = listOf(key)
    }
    class Choice(val title: String, val summary: String?, val key: String, val options: List<Pair<String, String>>, val get: (Settings) -> String, val set: (Settings, String) -> Unit, val restart: Boolean = false) : SettingItem() {
        override val keys get() = listOf(key)
    }
    class Slider(val title: String, val key: String, val min: Int, val max: Int, val format: (Int) -> String, val get: (Settings) -> Int, val set: (Settings, Int) -> Unit) : SettingItem() {
        override val keys get() = listOf(key)
    }
    class Colour(val title: String, val key: String, val get: (Settings) -> Int, val set: (Settings, Int) -> Unit) : SettingItem() {
        override val keys get() = listOf(key)
    }
    class Text(val title: String, val key: String, val get: (Settings) -> String, val set: (Settings, String) -> Unit) : SettingItem() {
        override val keys get() = listOf(key)
    }
    class Multi(val title: String, val summary: String, val key: String, val options: (MainActivity) -> List<Pair<String, String>>, val empty: String,
                val get: (Settings) -> Set<String>, val set: (Settings, Set<String>) -> Unit) : SettingItem() {
        override val keys get() = listOf(key)
    }
}

object SettingsGroups {
    data class Group(val id: String, val title: (Settings) -> String, val summary: String, val items: (MainActivity) -> List<SettingItem>)

    private val ACTION_NAMES = mapOf("bookmark" to "★ Bookmark", "bookmarkNote" to "✎ Bookmark with a note", "notes" to "✎ My note", "share" to "Share",
        "compare" to "Compare translations", "speak" to "🔊 Speak", "memorize" to "Memorize", "lookup" to "Look up a word (needs a dictionary)")

    private fun onOff(title: String, summary: String?, key: String, get: (Settings) -> Boolean, set: (Settings, Boolean) -> Unit, restart: Boolean = false) =
        SettingItem.Switch(title, summary, key, get, set, restart)

    /** KATHOLIKI's own groups that the native app lacked before 0.2.0. */
    val personalise = Group("personalise", { it.t("personalise") }, "Your name and the greeting") { _ ->
        listOf(
            SettingItem.Text("Your name for the welcome (optional)", "userName", { it.userName }, { s, v -> s.userName = v }),
            SettingItem.Text("Greeting at the top of Today (empty = none)", "greeting", { it.greeting }, { s, v -> s.greeting = v }),
        )
    }

    val prayer = Group("prayer", { it.t("pray") }, "Rosary options, vibration, keep the screen on") { _ ->
        listOf(
            onOff("Fatima prayer after each decade", null, "rosaryFatima", { it.rosaryFatima }, { s, v -> s.rosaryFatima = v }),
            onOff("Litany of Loreto at the end of the Rosary", null, "rosaryLitany", { it.rosaryLitany }, { s, v -> s.rosaryLitany = v }),
            onOff("Vibrate on each bead", null, "haptics", { it.haptics }, { s, v -> s.haptics = v }),
            onOff("Keep the screen on while praying the Rosary", null, "keepScreenOn", { it.keepScreenOn }, { s, v -> s.keepScreenOn = v }),
        )
    }

    /** The study groups (the same groups as the web version). */
    val dictionaries = Group("dictionaries", { "Dictionaries" }, "Which dictionaries “Look up a word” uses") { _ ->
        listOf(
            SettingItem.Multi("Word lookup dictionaries", "When you tap a verse and choose “Look up a word”. None ticked = all of them.", "lookupDictionaries",
                { m -> m.library.items().filter { it.shelf == "dictionary" }.map { it.id to it.title } },
                "No dictionaries yet. Download one from CrossWire (Settings → Download more): it appears here.",
                { it.lookupDictionaries }, { s, v -> s.lookupDictionaries = v }),
        )
    }

    val behaviour = Group("behaviour", { "Application behaviour" }, "Verse choosing, screen, full screen, swipes, night mode") { _ ->
        listOf(
            onOff("Navigate to verse", "After choosing a book, choose the chapter and the verse too", "navigateToVerse", { it.navigateToVerse }, { s, v -> s.navigateToVerse = v }),
            onOff("Keep screen on", "The screen does not sleep while KATHOLIKI is open", "screenKeepOn", { it.screenKeepOn }, { s, v -> s.screenKeepOn = v }, restart = true),
            onOff("Double-tap for full screen", "Double-tap the Bible text to hide or bring back the bars", "doubleTapFullscreen", { it.doubleTapFullscreen }, { s, v -> s.doubleTapFullscreen = v }),
            onOff("Full screen when scrolling", "Scrolling down the Bible text hides the bars (double-tap or Back brings them back)", "autoFullscreen", { it.autoFullscreen }, { s, v -> s.autoFullscreen = v }),
            SettingItem.Choice("Bible button", "The Bible name in the Bible tab's bar", "bibleButtonAction",
                listOf("menu" to "Tap: choose a Bible · hold: Bible menu", "next" to "Tap: next Bible · hold: choose a Bible"), { it.bibleButtonAction }, { s, v -> s.bibleButtonAction = v }),
            onOff("One-step bookmarking", "When you tap a verse, Bookmark comes first and saves at once, without asking for a label", "oneStepBookmarking", { it.oneStepBookmarking }, { s, v -> s.oneStepBookmarking = v }),
            SettingItem.Choice("Swipe left or right on the Bible text", null, "swipeMode",
                listOf("CHAPTER" to "Next or previous chapter", "PAGE" to "Next or previous page", "DISABLED" to "Nothing"), { it.swipeMode }, { s, v -> s.swipeMode = v }),
            onOff("Volume keys turn the page", "In the Bible and other reading pages", "volumeKeysScroll", { it.volumeKeysScroll }, { s, v -> s.volumeKeysScroll = v }),
            SettingItem.Choice("Night mode switching", "Night mode uses the Dark theme (Grey and Black stay as they are)", "nightSwitching",
                listOf("manual" to "Manual (the switch below)", "automatic" to "Automatic, 9 pm to 6 am", "system" to "Follow the phone's dark setting"),
                { s -> if (s.nightSystem) "system" else if (s.nightFrom >= 0) "automatic" else "manual" },
                { s, v ->
                    s.nightSystem = v == "system"
                    if (v == "automatic") { if (s.nightFrom < 0) { s.nightFrom = 21 * 60; s.nightTo = 6 * 60 } } else s.nightFrom = -1
                }, restart = true),
            onOff("Night mode", "Switch night mode on now", "nightMode", { it.nightMode }, { s, v -> s.nightMode = v }, restart = true),
        )
    }

    val lookfeel = Group("lookfeel", { "Look & feel" }, "Language, notes, Bible text size, bars, verse buttons") { _ ->
        listOf(
            SettingItem.Link("Text display", "Headings, scrolling, bookmarks, reading progress", { m -> m.push(SettingsGroupScreen(m, "text")) }),
            SettingItem.Choice("Application language", "Menus and main labels", "language", I18n.LANGUAGES.map { it.code to it.name }, { it.language }, { s, v -> s.language = v }, restart = true),
            onOff("Notes open only from their menu", "In Bookmarks & notes a tap opens the verse; hold an entry to edit its note", "disableClickToEdit", { it.disableClickToEdit }, { s, v -> s.disableClickToEdit = v }),
            SettingItem.Slider("Bible text size", "fontSizeMultiplier", 50, 300, { "$it%" }, { it.fontSizeMultiplier }, { s, v -> s.fontSizeMultiplier = v }),
            onOff("Hide the phone's status bar", "The app's own top bar stays", "hideStatusBar", { it.hideStatusBar }, { s, v -> s.hideStatusBar = v }, restart = true),
            onOff("Hide the Bible's bar in full screen", "The book, chapter and Bible buttons hide with the other bars", "hideBibleBarFullscreen", { it.hideBibleBarFullscreen }, { s, v -> s.hideBibleBarFullscreen = v }),
            onOff("Hide the ⋮ button in the Bible's bar", "The Bible menu is still under More ⋮ below the text and in the top bar's ⋮", "hideBibleMenuButton", { it.hideBibleMenuButton }, { s, v -> s.hideBibleMenuButton = v }),
            onOff("Hide the reference in full screen", "Otherwise the book and chapter show in a small label at the top", "hideRefOverlay", { it.hideRefOverlay }, { s, v -> s.hideRefOverlay = v }),
            SettingItem.Multi("Verse buttons", "What you can do when you tap a verse (Copy is always there)", "verseActions",
                { VERSE_ACTIONS.map { it to (ACTION_NAMES[it] ?: it) } }, "", { it.verseActions.toSet() }, { s, v -> s.verseActions = v.toList() }),
        )
    }

    val text = Group("text", { "Text display" }, "Font, layout, headings, scrolling, bookmarks, reading") { _ ->
        val depths = listOf("Off", "Main sections", "Sections and parts", "Three levels", "Four levels", "Five levels", "All levels")
        listOfNotNull(
            SettingItem.Heading("Text"),
            SettingItem.Link("Font, size, spacing, margins and eye comfort", null, { m -> readingOptions(m, bible = true) }),
            onOff("Words of Jesus in red", "In Bibles that mark them (King James Version)", "redLetters", { it.redLetters }, { s, v -> s.redLetters = v }),
            onOff("Added words in italics", "Words the translators added, in Bibles that mark them (King James Version)", "italicAdded", { it.italicAdded }, { s, v -> s.italicAdded = v }),
            onOff("Verse numbers", null, "verseNumbers", { it.verseNumbers }, { s, v -> s.verseNumbers = v }),
            onOff("Each verse on its own line", null, "versePerLine", { it.versePerLine }, { s, v -> s.versePerLine = v }),
            SettingItem.Choice("Section headings (book outline)", null, "outlineDepth", depths.mapIndexed { i, d -> i.toString() to d }, { it.outlineDepth.toString() }, { s, v -> s.outlineDepth = v.toInt() }),
            SettingItem.Slider("Space above the Bible text", "topMargin", 0, 120, { "$it dp" }, { it.topMargin }, { s, v -> s.topMargin = v }),
            SettingItem.Slider("Widest text line (0 = whole width)", "maxTextWidth", 0, 1400, { if (it == 0) "whole width" else "$it dp" }, { it.maxTextWidth }, { s, v -> s.maxTextWidth = v }),
            if (Build.VERSION.SDK_INT >= 23) onOff("Hyphenation", "Break long words at the end of a line", "hyphenation", { it.hyphenation }, { s, v -> s.hyphenation = v }) else null,
            SettingItem.Heading("Page scrolling"),
            SettingItem.Slider("Page scroll amount", "pageScrollAmount", 30, 100, { "$it%" }, { it.pageScrollAmount }, { s, v -> s.pageScrollAmount = v }),
            onOff("Page buttons on screen", "▲ ▼ buttons at the side of reading pages", "pageButtons", { it.pageButtons }, { s, v -> s.pageButtons = v }),
            onOff("Reading progress", "Chapter number and how far through the book you are", "readingProgress", { it.readingProgress }, { s, v -> s.readingProgress = v }),
            SettingItem.Heading("Bookmarks & notes"),
            onOff("Show bookmarks", "Bookmarked verses are tinted and marked ★", "showBookmarks", { it.showBookmarks }, { s, v -> s.showBookmarks = v }),
            onOff("Show note icons", "A ✎ after verses with a note", "myNotesIcons", { it.myNotesIcons }, { s, v -> s.myNotesIcons = v }),
            SettingItem.Multi("Hide bookmarks with these labels", "They stay in Bookmarks & notes", "hiddenLabels", { Marks.LABELS }, "", { it.hiddenLabels }, { s, v -> s.hiddenLabels = v }),
            SettingItem.Heading("Reading & memorization"),
            onOff("“Mark as read” button", "At the end of each chapter; read chapters get ✓ in the chapter list", "markAsReadButton", { it.markAsReadButton }, { s, v -> s.markAsReadButton = v }),
            onOff("Mark chapters read automatically", "When you scroll to the end of a chapter", "autoTrackReading", { it.autoTrackReading }, { s, v -> s.autoTrackReading = v }),
            onOff("Mark memorized verses", "A ✓ before verses you have memorized", "memorizationIndicators", { it.memorizationIndicators }, { s, v -> s.memorizationIndicators = v }),
        )
    }

    val colors = Group("colors", { "Colour settings" }, "Bible text and background colours for day and night") { _ ->
        listOf(
            SettingItem.Heading("Day"),
            SettingItem.Colour("Text colour", "textColorDay", { it.textColorDay }, { s, v -> s.textColorDay = v }),
            SettingItem.Colour("Background colour", "bgColorDay", { it.bgColorDay }, { s, v -> s.bgColorDay = v }),
            SettingItem.Heading("Night (dark themes)"),
            SettingItem.Colour("Text colour", "textColorNight", { it.textColorNight }, { s, v -> s.textColorNight = v }),
            SettingItem.Colour("Background colour", "bgColorNight", { it.bgColorNight }, { s, v -> s.bgColorNight = v }),
            SettingItem.Info("Tip", "Hold a colour to go back to the theme's colour. The app's own colours are in Settings → Colours."),
        )
    }

    val eink = Group("eink", { "E-ink" }, "Black & white, animations") { _ ->
        listOf(
            SettingItem.Choice("Colour mode", "Black & white uses the Grey theme everywhere", "colorMode", listOf("normal" to "Normal", "bw" to "Black & white"), { it.colorMode }, { s, v -> s.colorMode = v }, restart = true),
            onOff("No animations", "No welcome animation and no smooth scrolling (better on e-ink screens)", "disableAnimations", { it.disableAnimations }, { s, v -> s.disableAnimations = v }),
            SettingItem.Link("Page buttons and scroll amount", "In Text display", { m -> m.push(SettingsGroupScreen(m, "text")) }),
        )
    }

    val persecuted = Group("persecuted", { "Settings for the persecuted" }, "Disguise as a calculator or notepad, screenshots, notifications") { _ ->
        listOf(
            SettingItem.Info("Please read", "The disguise makes KATHOLIKI look like a calculator or a notepad that opens only with your passcode. It helps with discretion; it is not encryption and cannot promise safety. If you forget the passcode, clearing the app's data resets it and deletes your plans, notes and bookmarks."),
            SettingItem.Link("Calculator or notepad disguise with passcode", null, { m -> m.push(PrivacyScreen(m)) }),
            onOff("Hide content in recent apps and block screenshots", null, "secureScreen", { it.secureScreen }, { s, v -> s.secureScreen = v }, restart = true),
            onOff("Neutral notifications (no religious words)", null, "neutralNotifications", { it.neutralNotifications }, { s, v -> s.neutralNotifications = v }),
        )
    }

    val progress = Group("progress", { "Progress & memorization" }, "Reading tracking and memorizing exercises") { _ ->
        listOf(
            onOff("Mark chapters read automatically", "When you scroll to the end of a chapter", "autoTrackReading", { it.autoTrackReading }, { s, v -> s.autoTrackReading = v }),
            onOff("Mark as memorized when finished", "Finishing an exercise marks the verse memorized", "autoMarkMemorized", { it.autoMarkMemorized }, { s, v -> s.autoMarkMemorized = v }),
            onOff("Type whole words", "Instead of only the first letter of each word", "memorizeFullWords", { it.memorizeFullWords }, { s, v -> s.memorizeFullWords = v }),
            SettingItem.Choice("Words not typed yet", null, "memorizeVisibility", listOf("light" to "Faint", "dim" to "Very faint", "hidden" to "Hidden (blanks)"), { it.memorizeVisibility }, { s, v -> s.memorizeVisibility = v }),
            onOff("Error heatmap", "Words you get wrong more often turn a deeper red", "memorizeHeatmap", { it.memorizeHeatmap }, { s, v -> s.memorizeHeatmap = v }),
            onOff("Hide used words in the scramble", "Words you have placed disappear", "memorizeHideUsed", { it.memorizeHideUsed }, { s, v -> s.memorizeHideUsed = v }),
            onOff("Include the reference", "Memorize the reference (e.g. John 3:16) as the last word", "memorizeIncludeRef", { it.memorizeIncludeRef }, { s, v -> s.memorizeIncludeRef = v }),
        )
    }

    val advanced = Group("advanced", { "Advanced" }, "For developers") { _ ->
        listOf(onOff("Show error details", "If a page fails, show the technical details on screen", "showErrorBox", { it.showErrorBox }, { s, v -> s.showErrorBox = v }))
    }

    val study = listOf(dictionaries, behaviour, lookfeel, text, colors, eink, persecuted, progress, advanced)
    val all = listOf(personalise, prayer) + study

    fun byId(id: String) = all.firstOrNull { it.id == id }
}

/** One settings group page. */
class SettingsGroupScreen(m: MainActivity, private val id: String) : Screen(m) {
    private val group = SettingsGroups.byId(id)
    override val title get() = group?.title?.invoke(settings) ?: ui.t("settings")
    override val tab = 5

    override fun build(): View {
        val col = ui.column()
        val g = group ?: return col
        val items = g.items(m)
        items.forEach { col.addView(view(it)) }
        val keys = items.flatMap { it.keys }.filter { it != "nightSwitching" } + if (items.any { it.keys.contains("nightSwitching") }) listOf("nightSystem", "nightFrom", "nightTo") else emptyList()
        if (keys.isNotEmpty()) col.addView(ui.button("Reset this page", primary = false) {
            ui.dialog().setMessage("Reset the settings on this page to their defaults?").setPositiveButton("Reset") { _, _ -> settings.reset(keys); m.restart() }
                .setNegativeButton(ui.t("cancel"), null).show()
        })
        return ui.scroll(col)
    }

    private fun view(it: SettingItem): View = when (it) {
        is SettingItem.Heading -> ui.heading(it.title)
        is SettingItem.Info -> ui.column(0).apply { addView(ui.text(it.title, ui.textSp - 1, ui.p.text, bold = true)); addView(ui.sub(it.summary)); setPadding(ui.dp(4), ui.dp(8), ui.dp(4), ui.dp(8)) }
        is SettingItem.Link -> ui.item(it.title, it.summary) { it.open(m) }
        is SettingItem.Switch -> ui.column(0).apply {
            addView(ui.check(it.title, it.get(settings)) { v -> it.set(settings, v); if (it.restart) m.restart() })
            it.summary?.let { s -> addView(ui.sub(s).apply { setPadding(ui.dp(40), 0, 0, ui.dp(6)) }) }
        }
        is SettingItem.Choice -> ui.column(0).apply {
            val cur = it.get(settings)
            addView(ui.choice(it.title, it.options.map { o -> o.second }, it.options.indexOfFirst { o -> o.first == cur }.coerceAtLeast(0)) { i ->
                it.set(settings, it.options[i].first); if (it.restart) m.restart()
            })
            it.summary?.let { s -> addView(ui.sub(s).apply { setPadding(ui.dp(12), 0, 0, ui.dp(6)) }) }
        }
        is SettingItem.Slider -> ui.slider(it.title, it.min, it.max, it.get(settings).coerceIn(it.min, it.max), it.format) { v -> it.set(settings, v) }
        is SettingItem.Colour -> {
            val c = it.get(settings)
            ui.item(it.title, if (c == 0) "From the theme" else String.format("#%06X", c and 0xFFFFFF)) {
                ui.pickColor(it.title, if (c != 0) c else ui.p.text) { v -> it.set(settings, v); m.refresh() }
            }.apply {
                if (c != 0) setBackgroundColor(Ui.withAlpha(c, 60))
                setOnLongClickListener { _ -> it.set(settings, 0); m.refresh(); true }
            }
        }
        is SettingItem.Text -> ui.column(0).apply {
            addView(ui.text(it.title, ui.textSp - 2, ui.p.text))
            addView(ui.input(it.title, it.get(settings)).apply { addTextChangedListener(watch { v -> it.set(settings, v) }) })
        }
        is SettingItem.Multi -> {
            val opts = it.options(m)
            val cur = it.get(settings)
            val summary = if (opts.isEmpty()) it.empty else opts.filter { o -> o.first in cur }.joinToString(", ") { o -> o.second }.ifEmpty { "None ticked" }
            ui.item(it.title, "${it.summary}\n$summary") {
                if (opts.isEmpty()) { ui.alert(it.title, it.empty); return@item }
                val checked = BooleanArray(opts.size) { i -> opts[i].first in cur }
                ui.dialog().setTitle(it.title).setMultiChoiceItems(opts.map { o -> o.second }.toTypedArray(), checked) { _, i, on -> checked[i] = on }
                    .setPositiveButton(ui.t("save")) { _, _ -> it.set(settings, opts.filterIndexed { i, _ -> checked[i] }.map { o -> o.first }.toSet()); m.refresh() }
                    .setNegativeButton(ui.t("cancel"), null).show()
            }
        }
    }
}

/** Settings → Language: the menu language. */
class LanguageScreen(m: MainActivity) : Screen(m) {
    override val title get() = ui.t("language")
    override val tab = 5
    override fun build(): View {
        val col = ui.column()
        I18n.LANGUAGES.forEach { l ->
            col.addView(ui.item((if (settings.language == l.code) "✓ " else "") + l.name, l.english) {
                if (settings.language != l.code) { settings.language = l.code; m.restart() }
            })
        }
        col.addView(ui.sub("Menus and main labels follow this language. Prayers, Bibles and longer help texts stay in English."))
        return ui.scroll(col)
    }
}

/** Settings → Storage: how much space KATHOLIKI uses. */
class StorageScreen(m: MainActivity) : Screen(m) {
    override val title get() = ui.t("storage")
    override val tab = 5
    private var sizes: Triple<Long, Long, Long>? = null

    override fun build(): View {
        val col = ui.column()
        val s = sizes
        if (s == null) {
            col.addView(ui.sub("Measuring…"))
            m.background({
                fun size(f: File): Long = if (f.isDirectory) f.listFiles()?.sumOf { size(it) } ?: 0L else f.length()
                val app = File(m.applicationInfo.sourceDir).length()
                val library = size(File(m.filesDir, "library"))
                val all = size(m.filesDir) + size(File(m.applicationInfo.dataDir, "shared_prefs")) + size(m.cacheDir)
                Triple(app, library, all - library)
            }) { r -> sizes = r.getOrDefault(Triple(0L, 0L, 0L)); if (m.isTopScreen(this)) m.refresh() }
            return ui.scroll(col)
        }
        fun mb(n: Long) = String.format(java.util.Locale.US, "%.1f MB", n / 1024.0 / 1024.0)
        col.addView(ui.card(ui.text("The app and its built-in texts", ui.textSp - 1, ui.p.text, bold = true), ui.sub("${mb(s.first)} (the installed app is kept under 20 MB)")))
        col.addView(ui.card(ui.text("Downloads and your own books", ui.textSp - 1, ui.p.text, bold = true), ui.sub(mb(s.second))))
        col.addView(ui.card(ui.text("Unpacked texts, plans, notes, bookmarks and settings", ui.textSp - 1, ui.p.text, bold = true), ui.sub(mb(s.third))))
        col.addView(ui.item(ui.t("library"), "Remove downloads you no longer need") { m.push(LibraryScreen(m)) })
        return ui.scroll(col)
    }
}

/** Settings → Reset all settings: choices go back to their defaults; plans, notes, bookmarks, prayers, reminders and the disguise stay. */
fun resetAllSettings(m: MainActivity) {
    val keep = setOf("settingsVersion", "welcomeDone", "firstRunDone", "language", "theme", "customPrayers", "customFasts", "notesJson", "notes",
        "passcodeHash", "disguise", "favPrayers", "currentPlan", "removedBuiltins", "seenTips")
    m.ui.dialog().setTitle("Reset all settings?").setMessage("Every choice goes back to its default. Your plans, notes, bookmarks, prayers, reminders and the disguise stay.")
        .setPositiveButton("Reset") { _, _ ->
            val keys = m.settings.prefs.all.keys.filter { it !in keep && !it.startsWith("rem_") }
            m.settings.reset(keys)
            m.restart()
        }.setNegativeButton(m.ui.t("cancel"), null).show()
}
