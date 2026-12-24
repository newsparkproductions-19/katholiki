/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.core

/**
 * One memorizing exercise on a verse (new in 0.2.0). The words are hidden and come back one by one
 * as the reader types the first letter of each word (or the whole word), or taps them in order from
 * a scrambled set. Mistakes are counted per word for the error heatmap.
 */
class Memorize(text: String, reference: String, includeReference: Boolean, val fullWords: Boolean) {
    val words: List<String> = text.split(Regex("\\s+")).filter { it.isNotBlank() }.let { if (includeReference && reference.isNotBlank()) it + reference else it }
    val errors = IntArray(words.size)
    var pos = 0
        private set

    init { skipEmpty() }

    val done: Boolean get() = pos >= words.size

    /** First-letter mode: true when [ch] starts the next word. */
    fun typeLetter(ch: Char): Boolean {
        if (done) return false
        val c = norm(ch.toString())
        if (c.isEmpty()) return false
        return if (norm(words[pos]).startsWith(c)) { advance(); true } else { errors[pos]++; false }
    }

    /** Whole-word mode: true when [word] is the next word (case and punctuation ignored). */
    fun typeWord(word: String): Boolean {
        if (done) return false
        val w = norm(word)
        if (w.isEmpty()) return false
        return if (w == norm(words[pos])) { advance(); true } else { errors[pos]++; false }
    }

    /** Word scramble: true when the word at [index] is the next word (equal words count too). */
    fun pick(index: Int): Boolean {
        if (done || index !in words.indices) return false
        return if (norm(words[index]) == norm(words[pos])) { advance(); true } else { errors[pos]++; false }
    }

    fun reset() { pos = 0; errors.fill(0); skipEmpty() }

    private fun advance() { pos++; skipEmpty() }

    /** Words with no letters or digits (a lone dash) show at once. */
    private fun skipEmpty() { while (pos < words.size && norm(words[pos]).isEmpty()) pos++ }

    companion object {
        fun norm(s: String): String = s.lowercase().filter { it.isLetterOrDigit() }

        /** Word order for the scramble, the same each time for the same [seed]. */
        fun shuffled(count: Int, seed: Long): List<Int> = (0 until count).shuffled(java.util.Random(seed))

        /** How strongly to colour a word with [errors] mistakes (0 none … 1 deepest red). */
        fun heat(errors: Int): Float = if (errors <= 0) 0f else minOf(1f, 0.35f + 0.2f * (errors - 1))
    }
}
