import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { needsOpticalUsbCAdapterWarning } from '../../build/extractUsbCFromSpecifications'
import type { CategoryId } from '../../i18n/messages'

type UsbCReportCategory = 'case' | 'motherboard' | 'optical'

export type OpticalUsbCMissingAt = 'case' | 'motherboard' | 'both'

function rowUsbCKey(categoryId: UsbCReportCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

type BuildOpticalUsbCWarningContextValue = {
  reportOpticalUsesUsbC: (rowId: string, usesUsbC: boolean | null) => void
  reportCaseUsbCAvailability: (rowId: string, hasUsbC: boolean | null) => void
  reportMotherboardUsbCAvailability: (rowId: string, hasUsbC: boolean | null) => void
  adapterWarningActive: boolean
  shouldShowAdapterWarningOnField: (categoryId: CategoryId, rowId: string) => boolean
  getAdapterWarningMissingAtForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => OpticalUsbCMissingAt | null
}

const BuildOpticalUsbCWarningContext =
  createContext<BuildOpticalUsbCWarningContextValue | null>(null)

function pickLast<T>(map: Map<string, T>): T | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

/** Пока матплата не подобрана — USB-C у оптики не проверяем */
function hasMotherboardUsbCReported(map: Map<string, boolean>): boolean {
  return map.size > 0
}

function anyOpticalUsesUsbC(map: Map<string, boolean>): boolean {
  for (const uses of map.values()) {
    if (uses) return true
  }
  return false
}

function usbCMissingScope(
  caseUsbC: boolean | null,
  motherboardUsbC: boolean | null,
): OpticalUsbCMissingAt | null {
  const caseMissing = caseUsbC !== true
  const motherboardMissing = motherboardUsbC !== true
  if (!caseMissing && !motherboardMissing) return null
  if (caseMissing && motherboardMissing) return 'both'
  if (caseMissing) return 'case'
  return 'motherboard'
}

export function BuildOpticalUsbCWarningProvider({ children }: { children: ReactNode }) {
  const opticalUsbCByRow = useRef(new Map<string, boolean>())
  const caseUsbCByRow = useRef(new Map<string, boolean>())
  const motherboardUsbCByRow = useRef(new Map<string, boolean>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportOpticalUsesUsbC = useCallback(
    (rowId: string, usesUsbC: boolean | null) => {
      const key = rowUsbCKey('optical', rowId)
      const map = opticalUsbCByRow.current
      if (usesUsbC === null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === usesUsbC) return
      map.set(key, usesUsbC)
      bump()
    },
    [bump],
  )

  const reportCaseUsbCAvailability = useCallback(
    (rowId: string, hasUsbC: boolean | null) => {
      const key = rowUsbCKey('case', rowId)
      const map = caseUsbCByRow.current
      if (hasUsbC === null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === hasUsbC) return
      map.set(key, hasUsbC)
      bump()
    },
    [bump],
  )

  const reportMotherboardUsbCAvailability = useCallback(
    (rowId: string, hasUsbC: boolean | null) => {
      const key = rowUsbCKey('motherboard', rowId)
      const map = motherboardUsbCByRow.current
      if (hasUsbC === null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev === hasUsbC) return
      map.set(key, hasUsbC)
      bump()
    },
    [bump],
  )

  const adapterWarningActive = useMemo(() => {
    void version
    if (!anyOpticalUsesUsbC(opticalUsbCByRow.current)) return false
    if (!hasMotherboardUsbCReported(motherboardUsbCByRow.current)) return false
    const caseUsbC = pickLast(caseUsbCByRow.current)
    const motherboardUsbC = pickLast(motherboardUsbCByRow.current)
    return needsOpticalUsbCAdapterWarning(true, caseUsbC, motherboardUsbC)
  }, [version])

  const shouldShowAdapterWarningOnField = useCallback(
    (categoryId: CategoryId, rowId: string): boolean => {
      void version
      if (!hasMotherboardUsbCReported(motherboardUsbCByRow.current)) return false
      const opticalUsbC = opticalUsbCByRow.current.get(rowUsbCKey('optical', rowId))
      const caseUsbC = pickLast(caseUsbCByRow.current)
      const motherboardUsbC = pickLast(motherboardUsbCByRow.current)
      const needs = needsOpticalUsbCAdapterWarning(
        anyOpticalUsesUsbC(opticalUsbCByRow.current),
        caseUsbC,
        motherboardUsbC,
      )
      if (!needs) return false

      if (categoryId === 'optical') {
        return opticalUsbC === true
      }
      if (categoryId === 'case') {
        return caseUsbC !== true
      }
      if (categoryId === 'motherboard') {
        return motherboardUsbC !== true
      }
      return false
    },
    [version],
  )

  const getAdapterWarningMissingAtForField = useCallback(
    (categoryId: CategoryId, rowId: string): OpticalUsbCMissingAt | null => {
      void version
      if (!shouldShowAdapterWarningOnField(categoryId, rowId)) return null
      const caseUsbC = pickLast(caseUsbCByRow.current)
      const motherboardUsbC = pickLast(motherboardUsbCByRow.current)

      if (categoryId === 'optical') {
        return usbCMissingScope(caseUsbC, motherboardUsbC)
      }
      if (categoryId === 'case') {
        return caseUsbC !== true ? 'case' : null
      }
      if (categoryId === 'motherboard') {
        return motherboardUsbC !== true ? 'motherboard' : null
      }
      return null
    },
    [version, shouldShowAdapterWarningOnField],
  )

  const value = useMemo(
    () => ({
      reportOpticalUsesUsbC,
      reportCaseUsbCAvailability,
      reportMotherboardUsbCAvailability,
      adapterWarningActive,
      shouldShowAdapterWarningOnField,
      getAdapterWarningMissingAtForField,
    }),
    [
      reportOpticalUsesUsbC,
      reportCaseUsbCAvailability,
      reportMotherboardUsbCAvailability,
      adapterWarningActive,
      shouldShowAdapterWarningOnField,
      getAdapterWarningMissingAtForField,
    ],
  )

  return (
    <BuildOpticalUsbCWarningContext.Provider value={value}>
      {children}
    </BuildOpticalUsbCWarningContext.Provider>
  )
}

export function useBuildOpticalUsbCWarning() {
  const ctx = useContext(BuildOpticalUsbCWarningContext)
  if (!ctx) {
    throw new Error(
      'useBuildOpticalUsbCWarning must be used within BuildOpticalUsbCWarningProvider',
    )
  }
  return ctx
}

export function useOpticalUsbCAdapterWarningMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  fieldInvalid: boolean,
  format: (missingAt: OpticalUsbCMissingAt) => string,
): string | null {
  const {
    adapterWarningActive,
    shouldShowAdapterWarningOnField,
    getAdapterWarningMissingAtForField,
  } = useBuildOpticalUsbCWarning()
  if (categoryMismatch || !productLoaded || fieldInvalid || !adapterWarningActive) return null
  if (!shouldShowAdapterWarningOnField(categoryId, rowId)) return null
  const missingAt = getAdapterWarningMissingAtForField(categoryId, rowId)
  if (!missingAt) return null
  return format(missingAt)
}