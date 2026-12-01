import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import {
  CALCULATED_COOLER_TDP_SPEC_NAME,
  findSpecText,
  parseCountFromSpecText,
  prependCalculatedTdpToTechnicalSpecs,
} from './enrichCalculatedTdpSpecHelpers'
import { parseLengthMmFromSpecText } from './extractGpuLengthFromSpecifications'

const COOLING_METHOD_KEYS = new Set(['метод охлаждения', 'cooling method'])
const PRODUCT_TYPE_KEYS = new Set(['тип', 'type'])
const HEAT_PIPE_KEYS = new Set(['тепловые трубки', 'heat pipes'])
const FAN_COUNT_KEYS = new Set(['количество вентиляторов', 'number of fans', 'fan count'])
const FAN_DIAMETER_KEYS = new Set(['диаметр вентилятора', 'fan diameter'])
const AIO_SIZE_KEYS = new Set(['типоразмер сжо', 'aio size', 'radiator size'])

export type CoolerTdpEnrichHints = {
  url?: string | null
  title?: string | null
}

function isAirCoolingMethod(text: string): boolean {
  const n = text.toLowerCase()
  return n.includes('воздуш') || n.includes('air')
}

function isLiquidCoolingMethod(text: string): boolean {
  const n = text.toLowerCase()
  return n.includes('жидкост') || n.includes('liquid')
}

function isOnlinerFanCatalogUrl(url: string): boolean {
  return /catalog\.onliner\.by\/fan\//i.test(url)
}

function isCpuCoolerByHints(hints?: CoolerTdpEnrichHints): boolean {
  const url = hints?.url?.trim()
  if (url && isOnlinerFanCatalogUrl(url)) return true
  const title = hints?.title?.trim().toLowerCase()
  if (!title) return false
  return (
    title.includes('кулер') ||
    title.includes('охлажден') ||
    title.includes('сжо') ||
    title.includes('cooler') ||
    title.includes('aio')
  )
}

function isCpuCoolerSpecifications(specifications: OnlinerSpecifications): boolean {
  const type = findSpecText(specifications, PRODUCT_TYPE_KEYS)
  if (type) {
    const t = type.toLowerCase()
    if (t.includes('кулер') && t.includes('процессор')) return true
    if (t.includes('система') && t.includes('жидкост') && t.includes('охлажден')) return true
    if (t.includes('liquid') && t.includes('cool')) return true
  }
  const method = findSpecText(specifications, COOLING_METHOD_KEYS)
  if (!method) return false
  return isAirCoolingMethod(method) || isLiquidCoolingMethod(method)
}

export function shouldCalculateCoolerTdp(
  specifications: OnlinerSpecifications,
  hints?: CoolerTdpEnrichHints,
): boolean {
  return isCpuCoolerSpecifications(specifications) || isCpuCoolerByHints(hints)
}

function fanDiameterCorrectionK(diameterMm: number): number {
  if (diameterMm <= 92) return 0
  if (diameterMm >= 140) return 20
  return 10
}

/** TDP = 60 + (трубки × 25) + (вентиляторы × 10) + K_диаметр */
export function calculateAirCoolerTdpW(
  heatPipeCount: number,
  fanCount: number,
  fanDiameterMm: number,
): number {
  return 60 + heatPipeCount * 25 + fanCount * 10 + fanDiameterCorrectionK(fanDiameterMm)
}

/** Длина радиатора (мм) = диаметр вентилятора × число вентиляторов */
export function calculateLiquidCoolerTdpW(radiatorLengthMm: number): number {
  if (radiatorLengthMm <= 120) return 130
  if (radiatorLengthMm <= 240) return Math.round(radiatorLengthMm * 0.95)
  if (radiatorLengthMm < 360) return Math.round(radiatorLengthMm * 0.9)
  return Math.round(radiatorLengthMm * 0.85)
}

function parseRadiatorLengthMm(specifications: OnlinerSpecifications): number | null {
  const aioSizeText = findSpecText(specifications, AIO_SIZE_KEYS)
  if (aioSizeText) {
    const fromAio = parseLengthMmFromSpecText(aioSizeText) ?? parseCountFromSpecText(aioSizeText)
    if (fromAio != null && fromAio > 0) return fromAio
  }

  const diameterText = findSpecText(specifications, FAN_DIAMETER_KEYS)
  const fanCountText = findSpecText(specifications, FAN_COUNT_KEYS)
  if (!diameterText || !fanCountText) return null

  const diameterMm = parseLengthMmFromSpecText(diameterText)
  const fanCount = parseCountFromSpecText(fanCountText)
  if (diameterMm == null || fanCount == null || fanCount <= 0) return null

  return diameterMm * fanCount
}

export function calculateCoolerTdpFromSpecifications(
  specifications: OnlinerSpecifications,
  hints?: CoolerTdpEnrichHints,
): number | null {
  if (!shouldCalculateCoolerTdp(specifications, hints)) return null

  const method = findSpecText(specifications, COOLING_METHOD_KEYS)
  if (!method) {
    if (hints?.url && isOnlinerFanCatalogUrl(hints.url)) {
      return tryCalculateCoolerTdpWithoutMethod(specifications)
    }
    return null
  }

  if (isLiquidCoolingMethod(method)) {
    const radiatorLengthMm = parseRadiatorLengthMm(specifications)
    if (radiatorLengthMm == null) return null
    return calculateLiquidCoolerTdpW(radiatorLengthMm)
  }

  if (!isAirCoolingMethod(method)) return null

  const fanDiameterText = findSpecText(specifications, FAN_DIAMETER_KEYS)
  const fanCountText = findSpecText(specifications, FAN_COUNT_KEYS)
  if (!fanDiameterText) return null

  const fanDiameterMm = parseLengthMmFromSpecText(fanDiameterText)
  if (fanDiameterMm == null) return null

  const fanCount = fanCountText ? parseCountFromSpecText(fanCountText) : null
  if (fanCount == null || fanCount <= 0) return null

  const heatPipeText = findSpecText(specifications, HEAT_PIPE_KEYS)
  const heatPipeCount = heatPipeText != null ? parseCountFromSpecText(heatPipeText) : 0
  if (heatPipeCount == null) return null

  return calculateAirCoolerTdpW(heatPipeCount, fanCount, fanDiameterMm)
}

/** Если «Метод охлаждения» не распознан — пробуем СЖО, иначе воздух */
function tryCalculateCoolerTdpWithoutMethod(specifications: OnlinerSpecifications): number | null {
  const aioSizeText = findSpecText(specifications, AIO_SIZE_KEYS)
  if (aioSizeText) {
    const radiatorLengthMm = parseRadiatorLengthMm(specifications)
    if (radiatorLengthMm != null) return calculateLiquidCoolerTdpW(radiatorLengthMm)
  }

  const fanDiameterText = findSpecText(specifications, FAN_DIAMETER_KEYS)
  const fanCountText = findSpecText(specifications, FAN_COUNT_KEYS)
  if (!fanDiameterText || !fanCountText) return null

  const fanDiameterMm = parseLengthMmFromSpecText(fanDiameterText)
  if (fanDiameterMm == null) return null
  const fanCount = parseCountFromSpecText(fanCountText)
  if (fanCount == null || fanCount <= 0) return null

  const heatPipeText = findSpecText(specifications, HEAT_PIPE_KEYS)
  const heatPipeCount = heatPipeText != null ? parseCountFromSpecText(heatPipeText) : 0
  if (heatPipeCount == null) return null

  return calculateAirCoolerTdpW(heatPipeCount, fanCount, fanDiameterMm)
}

export function enrichCoolerCalculatedTdpInSpecifications(
  specifications: OnlinerSpecifications,
  hints?: CoolerTdpEnrichHints,
): OnlinerSpecifications {
  const tdpW = calculateCoolerTdpFromSpecifications(specifications, hints)
  if (tdpW === null) return specifications
  return prependCalculatedTdpToTechnicalSpecs(specifications, tdpW, CALCULATED_COOLER_TDP_SPEC_NAME)
}