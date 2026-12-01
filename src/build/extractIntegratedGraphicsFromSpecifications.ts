import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { normalizeSpecName } from './enrichCalculatedTdpSpecHelpers'

function specValueToDisplayText(value: string | boolean | null): string | null {
  if (value === true) return 'да'
  if (value === false) return 'нет'
  if (value == null) return null
  const trimmed = value.replace(/\u00a0/g, ' ').trim()
  return trimmed || null
}

function parseSpecIntegratedGraphicsValue(value: string | boolean | null): boolean | null {
  if (value === true) return true
  if (value === false) return false
  const text = specValueToDisplayText(value)
  if (text == null) return null
  return parseIntegratedGraphicsSupportValue(text)
}

const CPU_INTEGRATED_GRAPHICS_KEYS = new Set([
  'встроенная графика',
  'integrated graphics',
  'internal graphics',
  'встроенное графическое ядро',
])

const MOTHERBOARD_IGPU_SUPPORT_KEYS = new Set([
  'поддержка встроенной графики',
  'integrated graphics support',
  'support for integrated graphics',
])

/** true — есть встроенная графика / поддержка; false — явно нет; null — не указано или не распознано */
export function parseIntegratedGraphicsSupportValue(text: string): boolean | null {
  const n = text.replace(/\u00a0/g, ' ').trim().toLowerCase()
  if (!n || n === '—' || n === '-' || n === '–') return null

  if (
    n === 'нет' ||
    n === 'no' ||
    n === '0' ||
    n.includes('не поддерж') ||
    n.includes('без встроен') ||
    n.includes('отсутств')
  ) {
    return false
  }

  if (n === 'да' || n === 'yes') return true

  const hasNamedIgpu =
    n.includes('radeon') ||
    n.includes('geforce') ||
    n.includes('uhd') ||
    n.includes('iris') ||
    n.includes('vega') ||
    (n.includes('graphics') && !n.includes('нет')) ||
    (n.includes('график') && !n.includes('нет') && !n.includes('не '))

  if (hasNamedIgpu) return true

  return null
}

function findCpuIntegratedGraphicsRaw(
  specifications: OnlinerSpecifications,
): string | boolean | null | undefined {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      const nn = normalizeSpecName(name)
      if (CPU_INTEGRATED_GRAPHICS_KEYS.has(nn)) return value
      if (nn.includes('встроен') && nn.includes('график') && !nn.includes('поддерж')) {
        return value
      }
    }
  }
  return undefined
}

function findMotherboardIgpuSupportRaw(
  specifications: OnlinerSpecifications,
): string | boolean | null | undefined {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      const nn = normalizeSpecName(name)
      if (MOTHERBOARD_IGPU_SUPPORT_KEYS.has(nn)) return value
      if (nn.includes('поддерж') && nn.includes('встроен') && nn.includes('график')) {
        return value
      }
    }
  }
  return undefined
}

export function extractCpuIntegratedGraphics(specifications: OnlinerSpecifications): boolean | null {
  const raw = findCpuIntegratedGraphicsRaw(specifications)
  if (raw === undefined) return null
  return parseSpecIntegratedGraphicsValue(raw)
}

export function extractMotherboardIntegratedGraphicsSupport(
  specifications: OnlinerSpecifications,
): boolean | null {
  const raw = findMotherboardIgpuSupportRaw(specifications)
  if (raw === undefined) return null
  return parseSpecIntegratedGraphicsValue(raw)
}