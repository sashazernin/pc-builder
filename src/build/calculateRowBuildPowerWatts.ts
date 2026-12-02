import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import type { CategoryId } from '../i18n/messages'
import { calculateCoolerPowerConsumptionW } from './enrichCoolerCalculatedPowerInSpecifications'
import { calculateCpuTdpFromSpecifications } from './enrichCpuCalculatedTdpInSpecifications'
import { calculateDiskPowerWFromSpecifications } from './enrichDiskCalculatedPowerInSpecifications'
import { calculateMotherboardPowerWFromSpecifications } from './enrichMotherboardCalculatedPowerInSpecifications'
import { calculateOpticalPowerWFromSpecifications } from './enrichOpticalCalculatedPowerInSpecifications'
import { extractRamKitModuleCount } from './extractRamSlotsFromSpecifications'

export const BUILD_POWER_RAM_W_PER_MODULE = 5
export const BUILD_POWER_CASE_FAN_W = 5
export const BUILD_POWER_PSU_HEADROOM_FACTOR = 1.3

export type BuildPowerEnrichHints = {
  url?: string | null
  title?: string | null
}

export type CalculateRowBuildPowerOptions = {
  caseFanQuantity?: number
  /** Штатные вентиляторы корпуса (из характеристик, не строки caseFan). */
  installedCaseFanCount?: number
  gpuTdpW?: number | null
  opticalUsesSata?: boolean | null
}

/** Вклад одной строки сборки в суммарное потребление (Вт). */
export function calculateRowBuildPowerWatts(
  categoryId: CategoryId,
  specifications: OnlinerSpecifications,
  hints: BuildPowerEnrichHints,
  options: CalculateRowBuildPowerOptions = {},
): number | null {
  switch (categoryId) {
    case 'cpu':
      return calculateCpuTdpFromSpecifications(specifications, hints)
    case 'cooler':
      return calculateCoolerPowerConsumptionW(specifications, hints)
    case 'motherboard':
      return calculateMotherboardPowerWFromSpecifications(specifications, hints)
    case 'disk':
      return calculateDiskPowerWFromSpecifications(specifications, hints)
    case 'optical': {
      if (options.opticalUsesSata === false) return 0
      if (options.opticalUsesSata !== true) return null
      return calculateOpticalPowerWFromSpecifications(specifications, hints)
    }
    case 'ram': {
      const modules = extractRamKitModuleCount(specifications) ?? 1
      return BUILD_POWER_RAM_W_PER_MODULE * Math.max(1, modules)
    }
    case 'gpu':
      return options.gpuTdpW != null && options.gpuTdpW > 0 ? options.gpuTdpW : null
    case 'caseFan': {
      const qty = Math.max(1, options.caseFanQuantity ?? 1)
      return BUILD_POWER_CASE_FAN_W * qty
    }
    case 'case': {
      const installed = options.installedCaseFanCount ?? 0
      if (installed <= 0) return null
      return BUILD_POWER_CASE_FAN_W * installed
    }
    case 'psu':
      return null
    default:
      return null
  }
}

export function recommendedPsuWattageFromBuildW(buildW: number): number {
  return Math.ceil(buildW * BUILD_POWER_PSU_HEADROOM_FACTOR)
}