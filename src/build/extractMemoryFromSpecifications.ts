import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'

export type MemoryFormFactor = 'DIMM' | 'SO-DIMM'

export type MemorySpec = {
  ddr: string
  formFactor: MemoryFormFactor
}

const RAM_TYPE_KEYS = new Set(['тип', 'type'])
const MOTHERBOARD_MEMORY_KEYS = new Set(['тип памяти', 'memory type'])

function findSpecText(specifications: OnlinerSpecifications, keys: Set<string>): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (keys.has(name.trim().toLowerCase())) return value.trim()
    }
  }
  return null
}

function parseDdrGeneration(text: string): string | null {
  const match = text.match(/DDR\s*([2345])/i)
  return match ? `DDR${match[1]}`.toUpperCase() : null
}

/** Если тип модуля не указан — DIMM (настольные платы Onlíner). */
function parseFormFactor(text: string): MemoryFormFactor {
  if (/SO-?DIMM/i.test(text)) return 'SO-DIMM'
  return 'DIMM'
}

export function parseMemorySpecFromText(text: string): MemorySpec | null {
  const ddr = parseDdrGeneration(text)
  if (!ddr) return null
  return { ddr, formFactor: parseFormFactor(text) }
}

export function formatMemorySpecLabel(spec: MemorySpec): string {
  return `${spec.ddr} ${spec.formFactor}`
}

export function memorySpecsCompatible(a: MemorySpec, b: MemorySpec): boolean {
  return a.ddr === b.ddr && a.formFactor === b.formFactor
}

export function extractRamMemorySpec(
  specifications: OnlinerSpecifications,
): MemorySpec | null {
  const text = findSpecText(specifications, RAM_TYPE_KEYS)
  if (!text) return null
  return parseMemorySpecFromText(text)
}

export function extractMotherboardMemorySpec(
  specifications: OnlinerSpecifications,
): MemorySpec | null {
  const text = findSpecText(specifications, MOTHERBOARD_MEMORY_KEYS)
  if (!text) return null
  return parseMemorySpecFromText(text)
}