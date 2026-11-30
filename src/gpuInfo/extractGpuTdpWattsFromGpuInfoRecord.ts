import type { GpuInfoRecord } from './gpuInfoTypes'
import { parsePowerWattsFromSpecText } from '../build/enrichCalculatedTdpSpecHelpers'

function parseTdpValue(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.round(value)
  }
  if (typeof value === 'string') {
    return parsePowerWattsFromSpecText(value)
  }
  return null
}

/** TDP видеокарты из записи gpu-info (поля вроде «TDP (Watts)»). */
export function extractGpuTdpWattsFromGpuInfoRecord(record: GpuInfoRecord): number | null {
  let fallback: number | null = null

  for (const [key, value] of Object.entries(record)) {
    if (!/tdp/i.test(key)) continue
    const watts = parseTdpValue(value)
    if (watts == null) continue
    const keyNorm = key.trim().toLowerCase()
    if (keyNorm.includes('watt')) return watts
    if (fallback == null) fallback = watts
  }

  return fallback
}