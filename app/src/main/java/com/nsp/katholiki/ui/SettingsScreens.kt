/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.ui

import android.view.View
import com.nsp.katholiki.BuildConfig
import com.nsp.katholiki.data.Bible
import com.nsp.katholiki.data.Downloads
import com.nsp.katholiki.data.Library
import com.nsp.katholiki.data.Outlines

/** The book outline: every section with its verses; tap to read from there. */
class OutlineScreen(m: MainActivity, private val book: String, private val bookName: String, private val bible: Bible) : Screen(m) {
    override val title = "Outline of $bookName"
    override val tab = 1
    override fun build(): View {
        val col = ui.column()
        Outlines.get(m).book(book).forEach { e ->
            val v = ui.item(e.title, e.range) { m.push(BibleScreen(m, book, e.startChapter, e.startVerse, bible)) }
            v.setPadding(ui.dp(12 * (e.level - 1)), v.paddingTop, v.paddingRight, v.paddingBottom)
            col.addView(v)
        }
        col.addView(ui.space()); col.addView(ui.sub(Outlines.SOURCE))
        return ui.scroll(col)
    }
}

class SettingsScreen(m: MainActivity) : Screen(m) {
    override val title get() = ui.t("settings")
    override val tab = 5
    override val tip = "settings"
    override fun build(): View {
        val col = ui.column()
        val sec = ui.sections("settings", col)
        sec.add(ui.t("personalise")).apply {
            addView(ui.item(ui.t("language"), com.nsp.katholiki.core.I18n.LANGUAGES.joinToString(", ") { it.name }) { m.push(LanguageScreen(m)) })
            addView(ui.item(ui.t("personalise"), "Your name and the greeting") { m.push(SettingsGroupScreen(m, "personalise")) })
            addView(ui.item("Colours", "Theme, colour wheel, background, gradients") { m.push(ColoursScreen(m)) })
            addView(ui.item(ui.t("tabs"), "Order, show or hide, first tab, position (also: hold any tab)") { m.push(TabsScreen(m)) })
            addView(ui.item(ui.t("todayTab"), "Choose and order the cards, greeting") { m.push(HomeScreenSettings(m)) })
            addView(ui.item(ui.t("appearance"), "Theme, font, size, spacing") { m.push(AppearanceScreen(m)) })
            addView(ui.item(ui.t("readingOptions"), "Margins, full screen, auto-scroll, warm light, dimming, night mode") { readingOptions(m, bible = true) })
            val positions = listOf("bottom" to "Bottom", "top" to "Top", "left" to "Side (left)", "right" to "Side (right)")
            addView(ui.choice("Tab bar", positions.map { it.second }, positions.indexOfFirst { it.first == settings.tabPosition }.coerceAtLeast(0)) {
                settings.tabPosition = positions[it].first; m.restart()
            })
        }
        sec.add("Bibles and books").apply {
            addView(ui.item(ui.t("biblesLanguages"), "Built-in Bibles and 12 languages to download") { m.push(BiblesScreen(m)) })
            addView(ui.item("Download more", "Every eBible.org Bible, CrossWire library, Escrivá") { m.push(DownloadsScreen(m)) })
            addView(ui.item("My library", "Everything you have added or downloaded") { m.push(LibraryScreen(m)) })
            val depths = listOf("Off", "Main sections", "Sections and parts", "Three levels", "Four levels", "Five levels", "All levels")
            addView(ui.choice("Book outline headings in the text", depths, settings.outlineDepth) { settings.outlineDepth = it })
        }
        sec.add(ui.t("pray")).apply {
            addView(ui.item(ui.t("pray"), SettingsGroups.prayer.summary) { m.push(SettingsGroupScreen(m, "prayer")) })
            addView(ui.item(ui.t("bookmarks") + " & " + ui.t("notes"), "Every bookmark and note on Bible verses") { m.push(MarksScreen(m)) })
        }
        sec.add("Reminders and privacy").apply {
            addView(ui.item(ui.t("reminders"), "Verse of the day, plans, Rosary, Angelus, fast days") { m.push(RemindersScreen(m)) })
            addView(ui.item(ui.t("privacy"), "Hide the app as a calculator or notepad with a passcode") { m.push(PrivacyScreen(m)) })
        }
        sec.add(ui.t("fromAndBible")).apply {
            SettingsGroups.study.forEach { g -> addView(ui.item(g.title(settings), g.summary) { m.push(SettingsGroupScreen(m, g.id)) }) }
        }
        sec.add(ui.t("help")).apply {
            addView(ui.item(ui.t("storage"), "How much space KATHOLIKI uses") { m.push(StorageScreen(m)) })
            addView(ui.item("Reset all settings", "Choices go back to their defaults; your plans, notes and bookmarks stay") { resetAllSettings(m) })
            addView(ui.item("Tutorials", "Tips on each page, the welcome tour, guides to every feature, welcome animation") { m.push(TutorialsScreen(m)) })
            addView(ui.item("Support and contact", "Questions, bug reports, ideas") { m.push(SupportScreen(m)) })
            addView(ui.item(ui.t("about") + " KATHOLIKI", "Version ${BuildConfig.VERSION_NAME} · public domain, free for everyone") { m.push(AboutScreen(m)) })
            addView(ui.item("Terms and conditions", "Public domain, privacy, licences of downloaded texts, disclaimers") { m.push(TermsScreen(m)) })
        }
        return sec.attach(ui.scroll(col))
    }
}

/** Built-in Bibles, the 12 featured languages and the full eBible.org list. */
class BiblesScreen(m: MainActivity) : Screen(m) {
    override val title = "Bibles and languages"
    override val tab = 5
    private val busy = HashMap<String, String>()

    override fun build(): View {
        val col = ui.column()
        col.addView(ui.heading("In the app"))
        Bible.BUILT_IN.forEach { (id, name) ->
            col.addView(ui.check(name, settings.bibleId == id) { if (it) { settings.bibleId = id; m.restart() } })
        }
        val installed = Downloads.installed(m.library)
        col.addView(ui.heading("12 languages"))
        col.addView(ui.sub("Downloaded from eBible.org when you tap Download (about 1–4 MB each), then kept on your phone. KATHOLIKI uses the internet only for this."))
        Downloads.FEATURED.groupBy { it.region }.forEach { (region, list) ->
            col.addView(ui.text(region, ui.textSp - 2, ui.p.sub, bold = true).apply { setPadding(0, ui.dp(10), 0, ui.dp(2)) })
            list.forEach { t -> col.addView(row(t, installed[t.id])) }
        }
        col.addView(ui.heading("Every language"))
        col.addView(ui.item("All Bibles on eBible.org", "About 1,300 translations: filter by region, language, content and licence") { m.push(CatalogScreen(m)) })
        col.addView(ui.item("CrossWire library", "Bibles, commentaries, dictionaries, devotionals and books") { m.push(CrossWireScreen(m)) })
        col.addView(ui.sub("You can also add Bibles you already have (USFM, OSIS, Zefania) in More → My library."))
        return ui.scroll(col)
    }

    private fun row(t: Downloads.Translation, item: Library.Item?): View {
        val card = ui.card(
            ui.text("${t.language} · ${t.languageEnglish}", ui.textSp - 1, ui.p.text, bold = true),
            ui.sub("${t.title}\n${t.books} · ${t.licence}${if (t.copyright.isNotEmpty()) " · ${t.copyright}" else ""}"),
        )
        val state = busy[t.id]
        when {
            state != null -> card.addView(ui.sub(state))
            item != null -> card.addView(ui.buttons(
                ui.button("Read") { settings.bibleId = "lib:${item.id}"; m.push(BibleScreen(m, "GEN", 1, 0, m.library.bible(item))) },
                ui.button("Use as my Bible", primary = false) { settings.bibleId = "lib:${item.id}"; m.restart() },
                ui.button("Remove", primary = false) { m.library.delete(item.id); if (settings.bibleId == "lib:${item.id}") settings.bibleId = "kjva"; m.refresh() },
            ))
            else -> card.addView(ui.button("Download") { download(m, t, busy) })
        }
        return card
    }
}

fun download(m: MainActivity, t: Downloads.Translation, busy: MutableMap<String, String>) {
    busy[t.id] = "Downloading…"; m.refresh()
    var last = 0L
    m.background({
        Downloads.download(m.library, t) { done, total ->
            val now = System.currentTimeMillis()
            if (now - last > 400) {
                last = now
                val text = if (total > 0) "Downloading… ${done * 100 / total}%" else "Downloading… ${done / 1024} KB"
                m.runOnUiThread { busy[t.id] = text; m.refresh() }
            }
        }
    }) { r ->
        busy.remove(t.id)
        r.onSuccess { m.ui.alert("Added", "${it.title} is ready. Choose it with the Bible button in the Bible tab.") }
            .onFailure { m.ui.alert("Download failed", it.message ?: "Please try again.") }
        m.refresh()
    }
}

