import type { GpuInfoRecord } from './gpuInfoTypes'

function isPlainRecord(value: unknown): value is GpuInfoRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Приводит ответ gpu-info-api к плоскому списку записей о GPU. */
export function collectGpuInfoEntries(data: unknown): GpuInfoRecord[] {
  if (Array.isArray(data)) {
    return data.filter(isPlainRecord)
  }

  if (!isPlainRecord(data)) return []

  const fromGpus = data.gpus
  if (Array.isArray(fromGpus)) {
    return fromGpus.filter(isPlainRecord)
  }

  const entries: GpuInfoRecord[] = []
  for (const value of Object.values(data)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (isPlainRecord(item)) entries.push(item)
      }
    } else if (isPlainRecord(value)) {
      entries.push(value)
    }
  }

  return entries
}