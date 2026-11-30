import { collectGpuInfoEntries } from './collectGpuInfoEntries'
import { GPU_INFO_DATABASE_URL } from './constants'
import type { GpuInfoRecord } from './gpuInfoTypes'

let cachedPromise: Promise<GpuInfoRecord[]> | null = null

export function loadGpuInfoDatabase(): Promise<GpuInfoRecord[]> {
  if (cachedPromise) return cachedPromise

  cachedPromise = (async () => {
    const response = await fetch(GPU_INFO_DATABASE_URL)
    if (!response.ok) {
      throw new Error(`gpu-info-api: HTTP ${response.status}`)
    }
    const data: unknown = await response.json()
    return collectGpuInfoEntries(data)
  })()

  cachedPromise.catch(() => {
    cachedPromise = null
  })

  return cachedPromise
}