import type { CaseFanLayoutParsed, CaseFanLayoutZone } from './caseFanLayoutTypes'
import { primaryFanGroupsForZone } from './caseFanLayoutTypes'

export type CaseFanLayoutSlot = {
  /** Допустимые диаметры в этом физическом месте (учёт «3×120 или 2×140»). */
  allowedSizesMm: number[]
  zoneLabel: string
  zoneIndex: number
  indexInZone: number
}

export type CaseFanLayoutZoneSpan = {
  zone: CaseFanLayoutZone
  zoneIndex: number
  globalStart: number
  primarySpan: number
  alternateSpan: number | null
  alternateOnlySizeMm: number | null
}

function fanGroupsTotalCount(groups: { count: number; sizeMm: number }[]): number {
  return groups.reduce((sum, g) => sum + g.count, 0)
}

function primarySpanForZone(zone: CaseFanLayoutZone): number {
  return fanGroupsTotalCount(primaryFanGroupsForZone(zone))
}

function alternateOptionForZone(zone: CaseFanLayoutZone): {
  span: number
  sizeMm: number
} | null {
  if (zone.options.length < 2) return null
  const alt = zone.options[1]
  if (!alt?.length) return null
  const sizeMm = alt[0]?.sizeMm
  if (sizeMm == null) return null
  const span = fanGroupsTotalCount(alt)
  if (span <= 0) return null
  return { span, sizeMm }
}

export function buildCaseFanLayoutZoneSpans(parsed: CaseFanLayoutParsed): CaseFanLayoutZoneSpan[] {
  let globalStart = 0
  const spans: CaseFanLayoutZoneSpan[] = []
  parsed.available.forEach((zone, zoneIndex) => {
    const primarySpan = primarySpanForZone(zone)
  if (primarySpan <= 0) return
    const alt = alternateOptionForZone(zone)
    spans.push({
      zone,
      zoneIndex,
      globalStart,
      primarySpan,
      alternateSpan: alt?.span ?? null,
      alternateOnlySizeMm: alt?.sizeMm ?? null,
    })
    globalStart += primarySpan
  })
  return spans
}

function installedCountInZone(parsed: CaseFanLayoutParsed, zoneLabel: string): number {
  if (!parsed.installed) return 0
  const norm = zoneLabel.trim().toLowerCase()
  if (!norm) return 0
  const match = parsed.installed.find((z) => z.zoneLabel.trim().toLowerCase() === norm)
  if (!match) return 0
  return match.options.reduce(
    (sum, opt) => sum + opt.reduce((s, g) => s + g.count, 0),
    0,
  )
}

/** Глобальные индексы слотов, занятых штатными вентиляторами (по зонам из описания). */
export function occupiedSlotIndicesFromLayout(parsed: CaseFanLayoutParsed): Set<number> {
  const occupied = new Set<number>()
  const spans = buildCaseFanLayoutZoneSpans(parsed)
  for (const span of spans) {
    const installedInZone = installedCountInZone(parsed, span.zone.zoneLabel)
    for (let i = 0; i < installedInZone && i < span.primarySpan; i++) {
      occupied.add(span.globalStart + i)
    }
  }
  return occupied
}

export function buildCaseFanLayoutSlots(parsed: CaseFanLayoutParsed): CaseFanLayoutSlot[] {
  const slots: CaseFanLayoutSlot[] = []
  const spans = buildCaseFanLayoutZoneSpans(parsed)

  for (const span of spans) {
    for (let i = 0; i < span.primarySpan; i++) {
      const allowed = new Set<number>()
      for (const opt of span.zone.options) {
        let pos = 0
        for (const g of opt) {
          for (let j = 0; j < g.count; j++) {
            if (pos === i) allowed.add(g.sizeMm)
            pos++
          }
        }
      }
      slots.push({
        allowedSizesMm: [...allowed],
        zoneLabel: span.zone.zoneLabel,
        zoneIndex: span.zoneIndex,
        indexInZone: i,
      })
    }
  }
  return slots
}

type FanPlacement = {
  startSlot: number
  quantity: number
  sizeMm: number
}

function collectFanPlacements(
  fanSlotIndexByRow: Map<string, number>,
  fanSizeByRow: Map<string, number>,
  fanQuantityByRow: Map<string, number>,
): FanPlacement[] {
  const list: FanPlacement[] = []
  for (const [rowId, startSlot] of fanSlotIndexByRow) {
    const sizeMm = fanSizeByRow.get(rowId)
    if (sizeMm == null) continue
    const quantity = Math.max(1, fanQuantityByRow.get(rowId) ?? 1)
    list.push({ startSlot, quantity, sizeMm })
  }
  return list
}

function zoneUsesAlternateSpan(
  span: CaseFanLayoutZoneSpan,
  placements: FanPlacement[],
): boolean {
  if (span.alternateSpan == null || span.alternateOnlySizeMm == null) return false
  const zoneStart = span.globalStart
  const zoneEnd = zoneStart + span.primarySpan
  for (const p of placements) {
    for (let i = 0; i < p.quantity; i++) {
      const idx = p.startSlot + i
      if (idx < zoneStart || idx >= zoneEnd) continue
      if (p.sizeMm === span.alternateOnlySizeMm) return true
    }
  }
  return false
}

/** Число слотов с учётом «3×120 или 2×140» в зоне. */
export function computeTotalSlotsWithFanPlacements(
  parsed: CaseFanLayoutParsed,
  fanSlotIndexByRow: Map<string, number>,
  fanSizeByRow: Map<string, number>,
  fanQuantityByRow: Map<string, number>,
): number {
  const placements = collectFanPlacements(fanSlotIndexByRow, fanSizeByRow, fanQuantityByRow)
  const spans = buildCaseFanLayoutZoneSpans(parsed)
  let total = 0
  for (const span of spans) {
    const useAlt = zoneUsesAlternateSpan(span, placements)
    total += useAlt && span.alternateSpan != null ? span.alternateSpan : span.primarySpan
  }
  return total
}

export function fanFitsLayoutSlot(fanSizeMm: number, slot: CaseFanLayoutSlot | undefined): boolean {
  if (!slot) return false
  return slot.allowedSizesMm.includes(fanSizeMm)
}

export function findCaseFanSizeMismatchInRange(
  slots: CaseFanLayoutSlot[],
  startSlot: number,
  quantity: number,
  fanSizeMm: number,
): { fanSizeMm: number; slotSizeMm: number } | null {
  const safeQty = Math.max(1, quantity)
  for (let i = 0; i < safeQty; i++) {
    const slot = slots[startSlot + i]
    if (!slot) continue
    if (fanFitsLayoutSlot(fanSizeMm, slot)) continue
    const displaySize = slot.allowedSizesMm[0] ?? 0
    return { fanSizeMm, slotSizeMm: displaySize }
  }
  return null
}