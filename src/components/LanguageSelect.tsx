import { useId } from 'react'
import { useLocale } from '../i18n/LocaleProvider'
import type { LocalePreference } from '../i18n/localeStorage'

export function LanguageSelect() {
  const { preference, setPreference, t } = useLocale()
  const selectId = useId()

  return (
    <div className="language-select">
      <label className="language-select__label" htmlFor={selectId}>
        {t('languageLabel')}
      </label>
      <select
        id={selectId}
        className="language-select__control header-control"
        value={preference}
        onChange={(e) => setPreference(e.target.value as LocalePreference)}
      >
        <option value="system">{t('languageSystem')}</option>
        <option value="ru">{t('languageRu')}</option>
        <option value="en">{t('languageEn')}</option>
      </select>
    </div>
  )
}