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
import type { DiskStorageConnection } from '../../build/extractStorageFromSpecifications'
import type { CategoryId } from '../../i18n/messages'
import { useBuildHover } from './BuildHoverContext'

function rowKey(categoryId: string, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

type BuildStorageCompatibilityContextValue = {
  reportMotherboardM2Slots: (rowId: string, count: number | null) => void
  reportMotherboardSataPorts: (rowId: string, count: number | null) => void
  reportDiskConnection: (rowId: string, connection: DiskStorageConnection | null) => void
  reportOpticalUsesSata: (rowId: string, usesSata: boolean | null) => void
  m2Overflow: boolean
  sataOverflow: boolean
  getM2OverflowCounts: () => { usedCount: number; slotCount: number } | null
  getSataOverflowCounts: () => { usedCount: number; portCount: number } | null
  shouldShowM2ErrorOnField: (categoryId: CategoryId, rowId: string) => boolean
  shouldShowSataErrorOnField: (categoryId: CategoryId, rowId: string) => boolean
}

const BuildStorageCompatibilityContext =
  createContext<BuildStorageCompatibilityContextValue | null>(null)

function pickLast(map: Map<string, number>): number | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

export function BuildStorageCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setStorageSlotsMismatchActive } = useBuildHover()
  const m2SlotsByRow = useRef(new Map<string, number>())
  const sataPortsByRow = useRef(new Map<string, number>())
  const diskConnectionByRow = useRef(new Map<string, DiskStorageConnection>())
  const opticalUsesSataByRow = useRef(new Map<string, boolean>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportMotherboardM2Slots = useCallback(
    (rowId: string, count: number | null) => {
      const key = rowKey('motherboard', rowId)
      const map = m2SlotsByRow.current
      if (count == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      if (map.get(key) === count) return
      map.set(key, count)
      bump()
    },
    [bump],
  )

  const reportMotherboardSataPorts = useCallback(
    (rowId: string, count: number | null) => {
      const key = rowKey('motherboard', rowId)
      const map = sataPortsByRow.current
      if (count == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      if (map.get(key) === count) return
      map.set(key, count)
      bump()
    },
    [bump],
  )

  const reportDiskConnection = useCallback(
    (rowId: string, connection: DiskStorageConnection | null) => {
      const key = rowKey('disk', rowId)
      const map = diskConnectionByRow.current
      if (connection == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      if (map.get(key) === connection) return
      map.set(key, connection)
      bump()
    },
    [bump],
  )

  const reportOpticalUsesSata = useCallback(
    (rowId: string, usesSata: boolean | null) => {
      const key = rowKey('optical', rowId)
      const map = opticalUsesSataByRow.current
      if (usesSata === null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      if (map.get(key) === usesSata) return
      map.set(key, usesSata)
      bump()
    },
    [bump],
  )

  const usage = useMemo(() => {
    void version
    let m2Used = 0
    let sataUsed = 0
    for (const conn of diskConnectionByRow.current.values()) {
      if (conn === 'm2') m2Used += 1
      if (conn === 'sata') sataUsed += 1
    }
    for (const usesSata of opticalUsesSataByRow.current.values()) {
      if (usesSata) sataUsed += 1
    }
    const slotCount = pickLast(m2SlotsByRow.current)
    const portCount = pickLast(sataPortsByRow.current)
    const m2Overflow = slotCount != null && m2Used > slotCount
    const sataOverflow = portCount != null && sataUsed > portCount
    return { m2Used, sataUsed, slotCount, portCount, m2Overflow, sataOverflow }
  }, [version])

  const getM2OverflowCounts = useCallback(() => {
    void version
    if (!usage.m2Overflow || usage.slotCount == null) return null
    return { usedCount: usage.m2Used, slotCount: usage.slotCount }
  }, [version, usage.m2Overflow, usage.m2Used, usage.slotCount])

  const getSataOverflowCounts = useCallback(() => {
    void version
    if (!usage.sataOverflow || usage.portCount == null) return null
    return { usedCount: usage.sataUsed, portCount: usage.portCount }
  }, [version, usage.sataOverflow, usage.sataUsed, usage.portCount])

  const shouldShowM2ErrorOnField = useCallback(
    (categoryId: CategoryId, rowId: string): boolean => {
      void version
      if (!usage.m2Overflow) return false
      if (categoryId === 'motherboard') return usage.slotCount != null
      if (categoryId === 'disk') {
        return diskConnectionByRow.current.get(rowKey('disk', rowId)) === 'm2'
      }
      return false
    },
    [version, usage.m2Overflow, usage.slotCount],
  )

  const shouldShowSataErrorOnField = useCallback(
    (categoryId: CategoryId, rowId: string): boolean => {
      void version
      if (!usage.sataOverflow) return false
      if (categoryId === 'motherboard') return usage.portCount != null
      if (categoryId === 'disk') {
        return diskConnectionByRow.current.get(rowKey('disk', rowId)) === 'sata'
      }
      if (categoryId === 'optical') {
        return opticalUsesSataByRow.current.get(rowKey('optical', rowId)) === true
      }
      return false
    },
    [version, usage.sataOverflow, usage.portCount],
  )

  useEffect(() => {
    setStorageSlotsMismatchActive(usage.m2Overflow || usage.sataOverflow)
  }, [usage.m2Overflow, usage.sataOverflow, setStorageSlotsMismatchActive])

  const value = useMemo(
    () => ({
      reportMotherboardM2Slots,
      reportMotherboardSataPorts,
      reportDiskConnection,
      reportOpticalUsesSata,
      m2Overflow: usage.m2Overflow,
      sataOverflow: usage.sataOverflow,
      getM2OverflowCounts,
      getSataOverflowCounts,
      shouldShowM2ErrorOnField,
      shouldShowSataErrorOnField,
    }),
    [
      reportMotherboardM2Slots,
      reportMotherboardSataPorts,
      reportDiskConnection,
      reportOpticalUsesSata,
      usage.m2Overflow,
      usage.sataOverflow,
      getM2OverflowCounts,
      getSataOverflowCounts,
      shouldShowM2ErrorOnField,
      shouldShowSataErrorOnField,
    ],
  )

  return (
    <BuildStorageCompatibilityContext.Provider value={value}>
      {children}
    </BuildStorageCompatibilityContext.Provider>
  )
}

export function useBuildStorageCompatibility() {
  const ctx = useContext(BuildStorageCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildStorageCompatibility must be used within BuildStorageCompatibilityProvider',
    )
  }
  return ctx
}

export function useStorageM2SlotsErrorMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (usedCount: string, slotCount: string) => string,
): string | null {
  const { m2Overflow, shouldShowM2ErrorOnField, getM2OverflowCounts } =
    useBuildStorageCompatibility()
  if (categoryMismatch || !productLoaded || !m2Overflow) return null
  if (!shouldShowM2ErrorOnField(categoryId, rowId)) return null
  const counts = getM2OverflowCounts()
  if (!counts) return null
  return format(String(counts.usedCount), String(counts.slotCount))
}

export function useStorageSataPortsErrorMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (usedCount: string, portCount: string) => string,
): string | null {
  const { sataOverflow, shouldShowSataErrorOnField, getSataOverflowCounts } =
    useBuildStorageCompatibility()
  if (categoryMismatch || !productLoaded || !sataOverflow) return null
  if (!shouldShowSataErrorOnField(categoryId, rowId)) return null
  const counts = getSataOverflowCounts()
  if (!counts) return null
  return format(String(counts.usedCount), String(counts.portCount))
}