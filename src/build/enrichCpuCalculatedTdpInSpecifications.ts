import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import {
  CALCULATED_COOLER_TDP_SPEC_NAME,
  CALCULATED_CPU_HEAT_SPEC_NAME,
  LEGACY_CPU_HEAT_SPEC_NAMES,
  findSpecText,
  parseCountFromSpecText,
  parsePowerWattsFromSpecText,
  prependCalculatedTdpToTechnicalSpecs,
} from './enrichCalculatedTdpSpecHelpers'

const PRODUCT_TYPE_KEYS = new Set(['тип', 'type'])
const MODEL_LINE_KEYS = new Set(['модельный ряд', 'model line', 'product line'])
const BASE_TDP_KEYS = new Set([
  'базовая расчетная тепловая мощность (tdp)',
  'базовая расчётная тепловая мощность (tdp)',
])
const MAX_TDP_KEYS = new Set([
  'макс. расчетная тепловая мощность (tdp)',
  'макс. расчётная тепловая мощность (tdp)',
  'максимальная расчетная тепловая мощность (tdp)',
  'maximum tdp',
])
const CORE_COUNT_KEYS = new Set(['количество ядер', 'number of cores', 'core count'])
const P_CORE_COUNT_KEYS = new Set([
  'количество p-ядер',
  'number of p-cores',
  'p-core count',
  'p-cores',
])
const E_CORE_COUNT_KEYS = new Set([
  'количество e-ядер',
  'number of e-cores',
  'e-core count',
  'e-cores',
])
const MAX_BOOST_FREQ_KEYS = new Set([
  'максимальная частота',
  'maximum frequency',
  'max frequency',
])
const PROCESS_NODE_KEYS = new Set(['техпроцесс', 'process node', 'manufacturing process'])

const AMD_MODEL_LINE_FACTOR = 1.35
const CPU_FORMULA_SOC_W = 15

export type CpuTdpEnrichHints = {
  url?: string | null
  title?: string | null
}

function isOnlinerCpuCatalogUrl(url: string): boolean {
  return /catalog\.onliner\.by\/cpu\//i.test(url)
}

function isCpuByHints(hints?: CpuTdpEnrichHints): boolean {
  const url = hints?.url?.trim()
  if (url && isOnlinerCpuCatalogUrl(url)) return true
  const title = hints?.title?.trim().toLowerCase()
  if (!title) return false
  return title.includes('процессор') || title.includes('processor') || title.includes('cpu')
}

function isCpuSpecifications(specifications: OnlinerSpecifications): boolean {
  const type = findSpecText(specifications, PRODUCT_TYPE_KEYS)
  if (type) {
    const t = type.toLowerCase()
    if (t.includes('процессор') || t.includes('processor') || t.includes('cpu')) return true
  }
  return Boolean(findSpecText(specifications, CORE_COUNT_KEYS))
}

function shouldCalculateCpuTdp(
  specifications: OnlinerSpecifications,
  hints?: CpuTdpEnrichHints,
): boolean {
  return isCpuSpecifications(specifications) || isCpuByHints(hints)
}

export function isAmdModelLine(modelLine: string): boolean {
  const trimmed = modelLine.replace(/\u00a0/g, ' ').trim()
  if (trimmed.length < 3) return false
  return trimmed.slice(0, 3).toUpperCase() === 'AMD'
}

/** K_техпроцесс по нм из справочника */
export function processNodeCoefficientK(nm: number): number {
  if (nm >= 3 && nm <= 5) return 2.2
  if (nm >= 6 && nm <= 7) return 2.6
  if (nm === 10) return 3.2
  if (nm >= 12 && nm <= 14) return 3.8
  if (nm < 6) return 2.2
  if (nm < 10) return 2.6
  if (nm < 12) return 3.2
  return 3.8
}

export function parseFrequencyGhzFromSpecText(text: string): number | null {
  const normalized = text.replace(/\u00a0/g, ' ').trim()
  const withUnit = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:ггц|ghz)/i)
  if (withUnit) {
    const n = Number(withUnit[1].replace(',', '.'))
    return Number.isFinite(n) && n > 0 ? n : null
  }
  const bare = normalized.match(/^(\d+(?:[.,]\d+)?)$/)
  if (bare) {
    const n = Number(bare[1].replace(',', '.'))
    return Number.isFinite(n) && n > 0 ? n : null
  }
  return null
}

export function parseProcessNodeNmFromSpecText(text: string): number | null {
  const normalized = text.replace(/\u00a0/g, ' ').trim()
  const match = normalized.match(/(\d+(?:[.,]\d+)?)\s*нм/i)
  if (match) {
    const n = Number(match[1].replace(',', '.'))
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null
  }
  return null
}

/** P+E: P + E×0,4; иначе «Количество ядер» */
export function calculateEffectiveCoreCount(
  pCores: number | null,
  eCores: number | null,
  totalCores: number | null,
): number | null {
  const hasP = pCores != null && pCores > 0
  const hasE = eCores != null && eCores > 0
  if (hasP && hasE) return pCores + eCores * 0.4
  if (totalCores != null && totalCores > 0) return totalCores
  if (hasP) return pCores
  return null
}

export function calculateCpuFormulaHeatW(
  coresEff: number,
  boostGhz: number,
  processNodeNm: number,
): number {
  const k = processNodeCoefficientK(processNodeNm)
  return Math.round(coresEff * boostGhz * k + CPU_FORMULA_SOC_W)
}

function calculateAmdBaseHeatW(specifications: OnlinerSpecifications): number | null {
  const modelLine = findSpecText(specifications, MODEL_LINE_KEYS)
  if (!modelLine || !isAmdModelLine(modelLine)) return null

  const baseTdpText = findSpecText(specifications, BASE_TDP_KEYS)
  if (!baseTdpText) return null

  const baseW = parsePowerWattsFromSpecText(baseTdpText)
  if (baseW == null) return null

  return Math.round(baseW * AMD_MODEL_LINE_FACTOR)
}

function calculateFormulaHeatW(specifications: OnlinerSpecifications): number | null {
  const pCoresText = findSpecText(specifications, P_CORE_COUNT_KEYS)
  const eCoresText = findSpecText(specifications, E_CORE_COUNT_KEYS)
  const totalCoresText = findSpecText(specifications, CORE_COUNT_KEYS)

  const pCores = pCoresText != null ? parseCountFromSpecText(pCoresText) : null
  const eCores = eCoresText != null ? parseCountFromSpecText(eCoresText) : null
  const totalCores = totalCoresText != null ? parseCountFromSpecText(totalCoresText) : null

  const coresEff = calculateEffectiveCoreCount(pCores, eCores, totalCores)
  if (coresEff == null) return null

  const boostText = findSpecText(specifications, MAX_BOOST_FREQ_KEYS)
  if (!boostText) return null

  const boostGhz = parseFrequencyGhzFromSpecText(boostText)
  if (boostGhz == null) return null

  const processText = findSpecText(specifications, PROCESS_NODE_KEYS)
  if (!processText) return null

  const processNm = parseProcessNodeNmFromSpecText(processText)
  if (processNm == null) return null

  return calculateCpuFormulaHeatW(coresEff, boostGhz, processNm)
}

/**
 * Одно «Расчитанное»: макс. TDP из каталога → AMD base×1.35 → формула.
 */
export function calculateCpuTdpFromSpecifications(
  specifications: OnlinerSpecifications,
  hints?: CpuTdpEnrichHints,
): number | null {
  if (!shouldCalculateCpuTdp(specifications, hints)) return null

  const maxTdpText = findSpecText(specifications, MAX_TDP_KEYS)
  if (maxTdpText) {
    const catalogMaxW = parsePowerWattsFromSpecText(maxTdpText)
    if (catalogMaxW != null) return catalogMaxW
  }

  const amd = calculateAmdBaseHeatW(specifications)
  if (amd != null) return amd

  return calculateFormulaHeatW(specifications)
}

export function enrichCpuCalculatedTdpInSpecifications(
  specifications: OnlinerSpecifications,
  hints?: CpuTdpEnrichHints,
): OnlinerSpecifications {
  const tdpW = calculateCpuTdpFromSpecifications(specifications, hints)
  if (tdpW === null) return specifications
  return prependCalculatedTdpToTechnicalSpecs(
    specifications,
    tdpW,
    CALCULATED_CPU_HEAT_SPEC_NAME,
    [...LEGACY_CPU_HEAT_SPEC_NAMES, CALCULATED_COOLER_TDP_SPEC_NAME],
  )
}