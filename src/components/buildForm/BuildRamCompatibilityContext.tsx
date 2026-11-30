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
import { formatFrequencyMhzLabel } from '../../build/extractRamSlotsFromSpecifications'
import {
  formatMemorySpecLabel,
  memorySpecsCompatible,
  type MemorySpec,
} from '../../build/extractMemoryFromSpecifications'
import type { CategoryId } from '../../i18n/messages'
import { useBuildHover } from './BuildHoverContext'

type RamPairCategory = 'ram' | 'motherboard'

function isRamPairCategory(id: CategoryId): id is RamPairCategory {
  return id === 'ram' || id === 'motherboard'
}

function rowMemoryKey(categoryId: RamPairCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

function rowIdFromMemoryKey(key: string): string {
  const sep = key.indexOf('\0')
  return sep >= 0 ? key.slice(sep + 1) : key
}

type RamMismatchLabels = {
  ramMemoryLabel: string
  motherboardMemoryLabel: string
}

type BuildRamCompatibilityContextValue = {
  reportRowMemory: (categoryId: CategoryId, rowId: string, spec: MemorySpec | null) => void
  reportRowRamModuleCount: (rowId: string, moduleCount: number | null) => void
  reportRowRamCapacityGb: (rowId: string, capacityGb: number | null) => void
  reportMotherboardMemorySlotCount: (rowId: string, slotCount: number | null) => void
  reportMotherboardMaxMemoryGb: (rowId: string, maxGb: number | null) => void
  incompatible: boolean
  getRamMismatchLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => RamMismatchLabels | null
  hasInsufficientRamSlotsForRow: (rowId: string) => boolean
  getRamSlotOverflowCounts: () => { moduleCount: number; slotCount: number } | null
  hasRamCapacityOverflowForRow: (rowId: string) => boolean
  getRamCapacityOverflowCounts: () => { totalGb: number; maxGb: number } | null
  getRamFrequencyWarningLabels: (
    categoryId: CategoryId,
    rowId: string,
  ) => { ramFrequency: string; motherboardFrequency: string } | null
  reportRowRamFrequencyMhz: (rowId: string, mhz: number | null) => void
  reportMotherboardMaxMemoryFrequencyMhz: (rowId: string, mhz: number | null) => void
}

const BuildRamCompatibilityContext = createContext<BuildRamCompatibilityContextValue | null>(null)

function pickLastSpec(map: Map<string, MemorySpec>): MemorySpec | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function pickLastNumber(map: Map<string, number>): number | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function totalRamModules(moduleCounts: Map<string, number>): number {
  let total = 0
  for (const count of moduleCounts.values()) total += count
  return total
}

/** Строка RAM, из‑за которой сумма превышает лимит (слоты или ГБ) */
function isRamRowOverCumulativeLimit(
  rowId: string,
  limit: number,
  values: Map<string, number>,
): boolean {
  const order = [...values.keys()]
  let used = 0
  for (const key of order) {
    const rid = rowIdFromMemoryKey(key)
    const amount = values.get(key) ?? 0
    if (rid === rowId) return used + amount > limit
    used += amount
  }
  return false
}

function totalFromMap(values: Map<string, number>): number {
  let total = 0
  for (const v of values.values()) total += v
  return total
}

export function BuildRamCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setRamMismatchActive } = useBuildHover()
  const ramSpecs = useRef(new Map<string, MemorySpec>())
  const motherboardSpecs = useRef(new Map<string, MemorySpec>())
  const ramModuleCounts = useRef(new Map<string, number>())
  const ramCapacityGb = useRef(new Map<string, number>())
  const motherboardSlotCounts = useRef(new Map<string, number>())
  const motherboardMaxMemoryGb = useRef(new Map<string, number>())
  const ramFrequencyMhz = useRef(new Map<string, number>())
  const motherboardMaxFrequencyMhz = useRef(new Map<string, number>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportRowMemory = useCallback(
    (categoryId: CategoryId, rowId: string, spec: MemorySpec | null) => {
      if (!isRamPairCategory(categoryId)) return
      const key = rowMemoryKey(categoryId, rowId)
      const map = categoryId === 'ram' ? ramSpecs.current : motherboardSpecs.current
      if (!spec) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev && prev.ddr === spec.ddr && prev.formFactor === spec.formFactor) return
      map.set(key, spec)
      bump()
    },
    [bump],
  )

  const reportRowRamModuleCount = useCallback(
    (rowId: string, moduleCount: number | null) => {
      const key = rowMemoryKey('ram', rowId)
      const map = ramModuleCounts.current
      if (moduleCount == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === moduleCount) return
      map.set(key, moduleCount)
      bump()
    },
    [bump],
  )

  const reportRowRamCapacityGb = useCallback(
    (rowId: string, capacityGb: number | null) => {
      const key = rowMemoryKey('ram', rowId)
      const map = ramCapacityGb.current
      if (capacityGb == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === capacityGb) return
      map.set(key, capacityGb)
      bump()
    },
    [bump],
  )

  const reportMotherboardMemorySlotCount = useCallback(
    (rowId: string, slotCount: number | null) => {
      const key = rowMemoryKey('motherboard', rowId)
      const map = motherboardSlotCounts.current
      if (slotCount == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === slotCount) return
      map.set(key, slotCount)
      bump()
    },
    [bump],
  )

  const reportMotherboardMaxMemoryGb = useCallback(
    (rowId: string, maxGb: number | null) => {
      const key = rowMemoryKey('motherboard', rowId)
      const map = motherboardMaxMemoryGb.current
      if (maxGb == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === maxGb) return
      map.set(key, maxGb)
      bump()
    },
    [bump],
  )

  const reportRowRamFrequencyMhz = useCallback(
    (rowId: string, mhz: number | null) => {
      const key = rowMemoryKey('ram', rowId)
      const map = ramFrequencyMhz.current
      if (mhz == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === mhz) return
      map.set(key, mhz)
      bump()
    },
    [bump],
  )

  const reportMotherboardMaxMemoryFrequencyMhz = useCallback(
    (rowId: string, mhz: number | null) => {
      const key = rowMemoryKey('motherboard', rowId)
      const map = motherboardMaxFrequencyMhz.current
      if (mhz == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === mhz) return
      map.set(key, mhz)
      bump()
    },
    [bump],
  )

  const incompatible = useMemo(() => {
    void version
    const motherboard = pickLastSpec(motherboardSpecs.current)
    if (!motherboard) return false
    for (const ram of ramSpecs.current.values()) {
      if (!memorySpecsCompatible(ram, motherboard)) return true
    }
    return false
  }, [version])

  const getRamSlotOverflowCounts = useCallback((): {
    moduleCount: number
    slotCount: number
  } | null => {
    void version
    const slotCount = pickLastNumber(motherboardSlotCounts.current)
    if (slotCount == null || slotCount <= 0) return null
    const moduleCount = totalRamModules(ramModuleCounts.current)
    if (moduleCount <= slotCount) return null
    return { moduleCount, slotCount }
  }, [version])

  const getRamCapacityOverflowCounts = useCallback((): {
    totalGb: number
    maxGb: number
  } | null => {
    void version
    const maxGb = pickLastNumber(motherboardMaxMemoryGb.current)
    if (maxGb == null || maxGb <= 0) return null
    const totalGb = totalFromMap(ramCapacityGb.current)
    if (totalGb <= maxGb) return null
    return { totalGb, maxGb }
  }, [version])

  const hasInsufficientRamSlotsForRow = useCallback(
    (rowId: string) => {
      void version
      const slotCount = pickLastNumber(motherboardSlotCounts.current)
      if (slotCount == null || slotCount <= 0) return false
      const key = rowMemoryKey('ram', rowId)
      if (!ramModuleCounts.current.has(key)) return false
      return isRamRowOverCumulativeLimit(rowId, slotCount, ramModuleCounts.current)
    },
    [version],
  )

  const hasRamCapacityOverflowForRow = useCallback(
    (rowId: string) => {
      void version
      const maxGb = pickLastNumber(motherboardMaxMemoryGb.current)
      if (maxGb == null || maxGb <= 0) return false
      const key = rowMemoryKey('ram', rowId)
      if (!ramCapacityGb.current.has(key)) return false
      return isRamRowOverCumulativeLimit(rowId, maxGb, ramCapacityGb.current)
    },
    [version],
  )

  const getRamMismatchLabelsForField = useCallback(
    (categoryId: CategoryId, rowId: string): RamMismatchLabels | null => {
      void version
      const motherboard = pickLastSpec(motherboardSpecs.current)
      if (!motherboard) return null
      const motherboardMemoryLabel = formatMemorySpecLabel(motherboard)

      if (categoryId === 'ram') {
        const ram = ramSpecs.current.get(rowMemoryKey('ram', rowId))
        if (!ram || memorySpecsCompatible(ram, motherboard)) return null
        return {
          ramMemoryLabel: formatMemorySpecLabel(ram),
          motherboardMemoryLabel,
        }
      }

      if (categoryId === 'motherboard') {
        let conflicting: MemorySpec | null = null
        for (const ram of ramSpecs.current.values()) {
          if (!memorySpecsCompatible(ram, motherboard)) {
            conflicting = ram
            break
          }
        }
        if (!conflicting) return null
        return {
          ramMemoryLabel: formatMemorySpecLabel(conflicting),
          motherboardMemoryLabel,
        }
      }

      return null
    },
    [version],
  )

  const getRamFrequencyWarningLabels = useCallback(
    (
      categoryId: CategoryId,
      rowId: string,
    ): { ramFrequency: string; motherboardFrequency: string } | null => {
      void version
      const mbMax = pickLastNumber(motherboardMaxFrequencyMhz.current)
      if (mbMax == null || mbMax <= 0) return null

      const formatPair = (ramMhz: number) => ({
        ramFrequency: formatFrequencyMhzLabel(ramMhz),
        motherboardFrequency: formatFrequencyMhzLabel(mbMax),
      })

      if (categoryId === 'ram') {
        const ramMhz = ramFrequencyMhz.current.get(rowMemoryKey('ram', rowId))
        if (ramMhz == null || ramMhz <= mbMax) return null
        return formatPair(ramMhz)
      }

      if (categoryId === 'motherboard') {
        for (const [key, ramMhz] of ramFrequencyMhz.current.entries()) {
          if (ramMhz > mbMax) {
            void key
            return formatPair(ramMhz)
          }
        }
      }

      return null
    },
    [version],
  )

  useEffect(() => {
    setRamMismatchActive(incompatible)
  }, [incompatible, setRamMismatchActive])

  const value = useMemo(
    () => ({
      reportRowMemory,
      reportRowRamModuleCount,
      reportRowRamCapacityGb,
      reportMotherboardMemorySlotCount,
      reportMotherboardMaxMemoryGb,
      reportRowRamFrequencyMhz,
      reportMotherboardMaxMemoryFrequencyMhz,
      incompatible,
      getRamMismatchLabelsForField,
      hasInsufficientRamSlotsForRow,
      getRamSlotOverflowCounts,
      hasRamCapacityOverflowForRow,
      getRamCapacityOverflowCounts,
      getRamFrequencyWarningLabels,
    }),
    [
      reportRowMemory,
      reportRowRamModuleCount,
      reportRowRamCapacityGb,
      reportMotherboardMemorySlotCount,
      reportMotherboardMaxMemoryGb,
      reportRowRamFrequencyMhz,
      reportMotherboardMaxMemoryFrequencyMhz,
      incompatible,
      getRamMismatchLabelsForField,
      hasInsufficientRamSlotsForRow,
      getRamSlotOverflowCounts,
      hasRamCapacityOverflowForRow,
      getRamCapacityOverflowCounts,
      getRamFrequencyWarningLabels,
    ],
  )

  return (
    <BuildRamCompatibilityContext.Provider value={value}>{children}</BuildRamCompatibilityContext.Provider>
  )
}

export function useBuildRamCompatibility() {
  const ctx = useContext(BuildRamCompatibilityContext)
  if (!ctx) {
    throw new Error('useBuildRamCompatibility must be used within BuildRamCompatibilityProvider')
  }
  return ctx
}

export function useRamMismatchMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (ramMemory: string, motherboardMemory: string) => string,
): string | null {
  const { getRamMismatchLabelsForField } = useBuildRamCompatibility()
  if (categoryMismatch || !productLoaded) return null
  if (categoryId !== 'ram' && categoryId !== 'motherboard') return null
  const labels = getRamMismatchLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(labels.ramMemoryLabel, labels.motherboardMemoryLabel)
}

export function useRamInsufficientSlotsErrorMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (moduleCount: string, slotCount: string) => string,
): string | null {
  const { hasInsufficientRamSlotsForRow, getRamSlotOverflowCounts } =
    useBuildRamCompatibility()
  if (categoryMismatch || !productLoaded) return null
  if (categoryId === 'ram') {
    if (!hasInsufficientRamSlotsForRow(rowId)) return null
  } else if (categoryId === 'motherboard') {
    if (!getRamSlotOverflowCounts()) return null
  } else {
    return null
  }
  const counts = getRamSlotOverflowCounts()
  if (!counts) return null
  return format(String(counts.moduleCount), String(counts.slotCount))
}

export function useRamCapacityOverflowErrorMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (totalGb: string, maxGb: string) => string,
): string | null {
  const { hasRamCapacityOverflowForRow, getRamCapacityOverflowCounts } =
    useBuildRamCompatibility()
  if (categoryMismatch || !productLoaded) return null
  if (categoryId === 'ram') {
    if (!hasRamCapacityOverflowForRow(rowId)) return null
  } else if (categoryId === 'motherboard') {
    if (!getRamCapacityOverflowCounts()) return null
  } else {
    return null
  }
  const counts = getRamCapacityOverflowCounts()
  if (!counts) return null
  return format(String(counts.totalGb), String(counts.maxGb))
}

export function useRamFrequencyWarningMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  hasBlockingIssue: boolean,
  format: (ramFrequency: string, motherboardFrequency: string) => string,
): string | null {
  const { getRamFrequencyWarningLabels } = useBuildRamCompatibility()
  if (categoryMismatch || hasBlockingIssue || !productLoaded) return null
  if (categoryId !== 'ram' && categoryId !== 'motherboard') return null
  const labels = getRamFrequencyWarningLabels(categoryId, rowId)
  if (!labels) return null
  return format(labels.ramFrequency, labels.motherboardFrequency)
}
