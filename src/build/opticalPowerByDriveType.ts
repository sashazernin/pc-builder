import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { findSpecText } from './enrichCalculatedTdpSpecHelpers'

const OPTICAL_DRIVE_TYPE_SPEC_KEYS = new Set([
  'тип',
  'type',
  'тип привода',
  'drive type',
  'тип накопителя',
  'storage type',
  'поддерживаемые форматы',
  'supported formats',
  'форматы',
  'formats',
  'особенности',
  'features',
])

function normalizeSearchText(text: string): string {
  return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
}

export function collectOpticalClassificationText(
  specifications: OnlinerSpecifications,
  title: string | null | undefined,
): string {
  const parts: string[] = []
  if (title?.trim()) parts.push(title.trim())

  const driveType = findSpecText(specifications, OPTICAL_DRIVE_TYPE_SPEC_KEYS)
  if (driveType) parts.push(driveType)

  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      const nameNorm = name.trim().toLowerCase()
      if (nameNorm.includes('blu') || nameNorm.includes('dvd') || nameNorm.includes('диск')) {
        parts.push(value)
      }
    }
  }

  return normalizeSearchText(parts.join(' · '))
}

/** Пиковое потребление (Вт) по типу оптического привода. */
export function opticalPowerWattsFromClassificationText(text: string): number | null {
  const n = normalizeSearchText(text)
  if (!n) return null

  if (
    /\bfloppy\b|дискет|гибк|fd-?1\.?44|1[,.]?\s*44\s*(mb|мб)\b|fdd\b/.test(n)
  ) {
    return 5
  }

  if (
    /\bbd-?rw\b|\bbd-?re\b|blu-?ray\s*(rw|re)\b|пишущ[^\n]{0,40}blu|blu[^\n]{0,40}(пиш|recorder|writer)/.test(
      n,
    )
  ) {
    return 30
  }

  const hasBlu = /\bbd\b|blu-?ray/.test(n)
  const hasDvdRw = /\bdvd-?rw\b|dvd\s*multi|dvd\s*[±+\-]\b|dvd±/.test(n)

  if (/\bcombo\b/.test(n) && (hasBlu || hasDvdRw)) return 30
  if (hasBlu && hasDvdRw) return 30

  if (hasDvdRw || /\bdvd\s*multi\b/.test(n)) return 25

  if (/\bdvd-?rom\b/.test(n) && !hasDvdRw) return 20

  if (/\bdvd\b/.test(n) && !hasDvdRw && !/rw|multi|±|пишущ/.test(n)) return 20

  if (/\bbd-?rom\b/.test(n) && !/\bbd-?r[we]\b/.test(n)) return 20

  return null
}

export function opticalPowerWattsFromSpecifications(
  specifications: OnlinerSpecifications,
  title: string | null | undefined,
): number | null {
  const text = collectOpticalClassificationText(specifications, title)
  return opticalPowerWattsFromClassificationText(text)
}