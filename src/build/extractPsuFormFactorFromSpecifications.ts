import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { canonicalPsuFormFactor, formatPsuFormFactorList } from './psuFormFactor'

const PSU_FORM_FACTOR_KEYS = new Set(['форм-фактор', 'form factor'])
const CASE_PSU_FORM_FACTOR_KEYS = new Set([
  'форм-фактор блока питания',
  'power supply form factor',
  'psu form factor',
])

function findSpecText(specifications: OnlinerSpecifications, keys: Set<string>): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (keys.has(name.trim().toLowerCase())) return value.trim()
    }
  }
  return null
}

function findSpecValueWhereNameMatches(
  specifications: OnlinerSpecifications,
  predicate: (normalizedName: string) => boolean,
): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      const n = name.trim().toLowerCase()
      if (!predicate(n)) continue
      return value.trim()
    }
  }
  return null
}

function parseCommaSeparatedPsuFormFactors(text: string): string[] {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => canonicalPsuFormFactor(part) ?? part)
}

export function extractPsuFormFactor(specifications: OnlinerSpecifications): string | null {
  const text = findSpecText(specifications, PSU_FORM_FACTOR_KEYS)
  if (!text) return null
  return canonicalPsuFormFactor(text) ?? text
}

export function extractCaseSupportedPsuFormFactors(
  specifications: OnlinerSpecifications,
): string[] {
  let text = findSpecText(specifications, CASE_PSU_FORM_FACTOR_KEYS)
  if (!text) {
    text = findSpecValueWhereNameMatches(
      specifications,
      (n) =>
        (n.includes('форм-фактор') || n.includes('form factor')) &&
        (n.includes('блок') && n.includes('питан') || n.includes('power supply') || n.includes('psu')),
    )
  }
  if (!text) return []
  return parseCommaSeparatedPsuFormFactors(text)
}

function isPsuFormFactorSpecName(specName: string): boolean {
  const key = specName.trim().toLowerCase()
  return (
    PSU_FORM_FACTOR_KEYS.has(key) ||
    CASE_PSU_FORM_FACTOR_KEYS.has(key) ||
    ((key.includes('форм-фактор') || key.includes('form factor')) &&
      (key.includes('блок') && key.includes('питан') || key.includes('power supply') || key.includes('psu')))
  )
}

export function normalizePsuFormFactorInSpecifications(
  specifications: OnlinerSpecifications,
): OnlinerSpecifications {
  const next: OnlinerSpecifications = {}
  for (const [group, items] of Object.entries(specifications)) {
    next[group] = {}
    for (const [name, value] of Object.entries(items)) {
      next[group][name] = isPsuFormFactorSpecName(name)
        ? normalizePsuFormFactorSpecDisplayValue(name, value)
        : value
    }
  }
  return next
}

export function normalizePsuFormFactorSpecDisplayValue(
  specName: string,
  value: string | boolean | null,
): string | boolean | null {
  if (typeof value !== 'string') return value
  const key = specName.trim().toLowerCase()
  if (PSU_FORM_FACTOR_KEYS.has(key)) {
    return canonicalPsuFormFactor(value) ?? value
  }
  if (CASE_PSU_FORM_FACTOR_KEYS.has(key)) {
    return formatPsuFormFactorList(parseCommaSeparatedPsuFormFactors(value))
  }
  return value
}