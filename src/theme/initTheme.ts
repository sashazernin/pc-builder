import { applyResolvedTheme, readStoredPreference, resolveTheme } from './themeStorage'

/** Вызов до первого рендера React, чтобы не мигала тема */
export function initThemeFromStorage() {
  applyResolvedTheme(resolveTheme(readStoredPreference()))
}