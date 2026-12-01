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
import { caseSupportsPsuFormFactor, formatPsuFormFactorList } from '../../build/psuFormFactor'
import type { CategoryId } from '../../i18n/messages'
import { useBuildHover } from './BuildHoverContext'

type PsuFormFactorPairCategory = 'case' | 'psu'

function rowKey(categoryId: PsuFormFactorPairCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

type PsuFormFactorMismatchLabels = {
  psuFormFactor: string
  casePsuFormFactors: string
}

type BuildPsuFormFactorCompatibilityContextValue = {
  reportCaseSupportedPsuFormFactors: (rowId: string, factors: string[] | null) => void
  reportPsuFormFactor: (rowId: string, formFactor: string | null) => void
  incompatible: boolean
  getPsuFormFactorMismatchLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => PsuFormFactorMismatchLabels | null
}

const BuildPsuFormFactorCompatibilityContext =
  createContext<BuildPsuFormFactorCompatibilityContextValue | null>(null)

function pickLastCaseFactors(map: Map<string, string[]>): string[] {
  if (map.size === 0) return []
  return [...map.values()].pop() ?? []
}

function pickLastPsuFactor(map: Map<string, string>): string | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  return a.every((v, i) => v === b[i])
}

export function BuildPsuFormFactorCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setPsuFormFactorMismatchActive } = useBuildHover()
  const caseFactors = useRef(new Map<string, string[]>())
  const psuFactors = useRef(new Map<string, string>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCaseSupportedPsuFormFactors = useCallback(
    (rowId: string, factors: string[] | null) => {
      const key = rowKey('case', rowId)
      const map = caseFactors.current
      if (!factors || factors.length === 0) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev && arraysEqual(prev, factors)) return
      map.set(key, factors)
      bump()
    },
    [bump],
  )

  const reportPsuFormFactor = useCallback(
    (rowId: string, formFactor: string | null) => {
      const key = rowKey('psu', rowId)
      const map = psuFactors.current
      if (!formFactor) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === formFactor) return
      map.set(key, formFactor)
      bump()
    },
    [bump],
  )

  const incompatible = useMemo(() => {
    void version
    const supported = pickLastCaseFactors(caseFactors.current)
    const psu = pickLastPsuFactor(psuFactors.current)
    if (!psu || supported.length === 0) return false
    return !caseSupportsPsuFormFactor(supported, psu)
  }, [version])

  const getPsuFormFactorMismatchLabelsForField = useCallback(
    (categoryId: CategoryId, _rowId: string): PsuFormFactorMismatchLabels | null => {
      void version
      if (categoryId !== 'case' && categoryId !== 'psu') return null
      const supported = pickLastCaseFactors(caseFactors.current)
      const psu = pickLastPsuFactor(psuFactors.current)
      if (!psu || supported.length === 0) return null
      if (caseSupportsPsuFormFactor(supported, psu)) return null
      return {
        psuFormFactor: psu,
        casePsuFormFactors: formatPsuFormFactorList(supported),
      }
    },
    [version],
  )

  useEffect(() => {
    setPsuFormFactorMismatchActive(incompatible)
  }, [incompatible, setPsuFormFactorMismatchActive])

  const value = useMemo(
    () => ({
      reportCaseSupportedPsuFormFactors,
      reportPsuFormFactor,
      incompatible,
      getPsuFormFactorMismatchLabelsForField,
    }),
    [
      reportCaseSupportedPsuFormFactors,
      reportPsuFormFactor,
      incompatible,
      getPsuFormFactorMismatchLabelsForField,
    ],
  )

  return (
    <BuildPsuFormFactorCompatibilityContext.Provider value={value}>
      {children}
    </BuildPsuFormFactorCompatibilityContext.Provider>
  )
}

export function useBuildPsuFormFactorCompatibility() {
  const ctx = useContext(BuildPsuFormFactorCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildPsuFormFactorCompatibility must be used within BuildPsuFormFactorCompatibilityProvider',
    )
  }
  return ctx
}

export function usePsuFormFactorMismatchMessage(
  categoryId: CategoryId,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (psuFormFactor: string, casePsuFormFactors: string) => string,
): string | null {
  const { incompatible, getPsuFormFactorMismatchLabelsForField } = useBuildPsuFormFactorCompatibility()
  if (categoryMismatch || !productLoaded || !incompatible) return null
  if (categoryId !== 'case' && categoryId !== 'psu') return null
  const labels = getPsuFormFactorMismatchLabelsForField(categoryId, '')
  if (!labels) return null
  return format(labels.psuFormFactor, labels.casePsuFormFactors)
}