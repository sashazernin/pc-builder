import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { findSpecText } from '../build/enrichCalculatedTdpSpecHelpers'

const GPU_PROCESSOR_KEYS = new Set([
  'графический процессор',
  'graphics processor',
  'gpu',
  'chip',
  'gpu chip',
  'видеопроцессор',
])

export function extractGpuProcessorFromSpecifications(
  specifications: OnlinerSpecifications,
): string | null {
  const text = findSpecText(specifications, GPU_PROCESSOR_KEYS)
  return text?.trim() || null
}