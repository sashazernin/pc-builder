import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { parseLengthMmFromSpecText } from './extractGpuLengthFromSpecifications'

const CASE_MAX_CPU_COOLER_HEIGHT_KEYS = new Set([
  'макс. высота процессорного кулера',
  'максимальная высота процессорного кулера',
  'max cpu cooler height',
  'maximum cpu cooler height',
])

/** Порядок: более специфичные имена первыми */
const COOLER_HEIGHT_SPEC_KEYS = [
  'высота (толщина)',
  'height (thickness)',
  'высота кулера',
  'cooler height',
  'высота',
  'height',
] as const

function normalizeSpecName(name: string): string {
  return name.replace(/\u00a0/g, ' ').trim().toLowerCase()
}

function findCoolerHeightText(specifications: OnlinerSpecifications): string | null {
  for (const key of COOLER_HEIGHT_SPEC_KEYS) {
    for (const items of Object.values(specifications)) {
      for (const [name, value] of Object.entries(items)) {
        if (typeof value !== 'string' || !value.trim()) continue
        if (normalizeSpecName(name) === key) return value.trim()
      }
    }
  }
  return null
}

function findCaseMaxCoolerHeightText(specifications: OnlinerSpecifications): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (CASE_MAX_CPU_COOLER_HEIGHT_KEYS.has(normalizeSpecName(name))) return value.trim()
    }
  }
  return null
}

export function extractCoolerHeightMm(specifications: OnlinerSpecifications): number | null {
  const text = findCoolerHeightText(specifications)
  if (!text) return null
  return parseLengthMmFromSpecText(text)
}

export function extractCaseMaxCpuCoolerHeightMm(specifications: OnlinerSpecifications): number | null {
  const text = findCaseMaxCoolerHeightText(specifications)
  if (!text) return null
  return parseLengthMmFromSpecText(text)
}