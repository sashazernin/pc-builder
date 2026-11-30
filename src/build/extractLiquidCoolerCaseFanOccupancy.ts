import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { findSpecText, parseCountFromSpecText } from './enrichCalculatedTdpSpecHelpers'

const COOLING_METHOD_KEYS = new Set(['метод охлаждения', 'cooling method'])
const PRODUCT_TYPE_KEYS = new Set(['тип', 'type'])
const FAN_COUNT_KEYS = new Set(['количество вентиляторов', 'number of fans', 'fan count'])
const AIO_SIZE_KEYS = new Set(['типоразмер сжо', 'aio size', 'radiator size'])

function isLiquidCoolingMethod(text: string): boolean {
  const n = text.toLowerCase()
  return n.includes('жидкост') || n.includes('liquid')
}

export function isLiquidCpuCooler(specifications: OnlinerSpecifications): boolean {
  const method = findSpecText(specifications, COOLING_METHOD_KEYS)
  if (method && isLiquidCoolingMethod(method)) return true

  const type = findSpecText(specifications, PRODUCT_TYPE_KEYS)
  if (type) {
    const t = type.toLowerCase()
    if (t.includes('система') && t.includes('жидкост')) return true
    if (t.includes('liquid') && t.includes('cool')) return true
  }

  return findSpecText(specifications, AIO_SIZE_KEYS) != null
}

/** Сколько слотов корпуса занимает СЖО (вентиляторы на радиаторе). */
export function extractLiquidCoolerCaseFanOccupancy(
  specifications: OnlinerSpecifications,
): number | null {
  if (!isLiquidCpuCooler(specifications)) return null

  const fanCountText = findSpecText(specifications, FAN_COUNT_KEYS)
  if (!fanCountText) return null

  const count = parseCountFromSpecText(fanCountText)
  if (count == null || count <= 0) return null
  return count
}