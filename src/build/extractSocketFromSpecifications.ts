import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'

const SOCKET_SPEC_NAMES = new Set(['сокет', 'socket'])

export function normalizeSocketValue(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, ' ')
}

function findSocketSpecText(specifications: OnlinerSpecifications): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      const key = name.trim().toLowerCase()
      if (!SOCKET_SPEC_NAMES.has(key)) continue
      return value.trim()
    }
  }
  return null
}

/** Значение «Сокет» из таблиц характеристик Onlíner */
export function extractSocketFromSpecifications(
  specifications: OnlinerSpecifications,
): string | null {
  const text = findSocketSpecText(specifications)
  if (!text) return null
  return normalizeSocketValue(text)
}

/** Список сокетов кулера из поля «Сокет» (через запятую) */
export function parseCoolerSupportedSocketsFromSpecText(text: string): string[] {
  return text
    .split(/[,;]/)
    .map((part) => normalizeSocketValue(part))
    .filter((s) => s.length > 0)
}

export function extractCoolerSupportedSocketsFromSpecifications(
  specifications: OnlinerSpecifications,
): string[] | null {
  const text = findSocketSpecText(specifications)
  if (!text) return null
  const list = parseCoolerSupportedSocketsFromSpecText(text)
  return list.length > 0 ? list : null
}

export function coolerSupportsCpuSocket(supportedSockets: string[], cpuSocket: string): boolean {
  const cpu = normalizeSocketValue(cpuSocket)
  return supportedSockets.some((socket) => socket === cpu)
}