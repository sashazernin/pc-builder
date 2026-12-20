import { useId } from 'react'
import { useLocale } from '../i18n/LocaleProvider'
import type { LocalePreference } from '../i18n/localeStorage'
import { useMediaQuery } from '../hooks/useMediaQuery'

const SHORT_LANG_MQ = '(max-width: 499px)'

export function LanguageSelect() {
  const { preference, setPreference, t } = useLocale()
  const selectId = useId()
  const short = useMediaQuery(SHORT_LANG_MQ)

  return (
    <div className="language-select">
      <label className="language-select__label" htmlFor={selectId}>
        {short ? t('languageLabelShort') : t('languageLabel')}
      </label>
      <select
        id={selectId}
        className="language-select__control header-control"
        value={preference}
        onChange={(e) => setPreference(e.target.value as LocalePreference)}
      >
        <option value="system">{short ? t('languageSystemShort') : t('languageSystem')}</option>
        <option value="ru">{short ? t('languageRuShort') : t('languageRu')}</option>
        <option value="en">{short ? t('languageEnShort') : t('languageEn')}</option>
      </select>
    </div>
  )
}
