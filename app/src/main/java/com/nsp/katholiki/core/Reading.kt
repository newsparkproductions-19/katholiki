/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.core

/** Small rules behind the 0.2.0 reading and display settings, kept here so they can be tested. */
object Reading {
    /**
     * Whether night mode is on: the manual switch, the phone's dark setting (when "System setting"
     * is chosen), or the automatic hours [from]–[to] (minutes after midnight; from < 0 = off).
     */
    fun isNight(nowMinutes: Int, from: Int, to: Int, manual: Boolean, followSystem: Boolean, systemDark: Boolean): Boolean {
        if (manual) return true
        if (followSystem) return systemDark
        if (from < 0) return false
        return if (from <= to) nowMinutes in from until to else nowMinutes >= from || nowMinutes < to
    }

    /** The theme to draw: Black & white colour mode forces Grey; night turns colour themes Dark (not Grey or Black). */
    fun theme(chosen: String, night: Boolean, blackAndWhite: Boolean): String = when {
        blackAndWhite -> "grey"
        night && chosen != "grey" && chosen != "black" -> "dark"
        else -> chosen
    }

    /** Splits text for text-to-speech, which takes a limited length at a time; breaks after sentences where it can. */
    fun speechChunks(text: String, max: Int = 3000): List<String> {
        val out = ArrayList<String>()
        var rest = text.trim()
        while (rest.length > max) {
            val cut = listOf(". ", "; ", ", ", " ").map { rest.lastIndexOf(it, max) }.firstOrNull { it > max / 3 }?.plus(1) ?: max
            out += rest.substring(0, cut).trim()
            rest = rest.substring(cut).trim()
        }
        if (rest.isNotEmpty()) out += rest
        return out
    }

    /** Distinct words of a verse to look up, without punctuation, keeping their first spelling. */
    fun lookupWords(text: String): List<String> = text.split(Regex("[^\\p{L}\\p{N}'’-]+"))
        .map { it.trim('\'', '’', '-') }.filter { it.length > 1 }.distinctBy { it.lowercase() }

    /** Whether a dictionary entry titled [title] is about [word] ("Grace", "GRACE", "Grace, Means of"). */
    fun entryMatches(title: String, word: String): Boolean {
        val t = title.trim().lowercase(); val w = word.trim().lowercase()
        if (w.isEmpty()) return false
        return t == w || t.startsWith("$w,") || t.startsWith("$w ") || t.startsWith("$w (")
    }

    /** Scroll step for page buttons and volume keys: [percent] of the visible height. */
    fun pageStep(height: Int, percent: Int) = height * percent.coerceIn(30, 100) / 100

    /** Bible text size with the font size multiplier (percent). */
    fun bibleTextSize(base: Float, multiplier: Int) = base * multiplier.coerceIn(50, 300) / 100f
}
