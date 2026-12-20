import { isOnlinerCatalogUrl } from '../api/loadOnlinerProduct'

export type BuildLinkValidation = 'empty' | 'valid' | 'external' | 'invalidUrl'

/** Парсит http(s) URL; при отсутствии протокола пробует https:// */
export function parseBuildLinkUrl(value: string): URL | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const attempts = /^https?:\/\//i.test(trimmed) ? [trimmed] : [trimmed, `https://${trimmed}`]
  for (const attempt of attempts) {
    try {
      const url = new URL(attempt)
      if (url.protocol === 'http:' || url.protocol === 'https:') return url
    } catch {
      /* try next */
    }
  }
  return null
}

export function validateBuildLinkUrl(value: string): BuildLinkValidation {
  const trimmed = value.trim()
  if (!trimmed) return 'empty'
  if (!/^https?:\/\//i.test(trimmed)) return 'invalidUrl'
  const parsed = parseBuildLinkUrl(trimmed)
  if (!parsed) return 'invalidUrl'
  if (isOnlinerCatalogUrl(trimmed) || isOnlinerCatalogUrl(parsed.href)) return 'valid'
  return 'external'
}

export function isPersistableBuildLink(validation: BuildLinkValidation): boolean {
  return validation === 'valid' || validation === 'external'
}

export function isOnlinerBuildLink(validation: BuildLinkValidation): boolean {
  return validation === 'valid'
}

export function isInvalidBuildLink(validation: BuildLinkValidation): boolean {
  return validation === 'invalidUrl'
}

export function shouldPersistBuildLinkUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  return isPersistableBuildLink(validateBuildLinkUrl(trimmed))
}