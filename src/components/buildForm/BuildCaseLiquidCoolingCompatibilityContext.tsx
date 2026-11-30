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

type PairCategory = 'case' | 'cooler'

function rowKey(categoryId: PairCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

export type LiquidCoolingSizeMismatchLabels = {
  coolerSizeMm: number
  caseSizesMm: number[]
}

type BuildCaseLiquidCoolingCompatibilityContextValue = {
  reportCaseSupportsLiquidCooling: (rowId: string, supported: boolean | null) => void
  reportCaseSupportedAioSizesMm: (rowId: string, sizesMm: number[] | null) => void
  reportCoolerIsLiquid: (rowId: string, isLiquid: boolean | null) => void
  reportCoolerAioSizeMm: (rowId: string, sizeMm: number | null) => void
  incompatible: boolean
  fieldHasLiquidCoolingUnsupported: (categoryId: CategoryId, rowId: string) => boolean
  getLiquidCoolingSizeMismatchLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => LiquidCoolingSizeMismatchLabels | null
}

const BuildCaseLiquidCoolingCompatibilityContext =
  createContext<BuildCaseLiquidCoolingCompatibilityContextValue | null>(null)

function pickLastValue<T>(map: Map<string, T>): T | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function pickLastCaseAioSizes(map: Map<string, number[]>): number[] | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function sizesEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

export function BuildCaseLiquidCoolingCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setCaseLiquidCoolingMismatchActive } = useBuildHover()
  const caseSupportByRow = useRef(new Map<string, boolean>())
  const caseAioSizesByRow = useRef(new Map<string, number[]>())
  const coolerLiquidByRow = useRef(new Map<string, boolean>())
  const coolerAioSizeByRow = useRef(new Map<string, number>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCaseSupportsLiquidCooling = useCallback(
    (rowId: string, supported: boolean | null) => {
      const key = rowKey('case', rowId)
      const map = caseSupportByRow.current
      if (supported == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === supported) return
      map.set(key, supported)
      bump()
    },
    [bump],
  )

  const reportCaseSupportedAioSizesMm = useCallback(
    (rowId: string, sizesMm: number[] | null) => {
      const key = rowKey('case', rowId)
      const map = caseAioSizesByRow.current
      if (sizesMm == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev && sizesEqual(prev, sizesMm)) return
      map.set(key, sizesMm)
      bump()
    },
    [bump],
  )

  const reportCoolerIsLiquid = useCallback(
    (rowId: string, isLiquid: boolean | null) => {
      const key = rowKey('cooler', rowId)
      const map = coolerLiquidByRow.current
      if (isLiquid == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === isLiquid) return
      map.set(key, isLiquid)
      bump()
    },
    [bump],
  )

  const reportCoolerAioSizeMm = useCallback(
    (rowId: string, sizeMm: number | null) => {
      const key = rowKey('cooler', rowId)
      const map = coolerAioSizeByRow.current
      if (sizeMm == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === sizeMm) return
      map.set(key, sizeMm)
      bump()
    },
    [bump],
  )

  const hasUnsupportedLiquid = useMemo(() => {
    void version
    const caseSupports = pickLastValue(caseSupportByRow.current)
    if (caseSupports !== false) return false
    for (const isLiquid of coolerLiquidByRow.current.values()) {
      if (isLiquid) return true
    }
    return false
  }, [version])

  const hasAioSizeMismatch = useMemo(() => {
    void version
    const caseSizes = pickLastCaseAioSizes(caseAioSizesByRow.current)
    if (!caseSizes || caseSizes.length === 0) return false
    const allowed = new Set(caseSizes)
    for (const [key, isLiquid] of coolerLiquidByRow.current) {
      if (!isLiquid) continue
      const coolerSize = coolerAioSizeByRow.current.get(key)
      if (coolerSize == null) continue
      if (!allowed.has(coolerSize)) return true
    }
    return false
  }, [version])

  const incompatible = hasUnsupportedLiquid || hasAioSizeMismatch

  const fieldHasLiquidCoolingUnsupported = useCallback(
    (categoryId: CategoryId, rowId: string): boolean => {
      void version
      if (!hasUnsupportedLiquid) return false
      if (categoryId !== 'case' && categoryId !== 'cooler') return false

      if (categoryId === 'cooler') {
        return coolerLiquidByRow.current.get(rowKey('cooler', rowId)) === true
      }

      for (const isLiquid of coolerLiquidByRow.current.values()) {
        if (isLiquid) return true
      }
      return false
    },
    [version, hasUnsupportedLiquid],
  )

  const getLiquidCoolingSizeMismatchLabelsForField = useCallback(
    (categoryId: CategoryId, rowId: string): LiquidCoolingSizeMismatchLabels | null => {
      void version
      if (!hasAioSizeMismatch) return null
      if (categoryId !== 'case' && categoryId !== 'cooler') return null
      const caseSizes = pickLastCaseAioSizes(caseAioSizesByRow.current)
      if (!caseSizes || caseSizes.length === 0) return null
      const allowed = new Set(caseSizes)

      if (categoryId === 'cooler') {
        const key = rowKey('cooler', rowId)
        if (!coolerLiquidByRow.current.get(key)) return null
        const coolerSize = coolerAioSizeByRow.current.get(key)
        if (coolerSize == null || allowed.has(coolerSize)) return null
        return { coolerSizeMm: coolerSize, caseSizesMm: caseSizes }
      }

      let worst: number | null = null
      for (const [key, isLiquid] of coolerLiquidByRow.current) {
        if (!isLiquid) continue
        const coolerSize = coolerAioSizeByRow.current.get(key)
        if (coolerSize == null || allowed.has(coolerSize)) continue
        if (worst == null || coolerSize > worst) worst = coolerSize
      }
      if (worst == null) return null
      return { coolerSizeMm: worst, caseSizesMm: caseSizes }
    },
    [version, hasAioSizeMismatch],
  )

  useEffect(() => {
    setCaseLiquidCoolingMismatchActive(incompatible)
  }, [incompatible, setCaseLiquidCoolingMismatchActive])

  const value = useMemo(
    () => ({
      reportCaseSupportsLiquidCooling,
      reportCaseSupportedAioSizesMm,
      reportCoolerIsLiquid,
      reportCoolerAioSizeMm,
      incompatible,
      fieldHasLiquidCoolingUnsupported,
      getLiquidCoolingSizeMismatchLabelsForField,
    }),
    [
      reportCaseSupportsLiquidCooling,
      reportCaseSupportedAioSizesMm,
      reportCoolerIsLiquid,
      reportCoolerAioSizeMm,
      incompatible,
      fieldHasLiquidCoolingUnsupported,
      getLiquidCoolingSizeMismatchLabelsForField,
    ],
  )

  return (
    <BuildCaseLiquidCoolingCompatibilityContext.Provider value={value}>
      {children}
    </BuildCaseLiquidCoolingCompatibilityContext.Provider>
  )
}

export function useBuildCaseLiquidCoolingCompatibility() {
  const ctx = useContext(BuildCaseLiquidCoolingCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildCaseLiquidCoolingCompatibility must be used within BuildCaseLiquidCoolingCompatibilityProvider',
    )
  }
  return ctx
}

export function useCaseLiquidCoolingUnsupportedMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  message: string,
): string | null {
  const { fieldHasLiquidCoolingUnsupported } = useBuildCaseLiquidCoolingCompatibility()
  if (categoryMismatch || !productLoaded) return null
  if (categoryId !== 'case' && categoryId !== 'cooler') return null
  if (!fieldHasLiquidCoolingUnsupported(categoryId, rowId)) return null
  return message
}

export function useCaseLiquidCoolingSizeMismatchMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (coolerSizeMm: string, caseSizesMm: string) => string,
): string | null {
  const { getLiquidCoolingSizeMismatchLabelsForField } = useBuildCaseLiquidCoolingCompatibility()
  if (categoryMismatch || !productLoaded) return null
  if (categoryId !== 'case' && categoryId !== 'cooler') return null
  const labels = getLiquidCoolingSizeMismatchLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(String(labels.coolerSizeMm), labels.caseSizesMm.join(', '))
}