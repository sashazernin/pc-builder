import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'

const GPU_LENGTH_KEYS = new Set(['длина видеокарты', 'gpu length', 'graphics card length'])
const CASE_MAX_GPU_LENGTH_KEYS = new Set([
  'макс. длина видеокарты',
  'максимальная длина видеокарты',
  'max gpu length',
  'max graphics card length',
  'maximum gpu length',
])

function findSpecText(specifications: OnlinerSpecifications, keys: Set<string>): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (keys.has(name.trim().toLowerCase())) return value.trim()
    }
  }
  return null
}

/** Парсит длину в мм из строки Onliner («249 мм», «249mm» и т.п.) */
export function parseLengthMmFromSpecText(text: string): number | null {
  const normalized = text.replace(/\u00a0/g, ' ').trim()
  if (!normalized) return null

  // Не использовать \b после «мм»: в JS граница слова после кириллицы не ставится
  const withUnit = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:мм|mm)/i)
  if (withUnit) {
    const n = Number(withUnit[1].replace(',', '.'))
    return Number.isFinite(n) ? Math.round(n) : null
  }

  const bare = normalized.match(/^(\d+(?:[.,]\d+)?)$/)
  if (bare) {
    const n = Number(bare[1].replace(',', '.'))
    return Number.isFinite(n) ? Math.round(n) : null
  }

  return null
}

export function extractGpuLengthMm(specifications: OnlinerSpecifications): number | null {
  const text = findSpecText(specifications, GPU_LENGTH_KEYS)
  if (!text) return null
  return parseLengthMmFromSpecText(text)
}

export function extractCaseMaxGpuLengthMm(specifications: OnlinerSpecifications): number | null {
  const text = findSpecText(specifications, CASE_MAX_GPU_LENGTH_KEYS)
  if (!text) return null
  return parseLengthMmFromSpecText(text)
}