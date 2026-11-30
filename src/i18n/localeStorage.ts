export type LocalePreference = 'ru' | 'en' | 'system'
export type ResolvedLocale = 'ru' | 'en'

const STORAGE_KEY = 'pc-builder-locale'

export function readStoredLocalePreference(): LocalePreference {
  const value = localStorage.getItem(STORAGE_KEY)
  if (value === 'ru' || value === 'en') return value
  return 'system'
}

export function writeLocalePreference(preference: LocalePreference) {
  if (preference === 'system') {
    localStorage.removeItem(STORAGE_KEY)
    return
  }
  localStorage.setItem(STORAGE_KEY, preference)
}

export function getSystemLocale(): ResolvedLocale {
  const languages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language]

  for (const tag of languages) {
    const code = tag.toLowerCase()
    if (code.startsWith('ru')) return 'ru'
    if (code.startsWith('en')) return 'en'
  }

  return 'en'
}

export function resolveLocale(preference: LocalePreference): ResolvedLocale {
  if (preference === 'system') return getSystemLocale()
  return preference
}

export function applyResolvedLocale(locale: ResolvedLocale) {
  document.documentElement.lang = locale
}