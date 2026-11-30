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

const THERMAL_HEADROOM_FACTOR = 1.25

type ThermalPairCategory = 'cpu' | 'cooler'

function rowThermalKey(categoryId: ThermalPairCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

export type CpuCoolerThermalLabels = {
  cpuHeatW: number
  coolerDissipationW: number
  minRequiredW: number
  recommendedW: number
}

type BuildCpuCoolerThermalCompatibilityContextValue = {
  reportCpuHeatW: (rowId: string, heatW: number | null) => void
  reportCoolerDissipationW: (rowId: string, dissipationW: number | null) => void
  insufficientDissipation: boolean
  marginalDissipation: boolean
  getThermalLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => CpuCoolerThermalLabels | null
  getThermalSeverityForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => 'error' | 'warning' | null
}

const BuildCpuCoolerThermalCompatibilityContext =
  createContext<BuildCpuCoolerThermalCompatibilityContextValue | null>(null)

function pickLastNumber(map: Map<string, number>): number | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function recommendedCoolerDissipationW(cpuHeatW: number): number {
  return Math.ceil(cpuHeatW * THERMAL_HEADROOM_FACTOR)
}

type ThermalState = {
  insufficient: boolean
  marginal: boolean
  cpuHeatW: number | null
  coolerDissipationW: number | null
}

function evaluateThermal(cpuHeatW: number | null, coolerDissipationW: number | null): ThermalState {
  if (cpuHeatW == null || coolerDissipationW == null) {
    return { insufficient: false, marginal: false, cpuHeatW, coolerDissipationW }
  }
  if (coolerDissipationW < cpuHeatW) {
    return { insufficient: true, marginal: false, cpuHeatW, coolerDissipationW }
  }
  const recommended = recommendedCoolerDissipationW(cpuHeatW)
  if (coolerDissipationW < recommended) {
    return { insufficient: false, marginal: true, cpuHeatW, coolerDissipationW }
  }
  return { insufficient: false, marginal: false, cpuHeatW, coolerDissipationW }
}

export function BuildCpuCoolerThermalCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setCpuCoolerThermalErrorActive, setCpuCoolerThermalWarningActive } = useBuildHover()
  const cpuHeatWByRow = useRef(new Map<string, number>())
  const coolerDissipationWByRow = useRef(new Map<string, number>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCpuHeatW = useCallback(
    (rowId: string, heatW: number | null) => {
      const key = rowThermalKey('cpu', rowId)
      const map = cpuHeatWByRow.current
      if (heatW == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      if (map.get(key) === heatW) return
      map.set(key, heatW)
      bump()
    },
    [bump],
  )

  const reportCoolerDissipationW = useCallback(
    (rowId: string, dissipationW: number | null) => {
      const key = rowThermalKey('cooler', rowId)
      const map = coolerDissipationWByRow.current
      if (dissipationW == null) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      if (map.get(key) === dissipationW) return
      map.set(key, dissipationW)
      bump()
    },
    [bump],
  )

  const thermalState = useMemo((): ThermalState => {
    void version
    const cpuHeatW = pickLastNumber(cpuHeatWByRow.current)
    const coolerDissipationW = pickLastNumber(coolerDissipationWByRow.current)
    return evaluateThermal(cpuHeatW, coolerDissipationW)
  }, [version])

  const getLabels = useCallback(
    (
      cpuHeatW: number,
      coolerDissipationW: number,
    ): CpuCoolerThermalLabels => ({
      cpuHeatW,
      coolerDissipationW,
      minRequiredW: cpuHeatW,
      recommendedW: recommendedCoolerDissipationW(cpuHeatW),
    }),
    [],
  )

  const getThermalSeverityForField = useCallback(
    (categoryId: CategoryId, rowId: string): 'error' | 'warning' | null => {
      void version
      if (categoryId !== 'cpu' && categoryId !== 'cooler') return null
      const cpuHeatW = pickLastNumber(cpuHeatWByRow.current)
      const coolerDissipationW =
        categoryId === 'cooler'
          ? coolerDissipationWByRow.current.get(rowThermalKey('cooler', rowId))
          : pickLastNumber(coolerDissipationWByRow.current)
      const state = evaluateThermal(cpuHeatW, coolerDissipationW ?? null)
      if (state.insufficient) return 'error'
      if (state.marginal) return 'warning'
      return null
    },
    [version],
  )

  const getThermalLabelsForField = useCallback(
    (categoryId: CategoryId, rowId: string): CpuCoolerThermalLabels | null => {
      const severity = getThermalSeverityForField(categoryId, rowId)
      if (!severity) return null
      void version
      const cpuHeatW = pickLastNumber(cpuHeatWByRow.current)
      if (cpuHeatW == null) return null

      let coolerDissipationW: number | null
      if (categoryId === 'cooler') {
        coolerDissipationW =
          coolerDissipationWByRow.current.get(rowThermalKey('cooler', rowId)) ?? null
      } else {
        coolerDissipationW = pickLastNumber(coolerDissipationWByRow.current)
      }
      if (coolerDissipationW == null) return null

      return getLabels(cpuHeatW, coolerDissipationW)
    },
    [version, getThermalSeverityForField, getLabels],
  )

  useEffect(() => {
    setCpuCoolerThermalErrorActive(thermalState.insufficient)
  }, [thermalState.insufficient, setCpuCoolerThermalErrorActive])

  useEffect(() => {
    setCpuCoolerThermalWarningActive(thermalState.marginal)
  }, [thermalState.marginal, setCpuCoolerThermalWarningActive])

  const value = useMemo(
    () => ({
      reportCpuHeatW,
      reportCoolerDissipationW,
      insufficientDissipation: thermalState.insufficient,
      marginalDissipation: thermalState.marginal,
      getThermalLabelsForField,
      getThermalSeverityForField,
    }),
    [
      reportCpuHeatW,
      reportCoolerDissipationW,
      thermalState.insufficient,
      thermalState.marginal,
      getThermalLabelsForField,
      getThermalSeverityForField,
    ],
  )

  return (
    <BuildCpuCoolerThermalCompatibilityContext.Provider value={value}>
      {children}
    </BuildCpuCoolerThermalCompatibilityContext.Provider>
  )
}

export function useBuildCpuCoolerThermalCompatibility() {
  const ctx = useContext(BuildCpuCoolerThermalCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildCpuCoolerThermalCompatibility must be used within BuildCpuCoolerThermalCompatibilityProvider',
    )
  }
  return ctx
}

export function useCpuCoolerThermalErrorMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (minRequiredW: string, coolerW: string) => string,
): string | null {
  const { insufficientDissipation, getThermalSeverityForField, getThermalLabelsForField } =
    useBuildCpuCoolerThermalCompatibility()
  if (categoryMismatch || !productLoaded || !insufficientDissipation) return null
  if (categoryId !== 'cpu' && categoryId !== 'cooler') return null
  if (getThermalSeverityForField(categoryId, rowId) !== 'error') return null
  const labels = getThermalLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(String(labels.minRequiredW), String(labels.coolerDissipationW))
}

export function useCpuCoolerThermalWarningMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  fieldInvalid: boolean,
  format: (recommendedW: string, coolerW: string) => string,
): string | null {
  const { marginalDissipation, getThermalSeverityForField, getThermalLabelsForField } =
    useBuildCpuCoolerThermalCompatibility()
  if (categoryMismatch || !productLoaded || fieldInvalid || !marginalDissipation) return null
  if (categoryId !== 'cpu' && categoryId !== 'cooler') return null
  if (getThermalSeverityForField(categoryId, rowId) !== 'warning') return null
  const labels = getThermalLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(String(labels.recommendedW), String(labels.coolerDissipationW))
}