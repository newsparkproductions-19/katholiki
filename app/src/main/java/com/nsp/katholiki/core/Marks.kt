/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.core

/**
 * Bookmarks and notes on verses (new in 0.2.0). A verse is keyed by book, chapter and verse
 * ("JHN.3.16"), so a bookmark shows in every Bible. Stored as one line per verse in a small text
 * file: key, bookmarked (1/0), label, time, note — with tabs, new lines and backslashes escaped.
 */
data class Mark(val key: String, val bookmarked: Boolean, val label: String = "", val note: String = "", val at: Long = 0L) {
    val isEmpty get() = !bookmarked && note.isBlank()
}

object Marks {
    /** Labels a bookmark can have ("" = none), with their names. */
    val LABELS = listOf("favourite" to "Favourite", "study" to "Study", "prayer" to "Prayer")

    fun key(book: String, chapter: Int, verse: Int) = "$book.$chapter.$verse"

    /** (book, chapter, verse) of a key, or null. */
    fun parseKey(key: String): Triple<String, Int, Int>? {
        val p = key.split('.')
        if (p.size != 3) return null
        val c = p[1].toIntOrNull() ?: return null
        val v = p[2].toIntOrNull() ?: return null
        return Triple(p[0], c, v)
    }

    fun chapterKey(book: String, chapter: Int) = "$book.$chapter"

    fun escape(s: String) = buildString { s.forEach { when (it) { '\\' -> append("\\\\"); '\t' -> append("\\t"); '\n' -> append("\\n"); '\r' -> {} else -> append(it) } } }

    fun unescape(s: String) = buildString {
        var i = 0
        while (i < s.length) {
            val c = s[i]
            if (c == '\\' && i + 1 < s.length) {
                when (s[i + 1]) { 't' -> append('\t'); 'n' -> append('\n'); else -> append(s[i + 1]) }
                i += 2
            } else { append(c); i++ }
        }
    }

    fun encode(marks: Collection<Mark>): String = marks.filter { !it.isEmpty }.joinToString("") {
        "${it.key}\t${if (it.bookmarked) 1 else 0}\t${escape(it.label)}\t${it.at}\t${escape(it.note)}\n"
    }

    fun decode(text: String): Map<String, Mark> {
        val out = LinkedHashMap<String, Mark>()
        text.lineSequence().forEach { line ->
            val p = line.split('\t')
            if (p.size < 5 || parseKey(p[0]) == null) return@forEach
            val m = Mark(p[0], p[1] == "1", unescape(p[2]), unescape(p[4]), p[3].toLongOrNull() ?: 0L)
            if (!m.isEmpty) out[m.key] = m
        }
        return out
    }

    /** Whether a bookmark shows in the text, given the reader's choices. */
    fun showsBookmark(m: Mark?, showBookmarks: Boolean, hiddenLabels: Set<String>) =
        m != null && m.bookmarked && showBookmarks && m.label !in hiddenLabels

    /** Sets or clears the bookmark on [key]; keeps the note. */
    fun toggleBookmark(marks: Map<String, Mark>, key: String, label: String, now: Long): Map<String, Mark> {
        val old = marks[key]
        val m = if (old?.bookmarked == true) old.copy(bookmarked = false) else (old ?: Mark(key, false, at = now)).copy(bookmarked = true, label = label, at = now)
        return if (m.isEmpty) marks - key else marks + (key to m)
    }

    /** Sets the note on [key] (empty removes it); keeps the bookmark. */
    fun setNote(marks: Map<String, Mark>, key: String, note: String, bookmark: Boolean, now: Long): Map<String, Mark> {
        val old = marks[key] ?: Mark(key, false, at = now)
        val m = old.copy(note = note.trim(), bookmarked = old.bookmarked || (bookmark && note.isNotBlank()), at = if (old.at == 0L) now else old.at)
        return if (m.isEmpty) marks - key else marks + (key to m)
    }

    /** Sets of keys (memorized verses, read chapters): one per line. */
    fun encodeSet(set: Set<String>) = set.sorted().joinToString("\n")
    fun decodeSet(text: String): Set<String> = text.lineSequence().map { it.trim() }.filter { it.isNotEmpty() }.toSet()
}

/** Reading progress through a book: "Chapter 3 of 28 · 11%". */
object Progress {
    /** Percent of the book's verses before the end of [chapter]. */
    fun percent(firstChapter: Int, verseCounts: List<Int>, chapter: Int): Int {
        val total = verseCounts.sum()
        if (total <= 0) return 0
        val upTo = verseCounts.take((chapter - firstChapter + 1).coerceIn(0, verseCounts.size)).sum()
        return upTo * 100 / total
    }

    /** Chapters of a book marked read, out of all. */
    fun readCount(book: String, first: Int, last: Int, read: Set<String>) = (first..last).count { Marks.chapterKey(book, it) in read }
}
