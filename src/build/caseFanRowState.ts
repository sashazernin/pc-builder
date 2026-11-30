export type CaseFanLinkRow = {
  id: string
  value: string
  quantity: number
}

export function createCaseFanRow(value = '', quantity = 1): CaseFanLinkRow {
  return { id: crypto.randomUUID(), value, quantity: Math.max(1, quantity) }
}

/** Сворачивает повторяющиеся подряд URL из `cf` в строки с количеством. */
export function caseFanUrlsToRows(urls: string[]): CaseFanLinkRow[] {
  const rows: CaseFanLinkRow[] = []
  for (const raw of urls) {
    const value = raw.trim()
    if (!value) continue
    const last = rows[rows.length - 1]
    if (last && last.value === value) {
      last.quantity += 1
    } else {
      rows.push(createCaseFanRow(value, 1))
    }
  }
  return rows
}

/** Разворачивает строки в плоский список для `cf` в URL. */
export function caseFanRowsToUrls(rows: CaseFanLinkRow[]): string[] {
  const out: string[] = []
  for (const row of rows) {
    const url = row.value.trim()
    if (!url) continue
    const q = Math.max(1, row.quantity)
    for (let i = 0; i < q; i++) out.push(url)
  }
  return out
}

/** Сколько слотов «занимает» строка: пустое поле на экране = 1, с товаром = количество. */
export function caseFanRowSlotWeight(row: CaseFanLinkRow): number {
  if (!row.value.trim()) return 1
  return Math.max(1, row.quantity)
}

export function countCaseFanSlotsUsed(rows: CaseFanLinkRow[]): number {
  return rows.reduce((sum, row) => sum + caseFanRowSlotWeight(row), 0)
}

/** Сколько доп. вентиляторов выбрано в форме (только строки со ссылкой). */
export function countCaseFanUserAdded(rows: CaseFanLinkRow[]): number {
  return rows.reduce((sum, row) => {
    if (!row.value.trim()) return sum
    return sum + Math.max(1, row.quantity)
  }, 0)
}

export function caseFanBaseSlotIndex(
  rows: CaseFanLinkRow[],
  rowIndex: number,
  installedCount: number,
): number {
  let base = installedCount
  for (let i = 0; i < rowIndex; i++) {
    base += caseFanRowSlotWeight(rows[i])
  }
  return base
}

/** Следующий свободный слот с учётом штатных вентиляторов по зонам из описания корпуса. */
export function caseFanBaseSlotIndexFromLayout(
  rows: CaseFanLinkRow[],
  rowIndex: number,
  occupiedGlobalIndices: ReadonlySet<number>,
  maxSlotCount: number,
): number {
  let pos = 0
  for (let r = 0; r < rowIndex; r++) {
    const weight = caseFanRowSlotWeight(rows[r])
    for (let i = 0; i < weight; i++) {
      while (pos < maxSlotCount && occupiedGlobalIndices.has(pos)) pos++
      if (pos >= maxSlotCount) break
      pos++
    }
  }
  while (pos < maxSlotCount && occupiedGlobalIndices.has(pos)) pos++
  return pos
}

/** Урезает количество и строки, если свободных слотов корпуса стало меньше. */
export function clampCaseFanRowsToEmptySlots(
  rows: CaseFanLinkRow[],
  emptySlots: number,
): CaseFanLinkRow[] {
  let budget = Math.max(0, emptySlots)
  const next: CaseFanLinkRow[] = []
  for (const row of rows) {
    if (!row.value.trim()) {
      if (budget <= 0) break
      budget -= 1
      next.push(row)
      continue
    }
    if (budget <= 0) break
    const quantity = Math.min(Math.max(1, row.quantity), budget)
    budget -= quantity
    next.push({ ...row, quantity })
  }
  if (next.length === 0 && emptySlots > 0) {
    return [createCaseFanRow()]
  }
  return next
}