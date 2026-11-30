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

type CoolerHeightPairCategory = 'case' | 'cooler'

function rowCoolerHeightKey(categoryId: CoolerHeightPairCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

export type CoolerHeightMismatchLabels = {
  coolerHeightMm: number
  caseMaxHeightMm: number
}

type BuildCoolerHeightCompatibilityContextValue = {
  reportCaseMaxCpuCoolerHeightMm: (rowId: string, maxMm: number | null) => void
  reportCoolerHeightMm: (rowId: string, heightMm: number | null) => void
  incompatible: boolean
  getCoolerHeightMismatchLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => CoolerHeightMismatchLabels | null
}

const BuildCoolerHeightCompatibilityContext =
  createContext<BuildCoolerHeightCompatibilityContextValue | null>(null)

function pickLastCaseMaxMm(map: Map<string, number>): number | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

export function BuildCoolerHeightCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setCoolerHeightMismatchActive } = useBuildHover()
  const caseMaxMmByRow = useRef(new Map<string, number>())
  const coolerHeightMmByRow = useRef(new Map<string, number>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCaseMaxCpuCoolerHeightMm = useCallback(
    (rowId: string, maxMm: number | null) => {
      const key = rowCoolerHeightKey('case', rowId)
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

  const reportCoolerHeightMm = useCallback(
    (rowId: string, heightMm: number | null) => {
      const key = rowCoolerHeightKey('cooler', rowId)
      const map = coolerHeightMmByRow.current
      if (heightMm == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === heightMm) return
      map.set(key, heightMm)
      bump()
    },
    [bump],
  )

  const incompatible = useMemo(() => {
    void version
    const caseMax = pickLastCaseMaxMm(caseMaxMmByRow.current)
    if (caseMax == null) return false
    for (const heightMm of coolerHeightMmByRow.current.values()) {
      if (heightMm > caseMax) return true
    }
    return false
  }, [version])

  const getCoolerHeightMismatchLabelsForField = useCallback(
    (categoryId: CategoryId, rowId: string): CoolerHeightMismatchLabels | null => {
      void version
      if (categoryId !== 'case' && categoryId !== 'cooler') return null
      const caseMax = pickLastCaseMaxMm(caseMaxMmByRow.current)
      if (caseMax == null) return null

      if (categoryId === 'cooler') {
        const coolerH = coolerHeightMmByRow.current.get(rowCoolerHeightKey('cooler', rowId))
        if (coolerH == null || coolerH <= caseMax) return null
        return { coolerHeightMm: coolerH, caseMaxHeightMm: caseMax }
      }

      let worst: number | null = null
      for (const h of coolerHeightMmByRow.current.values()) {
        if (h <= caseMax) continue
        if (worst == null || h > worst) worst = h
      }
      if (worst == null) return null
      return { coolerHeightMm: worst, caseMaxHeightMm: caseMax }
    },
    [version],
  )

  useEffect(() => {
    setCoolerHeightMismatchActive(incompatible)
  }, [incompatible, setCoolerHeightMismatchActive])

  const value = useMemo(
    () => ({
      reportCaseMaxCpuCoolerHeightMm,
      reportCoolerHeightMm,
      incompatible,
      getCoolerHeightMismatchLabelsForField,
    }),
    [
      reportCaseMaxCpuCoolerHeightMm,
      reportCoolerHeightMm,
      incompatible,
      getCoolerHeightMismatchLabelsForField,
    ],
  )

  return (
    <BuildCoolerHeightCompatibilityContext.Provider value={value}>
      {children}
    </BuildCoolerHeightCompatibilityContext.Provider>
  )
}

export function useBuildCoolerHeightCompatibility() {
  const ctx = useContext(BuildCoolerHeightCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildCoolerHeightCompatibility must be used within BuildCoolerHeightCompatibilityProvider',
    )
  }
  return ctx
}

export function useCoolerHeightMismatchMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (coolerHeightMm: string, caseMaxHeightMm: string) => string,
): string | null {
  const { incompatible, getCoolerHeightMismatchLabelsForField } = useBuildCoolerHeightCompatibility()
  if (categoryMismatch || !productLoaded || !incompatible) return null
  if (categoryId !== 'case' && categoryId !== 'cooler') return null
  const labels = getCoolerHeightMismatchLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(String(labels.coolerHeightMm), String(labels.caseMaxHeightMm))
}