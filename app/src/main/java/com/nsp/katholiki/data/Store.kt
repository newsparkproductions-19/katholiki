/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.data

import android.content.Context
import android.content.SharedPreferences
import com.nsp.katholiki.core.Day
import com.nsp.katholiki.core.Fasting
import com.nsp.katholiki.core.I18n
import com.nsp.katholiki.core.Mark
import com.nsp.katholiki.core.Marks
import com.nsp.katholiki.core.Plan
import com.nsp.katholiki.core.Tabs
import com.nsp.katholiki.core.ReadUnit
import com.nsp.katholiki.core.Segment
import com.nsp.katholiki.core.Stream
import com.nsp.katholiki.core.StreamMode
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** All of the reader's choices, kept in the app's private storage. Nothing leaves the phone. */
val HOME_CARDS = listOf("readings", "verse", "plan", "reflection", "book", "rosary", "meditation", "fasting", "menu", "season", "prayer")

/** Buttons offered when a verse is tapped (Settings → Look & feel → One-tap actions), in this order. */
val VERSE_ACTIONS = listOf("bookmark", "bookmarkNote", "notes", "share", "compare", "speak", "memorize", "lookup")

class Settings(context: Context) {
    val prefs: SharedPreferences = context.getSharedPreferences("katholiki", Context.MODE_PRIVATE)

    /**
     * Runs once when 0.2.0 first starts (see [Tabs.upgrade]): people updating from 0.1.0 keep their
     * tabs and skip the welcome screen; new users get the 0.2.0 defaults.
     */
    fun upgrade() {
        val patch = Tabs.upgrade(prefs.all.keys, prefs.getInt("settingsVersion", 0), prefs.getString("hiddenTabs", null))
        if (patch.isEmpty()) return
        prefs.edit().apply {
            patch.forEach { (k, v) -> when (v) { is Boolean -> putBoolean(k, v); is Int -> putInt(k, v); else -> putString(k, v.toString()) } }
        }.commit()
    }

    private fun str(key: String, def: String) = prefs.getString(key, def) ?: def
    private fun put(block: SharedPreferences.Editor.() -> Unit) = prefs.edit().apply(block).apply()

    var theme: String get() = str("theme", "light"); set(v) = put { putString("theme", v) }
    var accent: String get() = str("accent", "marian"); set(v) = put { putString("accent", v) }
    var fontSize: Int get() = prefs.getInt("fontSize", 18); set(v) = put { putInt("fontSize", v.coerceIn(12, 34)) }
    var fontFamily: String get() = str("fontFamily", "serif"); set(v) = put { putString("fontFamily", v) }
    var lineSpacing: Float get() = prefs.getFloat("lineSpacing", 1.35f); set(v) = put { putFloat("lineSpacing", v.coerceIn(1f, 2.2f)) }
    // ---- colours ----
    var accentColor: Int get() = prefs.getInt("accentColor", 0xFF1E4F91.toInt()); set(v) = put { putInt("accentColor", v) }
    var customBackground: Int get() = prefs.getInt("customBackground", 0); set(v) = put { putInt("customBackground", v) }
    /** Gradient on the top bar, tab bar and Today header: off, accent (accent → second colour). */
    var gradient: Boolean get() = prefs.getBoolean("gradient", false); set(v) = put { putBoolean("gradient", v) }
    var gradientEnd: Int get() = prefs.getInt("gradientEnd", 0xFF8E44AD.toInt()); set(v) = put { putInt("gradientEnd", v) }
    var gradientAngle: Int get() = prefs.getInt("gradientAngle", 0); set(v) = put { putInt("gradientAngle", v) }
    var gradientCards: Boolean get() = prefs.getBoolean("gradientCards", false); set(v) = put { putBoolean("gradientCards", v) }
    var cornerRadius: Int get() = prefs.getInt("cornerRadius", 14); set(v) = put { putInt("cornerRadius", v.coerceIn(0, 28)) }

    // ---- tabs and home ----
    /** Tab ids in order; hidden tabs are listed in [hiddenTabs]. Missing ids are added at the end (as 0.1.0's Lc/v;->l() did). */
    var tabOrder: List<Int> get() = Tabs.parseOrder(str("tabOrder", Tabs.ORDER_STRING))
        set(v) = put { putString("tabOrder", v.joinToString(",")) }
    /** 0.2.0: new users start with four tabs. Settings and More can be hidden too: they are always under ⋮. */
    var hiddenTabs: Set<Int> get() = Tabs.parseHidden(str("hiddenTabs", Tabs.HIDDEN_NEW_STRING))
        set(v) = put { putString("hiddenTabs", v.joinToString(",")) }
    var startTab: Int get() = prefs.getInt("startTab", 0); set(v) = put { putInt("startTab", v) }
    /** Today cards in order; hidden ones in [hiddenCards]. */
    var homeCards: List<String> get() = str("homeCards", HOME_CARDS.joinToString(",")).split(',').filter { it in HOME_CARDS }.let { l -> l + HOME_CARDS.filter { it !in l } }
        set(v) = put { putString("homeCards", v.joinToString(",")) }
    var hiddenCards: Set<String> get() = str("hiddenCards", "").split(',').filter { it.isNotEmpty() }.toSet()
        set(v) = put { putString("hiddenCards", v.joinToString(",")) }
    var greeting: String get() = str("greeting", ""); set(v) = put { putString("greeting", v) }
    var compactHome: Boolean get() = prefs.getBoolean("compactHome", false); set(v) = put { putBoolean("compactHome", v) }

    // ---- reading ----
    var readerMargin: Int get() = prefs.getInt("readerMargin", 16); set(v) = put { putInt("readerMargin", v.coerceIn(0, 64)) }
    var paragraphSpacing: Int get() = prefs.getInt("paragraphSpacing", 8); set(v) = put { putInt("paragraphSpacing", v.coerceIn(0, 32)) }
    /** Warm (night-light) filter strength 0–80. */
    var warmth: Int get() = prefs.getInt("warmth", 0); set(v) = put { putInt("warmth", v.coerceIn(0, 80)) }
    /** Extra dimming 0–70 (a dark veil over the screen, for below-minimum brightness). */
    var dimming: Int get() = prefs.getInt("dimming", 0); set(v) = put { putInt("dimming", v.coerceIn(0, 70)) }
    /** Screen brightness for the app, 1–100, or -1 to follow the phone. */
    var brightness: Int get() = prefs.getInt("brightness", -1); set(v) = put { putInt("brightness", v) }
    var readingFullscreen: Boolean get() = prefs.getBoolean("readingFullscreen", false); set(v) = put { putBoolean("readingFullscreen", v) }
    var autoScroll: Int get() = prefs.getInt("autoScroll", 0); set(v) = put { putInt("autoScroll", v.coerceIn(0, 10)) }
    var readingKeepAwake: Boolean get() = prefs.getBoolean("readingKeepAwake", false); set(v) = put { putBoolean("readingKeepAwake", v) }
    var textAlign: String get() = str("textAlign", "start"); set(v) = put { putString("textAlign", v) }
    var letterSpacing: Int get() = prefs.getInt("letterSpacing", 0); set(v) = put { putInt("letterSpacing", v.coerceIn(0, 20)) }
    var boldText: Boolean get() = prefs.getBoolean("boldText", false); set(v) = put { putBoolean("boldText", v) }
    var readingTheme: String get() = str("readingTheme", ""); set(v) = put { putString("readingTheme", v) }
    var volumeKeysScroll: Boolean get() = prefs.getBoolean("volumeKeysScroll", false); set(v) = put { putBoolean("volumeKeysScroll", v) }
    /** Automatic night mode: dark theme and warm filter between these minutes of the day (-1 = off). */
    var nightFrom: Int get() = prefs.getInt("nightFrom", -1); set(v) = put { putInt("nightFrom", v) }
    var nightTo: Int get() = prefs.getInt("nightTo", 6 * 60); set(v) = put { putInt("nightTo", v) }
    var lastSection: String get() = str("lastSection", ""); set(v) = put { putString("lastSection", v) }

    // ---- help ----
    var tutorials: Boolean get() = prefs.getBoolean("tutorials", true); set(v) = put { putBoolean("tutorials", v) }
    var seenTips: Set<String> get() = prefs.getStringSet("seenTips", emptySet()) ?: emptySet(); set(v) = put { putStringSet("seenTips", v) }
    var welcomeAnimation: Boolean get() = prefs.getBoolean("welcomeAnimation", true); set(v) = put { putBoolean("welcomeAnimation", v) }
    var firstRunDone: Boolean get() = prefs.getBoolean("firstRunDone", false); set(v) = put { putBoolean("firstRunDone", v) }
    var userName: String get() = str("userName", ""); set(v) = put { putString("userName", v.trim()) }

    // ---- notepad disguise ----
    var notesJson: String get() = str("notesJson", ""); set(v) = put { putString("notesJson", v) }

    /** Where the tab bar sits: bottom, top, left or right. */
    var tabPosition: String get() = str("tabPosition", "bottom"); set(v) = put { putString("tabPosition", v) }
    var tabLabels: Boolean get() = prefs.getBoolean("tabLabels", true); set(v) = put { putBoolean("tabLabels", v) }
    /** Show the Bible book-outline headings inside the text (levels 1..[outlineDepth]; 0 = off). */
    var outlineDepth: Int get() = prefs.getInt("outlineDepth", 3); set(v) = put { putInt("outlineDepth", v.coerceIn(0, 6)) }
    var justify: Boolean get() = prefs.getBoolean("justify", false); set(v) = put { putBoolean("justify", v) }
    var redLetters: Boolean get() = prefs.getBoolean("redLetters", true); set(v) = put { putBoolean("redLetters", v) }
    var verseNumbers: Boolean get() = prefs.getBoolean("verseNumbers", true); set(v) = put { putBoolean("verseNumbers", v) }
    var versePerLine: Boolean get() = prefs.getBoolean("versePerLine", true); set(v) = put { putBoolean("versePerLine", v) }
    var bibleId: String get() = str("bibleId", "kjva"); set(v) = put { putString("bibleId", v) }
    var lastBook: String get() = str("lastBook", "MAT"); set(v) = put { putString("lastBook", v) }
    var lastChapter: Int get() = prefs.getInt("lastChapter", 1); set(v) = put { putInt("lastChapter", v) }
    var commentaryId: String get() = str("commentaryId", "haydock"); set(v) = put { putString("commentaryId", v) }
    var keepScreenOn: Boolean get() = prefs.getBoolean("keepScreenOn", true); set(v) = put { putBoolean("keepScreenOn", v) }
    var haptics: Boolean get() = prefs.getBoolean("haptics", true); set(v) = put { putBoolean("haptics", v) }
    var rosaryFatima: Boolean get() = prefs.getBoolean("rosaryFatima", true); set(v) = put { putBoolean("rosaryFatima", v) }
    var rosaryLitany: Boolean get() = prefs.getBoolean("rosaryLitany", false); set(v) = put { putBoolean("rosaryLitany", v) }
    var currentPlan: String? get() = prefs.getString("currentPlan", null); set(v) = put { putString("currentPlan", v) }
    var dietStyle: String get() = str("dietStyle", "BIBLICAL"); set(v) = put { putString("dietStyle", v) }
    var meatlessFridays: Boolean get() = prefs.getBoolean("meatlessFridays", true); set(v) = put { putBoolean("meatlessFridays", v) }
    var fastKinds: Set<String> get() = prefs.getStringSet("fastKinds", setOf("LENT_CHURCH", "FRIDAY_ABSTINENCE")) ?: emptySet()
        set(v) = put { putStringSet("fastKinds", v) }
    var fastingSafetySeen: Boolean get() = prefs.getBoolean("fastingSafetySeen", false); set(v) = put { putBoolean("fastingSafetySeen", v) }

    // disguise
    var disguise: String get() = str("disguise", "none"); set(v) = put { putString("disguise", v) }
    var passcodeHash: String? get() = prefs.getString("passcodeHash", null); set(v) = put { putString("passcodeHash", v) }
    var secureScreen: Boolean get() = prefs.getBoolean("secureScreen", false); set(v) = put { putBoolean("secureScreen", v) }
    var neutralNotifications: Boolean get() = prefs.getBoolean("neutralNotifications", false); set(v) = put { putBoolean("neutralNotifications", v) }
    var notes: String get() = str("notes", ""); set(v) = put { putString("notes", v) }

    // ---- 0.2.0: welcome, language ----
    var welcomeDone: Boolean get() = prefs.getBoolean("welcomeDone", false); set(v) = put { putBoolean("welcomeDone", v) }
    var tourPending: Boolean get() = prefs.getBoolean("tourPending", false); set(v) = put { putBoolean("tourPending", v) }
    var language: String get() = I18n.normalise(prefs.getString("language", "en")); set(v) = put { putString("language", I18n.normalise(v)) }
    fun t(key: String) = I18n.t(language, key)

    // ---- 0.2.0: application behaviour ----
    var screenKeepOn: Boolean get() = prefs.getBoolean("screenKeepOn", false); set(v) = put { putBoolean("screenKeepOn", v) }
    var navigateToVerse: Boolean get() = prefs.getBoolean("navigateToVerse", false); set(v) = put { putBoolean("navigateToVerse", v) }
    var doubleTapFullscreen: Boolean get() = prefs.getBoolean("doubleTapFullscreen", true); set(v) = put { putBoolean("doubleTapFullscreen", v) }
    var autoFullscreen: Boolean get() = prefs.getBoolean("autoFullscreen", false); set(v) = put { putBoolean("autoFullscreen", v) }
    /** What tapping the Bible name in the Bible tab does: "menu" (choose a Bible) or "next" (next Bible; hold to choose). */
    var bibleButtonAction: String get() = str("bibleButtonAction", "menu"); set(v) = put { putString("bibleButtonAction", v) }
    var oneStepBookmarking: Boolean get() = prefs.getBoolean("oneStepBookmarking", false); set(v) = put { putBoolean("oneStepBookmarking", v) }
    /** Swipe left / right on the Bible text: CHAPTER, PAGE or DISABLED. */
    var swipeMode: String get() = str("swipeMode", "CHAPTER"); set(v) = put { putString("swipeMode", v) }
    /** Manual night mode switch, and following the phone's dark setting. */
    var nightMode: Boolean get() = prefs.getBoolean("nightMode", false); set(v) = put { putBoolean("nightMode", v) }
    var nightSystem: Boolean get() = prefs.getBoolean("nightSystem", false); set(v) = put { putBoolean("nightSystem", v) }

    // ---- 0.2.0: look & feel ----
    var disableClickToEdit: Boolean get() = prefs.getBoolean("disableClickToEdit", false); set(v) = put { putBoolean("disableClickToEdit", v) }
    var fontSizeMultiplier: Int get() = prefs.getInt("fontSizeMultiplier", 100); set(v) = put { putInt("fontSizeMultiplier", v.coerceIn(50, 300)) }
    var hideStatusBar: Boolean get() = prefs.getBoolean("hideStatusBar", false); set(v) = put { putBoolean("hideStatusBar", v) }
    var hideBibleBarFullscreen: Boolean get() = prefs.getBoolean("hideBibleBarFullscreen", true); set(v) = put { putBoolean("hideBibleBarFullscreen", v) }
    var hideBibleMenuButton: Boolean get() = prefs.getBoolean("hideBibleMenuButton", false); set(v) = put { putBoolean("hideBibleMenuButton", v) }
    var hideRefOverlay: Boolean get() = prefs.getBoolean("hideRefOverlay", false); set(v) = put { putBoolean("hideRefOverlay", v) }
    var verseActions: List<String> get() = str("verseActions", VERSE_ACTIONS.joinToString(",")).split(',').filter { it in VERSE_ACTIONS }
        set(v) = put { putString("verseActions", VERSE_ACTIONS.filter { it in v }.joinToString(",")) }

    // ---- 0.2.0: text display ----
    var maxTextWidth: Int get() = prefs.getInt("maxTextWidth", 0); set(v) = put { putInt("maxTextWidth", v.coerceIn(0, 1400)) }
    var topMargin: Int get() = prefs.getInt("topMargin", 0); set(v) = put { putInt("topMargin", v.coerceIn(0, 120)) }
    var hyphenation: Boolean get() = prefs.getBoolean("hyphenation", false); set(v) = put { putBoolean("hyphenation", v) }
    var italicAdded: Boolean get() = prefs.getBoolean("italicAdded", true); set(v) = put { putBoolean("italicAdded", v) }
    var readingProgress: Boolean get() = prefs.getBoolean("readingProgress", true); set(v) = put { putBoolean("readingProgress", v) }
    var pageScrollAmount: Int get() = prefs.getInt("pageScrollAmount", 85); set(v) = put { putInt("pageScrollAmount", v.coerceIn(30, 100)) }
    var pageButtons: Boolean get() = prefs.getBoolean("pageButtons", false); set(v) = put { putBoolean("pageButtons", v) }
    var showBookmarks: Boolean get() = prefs.getBoolean("showBookmarks", true); set(v) = put { putBoolean("showBookmarks", v) }
    var myNotesIcons: Boolean get() = prefs.getBoolean("myNotesIcons", true); set(v) = put { putBoolean("myNotesIcons", v) }
    var hiddenLabels: Set<String> get() = prefs.getStringSet("hiddenLabels", emptySet()) ?: emptySet(); set(v) = put { putStringSet("hiddenLabels", v) }
    var markAsReadButton: Boolean get() = prefs.getBoolean("markAsReadButton", true); set(v) = put { putBoolean("markAsReadButton", v) }
    var autoTrackReading: Boolean get() = prefs.getBoolean("autoTrackReading", false); set(v) = put { putBoolean("autoTrackReading", v) }
    var memorizationIndicators: Boolean get() = prefs.getBoolean("memorizationIndicators", true); set(v) = put { putBoolean("memorizationIndicators", v) }
    /** Bible text and background colours for day and night (0 = from the theme). */
    var textColorDay: Int get() = prefs.getInt("textColorDay", 0); set(v) = put { putInt("textColorDay", v) }
    var bgColorDay: Int get() = prefs.getInt("bgColorDay", 0); set(v) = put { putInt("bgColorDay", v) }
    var textColorNight: Int get() = prefs.getInt("textColorNight", 0); set(v) = put { putInt("textColorNight", v) }
    var bgColorNight: Int get() = prefs.getInt("bgColorNight", 0); set(v) = put { putInt("bgColorNight", v) }

    // ---- 0.2.0: e-ink, progress & memorization, dictionaries, advanced ----
    /** "normal" or "bw" (black & white: the Grey theme everywhere). */
    var colorMode: String get() = str("colorMode", "normal"); set(v) = put { putString("colorMode", v) }
    var disableAnimations: Boolean get() = prefs.getBoolean("disableAnimations", false); set(v) = put { putBoolean("disableAnimations", v) }
    var autoMarkMemorized: Boolean get() = prefs.getBoolean("autoMarkMemorized", true); set(v) = put { putBoolean("autoMarkMemorized", v) }
    var memorizeFullWords: Boolean get() = prefs.getBoolean("memorizeFullWords", false); set(v) = put { putBoolean("memorizeFullWords", v) }
    /** How untyped words show: light, dim or hidden. */
    var memorizeVisibility: String get() = str("memorizeVisibility", "light"); set(v) = put { putString("memorizeVisibility", v) }
    var memorizeHeatmap: Boolean get() = prefs.getBoolean("memorizeHeatmap", true); set(v) = put { putBoolean("memorizeHeatmap", v) }
    var memorizeHideUsed: Boolean get() = prefs.getBoolean("memorizeHideUsed", false); set(v) = put { putBoolean("memorizeHideUsed", v) }
    var memorizeIncludeRef: Boolean get() = prefs.getBoolean("memorizeIncludeRef", true); set(v) = put { putBoolean("memorizeIncludeRef", v) }
    /** Library dictionaries used for "Look up a word" (empty = all installed dictionaries). */
    var lookupDictionaries: Set<String> get() = prefs.getStringSet("lookupDictionaries", emptySet()) ?: emptySet(); set(v) = put { putStringSet("lookupDictionaries", v) }
    var showErrorBox: Boolean get() = prefs.getBoolean("showErrorBox", false); set(v) = put { putBoolean("showErrorBox", v) }

    /** Resets the given keys to their defaults. */
    fun reset(keys: Collection<String>) = put { keys.forEach { remove(it) } }

    // reminders: "kind" -> minutes after midnight, or -1 when off
    fun reminder(kind: String): Int = prefs.getInt("rem_$kind", -1)
    fun setReminder(kind: String, minutes: Int) = put { putInt("rem_$kind", minutes) }

    var customPrayers: List<Prayers.Prayer>
        get() = runCatching {
            val a = JSONArray(str("customPrayers", "[]"))
            (0 until a.length()).map { a.getJSONObject(it).let { o -> Prayers.Prayer(o.getString("id"), o.getString("title"), o.getString("text"), "My prayers") } }
        }.getOrDefault(emptyList())
        set(v) = put { putString("customPrayers", JSONArray(v.map { JSONObject().put("id", it.id).put("title", it.title).put("text", it.text) }).toString()) }

    var customFasts: List<Fasting.FastDay>
        get() = runCatching {
            val a = JSONArray(str("customFasts", "[]"))
            (0 until a.length()).mapNotNull { a.getJSONObject(it).let { o ->
                Day.parse(o.getString("day"))?.let { d -> Fasting.FastDay(d, Fasting.Kind.valueOf(o.getString("kind")), Fasting.Rule.valueOf(o.getString("rule")), o.optString("note")) }
            } }
        }.getOrDefault(emptyList())
        set(v) = put { putString("customFasts", JSONArray(v.map { JSONObject().put("day", it.day.toString()).put("kind", it.kind.name).put("rule", it.rule.name).put("note", it.note) }).toString()) }
}

/** Reading plans and their progress, one JSON file per plan. */
class PlanStore(context: Context) {
    private val dir = File(context.filesDir, "plans").apply { mkdirs() }

    /** A saved plan; [reminder] is a daily reminder time in minutes, or -1 for none. */
    data class Saved(val plan: Plan, val done: Set<Int>, val description: String, val reminder: Int = -1) {
        /** The first plan day with readings that is not done. */
        val firstUnread: Int? get() = plan.days.keys.sorted().firstOrNull { it !in done }
        val progress: Float get() = if (plan.days.isEmpty()) 1f else done.count { it in plan.days }.toFloat() / plan.days.size
    }

    fun ids(): List<String> = dir.listFiles { f -> f.name.endsWith(".json") }?.sortedBy { it.lastModified() }?.map { it.name.removeSuffix(".json") } ?: emptyList()

    fun load(id: String): Saved? = runCatching { decode(JSONObject(File(dir, "$id.json").readText())) }.getOrNull()

    fun all(): List<Saved> = ids().mapNotNull(::load)

    fun save(saved: Saved) = File(dir, "${saved.plan.id}.json").writeText(encode(saved).toString())

    fun delete(id: String) = File(dir, "$id.json").delete()

    private fun encode(s: Saved): JSONObject {
        val p = s.plan
        return JSONObject().put("v", 1).put("id", p.id).put("name", p.name).put("description", s.description)
            .put("start", p.start.toString()).put("totalDays", p.totalDays)
            .put("rest", JSONArray(p.restDays.toList()))
            .put("streams", JSONArray(p.streams.map { st ->
                JSONObject().put("title", st.title).put("mode", st.mode.name).put("units", JSONArray(st.units.map { u ->
                    JSONArray().put(u.ref).put(u.group).put(u.name).put(u.weight)
                }))
            }))
            .put("days", JSONObject().apply {
                p.days.forEach { (day, segs) -> put(day.toString(), JSONArray(segs.map { JSONArray().put(it.stream).put(it.from).put(it.to) })) }
            })
            .put("done", JSONArray(s.done.toList()))
            .put("reminder", s.reminder)
    }

    private fun decode(o: JSONObject): Saved {
        val streams = o.getJSONArray("streams").let { a ->
            (0 until a.length()).map { i ->
                val s = a.getJSONObject(i)
                val u = s.getJSONArray("units")
                Stream(s.getString("title"), StreamMode.valueOf(s.getString("mode")), (0 until u.length()).map { j ->
                    u.getJSONArray(j).let { r -> ReadUnit(r.getString(0), r.getString(1), r.getString(2), r.getInt(3)) }
                })
            }
        }
        val daysObj = o.getJSONObject("days")
        val days = sortedMapOf<Int, List<Segment>>()
        daysObj.keys().forEach { k ->
            val a = daysObj.getJSONArray(k)
            days[k.toInt()] = (0 until a.length()).map { a.getJSONArray(it).let { s -> Segment(s.getInt(0), s.getInt(1), s.getInt(2)) } }
        }
        val rest = o.getJSONArray("rest").let { a -> (0 until a.length()).map { a.getInt(it) }.toSet() }
        val done = o.getJSONArray("done").let { a -> (0 until a.length()).map { a.getInt(it) }.toSet() }
        val plan = Plan(o.getString("id"), o.getString("name"), Day.parse(o.getString("start"))!!, o.getInt("totalDays"), rest, streams, days)
        return Saved(plan, done, o.optString("description"), o.optInt("reminder", -1))
    }
}

/** Bookmarks, notes, memorized verses and chapters marked read (0.2.0), in small files in private storage. */
class VerseStore(context: Context) {
    private val marksFile = File(context.filesDir, "marks.tsv")
    private val memorizedFile = File(context.filesDir, "memorized.txt")
    private val readFile = File(context.filesDir, "read-chapters.txt")

    private fun read(f: File) = runCatching { if (f.exists()) f.readText() else "" }.getOrDefault("")

    var marks: Map<String, Mark>
        get() = Marks.decode(read(marksFile))
        set(v) = marksFile.writeText(Marks.encode(v.values))

    var memorized: Set<String>
        get() = Marks.decodeSet(read(memorizedFile))
        set(v) = memorizedFile.writeText(Marks.encodeSet(v))

    /** Chapters marked read, as "JHN.3". */
    var readChapters: Set<String>
        get() = Marks.decodeSet(read(readFile))
        set(v) = readFile.writeText(Marks.encodeSet(v))
}
