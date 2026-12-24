/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** The logic added in 0.2.0: tabs and the upgrade, languages, memorizing, bookmarks, reading settings. */
class TabsTest {
    @Test fun newUsersStartWithFourTabs() {
        val visible = Tabs.visible(Tabs.ORDER, Tabs.HIDDEN_NEW)
        assertEquals(listOf(Tabs.TODAY, Tabs.READINGS, Tabs.BIBLE, Tabs.PRAY), visible)
        assertEquals(listOf("today", "readings", "bible", "pray"), visible.map { Tabs.KEYS[it] })
    }

    @Test fun newUserGetsOnlyTheVersionMark() {
        assertEquals(mapOf<String, Any>("settingsVersion" to 2), Tabs.upgrade(emptySet(), 0))
    }

    @Test fun updatingUserKeepsTheOldTabsAndSkipsTheWelcome() {
        val patch = Tabs.upgrade(setOf("firstRunDone", "theme"), 0)
        assertEquals("0,8,1,2,3,7,6,4,5", patch["tabOrder"])
        assertEquals("6", patch["hiddenTabs"])
        assertEquals(true, patch["welcomeDone"])
        assertEquals(2, patch["settingsVersion"])
        // with 0.1.0's defaults, everything but Meditate stays in the bar
        assertEquals(listOf(0, 8, 1, 2, 3, 7, 4, 5), Tabs.visible(Tabs.parseOrder(patch["tabOrder"] as String), Tabs.parseHidden(patch["hiddenTabs"] as String)))
    }

    @Test fun updatingUserWithOwnTabsIsNotTouched() {
        val patch = Tabs.upgrade(setOf("tabOrder", "hiddenTabs", "firstRunDone"), 0)
        assertFalse("tabOrder" in patch)
        assertFalse("hiddenTabs" in patch)
        assertEquals(true, patch["welcomeDone"])
    }

    @Test fun updatingUserKeepsSettingsVisibleAs010Did() {
        // 0.1.0 (Lc/v;->j @004a) ignored Settings (5) in the stored hidden list.
        val patch = Tabs.upgrade(setOf("tabOrder", "hiddenTabs"), 0, "6,5,2")
        assertEquals("2,6", patch["hiddenTabs"])
        assertEquals(null, Tabs.upgrade(setOf("tabOrder", "hiddenTabs"), 0, "6")["hiddenTabs"])
        assertTrue(Tabs.upgrade(setOf("hiddenTabs"), 2, "5").isEmpty())
    }

    @Test fun upgradeRunsOnce() {
        assertTrue(Tabs.upgrade(setOf("firstRunDone", "settingsVersion"), 2).isEmpty())
    }

    @Test fun orderAndHiddenParsing() {
        assertEquals(listOf(3, 1, 0, 2, 4, 5, 6, 7, 8), Tabs.parseOrder("3,1,x,1,42"))
        assertEquals(setOf(2, 5), Tabs.parseHidden("2,5,99,"))
        assertEquals(listOf(Tabs.TODAY), Tabs.visible(Tabs.ORDER, Tabs.ALL.toSet()))
    }
}

class I18nTest {
    @Test fun sixLanguagesWithTheirOwnNames() {
        assertEquals(listOf("English", "Kiswahili", "Español", "Français", "Italiano", "Português"), I18n.LANGUAGES.map { it.name })
    }

    @Test fun everyLanguageHasEveryWord() {
        I18n.codes.forEach { lang -> I18n.keys.forEach { k -> assertTrue("$lang lacks $k", I18n.has(lang, k)) } }
        assertTrue(I18n.keys.size >= 80)
    }

    @Test fun menusFollowTheLanguage() {
        assertEquals("Leo", I18n.t("sw", "today"))
        assertEquals("Lecturas del día", I18n.t("es", "readings"))
        assertEquals("Réglages", I18n.t("fr", "settings"))
        assertEquals("Bibbia", I18n.t("it", "bible"))
        assertEquals("Bíblia", I18n.t("pt", "bible"))
        assertEquals("Pray", I18n.t("xx", "pray"))
        assertEquals("noSuchKey", I18n.t("en", "noSuchKey"))
        assertEquals("en", I18n.normalise("de"))
        assertEquals("sw", I18n.locale("sw").language)
        assertEquals("KE", I18n.locale("sw").country)
    }
}

class MemorizeTest {
    @Test fun firstLetters() {
        val g = Memorize("Jesus wept.", "John 11:35", includeReference = true, fullWords = false)
        assertEquals(listOf("Jesus", "wept.", "John 11:35"), g.words)
        assertTrue(g.typeLetter('J'))
        assertFalse(g.typeLetter('x'))
        assertEquals(1, g.errors[1])
        assertTrue(g.typeLetter('w'))
        assertTrue(g.typeLetter('j'))
        assertTrue(g.done)
    }

    @Test fun wholeWordsIgnoreCaseAndPunctuation() {
        val g = Memorize("God is love — 1 John", "", includeReference = false, fullWords = true)
        assertTrue(g.typeWord("god "))
        assertFalse(g.typeWord("was"))
        assertTrue(g.typeWord("IS"))
        assertTrue(g.typeWord("love,"))
        // the lone dash is skipped
        assertEquals(4, g.pos)
        assertTrue(g.typeWord("1"))
        assertTrue(g.typeWord("john"))
        assertTrue(g.done)
        g.reset()
        assertEquals(0, g.pos)
        assertEquals(0, g.errors.sum())
    }

    @Test fun scrambleAcceptsEqualWords() {
        val g = Memorize("holy holy holy", "", false, false)
        assertTrue(g.pick(2))
        assertTrue(g.pick(0))
        assertFalse(g.pick(7))
        assertTrue(g.pick(1))
        assertTrue(g.done)
    }

    @Test fun shuffleAndHeat() {
        assertEquals(Memorize.shuffled(10, 5L), Memorize.shuffled(10, 5L))
        assertEquals((0 until 10).toSet(), Memorize.shuffled(10, 5L).toSet())
        assertEquals(0f, Memorize.heat(0))
        assertTrue(Memorize.heat(3) > Memorize.heat(1))
        assertEquals(1f, Memorize.heat(20))
    }
}

class MarksTest {
    @Test fun keys() {
        assertEquals("JHN.3.16", Marks.key("JHN", 3, 16))
        assertEquals(Triple("1JN", 4, 8), Marks.parseKey("1JN.4.8"))
        assertEquals(null, Marks.parseKey("JHN.3"))
    }

    @Test fun roundTripKeepsAwkwardNotes() {
        val marks = listOf(
            Mark("JHN.3.16", true, "favourite", "line one\nline two\twith a tab and a \\ backslash", 42L),
            Mark("PSA.23.1", false, "", "only a note", 7L),
            Mark("GEN.1.1", false, "", "", 1L), // empty: dropped
        )
        val back = Marks.decode(Marks.encode(marks))
        assertEquals(2, back.size)
        assertEquals(marks[0], back["JHN.3.16"])
        assertEquals(marks[1], back["PSA.23.1"])
        assertTrue(Marks.decode("garbage\nJHN\t1").isEmpty())
    }

    @Test fun bookmarksAndNotesAreIndependent() {
        var m = Marks.toggleBookmark(emptyMap(), "JHN.1.1", "study", 1L)
        assertTrue(m.getValue("JHN.1.1").bookmarked)
        m = Marks.setNote(m, "JHN.1.1", "In the beginning", bookmark = false, now = 2L)
        m = Marks.toggleBookmark(m, "JHN.1.1", "", 3L)
        assertFalse(m.getValue("JHN.1.1").bookmarked)
        assertEquals("In the beginning", m.getValue("JHN.1.1").note)
        m = Marks.setNote(m, "JHN.1.1", "  ", bookmark = false, now = 4L)
        assertTrue(m.isEmpty())
        // a note with "bookmark with a note" bookmarks the verse too
        assertTrue(Marks.setNote(emptyMap(), "ROM.8.28", "Hope", bookmark = true, now = 5L).getValue("ROM.8.28").bookmarked)
    }

    @Test fun hiddenLabelsAndSwitch() {
        val m = Mark("JHN.1.1", true, "study")
        assertTrue(Marks.showsBookmark(m, true, emptySet()))
        assertFalse(Marks.showsBookmark(m, true, setOf("study")))
        assertFalse(Marks.showsBookmark(m, false, emptySet()))
        assertFalse(Marks.showsBookmark(null, true, emptySet()))
    }

    @Test fun setsAndProgress() {
        assertEquals(setOf("JHN.3", "GEN.1"), Marks.decodeSet(Marks.encodeSet(setOf("JHN.3", "GEN.1"))))
        assertEquals(50, Progress.percent(1, listOf(10, 10, 20), 2))
        assertEquals(100, Progress.percent(1, listOf(10, 10, 20), 3))
        assertEquals(0, Progress.percent(1, emptyList(), 1))
        assertEquals(2, Progress.readCount("JHN", 1, 21, setOf("JHN.1", "JHN.21", "MAT.1")))
    }
}

class ReadingTest {
    @Test fun nightMode() {
        assertTrue(Reading.isNight(23 * 60, 21 * 60, 6 * 60, false, false, false))
        assertTrue(Reading.isNight(5 * 60, 21 * 60, 6 * 60, false, false, false))
        assertFalse(Reading.isNight(12 * 60, 21 * 60, 6 * 60, false, false, false))
        assertFalse(Reading.isNight(23 * 60, -1, 6 * 60, false, false, false))
        assertTrue(Reading.isNight(12 * 60, -1, 360, manual = true, followSystem = false, systemDark = false))
        assertTrue(Reading.isNight(12 * 60, -1, 360, manual = false, followSystem = true, systemDark = true))
        assertFalse(Reading.isNight(23 * 60, 21 * 60, 360, manual = false, followSystem = true, systemDark = false))
    }

    @Test fun themes() {
        assertEquals("dark", Reading.theme("sepia", night = true, blackAndWhite = false))
        assertEquals("black", Reading.theme("black", night = true, blackAndWhite = false))
        assertEquals("grey", Reading.theme("grey", night = true, blackAndWhite = false))
        assertEquals("grey", Reading.theme("light", night = false, blackAndWhite = true))
        assertEquals("light", Reading.theme("light", night = false, blackAndWhite = false))
    }

    @Test fun speechIsSplitAtSentences() {
        val text = (1..400).joinToString(" ") { "Verse number $it is here." }
        val parts = Reading.speechChunks(text, 1000)
        assertTrue(parts.size > 1)
        assertTrue(parts.all { it.length <= 1000 })
        assertTrue(parts.dropLast(1).all { it.endsWith(".") })
        assertEquals(text.replace(" ", ""), parts.joinToString("").replace(" ", ""))
        assertEquals(listOf("Short."), Reading.speechChunks("  Short.  "))
    }

    @Test fun wordLookup() {
        assertEquals(listOf("In", "the", "beginning", "God", "created", "heaven"), Reading.lookupWords("In the beginning God created the heaven, a"))
        assertTrue(Reading.entryMatches("GRACE", "grace"))
        assertTrue(Reading.entryMatches("Grace, Means of", "Grace"))
        assertFalse(Reading.entryMatches("Graceful", "grace"))
        assertFalse(Reading.entryMatches("Grace", ""))
    }

    @Test fun scrollingAndSize() {
        assertEquals(850, Reading.pageStep(1000, 85))
        assertEquals(300, Reading.pageStep(1000, 5))
        assertEquals(36f, Reading.bibleTextSize(18f, 200))
        assertEquals(9f, Reading.bibleTextSize(18f, 10))
    }
}
