import { useState } from 'preact/hooks';
import { setSettings, useSettings, DEFAULTS } from '../store';
import { LANGUAGES, t } from '../i18n';
import { ACCENTS, THEMES } from '../theme';
import { Icon, nav } from '../ui';

const START_TABS = ['today', 'readings', 'bible', 'pray'];

/** First-run screen (new in 0.2.0): language, theme, name, and the four starting tabs. */
export function Welcome() {
  const s = useSettings();
  const [step, setStep] = useState(0);

  const finish = () => {
    setSettings({
      firstRunDone: true,
      tabOrder: [...DEFAULTS.tabOrder],
      hiddenTabs: [...DEFAULTS.hiddenTabs],
      startTab: 'today',
    });
    nav('/today');
  };

  return (
    <div class="welcome">
      <div class="welcome-head">
        <img src="./icon.png" alt="" width={72} height={72} />
        <h1>{t('welcome')}</h1>
        <p class="welcome-tag">{t('tagline')}</p>
      </div>
      <div class="dots" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span class={i === step ? 'on' : ''} />
        ))}
      </div>

      {step === 0 && (
        <section class="welcome-step">
          <p class="muted">{t('welcomeIntro')}</p>
          <h2>{t('chooseLanguage')}</h2>
          <div class="choice-list" role="radiogroup" aria-label={t('chooseLanguage')}>
            {LANGUAGES.map((l) => (
              <button role="radio" aria-checked={s.language === l.code} class={'choice' + (s.language === l.code ? ' on' : '')} onClick={() => setSettings({ language: l.code })}>
                <span class="choice-name">{l.name}</span>
                {l.name !== l.english && <span class="choice-sub">{l.english}</span>}
              </button>
            ))}
          </div>
          <p class="hint">Menus follow your language; prayers and Bibles are in English. You can change this later in Settings → Language.</p>
        </section>
      )}

      {step === 1 && (
        <section class="welcome-step">
          <h2>{t('chooseTheme')}</h2>
          <div class="theme-grid" role="radiogroup" aria-label={t('chooseTheme')}>
            {Object.entries(THEMES).map(([id, th]) => (
              <button role="radio" aria-checked={s.theme === id} class={'theme-swatch' + (s.theme === id ? ' on' : '')} style={{ background: th.bg, color: th.text, borderColor: s.theme === id ? 'var(--accent)' : th.divider }} onClick={() => setSettings({ theme: id as any })}>
                <span class="sw-bar" style={{ background: id === 'grey' ? '#000000' : (ACCENTS[s.accent] || ACCENTS.marian)[th.dark ? 'dark' : 'light'] }} />
                <span class="sw-lines" style={{ background: th.muted }} />
                <span class="sw-lines short" style={{ background: th.muted }} />
                <span class="sw-name">{t(id)}</span>
              </button>
            ))}
          </div>
          <h2>{t('accent')}</h2>
          <div class="accent-row" role="radiogroup" aria-label={t('accent')}>
            {Object.entries(ACCENTS).map(([id, a]) => (
              <button role="radio" aria-checked={s.accent === id} aria-label={a.name} title={a.name} class={'accent-dot' + (s.accent === id ? ' on' : '')} style={{ background: a.light }} onClick={() => setSettings({ accent: id })} />
            ))}
          </div>
        </section>
      )}

      {step === 2 && (
        <section class="welcome-step">
          <label class="field">
            <span>{t('yourName')}</span>
            <input value={s.userName} onInput={(e) => setSettings({ userName: (e.target as HTMLInputElement).value })} placeholder="Jude" />
          </label>
          <h2>{t('yourTabs')}</h2>
          <div class="tab-preview">
            {START_TABS.map((id) => (
              <div class="tab-preview-item">
                <Icon name={id} />
                <span>{t(id)}</span>
              </div>
            ))}
          </div>
          <p class="muted">{t('yourTabsIntro')}</p>
        </section>
      )}

      <div class="welcome-actions">
        {step > 0 ? (
          <button class="btn-text" onClick={() => setStep(step - 1)}>
            {t('back')}
          </button>
        ) : (
          <button class="btn-text" onClick={finish}>
            {t('skip')}
          </button>
        )}
        <div class="grow" />
        {step < 2 ? (
          <button class="btn" onClick={() => setStep(step + 1)}>
            {t('next')}
          </button>
        ) : (
          <button class="btn" onClick={finish}>
            {t('start')}
          </button>
        )}
      </div>
    </div>
  );
}
