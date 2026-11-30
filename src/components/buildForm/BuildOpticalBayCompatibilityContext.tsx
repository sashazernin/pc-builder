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
import { isOpticalIncompatibleWithCaseBays } from '../../build/extractOpticalBayFromSpecifications'
import type { CategoryId } from '../../i18n/messages'
import { useBuildHover } from './BuildHoverContext'

type OpticalBayPairCategory = 'case' | 'optical'

function rowOpticalBayKey(categoryId: OpticalBayPairCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

type BuildOpticalBayCompatibilityContextValue = {
  reportCaseBay525Count: (rowId: string, count: number | null) => void
  reportOpticalInternalForPc: (rowId: string, internal: boolean | null) => void
  incompatible: boolean
  rowHasOpticalBayMismatch: (rowId: string) => boolean
  caseHasOpticalBayMismatch: () => boolean
}

const BuildOpticalBayCompatibilityContext =
  createContext<BuildOpticalBayCompatibilityContextValue | null>(null)

function pickLastCaseBay525(map: Map<string, number>): number | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

export function BuildOpticalBayCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setOpticalBayMismatchActive } = useBuildHover()
  const caseBay525ByRow = useRef(new Map<string, number>())
  const opticalInternalByRow = useRef(new Map<string, boolean>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCaseBay525Count = useCallback(
    (rowId: string, count: number | null) => {
      const key = rowOpticalBayKey('case', rowId)
      const map = caseBay525ByRow.current
      if (count === null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === count) return
      map.set(key, count)
      bump()
    },
    [bump],
  )

  const reportOpticalInternalForPc = useCallback(
    (rowId: string, internal: boolean | null) => {
      const key = rowOpticalBayKey('optical', rowId)
      const map = opticalInternalByRow.current
      if (internal === null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === internal) return
      map.set(key, internal)
      bump()
    },
    [bump],
  )

  const incompatible = useMemo(() => {
    void version
    const bays = pickLastCaseBay525(caseBay525ByRow.current)
    if (bays === null) return false
    for (const internal of opticalInternalByRow.current.values()) {
      if (isOpticalIncompatibleWithCaseBays(internal, bays)) return true
    }
    return false
  }, [version])

  const rowHasOpticalBayMismatch = useCallback(
    (rowId: string) => {
      void version
      const bays = pickLastCaseBay525(caseBay525ByRow.current)
      const internal = opticalInternalByRow.current.get(rowOpticalBayKey('optical', rowId))
      if (internal == null) return false
      return isOpticalIncompatibleWithCaseBays(internal, bays)
    },
    [version],
  )

  const caseHasOpticalBayMismatch = useCallback(() => {
    void version
    const bays = pickLastCaseBay525(caseBay525ByRow.current)
    if (bays === null) return false
    for (const internal of opticalInternalByRow.current.values()) {
      if (isOpticalIncompatibleWithCaseBays(internal, bays)) return true
    }
    return false
  }, [version])

  useEffect(() => {
    setOpticalBayMismatchActive(incompatible)
  }, [incompatible, setOpticalBayMismatchActive])

  const value = useMemo(
    () => ({
      reportCaseBay525Count,
      reportOpticalInternalForPc,
      incompatible,
      rowHasOpticalBayMismatch,
      caseHasOpticalBayMismatch,
    }),
    [
      reportCaseBay525Count,
      reportOpticalInternalForPc,
      incompatible,
      rowHasOpticalBayMismatch,
      caseHasOpticalBayMismatch,
    ],
  )

  return (
    <BuildOpticalBayCompatibilityContext.Provider value={value}>
      {children}
    </BuildOpticalBayCompatibilityContext.Provider>
  )
}

export function useBuildOpticalBayCompatibility() {
  const ctx = useContext(BuildOpticalBayCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildOpticalBayCompatibility must be used within BuildOpticalBayCompatibilityProvider',
    )
  }
  return ctx
}

export function useOpticalBayMismatchMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: () => string,
): string | null {
  const { incompatible, rowHasOpticalBayMismatch, caseHasOpticalBayMismatch } =
    useBuildOpticalBayCompatibility()
  if (categoryMismatch || !productLoaded || !incompatible) return null
  if (categoryId === 'optical' && rowHasOpticalBayMismatch(rowId)) return format()
  if (categoryId === 'case' && caseHasOpticalBayMismatch()) return format()
  return null
}