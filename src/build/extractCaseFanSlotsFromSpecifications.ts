import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import {
  findSpecText,
  normalizeSpecName,
  parseCountFromSpecText,
} from './enrichCalculatedTdpSpecHelpers'
import { getCaseFanLayoutTextFromSpecifications } from './extractCaseFanLayoutFromSpecifications'
import {
  parseCaseFanInstalledCountFromLayoutText,
  parseCaseFanMountedSlotSizesFromLayoutText,
} from './parseCaseFanLayoutFromSpecText'

const CASE_TOTAL_FAN_SLOT_KEYS = new Set([
  'общее количество мест для вентиляторов',
  'total fan slots',
  'total number of fan slots',
  'количество мест для вентиляторов',
  'fan mount positions',
])

const CASE_INSTALLED_FAN_COUNT_KEYS = new Set([
  'количество установленных вентиляторов',
  'number of installed fans',
  'installed fans',
  'pre-installed fans',
  'установленные вентиляторы',
])

export type CaseFanSlotCounts = {
  totalSlots: number
  installedCount: number
  emptySlots: number
  /** Вентиляторы СЖО на радиаторе, занимающие слоты корпуса. */
  coolerOccupiedSlots?: number
  /** Свободные слоты с учётом СЖО (для лимитов в форме). */
  effectiveEmptySlots?: number
}

function findSpecTextByNamePredicate(
  specifications: OnlinerSpecifications,
  predicate: (normalizedName: string) => boolean,
): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (predicate(normalizeSpecName(name))) return value.trim()
    }
  }
  return null
}

function findCaseTotalFanSlotsText(specifications: OnlinerSpecifications): string | null {
  const exact = findSpecText(specifications, CASE_TOTAL_FAN_SLOT_KEYS)
  if (exact) return exact

  return findSpecTextByNamePredicate(specifications, (name) => {
    if (!name.includes('вентилятор') && !name.includes('fan')) return false
    return (
      name.includes('мест') ||
      name.includes('слот') ||
      name.includes('mount') ||
      name.includes('общ') ||
      name.includes('total')
    )
  })
}

function findCaseInstalledFanCountText(specifications: OnlinerSpecifications): string | null {
  const exact = findSpecText(specifications, CASE_INSTALLED_FAN_COUNT_KEYS)
  if (exact) return exact

  return findSpecTextByNamePredicate(specifications, (name) => {
    const isFan = name.includes('вентилятор') || name.includes('fan')
    const isInstalled =
      name.includes('установлен') ||
      name.includes('комплект') ||
      name.includes('pre-install') ||
      name.includes('installed')
    return isFan && isInstalled
  })
}

export function extractCaseTotalFanSlots(specifications: OnlinerSpecifications): number | null {
  const text = findCaseTotalFanSlotsText(specifications)
  if (text == null) return null
  const count = parseCountFromSpecText(text)
  return count == null ? null : count
}

export function extractCaseInstalledFanCount(specifications: OnlinerSpecifications): number | null {
  const text = findCaseInstalledFanCountText(specifications)
  if (text == null) return null
  return parseCountFromSpecText(text)
}

export function extractCaseFanSlotCounts(
  specifications: OnlinerSpecifications,
): CaseFanSlotCounts | null {
  let totalSlots = extractCaseTotalFanSlots(specifications)
  let installedRaw = extractCaseInstalledFanCount(specifications)

  const layoutText = getCaseFanLayoutTextFromSpecifications(specifications)
  if (layoutText) {
    if (totalSlots == null) {
      const fromLayout = parseCaseFanMountedSlotSizesFromLayoutText(layoutText).length
      if (fromLayout > 0) totalSlots = fromLayout
    }
    if (installedRaw == null) {
      installedRaw = parseCaseFanInstalledCountFromLayoutText(layoutText)
    }
  }

  if (totalSlots == null || totalSlots < 0) return null

  const installedCount = installedRaw == null ? 0 : installedRaw
  if (installedCount < 0) return null

  const emptySlots = Math.max(0, totalSlots - installedCount)
  return { totalSlots, installedCount, emptySlots }
}