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
import { useBuildHover } from './BuildHoverContext'

type GpuLengthPairCategory = 'case' | 'gpu'

function rowGpuLengthKey(categoryId: GpuLengthPairCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

export type GpuLengthMismatchLabels = {
  gpuLengthMm: number
  caseMaxLengthMm: number
}

type BuildGpuLengthCompatibilityContextValue = {
  reportCaseMaxGpuLengthMm: (rowId: string, maxMm: number | null) => void
  reportGpuLengthMm: (rowId: string, lengthMm: number | null) => void
  incompatible: boolean
  getGpuLengthMismatchLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => GpuLengthMismatchLabels | null
}

const BuildGpuLengthCompatibilityContext =
  createContext<BuildGpuLengthCompatibilityContextValue | null>(null)

function pickLastCaseMaxMm(map: Map<string, number>): number | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

export function BuildGpuLengthCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setGpuLengthMismatchActive } = useBuildHover()
  const caseMaxMmByRow = useRef(new Map<string, number>())
  const gpuLengthMmByRow = useRef(new Map<string, number>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCaseMaxGpuLengthMm = useCallback(
    (rowId: string, maxMm: number | null) => {
      const key = rowGpuLengthKey('case', rowId)
      const map = caseMaxMmByRow.current
      if (maxMm == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === maxMm) return
      map.set(key, maxMm)
      bump()
    },
    [bump],
  )

  const reportGpuLengthMm = useCallback(
    (rowId: string, lengthMm: number | null) => {
      const key = rowGpuLengthKey('gpu', rowId)
      const map = gpuLengthMmByRow.current
      if (lengthMm == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === lengthMm) return
      map.set(key, lengthMm)
      bump()
    },
    [bump],
  )

  const incompatible = useMemo(() => {
    void version
    const caseMax = pickLastCaseMaxMm(caseMaxMmByRow.current)
    if (caseMax == null) return false
    for (const lengthMm of gpuLengthMmByRow.current.values()) {
      if (lengthMm > caseMax) return true
    }
    return false
  }, [version])

  const getGpuLengthMismatchLabelsForField = useCallback(
    (categoryId: CategoryId, rowId: string): GpuLengthMismatchLabels | null => {
      void version
      if (categoryId !== 'case' && categoryId !== 'gpu') return null
      const caseMax = pickLastCaseMaxMm(caseMaxMmByRow.current)
      if (caseMax == null) return null

      if (categoryId === 'gpu') {
        const gpuLen = gpuLengthMmByRow.current.get(rowGpuLengthKey('gpu', rowId))
        if (gpuLen == null || gpuLen <= caseMax) return null
        return { gpuLengthMm: gpuLen, caseMaxLengthMm: caseMax }
      }

      let worstGpu: number | null = null
      for (const lengthMm of gpuLengthMmByRow.current.values()) {
        if (lengthMm <= caseMax) continue
        if (worstGpu == null || lengthMm > worstGpu) worstGpu = lengthMm
      }
      if (worstGpu == null) return null
      return { gpuLengthMm: worstGpu, caseMaxLengthMm: caseMax }
    },
    [version],
  )

  useEffect(() => {
    setGpuLengthMismatchActive(incompatible)
  }, [incompatible, setGpuLengthMismatchActive])

  const value = useMemo(
    () => ({
      reportCaseMaxGpuLengthMm,
      reportGpuLengthMm,
      incompatible,
      getGpuLengthMismatchLabelsForField,
    }),
    [
      reportCaseMaxGpuLengthMm,
      reportGpuLengthMm,
      incompatible,
      getGpuLengthMismatchLabelsForField,
    ],
  )

  return (
    <BuildGpuLengthCompatibilityContext.Provider value={value}>
      {children}
    </BuildGpuLengthCompatibilityContext.Provider>
  )
}

export function useBuildGpuLengthCompatibility() {
  const ctx = useContext(BuildGpuLengthCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildGpuLengthCompatibility must be used within BuildGpuLengthCompatibilityProvider',
    )
  }
  return ctx
}

export function useGpuLengthMismatchMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (gpuLengthMm: string, caseMaxLengthMm: string) => string,
): string | null {
  const { incompatible, getGpuLengthMismatchLabelsForField } = useBuildGpuLengthCompatibility()
  if (categoryMismatch || !productLoaded || !incompatible) return null
  if (categoryId !== 'case' && categoryId !== 'gpu') return null
  const labels = getGpuLengthMismatchLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(String(labels.gpuLengthMm), String(labels.caseMaxLengthMm))
}