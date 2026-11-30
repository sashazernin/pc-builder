import type { CaseFanLayoutFanGroup, CaseFanLayoutParsed, CaseFanLayoutZone } from './caseFanLayoutTypes'
import { primaryFanGroupsForZone } from './caseFanLayoutTypes'

const ZONE_NAMES =
  'сверху|снизу|сзади|спереди|сбоку|справа|слева|на\\s+кожухе(?:\\s+бп)?|кожух(?:е)?\\s*бп|перед(?:няя|ний)?|зад(?:няя|ний)?|верх(?:няя|ний)?|низ(?:няя|ний)?|top|bottom|rear|front|side'

/** Заголовок зоны: название, опционально «(уточнение)», двоеточие */
const ZONE_HEADER_RE = new RegExp(
  `\\s*((?:${ZONE_NAMES})(?:\\s*\\([^)]*\\))?)\\s*:`,
  'gi',
)

const INSTALLED_MARKER_RE = new RegExp(
  `(установлен[аоы]?)(?:\\s*:)?(?=(?:${ZONE_NAMES}))`,
  'gi',
)

function normalizeCaseFanLayoutRawText(text: string): string {
  let n = text.replace(/\u00a0/g, ' ').replace(/×/gi, 'x').trim()
  n = n.replace(/(мм|mm)(?=[a-zа-яё])/gi, '$1 ')
  n = n.replace(/(\d)(?=[a-zа-яё])/gi, '$1 ')
  n = n.replace(INSTALLED_MARKER_RE, '\n$1:\n')
  n = n.replace(ZONE_HEADER_RE, '\n$1:')
  n = n.replace(/\s*;\s*/g, ' ')
  n = n.replace(/\n+/g, '\n').trim()
  return n
}

/** Разделяет описание слотов и блок «установлены: …». */
export function splitCaseFanLayoutMountedVsInstalled(text: string): {
  mounted: string
  installed: string | null
} {
  const normalized = normalizeCaseFanLayoutRawText(text)
  const re = /\n\s*установлен[аоы]?\s*:?\s*/i
  const m = normalized.match(re)
  if (!m || m.index == null) {
    return { mounted: normalized, installed: null }
  }
  return {
    mounted: normalized.slice(0, m.index).trim(),
    installed: normalized.slice(m.index + m[0].length).trim(),
  }
}

function parseFanGroupsFromTextChunk(chunk: string): CaseFanLayoutFanGroup[] {
  const groups: CaseFanLayoutFanGroup[] = []
  const re = /(\d+)\s*x\s*(\d+(?:[.,]\d+)?)\s*(?:мм|mm)?/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(chunk)) !== null) {
    const count = Number.parseInt(match[1], 10)
    const sizeMm = Math.round(Number(match[2].replace(',', '.')))
    if (!Number.isFinite(count) || count <= 0 || !Number.isFinite(sizeMm) || sizeMm <= 0) continue
    groups.push({ count, sizeMm })
  }
  return groups
}

/** Все варианты зоны, разделённые «или». */
function parseFanGroupOptionsFromSegmentBody(body: string): CaseFanLayoutFanGroup[][] {
  const altParts = body.split(/\s+или\s+/i).map((p) => p.trim()).filter(Boolean)
  const parts = altParts.length > 0 ? altParts : [body.trim()]
  const options: CaseFanLayoutFanGroup[][] = []
  for (const part of parts) {
    const groups = parseFanGroupsFromTextChunk(part)
    if (groups.length > 0) options.push(groups)
  }
  return options
}

function parseFanGroupsFromSegmentBody(body: string): CaseFanLayoutFanGroup[] {
  const options = parseFanGroupOptionsFromSegmentBody(body)
  return options[0] ?? []
}

function fanGroupsToSlotSizes(groups: readonly CaseFanLayoutFanGroup[]): number[] {
  const sizes: number[] = []
  for (const g of groups) {
    for (let i = 0; i < g.count; i++) sizes.push(g.sizeMm)
  }
  return sizes
}

function expandFanGroupsFromSegment(segment: string): number[] {
  return fanGroupsToSlotSizes(parseFanGroupsFromSegmentBody(segment))
}

function parseZonesFromSegmentText(segmentText: string): CaseFanLayoutZone[] {
  const normalized = normalizeCaseFanLayoutRawText(segmentText)
  if (!normalized) return []

  const lines = normalized.split('\n').map((p) => p.trim()).filter(Boolean)
  if (lines.length === 0) {
    const options = parseFanGroupOptionsFromSegmentBody(segmentText)
    if (options.length === 0) return []
    return [{ zoneLabel: '', options }]
  }

  const zones: CaseFanLayoutZone[] = []
  for (const line of lines) {
    const colon = line.indexOf(':')
    const zoneLabel = colon >= 0 ? line.slice(0, colon).trim() : ''
    const body = colon >= 0 ? line.slice(colon + 1).trim() : line
    const options = parseFanGroupOptionsFromSegmentBody(body)
    if (options.length === 0) continue
    zones.push({ zoneLabel, options })
  }
  return zones
}

function zonesToSlotSizes(zones: readonly CaseFanLayoutZone[]): number[] {
  const sizes: number[] = []
  for (const zone of zones) sizes.push(...fanGroupsToSlotSizes(primaryFanGroupsForZone(zone)))
  return sizes
}

/** Структурированный разбор «Расположение вентиляторов» (+ «установлены», если есть). */
export function parseCaseFanLayoutParsed(text: string): CaseFanLayoutParsed | null {
  const trimmed = text.trim()
  if (!trimmed) return null

  const { mounted, installed } = splitCaseFanLayoutMountedVsInstalled(trimmed)
  const available = parseZonesFromSegmentText(mounted)
  const installedZones = installed ? parseZonesFromSegmentText(installed) : null

  if (available.length === 0 && (!installedZones || installedZones.length === 0)) return null

  return {
    available,
    installed: installedZones && installedZones.length > 0 ? installedZones : null,
    availableSlotSizesMm: zonesToSlotSizes(available),
    installedSlotSizesMm: installedZones ? zonesToSlotSizes(installedZones) : [],
  }
}

/** Слоты корпуса (без блока «установлены»), порядок слева направо по тексту. */
function parseZoneSegmentsToSlotSizes(segmentText: string): number[] {
  const normalized = normalizeCaseFanLayoutRawText(segmentText)
  if (!normalized) return []

  const lines = normalized.split('\n').map((p) => p.trim()).filter(Boolean)
  if (lines.length === 0) return expandFanGroupsFromSegment(segmentText)

  const sizes: number[] = []
  for (const line of lines) {
    const colon = line.indexOf(':')
    const body = colon >= 0 ? line.slice(colon + 1).trim() : line
    sizes.push(...expandFanGroupsFromSegment(body))
  }
  return sizes
}

export function parseCaseFanMountedSlotSizesFromLayoutText(text: string): number[] {
  const { mounted } = splitCaseFanLayoutMountedVsInstalled(text)
  if (!mounted) return []
  return parseZoneSegmentsToSlotSizes(mounted)
}

/** «3 x 120 мм», зоны и «установлены: …» → массив размеров слотов. */
export function parseCaseFanSlotSizesFromLayoutText(text: string): number[] {
  return parseCaseFanMountedSlotSizesFromLayoutText(text)
}

/** Количество штатных вентиляторов из блока «установлены: сбоку: 2x120 …». */
export function parseCaseFanInstalledCountFromLayoutText(text: string): number | null {
  const { installed } = splitCaseFanLayoutMountedVsInstalled(text)
  if (!installed) return null
  const sizes = parseZoneSegmentsToSlotSizes(installed)
  return sizes.length > 0 ? sizes.length : null
}