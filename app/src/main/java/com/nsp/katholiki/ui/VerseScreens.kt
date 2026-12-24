/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.view.View
import android.widget.LinearLayout
import com.nsp.katholiki.core.Mark
import com.nsp.katholiki.core.Marks
import com.nsp.katholiki.core.Memorize
import com.nsp.katholiki.core.Reading
import com.nsp.katholiki.data.Bible

/** The plain text of one verse, or "". */
fun verseText(bible: Bible, book: String, chapter: Int, verse: Int): String =
    bible.chapter(book, chapter).firstOrNull { it.first == verse }?.let { Bible.plain(it.second).trim() } ?: ""

fun verseRef(bible: Bible, book: String, chapter: Int, verse: Int) = "${bible.book(book)?.name ?: com.nsp.katholiki.core.Canon.book(book)?.name ?: book} $chapter:$verse"

private fun copyText(m: MainActivity, label: String, text: String) {
    (m.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText(label, text))
    android.widget.Toast.makeText(m, m.ui.t("copied"), android.widget.Toast.LENGTH_SHORT).show()
}

/**
 * What happens when a verse is tapped (0.2.0): bookmark, bookmark with a note, my note, share,
 * compare, speak, memorize and look up a word, as chosen in Settings → Look & feel → One-tap actions.
 */
fun verseActions(m: MainActivity, bible: Bible, book: String, chapter: Int, verse: Int, changed: () -> Unit) {
    val s = m.settings
    val ui = m.ui
    val key = Marks.key(book, chapter, verse)
    val mark = m.verses.marks[key]
    val text = verseText(bible, book, chapter, verse)
    val ref = verseRef(bible, book, chapter, verse)
    var chosen = s.verseActions
    if (s.oneStepBookmarking && "bookmark" in chosen) chosen = listOf("bookmark") + chosen.filter { it != "bookmark" }
    val hasDictionaries = m.library.items().any { it.shelf == "dictionary" }
    val items = ArrayList<Pair<String, () -> Unit>>()
    chosen.forEach { a ->
        when (a) {
            "bookmark" -> items += (if (mark?.bookmarked == true) "★ Remove bookmark" else "★ Bookmark") to {
                if (mark?.bookmarked == true || s.oneStepBookmarking) { saveMarks(m, Marks.toggleBookmark(m.verses.marks, key, "", System.currentTimeMillis())); changed() }
                else chooseLabel(m) { label -> saveMarks(m, Marks.toggleBookmark(m.verses.marks, key, label, System.currentTimeMillis())); changed() }
            }
            "bookmarkNote" -> items += "✎ Bookmark with a note" to { editNote(m, key, ref, bookmark = true, changed) }
            "notes" -> items += (if (mark?.note.isNullOrBlank()) "✎ My note" else "✎ Edit my note") to { editNote(m, key, ref, bookmark = false, changed) }
            "share" -> items += ui.t("share") to {
                m.awaitingResult = true
                runCatching { m.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, "“$text” — $ref (${bible.name})"), ui.t("share"))) }
                    .onFailure { m.awaitingResult = false }
            }
            "compare" -> items += "Compare translations" to { m.push(CompareScreen(m, book, chapter, verse)) }
            "speak" -> items += "🔊 Speak" to { m.speak("$ref. $text") }
            "memorize" -> items += "Memorize" to { m.push(MemorizeScreen(m, key, text, ref)) }
            "lookup" -> if (hasDictionaries) items += "Look up a word" to { lookupWord(m, text) }
        }
    }
    items += ui.t("copy") to { copyText(m, ref, "“$text” — $ref (${bible.name})") }
    if (m.speaking) items += "■ Stop speaking" to { m.stopSpeaking() }
    val title = ref + (if (mark?.bookmarked == true) "  ★" else "") + (if (key in m.verses.memorized) "  ✓" else "")
    ui.dialog().setTitle(title).setItems(items.map { it.first }.toTypedArray()) { _, i -> items[i].second() }.show()
}

private fun saveMarks(m: MainActivity, marks: Map<String, Mark>) { m.verses.marks = marks }

private fun chooseLabel(m: MainActivity, then: (String) -> Unit) {
    val options = listOf("" to "No label") + Marks.LABELS
    m.ui.dialog().setTitle("★ Bookmark").setItems(options.map { it.second }.toTypedArray()) { _, i -> then(options[i].first) }.show()
}

/** Writes or changes the note on a verse; with [bookmark] the verse is bookmarked too. */
fun editNote(m: MainActivity, key: String, ref: String, bookmark: Boolean, changed: () -> Unit, openVerse: (() -> Unit)? = null) {
    val ui = m.ui
    val old = m.verses.marks[key]
    val box = ui.column(8)
    val input = ui.input("Write your note…", old?.note ?: "", multiLine = true)
    box.addView(input)
    val d = ui.dialog().setTitle("✎ $ref").setView(box)
        .setPositiveButton(ui.t("save")) { _, _ -> saveMarks(m, Marks.setNote(m.verses.marks, key, input.text.toString(), bookmark, System.currentTimeMillis())); changed() }
        .setNegativeButton(ui.t("cancel"), null)
    when {
        openVerse != null -> d.setNeutralButton("Open verse") { _, _ -> openVerse() }
        !old?.note.isNullOrBlank() -> d.setNeutralButton(ui.t("delete")) { _, _ -> saveMarks(m, Marks.setNote(m.verses.marks, key, "", false, System.currentTimeMillis())); changed() }
    }
    d.show()
}

/** Look up a word of the verse in the dictionaries in My library (Settings → Dictionaries chooses which). */
fun lookupWord(m: MainActivity, text: String) {
    val words = Reading.lookupWords(text)
    if (words.isEmpty()) return
    m.ui.dialog().setTitle("Look up a word").setItems(words.toTypedArray()) { _, i ->
        val word = words[i]
        val chosen = m.settings.lookupDictionaries
        val dicts = m.library.items().filter { it.shelf == "dictionary" && (chosen.isEmpty() || it.id in chosen) }
        m.background({
            dicts.flatMap { d -> m.library.sections(d).filter { Reading.entryMatches(it.title, word) }.take(5).map { d.title to it } }.take(12)
        }) { r ->
            val found = r.getOrDefault(emptyList())
            if (found.isEmpty()) { m.ui.alert(word, "Not found in ${dicts.joinToString(", ") { it.title }.ifEmpty { "your dictionaries" }}."); return@background }
            val col = m.ui.column(16)
            found.forEach { (dict, sec) ->
                col.addView(m.ui.text("${sec.title} · $dict", m.ui.textSp - 2, m.ui.p.accent, bold = true).apply { setPadding(0, m.ui.dp(10), 0, m.ui.dp(4)) })
                col.addView(m.ui.body(sec.text.take(6000)))
            }
            m.ui.dialog().setTitle(word).setView(m.ui.scroll(col)).setPositiveButton(m.ui.t("close"), null).show()
        }
    }.show()
}

/** The same verse in every Bible on the phone. */
class CompareScreen(m: MainActivity, private val book: String, private val chapter: Int, private val verse: Int) : Screen(m) {
    override val title = "Compare · ${verseRef(m.bible, book, chapter, verse)}"
    override val tab = 1
    private var rows: List<Pair<String, String>>? = null

    override fun build(): View {
        val col = ui.column()
        val r = rows
        if (r == null) {
            col.addView(ui.sub("Loading…"))
            m.background({
                (Bible.allBuiltIn(m) + m.library.items().filter { it.isBible }.map { m.library.bible(it) })
                    .map { b -> b.name to verseText(b, book, chapter, verse) }
            }) { res -> rows = res.getOrDefault(emptyList()); if (m.isTopScreen(this)) m.refresh() }
            return ui.scroll(col)
        }
        r.forEach { (name, text) ->
            col.addView(ui.card(ui.text(name, ui.textSp - 3, ui.p.accent, bold = true), ui.body(text.ifEmpty { "(This Bible does not have this verse.)" })).apply {
                setOnLongClickListener { if (text.isNotEmpty()) copyText(m, name, "“$text” — ${verseRef(m.bible, book, chapter, verse)} ($name)"); true }
                if (text.isNotEmpty()) setOnClickListener { m.speak(text) }
            })
        }
        col.addView(ui.sub("Tap a translation to hear it; hold to copy it. Bibles you download appear here too."))
        return ui.scroll(col)
    }

    override fun onLeave() { m.stopSpeaking() }
}

/** Every bookmark and note, in Bible order. */
class MarksScreen(m: MainActivity) : Screen(m) {
    override val title get() = ui.t("bookmarks") + " & " + ui.t("notes")
    override val tab = 1
    private var filter = 0

    override fun build(): View {
        val col = ui.column()
        val filters = listOf("All", "★ " + ui.t("bookmarks"), "✎ " + ui.t("notes"))
        col.addView(ui.choice("Show", filters, filter) { filter = it; m.refresh() })
        val all = m.verses.marks.values.mapNotNull { mk -> Marks.parseKey(mk.key)?.let { mk to it } }
            .filter { (mk, _) -> when (filter) { 1 -> mk.bookmarked; 2 -> mk.note.isNotBlank(); else -> true } }
            .sortedWith(compareBy({ Bible.order(it.second.first) }, { it.second.second }, { it.second.third }))
        if (all.isEmpty()) col.addView(ui.body("No bookmarks or notes yet. Tap a verse in the Bible and choose ★ Bookmark or ✎ My note."))
        all.forEach { (mk, k) ->
            val (book, c, v) = k
            val ref = verseRef(m.bible, book, c, v)
            val label = Marks.LABELS.firstOrNull { it.first == mk.label }?.second
            val head = (if (mk.bookmarked) "★ " else "") + ref + (label?.let { " · $it" } ?: "")
            val sub = (if (mk.note.isNotBlank()) "✎ ${mk.note.take(160)}\n" else "") + verseText(m.bible, book, c, v).take(140)
            val open = { m.push(BibleScreen(m, book, c, v)) }
            col.addView(ui.item(head, sub) {
                // click-to-edit, unless Settings → Look & feel → Disable notes click-to-edit
                if (mk.note.isNotBlank() && !settings.disableClickToEdit) editNote(m, mk.key, ref, mk.bookmarked, { m.refresh() }, openVerse = open) else open()
            }.apply {
                setOnLongClickListener {
                    val opts = ArrayList<Pair<String, () -> Unit>>()
                    opts += "Open verse" to open
                    opts += (if (mk.note.isBlank()) "Add a note" else "Edit note") to { editNote(m, mk.key, ref, mk.bookmarked, { m.refresh() }) }
                    if (mk.bookmarked) opts += "Remove bookmark" to { m.verses.marks = Marks.toggleBookmark(m.verses.marks, mk.key, "", 0); m.refresh() }
                    if (mk.note.isNotBlank()) opts += "Delete note" to { m.verses.marks = Marks.setNote(m.verses.marks, mk.key, "", false, 0); m.refresh() }
                    ui.dialog().setTitle(ref).setItems(opts.map { it.first }.toTypedArray()) { _, i -> opts[i].second() }.show()
                    true
                }
            })
        }
        if (all.isNotEmpty()) col.addView(ui.sub("Hold an entry for more. Bookmarks and notes belong to the verse, so they show in every Bible."))
        return ui.scroll(col)
    }
}

/**
 * Memorize a verse: type the first letter of each word (or each whole word), or tap the words in
 * order from a scrambled set. Settings → Progress & memorization changes how it works.
 */
class MemorizeScreen(m: MainActivity, private val key: String, private val text: String, private val ref: String) : Screen(m) {
    override val title = "Memorize · $ref"
    override val tab = 1
    private var scramble = false
    private val game = Memorize(text, ref, settings.memorizeIncludeRef, settings.memorizeFullWords)
    private var seed = System.nanoTime()
    private val used = HashSet<Int>()

    override fun build(): View {
        val col = ui.column()
        col.addView(ui.choice("Way to practise", listOf("Type", "Word scramble"), if (scramble) 1 else 0) {
            scramble = it == 1; restart()
        })
        val words = ui.body("").apply { setTextIsSelectable(false); setPadding(0, ui.dp(12), 0, ui.dp(12)) }
        col.addView(words)
        val status = ui.sub("")
        val area = LinearLayout(m).apply { orientation = LinearLayout.VERTICAL }
        col.addView(area)
        col.addView(status)
        fun finished() {
            if (settings.autoMarkMemorized) m.verses.memorized = m.verses.memorized + key
            area.removeAllViews()
            val marked = key in m.verses.memorized
            status.text = "Finished. " + if (marked) "Marked as memorized ✓" else ""
            area.addView(ui.buttons(
                ui.button("Again") { restart() },
                *(if (!marked) arrayOf(ui.button("Mark as memorized", primary = false) { m.verses.memorized = m.verses.memorized + key; m.refresh() }) else emptyArray()),
                *(if (marked) arrayOf(ui.button("Not memorized yet", primary = false) { m.verses.memorized = m.verses.memorized - key; m.refresh() }) else emptyArray()),
            ))
        }
        fun show() {
            words.text = wordsText()
            if (game.done) finished()
        }
        if (!scramble) {
            val input = ui.input(if (game.fullWords) "Type each word, then a space" else "Type the first letter of each word")
            input.inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS or android.text.InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
            input.addTextChangedListener(object : android.text.TextWatcher {
                private var busy = false
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun afterTextChanged(e: android.text.Editable?) {
                    if (busy || e == null || game.done) return
                    val v = e.toString()
                    if (v.isEmpty()) return
                    if (!game.fullWords) { game.typeLetter(v.last()); busy = true; e.clear(); busy = false }
                    else if (v.endsWith(" ")) { game.typeWord(v); busy = true; e.clear(); busy = false }
                    show()
                }
            })
            area.addView(input)
            input.requestFocus()
        } else {
            val chips = FlowRow(m)
            Memorize.shuffled(game.words.size, seed).forEach { i ->
                if (settings.memorizeHideUsed && i in used) return@forEach
                chips.addView(ui.button(game.words[i], primary = false) {}.apply {
                    isEnabled = i !in used; alpha = if (i in used) 0.35f else 1f
                    setOnClickListener { b ->
                        if (game.pick(i)) {
                            used += i
                            if (settings.memorizeHideUsed) chips.removeView(b) else { b.isEnabled = false; b.alpha = 0.35f }
                        }
                        show()
                    }
                })
            }
            area.addView(chips)
        }
        col.addView(ui.sub("Hidden words come back as you go. Words you get wrong turn red when the error heatmap is on (Settings → Progress & memorization)."))
        show()
        return ui.scroll(col)
    }

    private fun restart() { game.reset(); used.clear(); seed = System.nanoTime(); m.refresh() }

    /** Shown words in the text colour (red by mistakes when the heatmap is on); the rest light, dim or hidden. */
    private fun wordsText(): CharSequence {
        val sb = SpannableStringBuilder()
        game.words.forEachIndexed { i, w ->
            val start = sb.length
            val shown = i < game.pos
            if (shown || settings.memorizeVisibility != "hidden") sb.append(w) else sb.append("_".repeat(w.length.coerceAtMost(12)))
            val color = when {
                shown && settings.memorizeHeatmap && game.errors[i] > 0 -> Ui.blend(ui.p.text, ui.p.red.takeIf { it != Color.BLACK } ?: Color.RED, Memorize.heat(game.errors[i]))
                shown -> ui.p.text
                settings.memorizeVisibility == "dim" -> Ui.withAlpha(ui.p.text, 28)
                settings.memorizeVisibility == "hidden" -> ui.p.sub
                else -> Ui.withAlpha(ui.p.text, 80)
            }
            sb.setSpan(ForegroundColorSpan(color), start, sb.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            sb.append(' ')
        }
        return sb
    }
}

