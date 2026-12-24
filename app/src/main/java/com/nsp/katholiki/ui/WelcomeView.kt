/*
 * KATHOLIKI — a lightweight Catholic faith companion.
 * By New Spark Productions (NSP19). Released into the public domain (The Unlicense). See LICENSE.
 */

package com.nsp.katholiki.ui

import android.graphics.Color
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import com.nsp.katholiki.R
import com.nsp.katholiki.core.I18n
import com.nsp.katholiki.core.Tabs

/**
 * The welcome screen for new users (0.2.0), in three steps: language; theme and accent colour;
 * name and the four starting tabs. Every choice is saved at once and the screen is redrawn in the
 * new language and colours.
 */
object WelcomeView {
    val THEMES = listOf("light", "sepia", "dark", "black", "grey")
    val ACCENTS = listOf("marian" to "Marian blue", "gold" to "Gold", "crimson" to "Crimson", "green" to "Green", "purple" to "Purple")
    val START_TABS = Tabs.visible(Tabs.ORDER, Tabs.HIDDEN_NEW)

    fun build(m: MainActivity, step: Int, onChange: (Int) -> Unit, onFinish: () -> Unit): View {
        val ui = m.ui
        val s = m.settings
        val col = ui.column(20).apply { gravity = Gravity.CENTER_HORIZONTAL }
        col.addView(ImageView(m).apply { setImageResource(R.mipmap.ic_launcher); contentDescription = null },
            LinearLayout.LayoutParams(ui.dp(72), ui.dp(72)).apply { topMargin = ui.dp(12); gravity = Gravity.CENTER_HORIZONTAL })
        col.addView(ui.text(ui.t("welcome"), ui.textSp + 6, ui.p.text, bold = true).apply { gravity = Gravity.CENTER; setPadding(0, ui.dp(10), 0, ui.dp(2)) }, full())
        col.addView(ui.text(ui.t("tagline"), ui.textSp - 2, ui.p.sub).apply { gravity = Gravity.CENTER }, full())
        // step dots
        col.addView(ui.row().apply {
            gravity = Gravity.CENTER; setPadding(0, ui.dp(12), 0, ui.dp(4))
            for (i in 0..2) addView(View(m).apply { background = ui.rounded(if (i == step) ui.p.accent else ui.p.divider, 5) },
                LinearLayout.LayoutParams(ui.dp(if (i == step) 22 else 10), ui.dp(10)).apply { setMargins(ui.dp(4), 0, ui.dp(4), 0) })
        }, full())
        val body = ui.column(0)
        when (step) {
            0 -> {
                body.addView(ui.sub(ui.t("welcomeIntro")).apply { setPadding(0, ui.dp(6), 0, 0) })
                body.addView(ui.heading(ui.t("chooseLanguage")))
                I18n.LANGUAGES.forEach { l ->
                    val on = s.language == l.code
                    body.addView(choiceRow(m, l.name, if (l.name != l.english) l.english else null, on) { s.language = l.code; onChange(0) })
                }
                body.addView(ui.sub("Menus follow your language; prayers and Bibles are in English. You can change this later in Settings → ${ui.t("language")}.").apply { setPadding(0, ui.dp(8), 0, 0) })
            }
            1 -> {
                body.addView(ui.heading(ui.t("chooseTheme")))
                val grid = FlowRow(m)
                THEMES.forEach { id -> grid.addView(themeSwatch(m, id, s.theme == id) { s.theme = id; onChange(1) }) }
                body.addView(grid)
                body.addView(ui.heading(ui.t("accent")))
                val dots = FlowRow(m)
                ACCENTS.forEach { (id, name) ->
                    val c = Ui.accent(id, Ui.palette("light"))
                    val on = s.accent == id
                    dots.addView(TextView(m).apply {
                        text = if (on) "✓" else ""; gravity = Gravity.CENTER; setTextColor(Color.WHITE); textSize = 18f
                        background = ui.rounded(c, 22, if (on) ui.p.text else null)
                        contentDescription = name
                        setOnClickListener { s.accent = id; onChange(1) }
                        layoutParams = ViewGroup.MarginLayoutParams(ui.dp(44), ui.dp(44)).apply { setMargins(ui.dp(6), ui.dp(6), ui.dp(6), ui.dp(6)) }
                    })
                }
                body.addView(dots)
            }
            else -> {
                body.addView(ui.heading(ui.t("yourName")))
                body.addView(ui.input(ui.t("yourName"), s.userName).apply { addTextChangedListener(watch { s.userName = it }) })
                body.addView(ui.heading(ui.t("yourTabs")))
                body.addView(ui.row().apply {
                    START_TABS.forEach { id ->
                        addView(TextView(m).apply {
                            text = m.tabName(id); gravity = Gravity.CENTER; textSize = 12f; setTextColor(ui.p.accent); maxLines = 2
                            setCompoundDrawablesWithIntrinsicBounds(0, MainActivity.TABS[id].first, 0, 0)
                            compoundDrawables[1]?.mutate()?.setTint(ui.p.accent)
                            compoundDrawablePadding = ui.dp(2); setPadding(ui.dp(2), ui.dp(10), ui.dp(2), ui.dp(10))
                        }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
                    }
                    background = ui.rounded(ui.p.surface, s.cornerRadius, ui.p.divider)
                }, full())
                body.addView(ui.sub(ui.t("yourTabsIntro")).apply { setPadding(0, ui.dp(10), 0, 0) })
            }
        }
        col.addView(body, full())
        col.addView(ui.row().apply {
            setPadding(0, ui.dp(16), 0, 0)
            addView(ui.button(if (step > 0) ui.t("back") else ui.t("skip"), primary = false) { if (step > 0) onChange(step - 1) else onFinish() })
            addView(View(m), LinearLayout.LayoutParams(0, 1, 1f))
            addView(ui.button(if (step < 2) ui.t("next") else ui.t("start")) { if (step < 2) onChange(step + 1) else onFinish() })
        }, full())
        val sv = ui.scroll(col).apply { setBackgroundColor(ui.p.bg) }
        padForSystemBars(sv)
        return sv
    }

    private fun full() = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)

    private fun choiceRow(m: MainActivity, title: String, sub: String?, on: Boolean, click: () -> Unit): View {
        val ui = m.ui
        return ui.row().apply {
            setPadding(ui.dp(14), ui.dp(12), ui.dp(14), ui.dp(12))
            background = ui.rounded(if (on) Ui.withAlpha(ui.p.accent, 34) else ui.p.surface, 12, if (on) ui.p.accent else ui.p.divider)
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = ui.dp(6) }
            addView(LinearLayout(m).apply {
                orientation = LinearLayout.VERTICAL
                addView(ui.text(title, ui.textSp, ui.p.text, bold = on))
                sub?.let { addView(ui.sub(it)) }
            }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            if (on) addView(ui.text("✓", ui.textSp + 2, ui.p.accent, bold = true))
            isClickable = true; setOnClickListener { click() }
            contentDescription = title + if (on) " ✓" else ""
        }
    }

    /** A small picture of a theme: its background, an accent bar, two lines of "text" and its name. */
    private fun themeSwatch(m: MainActivity, id: String, on: Boolean, click: () -> Unit): View {
        val ui = m.ui
        val pal = Ui.palette(id)
        val accent = if (id == "grey") Color.BLACK else Ui.accent(m.settings.accent.takeIf { a -> ACCENTS.any { it.first == a } } ?: "marian", pal)
        return LinearLayout(m).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(ui.dp(10), ui.dp(10), ui.dp(10), ui.dp(10))
            background = ui.rounded(pal.bg, 12, if (on) ui.p.accent else pal.divider).apply { if (on) setStroke(ui.dp(3), ui.p.accent) }
            addView(View(m).apply { background = ui.rounded(accent, 3) }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ui.dp(8)))
            addView(View(m).apply { background = ui.rounded(pal.sub, 2) }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ui.dp(4)).apply { topMargin = ui.dp(8) })
            addView(View(m).apply { background = ui.rounded(pal.sub, 2) }, LinearLayout.LayoutParams(ui.dp(50), ui.dp(4)).apply { topMargin = ui.dp(5) })
            addView(TextView(m).apply { text = m.ui.t(id); setTextColor(pal.text); textSize = 13f; setPadding(0, ui.dp(8), 0, 0) })
            layoutParams = ViewGroup.MarginLayoutParams(ui.dp(98), ViewGroup.LayoutParams.WRAP_CONTENT).apply { setMargins(ui.dp(5), ui.dp(5), ui.dp(5), ui.dp(5)) }
            isClickable = true; setOnClickListener { click() }
            contentDescription = m.ui.t(id) + if (on) " ✓" else ""
        }
    }
}
