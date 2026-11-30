/** Одна группа «NxMMM» в зоне. */
export type CaseFanLayoutFanGroup = {
  count: number
  sizeMm: number
}

/** Вентиляторы в зоне корпуса (сверху, сбоку, …). */
export type CaseFanLayoutZone = {
  zoneLabel: string
  /** Варианты через «или» (напр. 3×120 или 2×140). */
  options: CaseFanLayoutFanGroup[][]
}

/** Разбор поля «Расположение вентиляторов» и блока «установлены». */
export type CaseFanLayoutParsed = {
  available: CaseFanLayoutZone[]
  installed: CaseFanLayoutZone[] | null
  availableSlotSizesMm: number[]
  installedSlotSizesMm: number[]
}

export function primaryFanGroupsForZone(zone: CaseFanLayoutZone): CaseFanLayoutFanGroup[] {
  return zone.options[0] ?? []
}