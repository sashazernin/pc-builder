import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { formatMessage, messages } from './messages'
import {
  applyResolvedLocale,
  getSystemLocale,
  readStoredLocalePreference,
  writeLocalePreference,
  type LocalePreference,
  type ResolvedLocale,
} from './localeStorage'

type LocaleContextValue = {
  preference: LocalePreference
  locale: ResolvedLocale
  setPreference: (preference: LocalePreference) => void
  t: (key: string, params?: Record<string, string>) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

function translate(locale: ResolvedLocale, key: string, params?: Record<string, string>): string {
  const [group, field] = key.includes('.') ? key.split('.', 2) : [key, undefined]
  const table = messages[locale] as Record<string, unknown>

  if (field && group in table && typeof table[group] === 'object' && table[group] !== null) {
    const nested = table[group] as Record<string, string>
    const value = nested[field]
    if (value) return formatMessage(value, params)
  }

  const direct = table[group]
  if (typeof direct === 'string') return formatMessage(direct, params)

  return key
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<LocalePreference>(readStoredLocalePreference)
  const [systemLocale, setSystemLocale] = useState<ResolvedLocale>(getSystemLocale)

  const locale = useMemo(
    () => (preference === 'system' ? systemLocale : preference),
    [preference, systemLocale],
  )

  useEffect(() => {
    applyResolvedLocale(locale)
    document.title = messages[locale].appTitle
  }, [locale])

  useEffect(() => {
    const onChange = () => setSystemLocale(getSystemLocale())
    window.addEventListener('languagechange', onChange)
    return () => window.removeEventListener('languagechange', onChange)
  }, [])

  const setPreference = useCallback((next: LocalePreference) => {
    writeLocalePreference(next)
    setPreferenceState(next)
  }, [])

  const t = useCallback(
    (key: string, params?: Record<string, string>) => translate(locale, key, params),
    [locale],
  )

  const value = useMemo(
    () => ({ preference, locale, setPreference, t }),
    [preference, locale, setPreference, t],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider')
  return ctx
}