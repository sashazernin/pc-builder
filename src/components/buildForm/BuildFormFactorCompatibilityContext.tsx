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
import {
  caseSupportsMotherboardFormFactor,
  formatMotherboardFormFactorList,
} from '../../build/motherboardFormFactor'
import type { CategoryId } from '../../i18n/messages'
import { useBuildHover } from './BuildHoverContext'

type FormFactorPairCategory = 'case' | 'motherboard'

function rowFormFactorKey(categoryId: FormFactorPairCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

type FormFactorMismatchLabels = {
  motherboardFormFactor: string
  caseFormFactors: string
}

type BuildFormFactorCompatibilityContextValue = {
  reportCaseCompatibleFormFactors: (rowId: string, factors: string[] | null) => void
  reportMotherboardFormFactor: (rowId: string, formFactor: string | null) => void
  incompatible: boolean
  getFormFactorMismatchLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => FormFactorMismatchLabels | null
}

const BuildFormFactorCompatibilityContext =
  createContext<BuildFormFactorCompatibilityContextValue | null>(null)

function pickLastCaseFactors(map: Map<string, string[]>): string[] {
  if (map.size === 0) return []
  return [...map.values()].pop() ?? []
}

function pickLastMotherboardFactor(map: Map<string, string>): string | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  return a.every((v, i) => v === b[i])
}

export function BuildFormFactorCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setFormFactorMismatchActive } = useBuildHover()
  const caseFactors = useRef(new Map<string, string[]>())
  const motherboardFactors = useRef(new Map<string, string>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCaseCompatibleFormFactors = useCallback(
    (rowId: string, factors: string[] | null) => {
      const key = rowFormFactorKey('case', rowId)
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

  const reportMotherboardFormFactor = useCallback(
    (rowId: string, formFactor: string | null) => {
      const key = rowFormFactorKey('motherboard', rowId)
      const map = motherboardFactors.current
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
    const mb = pickLastMotherboardFactor(motherboardFactors.current)
    if (!mb || supported.length === 0) return false
    return !caseSupportsMotherboardFormFactor(supported, mb)
  }, [version])

  const getFormFactorMismatchLabelsForField = useCallback(
    (categoryId: CategoryId, _rowId: string): FormFactorMismatchLabels | null => {
      void version
      if (categoryId !== 'case' && categoryId !== 'motherboard') return null
      const supported = pickLastCaseFactors(caseFactors.current)
      const mb = pickLastMotherboardFactor(motherboardFactors.current)
      if (!mb || supported.length === 0) return null
      if (caseSupportsMotherboardFormFactor(supported, mb)) return null
      return {
        motherboardFormFactor: mb,
        caseFormFactors: formatMotherboardFormFactorList(supported),
      }
    },
    [version],
  )

  useEffect(() => {
    setFormFactorMismatchActive(incompatible)
  }, [incompatible, setFormFactorMismatchActive])

  const value = useMemo(
    () => ({
      reportCaseCompatibleFormFactors,
      reportMotherboardFormFactor,
      incompatible,
      getFormFactorMismatchLabelsForField,
    }),
    [
      reportCaseCompatibleFormFactors,
      reportMotherboardFormFactor,
      incompatible,
      getFormFactorMismatchLabelsForField,
    ],
  )

  return (
    <BuildFormFactorCompatibilityContext.Provider value={value}>
      {children}
    </BuildFormFactorCompatibilityContext.Provider>
  )
}

export function useBuildFormFactorCompatibility() {
  const ctx = useContext(BuildFormFactorCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildFormFactorCompatibility must be used within BuildFormFactorCompatibilityProvider',
    )
  }
  return ctx
}

export function useFormFactorMismatchMessage(
  categoryId: CategoryId,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (motherboardFormFactor: string, caseFormFactors: string) => string,
): string | null {
  const { incompatible, getFormFactorMismatchLabelsForField } = useBuildFormFactorCompatibility()
  if (categoryMismatch || !productLoaded || !incompatible) return null
  if (categoryId !== 'case' && categoryId !== 'motherboard') return null
  const labels = getFormFactorMismatchLabelsForField(categoryId, '')
  if (!labels) return null
  return format(labels.motherboardFormFactor, labels.caseFormFactors)
}