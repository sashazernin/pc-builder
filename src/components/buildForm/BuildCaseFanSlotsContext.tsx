import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { CategoryId } from '../../i18n/messages'
import {
  buildCaseFanLayoutSlots,
  computeTotalSlotsWithFanPlacements,
  findCaseFanSizeMismatchInRange,
} from '../../build/buildCaseFanLayoutSlots'
import type { CaseFanLayoutParsed } from '../../build/caseFanLayoutTypes'
import type { CaseFanSlotCounts } from '../../build/extractCaseFanSlotsFromSpecifications'
import { useBuildHover } from './BuildHoverContext'

function pickLast<T>(map: Map<string, T>): T | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

type BuildCaseFanSlotsContextValue = {
  counts: CaseFanSlotCounts | null
  caseFanLayoutParsed: CaseFanLayoutParsed | null
  reportCaseFanSlotCounts: (rowId: string, counts: CaseFanSlotCounts | null) => void
  reportCaseFanLayoutSizes: (caseRowId: string, sizesMm: number[] | null) => void
  reportCaseFanLayoutParsed: (caseRowId: string, layout: CaseFanLayoutParsed | null) => void
  reportCaseFanProductSize: (
    fanRowId: string,
    sizeMm: number | null,
    slotIndex: number | null,
    quantity: number,
  ) => void
  getCaseFanSizeMismatchForField: (
    fanRowId: string,
    slotIndex: number,
    quantity?: number,
  ) => { fanSizeMm: number; slotSizeMm: number } | null
  reportLiquidCoolerOccupiedCaseFanSlots: (coolerRowId: string, fanCount: number | null) => void
}

const BuildCaseFanSlotsContext = createContext<BuildCaseFanSlotsContextValue | null>(null)

function anyCaseFanSizeMismatch(
  fanSizeByRow: Map<string, number>,
  fanSlotIndexByRow: Map<string, number>,
  fanQuantityByRow: Map<string, number>,
  layoutParsed: CaseFanLayoutParsed | null,
): boolean {
  if (!layoutParsed) return false
  const slots = buildCaseFanLayoutSlots(layoutParsed)
  if (slots.length === 0) return false
  for (const [fanRowId, fanSize] of fanSizeByRow) {
    const slotIndex = fanSlotIndexByRow.get(fanRowId)
    if (slotIndex == null) continue
    const quantity = Math.max(1, fanQuantityByRow.get(fanRowId) ?? 1)
    if (findCaseFanSizeMismatchInRange(slots, slotIndex, quantity, fanSize)) return true
  }
  return false
}

export function BuildCaseFanSlotsProvider({ children }: { children: ReactNode }) {
  const { setCaseFanSizeMismatchActive } = useBuildHover()
  const countsByCaseRow = useRef(new Map<string, CaseFanSlotCounts>())
  const layoutSizesByCaseRow = useRef(new Map<string, number[]>())
  const layoutParsedByCaseRow = useRef(new Map<string, CaseFanLayoutParsed>())
  const fanSizeByRow = useRef(new Map<string, number>())
  const fanSlotIndexByRow = useRef(new Map<string, number>())
  const fanQuantityByRow = useRef(new Map<string, number>())
  const coolerOccupiedFansByRow = useRef(new Map<string, number>())
  const [version, setVersion] = useState(0)

  const sumCoolerOccupiedFanSlots = useCallback(() => {
    let sum = 0
    for (const count of coolerOccupiedFansByRow.current.values()) sum += count
    return sum
  }, [])

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCaseFanSlotCounts = useCallback(
    (rowId: string, counts: CaseFanSlotCounts | null) => {
      const map = countsByCaseRow.current
      if (counts == null) {
        if (!map.has(rowId)) return
        map.delete(rowId)
        bump()
        return
      }
      const prev = map.get(rowId)
      if (
        prev &&
        prev.totalSlots === counts.totalSlots &&
        prev.installedCount === counts.installedCount &&
        prev.emptySlots === counts.emptySlots
      ) {
        return
      }
      map.set(rowId, counts)
      bump()
    },
    [bump],
  )

  const reportCaseFanLayoutSizes = useCallback(
    (caseRowId: string, sizesMm: number[] | null) => {
      const map = layoutSizesByCaseRow.current
      if (sizesMm == null) {
        if (!map.has(caseRowId)) return
        map.delete(caseRowId)
        bump()
        return
      }
      const prev = map.get(caseRowId)
      if (prev && prev.length === sizesMm.length && prev.every((v, i) => v === sizesMm[i])) return
      map.set(caseRowId, sizesMm)
      bump()
    },
    [bump],
  )

  const reportCaseFanLayoutParsed = useCallback(
    (caseRowId: string, layout: CaseFanLayoutParsed | null) => {
      const map = layoutParsedByCaseRow.current
      if (layout == null) {
        if (!map.has(caseRowId)) return
        map.delete(caseRowId)
        bump()
        return
      }
      map.set(caseRowId, layout)
      bump()
    },
    [bump],
  )

  const reportCaseFanProductSize = useCallback(
    (fanRowId: string, sizeMm: number | null, slotIndex: number | null, quantity = 1) => {
      const sizeMap = fanSizeByRow.current
      const indexMap = fanSlotIndexByRow.current
      const qtyMap = fanQuantityByRow.current
      if (sizeMm == null && slotIndex == null) {
        const hadSize = sizeMap.delete(fanRowId)
        const hadIndex = indexMap.delete(fanRowId)
        const hadQty = qtyMap.delete(fanRowId)
        if (hadSize || hadIndex || hadQty) bump()
        return
      }
      let changed = false
      if (sizeMm == null) {
        if (sizeMap.delete(fanRowId)) changed = true
      } else if (sizeMap.get(fanRowId) !== sizeMm) {
        sizeMap.set(fanRowId, sizeMm)
        changed = true
      }
      if (slotIndex == null) {
        if (indexMap.delete(fanRowId)) changed = true
      } else if (indexMap.get(fanRowId) !== slotIndex) {
        indexMap.set(fanRowId, slotIndex)
        changed = true
      }
      const safeQty = Math.max(1, quantity)
      if (qtyMap.get(fanRowId) !== safeQty) {
        qtyMap.set(fanRowId, safeQty)
        changed = true
      }
      if (changed) bump()
    },
    [bump],
  )

  const reportLiquidCoolerOccupiedCaseFanSlots = useCallback(
    (coolerRowId: string, fanCount: number | null) => {
      const map = coolerOccupiedFansByRow.current
      if (fanCount == null || fanCount <= 0) {
        if (!map.has(coolerRowId)) return
        map.delete(coolerRowId)
        bump()
        return
      }
      const prev = map.get(coolerRowId)
      if (prev === fanCount) return
      map.set(coolerRowId, fanCount)
      bump()
    },
    [bump],
  )

  const caseFanLayoutParsed = useMemo((): CaseFanLayoutParsed | null => {
    void version
    return pickLast(layoutParsedByCaseRow.current)
  }, [version])

  const counts = useMemo((): CaseFanSlotCounts | null => {
    void version
    const raw = pickLast(countsByCaseRow.current)
    if (!raw) return null

    const parsed = pickLast(layoutParsedByCaseRow.current)
    let totalSlots = raw.totalSlots
    let emptySlots = raw.emptySlots

    if (parsed) {
      const primaryTotal = buildCaseFanLayoutSlots(parsed).length
      const dynamicTotal = computeTotalSlotsWithFanPlacements(
        parsed,
        fanSlotIndexByRow.current,
        fanSizeByRow.current,
        fanQuantityByRow.current,
      )
      if (dynamicTotal > 0 && dynamicTotal < primaryTotal) {
        totalSlots = dynamicTotal
        emptySlots = Math.max(0, totalSlots - raw.installedCount)
      } else if (raw.totalSlots <= 0 && primaryTotal > 0) {
        totalSlots = primaryTotal
        emptySlots = Math.max(0, totalSlots - raw.installedCount)
      }
    }

    const base: CaseFanSlotCounts = { ...raw, totalSlots, emptySlots }
    const coolerOccupiedSlots = sumCoolerOccupiedFanSlots()
    if (coolerOccupiedSlots <= 0) return base
    return {
      ...base,
      coolerOccupiedSlots,
      effectiveEmptySlots: Math.max(0, base.emptySlots - coolerOccupiedSlots),
    }
  }, [version, sumCoolerOccupiedFanSlots])

  const caseFanSizeMismatchActive = useMemo(() => {
    void version
    const layoutParsed = pickLast(layoutParsedByCaseRow.current)
    return anyCaseFanSizeMismatch(
      fanSizeByRow.current,
      fanSlotIndexByRow.current,
      fanQuantityByRow.current,
      layoutParsed,
    )
  }, [version])

  useEffect(() => {
    setCaseFanSizeMismatchActive(caseFanSizeMismatchActive)
  }, [caseFanSizeMismatchActive, setCaseFanSizeMismatchActive])

  const getCaseFanSizeMismatchForField = useCallback(
    (
      fanRowId: string,
      slotIndex: number,
      quantity = 1,
    ): { fanSizeMm: number; slotSizeMm: number } | null => {
      void version
      const fanSize = fanSizeByRow.current.get(fanRowId)
      if (fanSize == null) return null
      const layoutParsed = pickLast(layoutParsedByCaseRow.current)
      if (!layoutParsed) return null
      const slots = buildCaseFanLayoutSlots(layoutParsed)
      if (slots.length === 0) return null
      return findCaseFanSizeMismatchInRange(slots, slotIndex, quantity, fanSize)
    },
    [version],
  )

  const value = useMemo(
    () => ({
      counts,
      caseFanLayoutParsed,
      reportCaseFanSlotCounts,
      reportCaseFanLayoutSizes,
      reportCaseFanLayoutParsed,
      reportCaseFanProductSize,
      getCaseFanSizeMismatchForField,
      reportLiquidCoolerOccupiedCaseFanSlots,
    }),
    [
      counts,
      caseFanLayoutParsed,
      reportCaseFanSlotCounts,
      reportCaseFanLayoutSizes,
      reportCaseFanLayoutParsed,
      reportCaseFanProductSize,
      getCaseFanSizeMismatchForField,
      reportLiquidCoolerOccupiedCaseFanSlots,
    ],
  )

  return (
    <BuildCaseFanSlotsContext.Provider value={value}>{children}</BuildCaseFanSlotsContext.Provider>
  )
}

export function useBuildCaseFanSlots() {
  const ctx = useContext(BuildCaseFanSlotsContext)
  if (!ctx) {
    throw new Error('useBuildCaseFanSlots must be used within BuildCaseFanSlotsProvider')
  }
  return ctx
}

export function useCaseFanSizeMismatchMessage(
  categoryId: CategoryId,
  rowId: string,
  slotIndex: number | undefined,
  quantity: number | undefined,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (fanSizeMm: string, slotSizeMm: string) => string,
): string | null {
  const { getCaseFanSizeMismatchForField } = useBuildCaseFanSlots()
  if (categoryId !== 'caseFan' || slotIndex == null) return null
  if (categoryMismatch || !productLoaded) return null
  const mismatch = getCaseFanSizeMismatchForField(rowId, slotIndex, quantity ?? 1)
  if (!mismatch) return null
  return format(String(mismatch.fanSizeMm), String(mismatch.slotSizeMm))
}