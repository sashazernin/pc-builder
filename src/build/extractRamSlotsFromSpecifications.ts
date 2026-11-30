import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'

const RAM_KIT_KEYS = new Set(['набор', 'kit'])
const RAM_TOTAL_CAPACITY_KEYS = new Set([
  'общий объем',
  'общий объём',
  'total capacity',
])
const MOTHERBOARD_MEMORY_SLOT_KEYS = new Set([
  'количество слотов памяти',
  'number of memory slots',
])
const MOTHERBOARD_MAX_MEMORY_KEYS = new Set([
  'максимальный объём памяти',
  'максимальный объем памяти',
  'maximum memory',
  'max memory',
])
const RAM_FREQUENCY_KEYS = new Set(['частота', 'frequency'])
const MOTHERBOARD_MAX_MEMORY_FREQUENCY_KEYS = new Set([
  'максимальная частота памяти',
  'maximum memory frequency',
  'max memory frequency',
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

/** «1 модуль», «2 модуля», «2x8 ГБ» */
export function parseRamKitModuleCount(text: string): number | null {
  const normalized = text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
  if (!normalized) return null

  const modulesRu = normalized.match(/(\d+)\s*модул/i)
  if (modulesRu) {
    const count = Number.parseInt(modulesRu[1], 10)
    return Number.isFinite(count) && count > 0 ? count : null
  }

  const modulesEn = normalized.match(/(\d+)\s*modules?/i)
  if (modulesEn) {
    const count = Number.parseInt(modulesEn[1], 10)
    return Number.isFinite(count) && count > 0 ? count : null
  }

  const packX = normalized.match(/^(\d+)\s*x\b/i)
  if (packX) {
    const count = Number.parseInt(packX[1], 10)
    return Number.isFinite(count) && count > 0 ? count : null
  }

  const lone = normalized.match(/^(\d+)$/)
  if (lone) {
    const count = Number.parseInt(lone[1], 10)
    return Number.isFinite(count) && count > 0 ? count : null
  }

  return null
}

export function extractRamKitModuleCount(specifications: OnlinerSpecifications): number | null {
  const text = findSpecText(specifications, RAM_KIT_KEYS)
  if (!text) return null
  return parseRamKitModuleCount(text)
}

export function extractMotherboardMemorySlotCount(
  specifications: OnlinerSpecifications,
): number | null {
  const text = findSpecText(specifications, MOTHERBOARD_MEMORY_SLOT_KEYS)
  if (!text) return null
  const match = text.replace(/\u00a0/g, ' ').trim().match(/^(\d+)$/)
  if (!match) return null
  const count = Number.parseInt(match[1], 10)
  return Number.isFinite(count) && count >= 0 ? count : null
}

/** «32 ГБ», «192 GB» */
export function parseMemoryCapacityGb(text: string): number | null {
  const normalized = text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
  if (!normalized) return null

  const withUnit = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:ГБ|гб|GB|Gb|gb)/)
  if (withUnit) {
    const value = Number.parseFloat(withUnit[1].replace(',', '.'))
    return Number.isFinite(value) && value > 0 ? value : null
  }

  const tb = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:ТБ|тб|TB|Tb|tb)/)
  if (tb) {
    const value = Number.parseFloat(tb[1].replace(',', '.')) * 1024
    return Number.isFinite(value) && value > 0 ? value : null
  }

  const lone = normalized.match(/^(\d+(?:[.,]\d+)?)$/)
  if (lone) {
    const value = Number.parseFloat(lone[1].replace(',', '.'))
    return Number.isFinite(value) && value > 0 ? value : null
  }

  return null
}

export function formatMemoryCapacityGbLabel(gb: number): string {
  return Number.isInteger(gb) ? String(gb) : gb.toFixed(1).replace(/\.0$/, '')
}

export function extractRamKitTotalCapacityGb(
  specifications: OnlinerSpecifications,
): number | null {
  const text = findSpecText(specifications, RAM_TOTAL_CAPACITY_KEYS)
  if (!text) return null
  return parseMemoryCapacityGb(text)
}

export function extractMotherboardMaxMemoryGb(
  specifications: OnlinerSpecifications,
): number | null {
  const text = findSpecText(specifications, MOTHERBOARD_MAX_MEMORY_KEYS)
  if (!text) return null
  return parseMemoryCapacityGb(text)
}

/** «3 200 МГц», «3200 MHz» */
export function parseFrequencyMhz(text: string): number | null {
  const normalized = text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
  if (!normalized) return null

  const withUnit = normalized.match(/(\d[\d\s]*)\s*(?:МГц|мгц|MHz|Mhz|mhz)/)
  if (withUnit) {
    const digits = withUnit[1].replace(/\s/g, '')
    const value = Number.parseInt(digits, 10)
    return Number.isFinite(value) && value > 0 ? value : null
  }

  return null
}

export function formatFrequencyMhzLabel(mhz: number): string {
  return mhz >= 1000
    ? mhz.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
    : String(mhz)
}

export function extractRamFrequencyMhz(specifications: OnlinerSpecifications): number | null {
  const text = findSpecText(specifications, RAM_FREQUENCY_KEYS)
  if (!text) return null
  return parseFrequencyMhz(text)
}

export function extractMotherboardMaxMemoryFrequencyMhz(
  specifications: OnlinerSpecifications,
): number | null {
  const text = findSpecText(specifications, MOTHERBOARD_MAX_MEMORY_FREQUENCY_KEYS)
  if (!text) return null
  return parseFrequencyMhz(text)
}