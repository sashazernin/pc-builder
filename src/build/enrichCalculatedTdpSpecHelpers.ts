import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'

export const CALCULATED_COOLER_TDP_SPEC_NAME = 'Расчитанная рассеиваемая мощность'
export const CALCULATED_CPU_HEAT_SPEC_NAME = 'Расчитанное Макс. Тепловыделение'
export const CALCULATED_POWER_CONSUMPTION_SPEC_NAME = 'Расчитанное энергопотребление'
/** Старые подписи — убираем при обогащении */
export const LEGACY_CPU_HEAT_SPEC_NAMES = [
  'Расчитанное',
  'Расчитанное тепловыделение',
  'Итоговое тепловыделение',
] as const
export const DEFAULT_TECH_SPECS_GROUP = 'Технические характеристики'

export function normalizeSpecName(name: string): string {
  return name.replace(/\u00a0/g, ' ').trim().toLowerCase()
}

export function findSpecText(specifications: OnlinerSpecifications, keys: Set<string>): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (keys.has(normalizeSpecName(name))) return value.trim()
    }
  }
  return null
}

export function findTechnicalSpecsGroupName(specifications: OnlinerSpecifications): string | null {
  for (const group of Object.keys(specifications)) {
    if (group.trim().toLowerCase().includes('технические')) return group
  }
  return null
}

export function parsePowerWattsFromSpecText(text: string): number | null {
  const normalized = text.replace(/\u00a0/g, ' ').trim()
  const withUnit = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:вт|w)\b/i)
  if (withUnit) {
    const n = Number(withUnit[1].replace(',', '.'))
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null
  }
  return parseCountFromSpecText(normalized)
}

export function parseCountFromSpecText(text: string): number | null {
  const normalized = text.replace(/\u00a0/g, ' ').trim().toLowerCase()
  if (!normalized || normalized === 'нет' || normalized === 'no') return 0
  const match = normalized.match(/(\d+)/)
  if (!match) return null
  const n = Number.parseInt(match[1], 10)
  return Number.isFinite(n) ? n : null
}

export function prependCalculatedTdpToTechnicalSpecs(
  specifications: OnlinerSpecifications,
  tdpW: number,
  specName: string,
  extraNamesToRemove: string[] = [],
): OnlinerSpecifications {
  const removeSet = new Set([specName, ...extraNamesToRemove])
  const groupName = findTechnicalSpecsGroupName(specifications) ?? DEFAULT_TECH_SPECS_GROUP
  const next: OnlinerSpecifications = {}
  for (const [group, items] of Object.entries(specifications)) {
    if (group !== groupName) {
      next[group] = items
      continue
    }

    const rest: Record<string, string | boolean | null> = {}
    for (const [name, value] of Object.entries(items)) {
      if (removeSet.has(name)) continue
      rest[name] = value
    }
    next[groupName] = {
      [specName]: `${tdpW} Вт`,
      ...rest,
    }
  }

  if (next[groupName] === undefined) {
    next[groupName] = {
      [specName]: `${tdpW} Вт`,
    }
  }

  return next
}