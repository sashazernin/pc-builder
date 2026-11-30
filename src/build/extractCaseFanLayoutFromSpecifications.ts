import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { findSpecText, normalizeSpecName } from './enrichCalculatedTdpSpecHelpers'
import type { CaseFanLayoutParsed } from './caseFanLayoutTypes'
import {
  parseCaseFanLayoutParsed,
  parseCaseFanMountedSlotSizesFromLayoutText,
} from './parseCaseFanLayoutFromSpecText'

const CASE_FAN_LAYOUT_KEYS = new Set([
  'расположение вентиляторов',
  'fan placement',
  'fan locations',
  'fan layout',
  'поддержка вентиляторов',
])

function textLooksLikeZoneFanLayout(text: string): boolean {
  const n = text.replace(/\u00a0/g, ' ').toLowerCase()
  return (
    /\d\s*x\s*\d+/.test(n) &&
    (/\b(?:сверху|снизу|сзади|сбоку|кожух|установлен)/.test(n) ||
      /\b(?:top|bottom|rear|front|side)\b/.test(n))
  )
}

function findCaseFanLayoutText(specifications: OnlinerSpecifications): string | null {
  const exact = findSpecText(specifications, CASE_FAN_LAYOUT_KEYS)
  if (exact) return exact

  let zoneLayoutFallback: string | null = null

  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      const n = normalizeSpecName(name)
      if (
        (n.includes('расположен') || n.includes('placement') || n.includes('layout')) &&
        (n.includes('вентилятор') || n.includes('fan'))
      ) {
        return value.trim()
      }
      if (!zoneLayoutFallback && textLooksLikeZoneFanLayout(value)) {
        zoneLayoutFallback = value.trim()
      }
    }
  }
  return zoneLayoutFallback
}

export function getCaseFanLayoutTextFromSpecifications(
  specifications: OnlinerSpecifications,
): string | null {
  return findCaseFanLayoutText(specifications)
}

export function isCaseFanLayoutSpecName(specName: string): boolean {
  const n = normalizeSpecName(specName)
  if (CASE_FAN_LAYOUT_KEYS.has(n)) return true
  return (
    (n.includes('расположен') || n.includes('placement') || n.includes('layout')) &&
    (n.includes('вентилятор') || n.includes('fan'))
  )
}

export function extractCaseFanLayoutParsedFromSpecifications(
  specifications: OnlinerSpecifications,
): CaseFanLayoutParsed | null {
  const text = findCaseFanLayoutText(specifications)
  if (!text) return null
  return parseCaseFanLayoutParsed(text)
}

/** Все слоты корпуса под вентиляторы в порядке из спеки (спереди → …) */
export function extractCaseFanSlotSizesMm(
  specifications: OnlinerSpecifications,
): number[] | null {
  const text = findCaseFanLayoutText(specifications)
  if (!text) return null
  const sizes = parseCaseFanMountedSlotSizesFromLayoutText(text)
  return sizes.length > 0 ? sizes : null
}