/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** The 0.2.0 prayers: added in their categories, with nothing the app already had. */
class PrayersTest {
    private fun norm(s: String) = s.lowercase().filter { it.isLetter() }

    @Test fun noDuplicates() {
        val all = Prayers.all
        assertEquals(all.size, all.map { it.id }.toSet().size)
        assertEquals(all.size, all.map { it.title.lowercase() }.toSet().size)
        assertEquals(all.size, all.map { norm(it.text) }.toSet().size)
    }

    @Test fun extraPrayersAreNewAndInTheirCategories() {
        assertTrue(Prayers.extra.size >= 50)
        val old = Prayers.daily.map { it.id }.toSet()
        assertTrue(Prayers.extra.none { it.id in old })
        val categories = setOf("Basic prayers", "Marian prayers", "Litanies", "Acts of the virtues", "Morning and evening", "Holy Spirit",
            "Eucharist and Mass", "Sacred Heart", "Saints", "Chaplets and novenas", "For the dead", "For the sick", "Family and life",
            "Peace and the world", "Latin prayers")
        assertTrue(Prayers.extra.all { it.group in categories })
        assertTrue(Prayers.extra.all { it.title.isNotBlank() && it.text.length > 20 })
        assertEquals(setOf("Latin prayers"), Prayers.extra.filter { it.id == "salve-regina" || it.id == "pater-noster" }.map { it.group }.toSet())
    }

    @Test fun prayerOfTheDayKeepsItsList() {
        // the Today card turns through the 0.1.0 prayers, so updating does not change today's prayer
        assertEquals(37, Prayers.daily.size)
        assertEquals("sign", Prayers.daily.first().id)
        assertEquals("litany-st-joseph", Prayers.daily.last().id)
    }
}
