import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import {
  canonicalMotherboardFormFactor,
  caseSupportsMotherboardFormFactor,
  formatMotherboardFormFactorList,
} from './motherboardFormFactor'

const MOTHERBOARD_FORM_FACTOR_KEYS = new Set(['форм-фактор', 'form factor'])
const CASE_COMPATIBLE_MOTHERBOARD_KEYS = new Set([
  'совместимые материнские платы',
  'compatible motherboards',
])
const CASE_MAX_MOTHERBOARD_SIZE_KEYS = new Set([
  'макс. размер материнской платы',
  'max motherboard size',
])

function isFormFactorSpecName(specName: string): boolean {
  const key = specName.trim().toLowerCase()
  return (
    MOTHERBOARD_FORM_FACTOR_KEYS.has(key) ||
    CASE_COMPATIBLE_MOTHERBOARD_KEYS.has(key) ||
    CASE_MAX_MOTHERBOARD_SIZE_KEYS.has(key)
  )
}

function findSpecText(specifications: OnlinerSpecifications, keys: Set<string>): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (keys.has(name.trim().toLowerCase())) return value.trim()
    }
  }
  return null
}

function parseCommaSeparatedFormFactors(text: string): string[] {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => canonicalMotherboardFormFactor(part) ?? part)
}

export function extractMotherboardFormFactor(
  specifications: OnlinerSpecifications,
): string | null {
  const text = findSpecText(specifications, MOTHERBOARD_FORM_FACTOR_KEYS)
  if (!text) return null
  return canonicalMotherboardFormFactor(text) ?? text
}

export function extractCaseCompatibleMotherboardFormFactors(
  specifications: OnlinerSpecifications,
): string[] {
  let text = findSpecText(specifications, CASE_COMPATIBLE_MOTHERBOARD_KEYS)
  if (!text) {
    text = findSpecText(specifications, CASE_MAX_MOTHERBOARD_SIZE_KEYS)
  }
  if (!text) return []
  return parseCommaSeparatedFormFactors(text)
}

export function isMotherboardFormFactorSupportedByCase(
  caseSupportedFormFactors: string[],
  motherboardFormFactor: string | null,
): boolean {
  if (!motherboardFormFactor) return true
  return caseSupportsMotherboardFormFactor(caseSupportedFormFactors, motherboardFormFactor)
}

/** Для отображения в карточке и хранения в `specifications` после парсинга */
export function normalizeFormFactorSpecDisplayValue(
  specName: string,
  value: string | boolean | null,
): string | boolean | null {
  if (typeof value !== 'string') return value
  const key = specName.trim().toLowerCase()
  if (MOTHERBOARD_FORM_FACTOR_KEYS.has(key)) {
    return canonicalMotherboardFormFactor(value) ?? value
  }
  if (CASE_COMPATIBLE_MOTHERBOARD_KEYS.has(key) || CASE_MAX_MOTHERBOARD_SIZE_KEYS.has(key)) {
    return formatMotherboardFormFactorList(parseCommaSeparatedFormFactors(value))
  }
  return value
}

export function normalizeFormFactorInSpecifications(
  specifications: OnlinerSpecifications,
): OnlinerSpecifications {
  const next: OnlinerSpecifications = {}
  for (const [group, items] of Object.entries(specifications)) {
    next[group] = {}
    for (const [name, value] of Object.entries(items)) {
      next[group][name] = isFormFactorSpecName(name)
        ? normalizeFormFactorSpecDisplayValue(name, value)
        : value
    }
  }
  return next
}