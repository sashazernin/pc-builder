import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { normalizeSpecName, parsePowerWattsFromSpecText } from './enrichCalculatedTdpSpecHelpers'

const PSU_RATED_WATTAGE_KEYS = new Set([
  'мощность',
  'power',
  'rated power',
  'continuous power',
  'номинальная мощность',
  'max power',
  'maximum power',
])

function isPsuWattageSpecName(name: string): boolean {
  const norm = normalizeSpecName(name)
  if (PSU_RATED_WATTAGE_KEYS.has(norm)) return true
  if (norm === 'wattage') return true
  if (norm.includes('мощность') && !norm.includes('+12') && !norm.includes('12v')) return true
  return false
}

/** Номинальная мощность БП в ваттах (строка «Мощность» в характеристиках). */
export function extractPsuRatedWattageWFromSpecifications(
  specifications: OnlinerSpecifications,
): number | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (!isPsuWattageSpecName(name)) continue
      const watts = parsePowerWattsFromSpecText(value)
      if (watts != null && watts >= 100) return watts
    }
  }
  return null
}