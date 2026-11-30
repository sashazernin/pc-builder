import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  assignMotherboardSlotToGpu,
  compareGpuToAssignedSlot,
  formatPcieLinkLabel,
  type MotherboardPcieInfo,
  type PcieLinkSpec,
} from '../../build/extractPcieFromSpecifications'
import type { CategoryId } from '../../i18n/messages'

type PerformanceWarningKind = 'generation' | 'lanes' | 'generationAndLanes'

type BuildPcieCompatibilityContextValue = {
  reportRowGpuPcie: (rowId: string, spec: PcieLinkSpec | null) => void
  reportMotherboardPcie: (rowId: string, info: MotherboardPcieInfo | null) => void
  getPerformanceWarningKinds: (
    categoryId: CategoryId,
    rowId: string,
  ) => PerformanceWarningKind[]
  getGenerationWarningLabels: (
    categoryId: CategoryId,
    rowId: string,
  ) => { motherboardLink: string; gpuLink: string } | null
  getGenerationAndLanesWarningLabels: (
    categoryId: CategoryId,
    rowId: string,
  ) => { motherboardLink: string; gpuLink: string } | null
  getLanesWarningLabels: (
    categoryId: CategoryId,
    rowId: string,
  ) => { gpuLanes: string; boardLanes: string; gpuLink: string } | null
  hasInsufficientSlotForGpuRow: (rowId: string) => boolean
  getInsufficientSlotCounts: () => { gpuCount: number; slotCount: number } | null
}

const BuildPcieCompatibilityContext = createContext<BuildPcieCompatibilityContextValue | null>(
  null,
)

function pickLast<T>(map: Map<string, T>): T | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function pickMotherboardInfo(
  map: Map<string, MotherboardPcieInfo>,
): MotherboardPcieInfo | null {
  return pickLast(map)
}

function orderedGpuRowIds(gpuSpecs: Map<string, PcieLinkSpec>): string[] {
  return [...gpuSpecs.keys()]
}

function pcieSpecEqual(a: PcieLinkSpec, b: PcieLinkSpec): boolean {
  return a.lanes === b.lanes && a.generation === b.generation
}

function motherboardInfoEqual(a: MotherboardPcieInfo, b: MotherboardPcieInfo): boolean {
  if (a.generation !== b.generation) return false
  if (a.x16SlotCount !== b.x16SlotCount) return false
  if (a.physicalSlots.length !== b.physicalSlots.length) return false
  return a.physicalSlots.every((slot, i) => pcieSpecEqual(slot, b.physicalSlots[i]))
}

function gpuCompareForRow(
  motherboard: MotherboardPcieInfo,
  gpuSpecs: Map<string, PcieLinkSpec>,
  rowId: string,
  gpu: PcieLinkSpec,
) {
  const order = orderedGpuRowIds(gpuSpecs)
  const index = order.indexOf(rowId)
  const boardLink =
    index >= 0 ? assignMotherboardSlotToGpu(motherboard, index) : null
  return compareGpuToAssignedSlot(gpu, boardLink)
}

function warningKindsFromCompare(
  compare: ReturnType<typeof compareGpuToAssignedSlot>,
): PerformanceWarningKind[] {
  const { generationLowerOnBoard, lanesTooWideForBoard } = compare
  if (generationLowerOnBoard && lanesTooWideForBoard) return ['generationAndLanes']
  const kinds: PerformanceWarningKind[] = []
  if (generationLowerOnBoard) kinds.push('generation')
  if (lanesTooWideForBoard) kinds.push('lanes')
  return kinds
}

function findFirstGpuRowWithWarningKind(
  motherboard: MotherboardPcieInfo,
  gpuSpecs: Map<string, PcieLinkSpec>,
  kind: PerformanceWarningKind,
  hasInsufficientSlot: (rowId: string) => boolean,
): string | null {
  for (const gpuRowId of orderedGpuRowIds(gpuSpecs)) {
    if (hasInsufficientSlot(gpuRowId)) continue
    const gpu = gpuSpecs.get(gpuRowId)
    if (!gpu) continue
    const compare = gpuCompareForRow(motherboard, gpuSpecs, gpuRowId, gpu)
    if (warningKindsFromCompare(compare).includes(kind)) return gpuRowId
  }
  return null
}

export function BuildPcieCompatibilityProvider({ children }: { children: ReactNode }) {
  const gpuSpecs = useRef(new Map<string, PcieLinkSpec>())
  const motherboardInfos = useRef(new Map<string, MotherboardPcieInfo>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportRowGpuPcie = useCallback(
    (rowId: string, spec: PcieLinkSpec | null) => {
      const map = gpuSpecs.current
      if (!spec) {
        if (!map.has(rowId)) return
        map.delete(rowId)
        bump()
        return
      }
      const prev = map.get(rowId)
      if (prev && pcieSpecEqual(prev, spec)) return
      map.set(rowId, spec)
      bump()
    },
    [bump],
  )

  const reportMotherboardPcie = useCallback(
    (rowId: string, info: MotherboardPcieInfo | null) => {
      const map = motherboardInfos.current
      if (!info) {
        if (!map.has(rowId)) return
        map.delete(rowId)
        bump()
        return
      }
      const prev = map.get(rowId)
      if (prev && motherboardInfoEqual(prev, info)) return
      map.set(rowId, info)
      bump()
    },
    [bump],
  )

  const getInsufficientSlotCounts = useCallback(() => {
    void version
    const motherboard = pickMotherboardInfo(motherboardInfos.current)
    if (!motherboard) return null
    const slotCount = motherboard.physicalSlots.length
    const gpuCount = gpuSpecs.current.size
    if (slotCount === 0 || gpuCount <= slotCount) return null
    return { gpuCount, slotCount }
  }, [version])

  const hasInsufficientSlotForGpuRow = useCallback(
    (rowId: string) => {
      void version
      const motherboard = pickMotherboardInfo(motherboardInfos.current)
      if (!motherboard || motherboard.physicalSlots.length === 0) return false
      if (!gpuSpecs.current.has(rowId)) return false
      const index = orderedGpuRowIds(gpuSpecs.current).indexOf(rowId)
      if (index < 0) return false
      return index >= motherboard.physicalSlots.length
    },
    [version],
  )

  const getPerformanceWarningKinds = useCallback(
    (categoryId: CategoryId, rowId: string): PerformanceWarningKind[] => {
      void version
      if (categoryId !== 'gpu' && categoryId !== 'motherboard') return []
      const motherboard = pickMotherboardInfo(motherboardInfos.current)
      if (!motherboard) return []

      if (categoryId === 'gpu') {
        const gpu = gpuSpecs.current.get(rowId)
        if (!gpu || hasInsufficientSlotForGpuRow(rowId)) return []
        const compare = gpuCompareForRow(motherboard, gpuSpecs.current, rowId, gpu)
        return warningKindsFromCompare(compare)
      }

      const kinds = new Set<PerformanceWarningKind>()
      for (const gpuRowId of orderedGpuRowIds(gpuSpecs.current)) {
        if (hasInsufficientSlotForGpuRow(gpuRowId)) continue
        const gpu = gpuSpecs.current.get(gpuRowId)
        if (!gpu) continue
        const compare = gpuCompareForRow(motherboard, gpuSpecs.current, gpuRowId, gpu)
        for (const kind of warningKindsFromCompare(compare)) kinds.add(kind)
      }

      const ordered: PerformanceWarningKind[] = []
      if (kinds.has('generationAndLanes')) ordered.push('generationAndLanes')
      if (kinds.has('generation')) ordered.push('generation')
      if (kinds.has('lanes')) ordered.push('lanes')
      return ordered
    },
    [version, hasInsufficientSlotForGpuRow],
  )

  const getGenerationWarningLabels = useCallback(
    (categoryId: CategoryId, rowId: string) => {
      const kinds = getPerformanceWarningKinds(categoryId, rowId)
      if (!kinds.includes('generation')) return null
      const motherboard = pickMotherboardInfo(motherboardInfos.current)
      const targetRowId =
        categoryId === 'gpu'
          ? rowId
          : motherboard
            ? findFirstGpuRowWithWarningKind(
                motherboard,
                gpuSpecs.current,
                'generation',
                hasInsufficientSlotForGpuRow,
              )
            : null
      if (!targetRowId) return null
      const gpu = gpuSpecs.current.get(targetRowId)
      if (!motherboard || !gpu) return null
      const compare = gpuCompareForRow(motherboard, gpuSpecs.current, targetRowId, gpu)
      if (!compare.boardLink) return null
      return {
        motherboardLink: formatPcieLinkLabel(compare.boardLink),
        gpuLink: formatPcieLinkLabel(gpu),
      }
    },
    [getPerformanceWarningKinds, hasInsufficientSlotForGpuRow],
  )

  const getGenerationAndLanesWarningLabels = useCallback(
    (categoryId: CategoryId, rowId: string) => {
      const kinds = getPerformanceWarningKinds(categoryId, rowId)
      if (!kinds.includes('generationAndLanes')) return null
      const motherboard = pickMotherboardInfo(motherboardInfos.current)
      const targetRowId =
        categoryId === 'gpu'
          ? rowId
          : motherboard
            ? findFirstGpuRowWithWarningKind(
                motherboard,
                gpuSpecs.current,
                'generationAndLanes',
                hasInsufficientSlotForGpuRow,
              )
            : null
      if (!targetRowId) return null
      const gpu = gpuSpecs.current.get(targetRowId)
      if (!motherboard || !gpu) return null
      const compare = gpuCompareForRow(motherboard, gpuSpecs.current, targetRowId, gpu)
      if (!compare.boardLink) return null
      return {
        motherboardLink: formatPcieLinkLabel(compare.boardLink),
        gpuLink: formatPcieLinkLabel(gpu),
      }
    },
    [getPerformanceWarningKinds, hasInsufficientSlotForGpuRow],
  )

  const getLanesWarningLabels = useCallback(
    (categoryId: CategoryId, rowId: string) => {
      const kinds = getPerformanceWarningKinds(categoryId, rowId)
      if (!kinds.includes('lanes')) return null
      const motherboard = pickMotherboardInfo(motherboardInfos.current)
      const targetRowId =
        categoryId === 'gpu'
          ? rowId
          : motherboard
            ? findFirstGpuRowWithWarningKind(
                motherboard,
                gpuSpecs.current,
                'lanes',
                hasInsufficientSlotForGpuRow,
              )
            : null
      if (!targetRowId) return null
      const gpu = gpuSpecs.current.get(targetRowId)
      if (!motherboard || !gpu) return null
      const compare = gpuCompareForRow(motherboard, gpuSpecs.current, targetRowId, gpu)
      if (!compare.boardLink) return null
      return {
        gpuLanes: String(gpu.lanes),
        boardLanes: String(compare.boardLink.lanes),
        gpuLink: formatPcieLinkLabel(gpu),
      }
    },
    [getPerformanceWarningKinds, hasInsufficientSlotForGpuRow],
  )

  const value = useMemo(
    () => ({
      reportRowGpuPcie,
      reportMotherboardPcie,
      getPerformanceWarningKinds,
      getGenerationWarningLabels,
      getGenerationAndLanesWarningLabels,
      getLanesWarningLabels,
      hasInsufficientSlotForGpuRow,
      getInsufficientSlotCounts,
    }),
    [
      reportRowGpuPcie,
      reportMotherboardPcie,
      getPerformanceWarningKinds,
      getGenerationWarningLabels,
      getGenerationAndLanesWarningLabels,
      getLanesWarningLabels,
      hasInsufficientSlotForGpuRow,
      getInsufficientSlotCounts,
    ],
  )

  return (
    <BuildPcieCompatibilityContext.Provider value={value}>
      {children}
    </BuildPcieCompatibilityContext.Provider>
  )
}

export function useBuildPcieCompatibility() {
  const ctx = useContext(BuildPcieCompatibilityContext)
  if (!ctx) {
    throw new Error('useBuildPcieCompatibility must be used within BuildPcieCompatibilityProvider')
  }
  return ctx
}

export function useGpuPciePerformanceNotices(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  hasBlockingIssue: boolean,
  formatGeneration: (motherboardLink: string, gpuLink: string) => string,
  formatGenerationAndLanes: (motherboardLink: string, gpuLink: string) => string,
  formatLanes: (gpuLink: string, gpuLanes: string, boardLanes: string) => string,
): string[] {
  const {
    getPerformanceWarningKinds,
    getGenerationWarningLabels,
    getGenerationAndLanesWarningLabels,
    getLanesWarningLabels,
    hasInsufficientSlotForGpuRow,
  } = useBuildPcieCompatibility()
  if (categoryMismatch || hasBlockingIssue || !productLoaded) return []
  if (categoryId !== 'gpu' && categoryId !== 'motherboard') return []
  if (categoryId === 'gpu' && hasInsufficientSlotForGpuRow(rowId)) return []

  const kinds = getPerformanceWarningKinds(categoryId, rowId)
  if (kinds.length === 0) return []

  const notices: string[] = []
  if (kinds.includes('generationAndLanes')) {
    const labels = getGenerationAndLanesWarningLabels(categoryId, rowId)
    if (labels) {
      notices.push(formatGenerationAndLanes(labels.motherboardLink, labels.gpuLink))
    }
  }
  if (kinds.includes('generation')) {
    const labels = getGenerationWarningLabels(categoryId, rowId)
    if (labels) notices.push(formatGeneration(labels.motherboardLink, labels.gpuLink))
  }
  if (kinds.includes('lanes')) {
    const labels = getLanesWarningLabels(categoryId, rowId)
    if (labels) {
      notices.push(formatLanes(labels.gpuLink, labels.gpuLanes, labels.boardLanes))
    }
  }
  return notices
}

export function useGpuInsufficientSlotsErrorMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (gpuCount: string, slotCount: string) => string,
): string | null {
  const { hasInsufficientSlotForGpuRow, getInsufficientSlotCounts } =
    useBuildPcieCompatibility()
  if (categoryMismatch || !productLoaded) return null
  if (categoryId !== 'gpu') return null
  if (!hasInsufficientSlotForGpuRow(rowId)) return null
  const counts = getInsufficientSlotCounts()
  if (!counts) return null
  return format(String(counts.gpuCount), String(counts.slotCount))
}

export {
  extractGpuPcieSpec,
  extractMotherboardPcieInfo,
} from '../../build/extractPcieFromSpecifications'