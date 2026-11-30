import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { findSpecText } from './enrichCalculatedTdpSpecHelpers'
import { parseLengthMmFromSpecText } from './extractGpuLengthFromSpecifications'

const FAN_DIAMETER_KEYS = new Set([
  'диаметр вентилятора',
  'fan diameter',
  'размер вентилятора',
  'fan size',
])

const FAN_LENGTH_KEYS = new Set(['длина', 'length'])
const FAN_WIDTH_KEYS = new Set(['ширина', 'width'])

/** Квадрат рамы вентилятора в мм (120, 140, 200 …) */
export function extractFanFrameSizeMm(specifications: OnlinerSpecifications): number | null {
  const diameterText = findSpecText(specifications, FAN_DIAMETER_KEYS)
  if (diameterText) {
    const fromDiameter = parseLengthMmFromSpecText(diameterText)
    if (fromDiameter != null) return fromDiameter
    const asCount = diameterText.match(/(\d+)/)
    if (asCount) {
      const n = Number.parseInt(asCount[1], 10)
      if (Number.isFinite(n) && n > 0) return n
    }
  }

  const lengthText = findSpecText(specifications, FAN_LENGTH_KEYS)
  const widthText = findSpecText(specifications, FAN_WIDTH_KEYS)
  const lengthMm = lengthText ? parseLengthMmFromSpecText(lengthText) : null
  const widthMm = widthText ? parseLengthMmFromSpecText(widthText) : null

  if (lengthMm != null && widthMm != null) {
    return Math.max(lengthMm, widthMm)
  }
  return lengthMm ?? widthMm
}