/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.core

/**
 * Tab ids, their default order and which ones show, and the one-time upgrade from 0.1.0.
 * Ids: 0 Today, 1 Bible, 2 Plans, 3 Pray, 4 More, 5 Settings, 6 Meditate, 7 Books, 8 Daily readings.
 */
object Tabs {
    const val TODAY = 0
    const val BIBLE = 1
    const val PLANS = 2
    const val PRAY = 3
    const val MORE = 4
    const val SETTINGS = 5
    const val MEDITATE = 6
    const val BOOKS = 7
    const val READINGS = 8

    val ALL = 0..8

    /** Words for each tab id in [I18n]. */
    val KEYS = listOf("today", "bible", "plans", "pray", "more", "settings", "meditate", "books", "readings")

    /** Default order (the same in 0.1.0 and 0.2.0). */
    val ORDER = listOf(TODAY, READINGS, BIBLE, PLANS, PRAY, BOOKS, MEDITATE, MORE, SETTINGS)
    val ORDER_STRING = ORDER.joinToString(",")

    /** 0.1.0 hid only Meditate. */
    val HIDDEN_0_1_0 = setOf(MEDITATE)

    /** 0.2.0 new users start with four tabs: Today, Daily readings, Bible and Pray. The rest are under ⋮. */
    val HIDDEN_NEW = setOf(PLANS, BOOKS, MEDITATE, MORE, SETTINGS)
    val HIDDEN_NEW_STRING = HIDDEN_NEW.sorted().joinToString(",")

    const val SETTINGS_VERSION = 2

    /** Tabs shown in the bar, in order. Never empty: Today shows if everything was hidden. */
    fun visible(order: List<Int>, hidden: Set<Int>): List<Int> = order.filter { it in ALL && it !in hidden }.ifEmpty { listOf(TODAY) }

    /** Reads a stored order, adding any missing tab at the end. */
    fun parseOrder(s: String): List<Int> = s.split(',').mapNotNull { it.trim().toIntOrNull() }.filter { it in ALL }.distinct().let { l -> l + ALL.filter { it !in l } }

    fun parseHidden(s: String): Set<Int> = s.split(',').mapNotNull { it.trim().toIntOrNull() }.filter { it in ALL }.toSet()

    /**
     * What to write the first time 0.2.0 starts. [storedKeys] are the settings already saved and
     * [version] the stored settings version (0 when absent).
     *
     * Someone updating from 0.1.0 already has settings: their tabs are written down explicitly
     * (with 0.1.0's defaults where they never changed them), so the new four-tab default never
     * replaces them, and the welcome screen is skipped. A new user gets only the version mark, so
     * the 0.2.0 defaults and the welcome screen apply.
     *
     * 0.1.0 always dropped Settings (id 5) from the stored hidden list when reading it
     * (original `Lc/v;->j()` @004a: `if-eq id, 5` skips it), so an updater's Settings tab was
     * always shown. [storedHidden] is their stored "hiddenTabs" value: Settings is taken out of it
     * once here, so it stays visible after the update now that 0.2.0 lets Settings be hidden.
     */
    fun upgrade(storedKeys: Set<String>, version: Int, storedHidden: String? = null): Map<String, Any> {
        if (version >= SETTINGS_VERSION) return emptyMap()
        val out = LinkedHashMap<String, Any>()
        val existing = storedKeys.any { it != "settingsVersion" }
        if (existing) {
            if ("tabOrder" !in storedKeys) out["tabOrder"] = ORDER_STRING
            if ("hiddenTabs" !in storedKeys) out["hiddenTabs"] = HIDDEN_0_1_0.joinToString(",")
            else if (storedHidden != null && SETTINGS in parseHidden(storedHidden))
                out["hiddenTabs"] = (parseHidden(storedHidden) - SETTINGS).sorted().joinToString(",")
            out["welcomeDone"] = true
        }
        out["settingsVersion"] = SETTINGS_VERSION
        return out
    }
}
