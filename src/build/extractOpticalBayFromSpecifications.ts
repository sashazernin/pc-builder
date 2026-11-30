import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'

const OPTICAL_INSTALLATION_TYPE_KEYS = new Set([
  'тип установки',
  'installation type',
])

const CASE_BAY_525_KEYS = new Set([
  'отсеки 5.25 дюймов',
  '5.25 inch bays',
  '5.25-inch bays',
  '5.25" bays',
])

function normalizeSpecName(name: string): string {
  return name.replace(/\u00a0/g, ' ').trim().toLowerCase()
}

function findSpecValue(
  specifications: OnlinerSpecifications,
  keys: Set<string>,
): string | boolean | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (value === null || value === '') continue
      if (keys.has(normalizeSpecName(name))) return value
    }
  }
  return null
}

function normalizeInstallationType(text: string): string {
  return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
}

/** Оптический привод с установкой во внутренний отсек 5.25" */
export function isInternalPcOpticalInstallation(installationType: string): boolean {
  const n = normalizeInstallationType(installationType)
  if (n === 'внутренний для пк' || n === 'internal for pc') return true
  if (n.includes('внутренн') && /\bпк\b|pc/.test(n)) return true
  return false
}

export function extractOpticalInstallationType(
  specifications: OnlinerSpecifications,
): string | null {
  const value = findSpecValue(specifications, OPTICAL_INSTALLATION_TYPE_KEYS)
  if (typeof value !== 'string' || !value.trim()) return null
  return value.trim()
}

export function extractOpticalIsInternalForPc(specifications: OnlinerSpecifications): boolean {
  const text = extractOpticalInstallationType(specifications)
  if (!text) return false
  return isInternalPcOpticalInstallation(text)
}

export function parseCaseBay525Count(value: string | boolean | null): number | null {
  if (value === true) return 1
  if (value === false) return 0
  if (value === null || value === '') return null
  if (typeof value !== 'string') return null
  const lower = value.replace(/\u00a0/g, ' ').trim().toLowerCase()
  if (!lower) return null
  if (lower === 'нет' || lower === 'no' || lower === '—' || lower === '-') return 0
  if (lower === 'да' || lower === 'yes') return 1
  const match = lower.match(/^(\d+)$/)
  return match ? Number.parseInt(match[1], 10) : null
}

/** null — поле не указано; 0 — отсеков нет */
export function extractCaseBay525Count(specifications: OnlinerSpecifications): number | null {
  const value = findSpecValue(specifications, CASE_BAY_525_KEYS)
  if (value === null || value === '') return null
  return parseCaseBay525Count(value)
}

export function isOpticalIncompatibleWithCaseBays(
  opticalInternalForPc: boolean,
  caseBay525Count: number | null,
): boolean {
  if (!opticalInternalForPc) return false
  if (caseBay525Count === null) return false
  return caseBay525Count <= 0
}