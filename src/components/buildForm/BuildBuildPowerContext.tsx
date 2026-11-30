import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { CategoryId } from '../../i18n/messages'
import {
  BUILD_POWER_PSU_HEADROOM_FACTOR,
  recommendedPsuWattageFromBuildW,
} from '../../build/calculateRowBuildPowerWatts'
import { buildPriceRowKey } from './BuildProductPriceContext'

type BuildBuildPowerContextValue = {
  totalBuildPowerW: number
  contributingPartCount: number
  recommendedPsuW: number
  psuRatedW: number | null
  psuInsufficient: boolean
  psuBelowRecommended: boolean
  reportRowBuildPowerW: (categoryId: CategoryId, rowId: string, watts: number | null) => void
  reportPsuRatedW: (rowId: string, watts: number | null) => void
  getPsuPowerSeverityForField: (categoryId: CategoryId, rowId: string) => 'error' | 'warning' | null
  getPsuPowerLabelsForField: (
    categoryId: CategoryId,
    rowId: string,
  ) => { buildW: number; psuW: number; recommendedW: number } | null
}

const BuildBuildPowerContext = createContext<BuildBuildPowerContextValue | null>(null)

function pickLastNumber(map: Map<string, number>): number | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

type PowerState = {
  totalW: number
  partCount: number
  recommendedW: number
  psuRatedW: number | null
  insufficient: boolean
  belowRecommended: boolean
}

function evaluatePower(
  rowPowerMap: Map<string, number>,
  psuRatedByRow: Map<string, number>,
): PowerState {
  let totalW = 0
  for (const w of rowPowerMap.values()) totalW += w
  totalW = Math.round(totalW)

  const partCount = rowPowerMap.size
  const recommendedW = totalW > 0 ? recommendedPsuWattageFromBuildW(totalW) : 0
  const psuRatedW = pickLastNumber(psuRatedByRow)

  let insufficient = false
  let belowRecommended = false
  if (totalW > 0 && psuRatedW != null) {
    if (psuRatedW < totalW) insufficient = true
    else if (psuRatedW < recommendedW) belowRecommended = true
  }

  return { totalW, partCount, recommendedW, psuRatedW, insufficient, belowRecommended }
}

export function BuildBuildPowerProvider({ children }: { children: ReactNode }) {
  const rowPowerW = useRef(new Map<string, number>())
  const psuRatedWByRow = useRef(new Map<string, number>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportRowBuildPowerW = useCallback(
    (categoryId: CategoryId, rowId: string, watts: number | null) => {
      const key = buildPriceRowKey(categoryId, rowId)
      const map = rowPowerW.current
      if (watts == null || watts <= 0) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const rounded = Math.round(watts)
      if (map.get(key) === rounded) return
      map.set(key, rounded)
      bump()
    },
    [bump],
  )

  const reportPsuRatedW = useCallback(
    (rowId: string, watts: number | null) => {
      const key = buildPriceRowKey('psu', rowId)
      const map = psuRatedWByRow.current
      if (watts == null || watts <= 0) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      const rounded = Math.round(watts)
      if (map.get(key) === rounded) return
      map.set(key, rounded)
      bump()
    },
    [bump],
  )

  const powerState = useMemo(() => {
    void version
    return evaluatePower(rowPowerW.current, psuRatedWByRow.current)
  }, [version])

  const getPsuPowerSeverityForField = useCallback(
    (categoryId: CategoryId, rowId: string): 'error' | 'warning' | null => {
      if (categoryId !== 'psu') return null
      const key = buildPriceRowKey('psu', rowId)
      if (!psuRatedWByRow.current.has(key)) return null
      if (powerState.insufficient) return 'error'
      if (powerState.belowRecommended) return 'warning'
      return null
    },
    [powerState.insufficient, powerState.belowRecommended],
  )

  const getPsuPowerLabelsForField = useCallback(
    (categoryId: CategoryId, rowId: string) => {
      if (categoryId !== 'psu') return null
      const key = buildPriceRowKey('psu', rowId)
      const psuW = psuRatedWByRow.current.get(key)
      if (psuW == null || powerState.totalW <= 0) return null
      return {
        buildW: powerState.totalW,
        psuW,
        recommendedW: powerState.recommendedW,
      }
    },
    [powerState.totalW, powerState.recommendedW],
  )

  const value = useMemo(
    () => ({
      totalBuildPowerW: powerState.totalW,
      contributingPartCount: powerState.partCount,
      recommendedPsuW: powerState.recommendedW,
      psuRatedW: powerState.psuRatedW,
      psuInsufficient: powerState.insufficient,
      psuBelowRecommended: powerState.belowRecommended,
      reportRowBuildPowerW,
      reportPsuRatedW,
      getPsuPowerSeverityForField,
      getPsuPowerLabelsForField,
    }),
    [
      powerState,
      reportRowBuildPowerW,
      reportPsuRatedW,
      getPsuPowerSeverityForField,
      getPsuPowerLabelsForField,
    ],
  )

  return <BuildBuildPowerContext.Provider value={value}>{children}</BuildBuildPowerContext.Provider>
}

export function useBuildBuildPower() {
  const ctx = useContext(BuildBuildPowerContext)
  if (!ctx) {
    throw new Error('useBuildBuildPower must be used within BuildBuildPowerProvider')
  }
  return ctx
}

export function usePsuWattageInsufficientErrorMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (buildW: string, psuW: string) => string,
): string | null {
  const { psuInsufficient, getPsuPowerSeverityForField, getPsuPowerLabelsForField } =
    useBuildBuildPower()
  if (categoryMismatch || !productLoaded || !psuInsufficient) return null
  if (categoryId !== 'psu') return null
  if (getPsuPowerSeverityForField(categoryId, rowId) !== 'error') return null
  const labels = getPsuPowerLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(String(labels.buildW), String(labels.psuW))
}

export function usePsuWattageBelowRecommendedWarningMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
  fieldInvalid: boolean,
  format: (recommendedW: string, psuW: string) => string,
): string | null {
  const { psuBelowRecommended, getPsuPowerSeverityForField, getPsuPowerLabelsForField } =
    useBuildBuildPower()
  if (categoryMismatch || !productLoaded || fieldInvalid || !psuBelowRecommended) return null
  if (categoryId !== 'psu') return null
  if (getPsuPowerSeverityForField(categoryId, rowId) !== 'warning') return null
  const labels = getPsuPowerLabelsForField(categoryId, rowId)
  if (!labels) return null
  return format(String(labels.recommendedW), String(labels.psuW))
}

export { BUILD_POWER_PSU_HEADROOM_FACTOR }