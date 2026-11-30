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
import { coolerSupportsCpuSocket } from '../../build/extractSocketFromSpecifications'
import type { CategoryId } from '../../i18n/messages'
import { useBuildHover } from './BuildHoverContext'
import { useBuildSocketCompatibility } from './BuildSocketCompatibilityContext'

function rowCoolerSocketsKey(rowId: string): string {
  return `cooler\0${rowId}`
}

export type CoolerCpuSocketMismatchLabels = {
  cpuSocket: string
  coolerSockets: string
}

export type CoolerMotherboardSocketMismatchLabels = {
  motherboardSocket: string
  coolerSockets: string
}

type BuildCoolerSocketCompatibilityContextValue = {
  reportCoolerSupportedSockets: (rowId: string, sockets: string[] | null) => void
  incompatibleWithCpu: boolean
  incompatibleWithMotherboard: boolean
  getCoolerCpuSocketMismatchLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => CoolerCpuSocketMismatchLabels | null
  getCoolerMotherboardSocketMismatchLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => CoolerMotherboardSocketMismatchLabels | null
}

const BuildCoolerSocketCompatibilityContext =
  createContext<BuildCoolerSocketCompatibilityContextValue | null>(null)

function formatCoolerSocketsList(sockets: string[]): string {
  return sockets.join(', ')
}

function pickMismatchCoolerSocketsList(
  map: Map<string, string[]>,
  targetSocket: string,
  rowId?: string,
): string[] | null {
  if (rowId !== undefined) {
    const supported = map.get(rowCoolerSocketsKey(rowId))
    if (!supported || coolerSupportsCpuSocket(supported, targetSocket)) return null
    return supported
  }

  let mismatchList: string[] | null = null
  for (const supported of map.values()) {
    if (coolerSupportsCpuSocket(supported, targetSocket)) continue
    if (!mismatchList || supported.length > mismatchList.length) mismatchList = supported
  }
  return mismatchList
}

function coolerIncompatibleWithSocket(
  map: Map<string, string[]>,
  targetSocket: string | null,
): boolean {
  if (!targetSocket) return false
  for (const supported of map.values()) {
    if (!coolerSupportsCpuSocket(supported, targetSocket)) return true
  }
  return false
}

export function BuildCoolerSocketCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setCoolerCpuSocketMismatchActive, setCoolerMotherboardSocketMismatchActive } =
    useBuildHover()
  const { cpuSocket, motherboardSocket } = useBuildSocketCompatibility()
  const coolerSocketsByRow = useRef(new Map<string, string[]>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCoolerSupportedSockets = useCallback(
    (rowId: string, sockets: string[] | null) => {
      const key = rowCoolerSocketsKey(rowId)
      const map = coolerSocketsByRow.current
      if (sockets === null || sockets.length === 0) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const prev = map.get(key)
      if (prev && prev.length === sockets.length && prev.every((s, i) => s === sockets[i])) {
        return
      }
      map.set(key, sockets)
      bump()
    },
    [bump],
  )

  const incompatibleWithCpu = useMemo(() => {
    void version
    return coolerIncompatibleWithSocket(coolerSocketsByRow.current, cpuSocket)
  }, [version, cpuSocket])

  const incompatibleWithMotherboard = useMemo(() => {
    void version
    return coolerIncompatibleWithSocket(coolerSocketsByRow.current, motherboardSocket)
  }, [version, motherboardSocket])

  const getCoolerCpuSocketMismatchLabelsForField = useCallback(
    (categoryId: CategoryId, rowId: string): CoolerCpuSocketMismatchLabels | null => {
      void version
      if (categoryId !== 'cpu' && categoryId !== 'cooler') return null
      if (!cpuSocket) return null

      const mismatchList = pickMismatchCoolerSocketsList(
        coolerSocketsByRow.current,
        cpuSocket,
        categoryId === 'cooler' ? rowId : undefined,
      )
      if (!mismatchList) return null
      return {
        cpuSocket,
        coolerSockets: formatCoolerSocketsList(mismatchList),
      }
    },
    [version, cpuSocket],
  )

  const getCoolerMotherboardSocketMismatchLabelsForField = useCallback(
    (categoryId: CategoryId, rowId: string): CoolerMotherboardSocketMismatchLabels | null => {
      void version
      if (categoryId !== 'motherboard' && categoryId !== 'cooler') return null
      if (!motherboardSocket) return null

      const mismatchList = pickMismatchCoolerSocketsList(
        coolerSocketsByRow.current,
        motherboardSocket,
        categoryId === 'cooler' ? rowId : undefined,
      )
      if (!mismatchList) return null
      return {
        motherboardSocket,
        coolerSockets: formatCoolerSocketsList(mismatchList),
      }
    },
    [version, motherboardSocket],
  )

  useEffect(() => {
    setCoolerCpuSocketMismatchActive(incompatibleWithCpu)
  }, [incompatibleWithCpu, setCoolerCpuSocketMismatchActive])

  useEffect(() => {
    setCoolerMotherboardSocketMismatchActive(incompatibleWithMotherboard)
  }, [incompatibleWithMotherboard, setCoolerMotherboardSocketMismatchActive])

  const value = useMemo(
    () => ({
      reportCoolerSupportedSockets,
      incompatibleWithCpu,
      incompatibleWithMotherboard,
      getCoolerCpuSocketMismatchLabelsForField,
      getCoolerMotherboardSocketMismatchLabelsForField,
    }),
    [
      reportCoolerSupportedSockets,
      incompatibleWithCpu,
      incompatibleWithMotherboard,
      getCoolerCpuSocketMismatchLabelsForField,
      getCoolerMotherboardSocketMismatchLabelsForField,
    ],
  )

  return (
    <BuildCoolerSocketCompatibilityContext.Provider value={value}>
      {children}
    </BuildCoolerSocketCompatibilityContext.Provider>
  )
}

export function useBuildCoolerSocketCompatibility() {
  const ctx = useContext(BuildCoolerSocketCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildCoolerSocketCompatibility must be used within BuildCoolerSocketCompatibilityProvider',
    )
  }
  return ctx
}

export function useCoolerCpuSocketMismatchMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (cpuSocket: string, coolerSockets: string) => string,
): string | null {
  const { incompatibleWithCpu, getCoolerCpuSocketMismatchLabelsForField } =
    useBuildCoolerSocketCompatibility()
  if (categoryMismatch || !productLoaded || !incompatibleWithCpu) return null
  if (categoryId !== 'cpu' && categoryId !== 'cooler') return null
  const labels = getCoolerCpuSocketMismatchLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(labels.cpuSocket, labels.coolerSockets)
}

export function useCoolerMotherboardSocketMismatchMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (motherboardSocket: string, coolerSockets: string) => string,
): string | null {
  const { incompatibleWithMotherboard, getCoolerMotherboardSocketMismatchLabelsForField } =
    useBuildCoolerSocketCompatibility()
  if (categoryMismatch || !productLoaded || !incompatibleWithMotherboard) return null
  if (categoryId !== 'motherboard' && categoryId !== 'cooler') return null
  const labels = getCoolerMotherboardSocketMismatchLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(labels.motherboardSocket, labels.coolerSockets)
}

/** @deprecated use useCoolerCpuSocketMismatchMessage */
export const useCoolerSocketMismatchMessage = useCoolerCpuSocketMismatchMessage