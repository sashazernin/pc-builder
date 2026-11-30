import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { findSpecText, normalizeSpecName, parseCountFromSpecText } from './enrichCalculatedTdpSpecHelpers'
import { parseLengthMmFromSpecText } from './extractGpuLengthFromSpecifications'

const CASE_LIQUID_COOLING_SUPPORT_KEYS = new Set([
  'поддержка жидкостного охлаждения',
  'liquid cooling support',
  'aio support',
  'поддержка сжо',
])

const CASE_LIQUID_COOLING_SIZES_KEYS = new Set([
  'поддерживаемые размеры сжо',
  'supported aio sizes',
  'supported liquid cooler sizes',
])

function specCellDisplayValue(value: string | boolean | null): string | null {
  if (value === true) return 'да'
  if (value === false) return 'нет'
  if (value == null) return null
  const trimmed = value.replace(/\u00a0/g, ' ').trim()
  return trimmed || null
}

function parseLiquidCoolingSupportValue(text: string): boolean {
  const n = text.replace(/\u00a0/g, ' ').trim().toLowerCase()
  if (!n || n === '—' || n === '-' || n === '–') return false

  if (
    n.includes('не поддерж') ||
    n.includes('без поддерж') ||
    n === 'нет' ||
    n === 'no' ||
    n.includes('not supported')
  ) {
    return false
  }

  if (n === 'да' || n === 'yes') return true

  if (/\d/.test(n)) return true

  if (n.includes('жидкост') || n.includes('liquid') || n.includes('сжо') || n.includes('aio')) {
    return true
  }

  return false
}

/**
 * Параметр «Поддержка жидкостного охлаждения» (раздел «Система охлаждения»).
 * Если не указан — поддержки нет.
 */
function findLiquidCoolingSupportText(specifications: OnlinerSpecifications): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, raw] of Object.entries(items)) {
      const value = specCellDisplayValue(raw)
      if (value == null) continue
      const n = normalizeSpecName(name)
      if (CASE_LIQUID_COOLING_SUPPORT_KEYS.has(n)) return value
      if (n.includes('жидкост') && n.includes('охлажден') && n.includes('поддерж')) {
        return value
      }
      if (n.includes('liquid') && n.includes('cool') && n.includes('support')) {
        return value
      }
    }
  }

  const legacy = findSpecText(specifications, CASE_LIQUID_COOLING_SUPPORT_KEYS)
  if (legacy) return legacy
  return null
}

function findLiquidCoolingSizesText(specifications: OnlinerSpecifications): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, raw] of Object.entries(items)) {
      const value = specCellDisplayValue(raw)
      if (value == null) continue
      const n = normalizeSpecName(name)
      if (CASE_LIQUID_COOLING_SIZES_KEYS.has(n)) return value
      if (n.includes('размер') && (n.includes('сжо') || n.includes('aio'))) return value
    }
  }
  return findSpecText(specifications, CASE_LIQUID_COOLING_SIZES_KEYS)
}

const KNOWN_AIO_SIZE_MM = new Set([120, 140, 200, 240, 280, 360, 420, 480])

export function parseSupportedAioSizesMmFromSpecText(text: string): number[] {
  const sizes: number[] = []
  const matches = text.replace(/\u00a0/g, ' ').match(/\d{2,3}/g)
  if (!matches) return sizes
  for (const raw of matches) {
    const n = Number.parseInt(raw, 10)
    if (!Number.isFinite(n)) continue
    if (!KNOWN_AIO_SIZE_MM.has(n)) continue
    if (!sizes.includes(n)) sizes.push(n)
  }
  return sizes.sort((a, b) => a - b)
}

export function extractCaseSupportedLiquidCoolerSizesMm(
  specifications: OnlinerSpecifications,
): number[] | null {
  const text = findLiquidCoolingSizesText(specifications)
  if (text == null) return null
  const sizes = parseSupportedAioSizesMmFromSpecText(text)
  return sizes.length > 0 ? sizes : null
}

const COOLER_AIO_SIZE_KEYS = new Set(['типоразмер сжо', 'aio size', 'radiator size'])

function findCoolerAioSizeText(specifications: OnlinerSpecifications): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, raw] of Object.entries(items)) {
      const value = specCellDisplayValue(raw)
      if (value == null) continue
      if (COOLER_AIO_SIZE_KEYS.has(normalizeSpecName(name))) return value
    }
  }
  return findSpecText(specifications, COOLER_AIO_SIZE_KEYS)
}

export function extractLiquidCoolerAioSizeMm(specifications: OnlinerSpecifications): number | null {
  const text = findCoolerAioSizeText(specifications)
  if (text == null) return null
  const fromUnit = parseLengthMmFromSpecText(text)
  if (fromUnit != null && fromUnit > 0) return fromUnit
  const count = parseCountFromSpecText(text)
  if (count != null && count > 0 && KNOWN_AIO_SIZE_MM.has(count)) return count
  const bare = Number.parseInt(text.replace(/\D/g, ''), 10)
  if (Number.isFinite(bare) && KNOWN_AIO_SIZE_MM.has(bare)) return bare
  return null
}

export function extractCaseSupportsLiquidCooling(specifications: OnlinerSpecifications): boolean {
  const text = findLiquidCoolingSupportText(specifications)
  if (text != null && parseLiquidCoolingSupportValue(text)) return true

  const sizesText = findLiquidCoolingSizesText(specifications)
  if (sizesText != null && parseLiquidCoolingSupportValue(sizesText)) return true

  return false
}