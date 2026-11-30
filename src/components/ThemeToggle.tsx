import { HiMoon, HiSun } from 'react-icons/hi2'
import { useLocale } from '../i18n/LocaleProvider'
import { useTheme } from '../theme/ThemeProvider'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const { t } = useLocale()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      className="theme-toggle header-control"
      onClick={toggleTheme}
      aria-label={isDark ? t('themeToLight') : t('themeToDark')}
      title={isDark ? t('themeLightTitle') : t('themeDarkTitle')}
    >
      {isDark ? <HiSun aria-hidden /> : <HiMoon aria-hidden />}
    </button>
  )
}