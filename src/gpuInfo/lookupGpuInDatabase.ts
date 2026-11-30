import type { GpuInfoRecord } from './gpuInfoTypes'
import { normalizeGpuLabel } from './normalizeGpuLabel'

const PREFERRED_MATCH_KEYS = [
  'name',
  'gpu name',
  'gpu',
  'chip',
  'product name',
  'card name',
  'graphics processor',
  'model',
] as const

function stringsFromRecord(record: GpuInfoRecord): string[] {
  const preferred: string[] = []
  const rest: string[] = []

  for (const [key, value] of Object.entries(record)) {
    if (value == null) continue
    const text =
      typeof value === 'string'
        ? value.trim()
        : typeof value === 'number' && Number.isFinite(value)
          ? String(value)
          : ''
    if (!text) continue

    const keyNorm = key.trim().toLowerCase()
    if (PREFERRED_MATCH_KEYS.some((k) => keyNorm === k || keyNorm.includes(k))) {
      preferred.push(text)
    } else {
      rest.push(text)
    }
  }

  return [...preferred, ...rest]
}

function scoreMatch(query: string, candidate: string): number {
  const q = normalizeGpuLabel(query)
  const c = normalizeGpuLabel(candidate)
  if (!q || !c) return 0
  if (q === c) return 10_000
  if (q.length < 3 || c.length < 3) return 0
  if (c.includes(q)) return 5_000 + q.length
  if (q.includes(c)) return 4_000 + c.length
  return 0
}

export function lookupGpuInDatabase(
  entries: readonly GpuInfoRecord[],
  chipOrGpuName: string,
): GpuInfoRecord | null {
  const query = chipOrGpuName.trim()
  if (!query) return null

  let best: { entry: GpuInfoRecord; score: number } | null = null

  for (const entry of entries) {
    for (const candidate of stringsFromRecord(entry)) {
      const score = scoreMatch(query, candidate)
      if (score <= 0) continue
      if (!best || score > best.score) {
        best = { entry, score }
      }
    }
  }

  return best?.entry ?? null
}