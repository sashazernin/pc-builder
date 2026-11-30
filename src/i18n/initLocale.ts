import { applyResolvedLocale, readStoredLocalePreference, resolveLocale } from './localeStorage'

export function initLocaleFromStorage() {
  const locale = resolveLocale(readStoredLocalePreference())
  applyResolvedLocale(locale)
}