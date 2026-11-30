import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import {
  CALCULATED_POWER_CONSUMPTION_SPEC_NAME,
  findSpecText,
  parseCountFromSpecText,
  prependCalculatedTdpToTechnicalSpecs,
} from './enrichCalculatedTdpSpecHelpers'
import { extractLiquidCoolerAioSizeMm } from './extractCaseLiquidCoolingSupportFromSpecifications'
import { isLiquidCpuCooler } from './extractLiquidCoolerCaseFanOccupancy'
import {
  shouldCalculateCoolerTdp,
  type CoolerTdpEnrichHints,
} from './enrichCoolerCalculatedTdpInSpecifications'

const FAN_COUNT_KEYS = new Set(['количество вентиляторов', 'number of fans', 'fan count'])

const AIO_POWER_W_BY_SIZE: Record<number, number> = {
  120: 10,
  240: 15,
  280: 18,
  360: 20,
  420: 25,
}

const AIO_SIZES_DESC = [420, 360, 280, 240, 120] as const

/** Потребление блока питания: СЖО по типоразмеру радиатора, воздух — 5 Вт × вентилятор. */
export function liquidCoolerPowerWByRadiatorSizeMm(radiatorSizeMm: number): number {
  if (AIO_POWER_W_BY_SIZE[radiatorSizeMm] != null) {
    return AIO_POWER_W_BY_SIZE[radiatorSizeMm]
  }
  for (const size of AIO_SIZES_DESC) {
    if (radiatorSizeMm >= size) return AIO_POWER_W_BY_SIZE[size]
  }
  return AIO_POWER_W_BY_SIZE[120]
}

export function calculateCoolerPowerConsumptionW(
  specifications: OnlinerSpecifications,
  hints?: CoolerTdpEnrichHints,
): number | null {
  if (!shouldCalculateCoolerTdp(specifications, hints)) return null

  if (isLiquidCpuCooler(specifications)) {
    const aioSizeMm = extractLiquidCoolerAioSizeMm(specifications)
    if (aioSizeMm == null) return null
    return liquidCoolerPowerWByRadiatorSizeMm(aioSizeMm)
  }

  const fanCountText = findSpecText(specifications, FAN_COUNT_KEYS)
  const parsed = fanCountText != null ? parseCountFromSpecText(fanCountText) : null
  const fanCount = parsed != null && parsed > 0 ? parsed : 1
  return fanCount * 5
}

export function enrichCoolerCalculatedPowerInSpecifications(
  specifications: OnlinerSpecifications,
  hints?: CoolerTdpEnrichHints,
): OnlinerSpecifications {
  const powerW = calculateCoolerPowerConsumptionW(specifications, hints)
  if (powerW === null) return specifications
  return prependCalculatedTdpToTechnicalSpecs(
    specifications,
    powerW,
    CALCULATED_POWER_CONSUMPTION_SPEC_NAME,
  )
}