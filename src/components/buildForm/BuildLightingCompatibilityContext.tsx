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
import {
  evaluateLightingCompatibility,
  type CaseFanLightingReport,
} from '../../build/evaluateLightingCompatibility'
import type { ManagedLightingKind } from '../../build/extractLightingFromSpecifications'
import { shouldPersistBuildLinkUrl } from '../../build/validateBuildLink'
import { useLocale } from '../../i18n/LocaleProvider'
import { useBuildHover } from './BuildHoverContext'
import { useBuildState } from './BuildStateContext'

type CaseLightingSnapshot = {
  bundledFanLighting: ManagedLightingKind
  chassisLighting: ManagedLightingKind
  hasLightingController: boolean
}

type BuildLightingCompatibilityContextValue = {
  reportCaseLighting: (rowId: string, snapshot: CaseLightingSnapshot | null) => void
  reportCoolerFanLighting: (rowId: string, kind: ManagedLightingKind | null) => void
  reportMotherboardArgbHeaders: (rowId: string, count: number | null) => void
  reportMotherboardRgbHeaders: (rowId: string, count: number | null) => void
  reportCaseFanLighting: (rowId: string, kind: ManagedLightingKind | null) => void
  showLightingControllerField: boolean
  lightingControllerWarningMessage: string | null
  caseFanLightingMixWarning: string | null
  motherboardHeaderMixWarning: string | null
  caseNoLightingControllerWarning: string | null
  getLimitedLightingInfoForField: (categoryId: CategoryId, rowId: string) => string | null
}

const BuildLightingCompatibilityContext = createContext<BuildLightingCompatibilityContextValue | null>(
  null,
)

function pickLastCaseSnapshot(
  map: Map<string, CaseLightingSnapshot>,
): CaseLightingSnapshot | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function pickLastNumber(map: Map<string, number | null>): number | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function pickLastKind(map: Map<string, ManagedLightingKind>): ManagedLightingKind {
  if (map.size === 0) return 'none'
  return [...map.values()].pop() ?? 'none'
}

export function BuildLightingCompatibilityProvider({ children }: { children: ReactNode }) {
  const { t } = useLocale()
  const { lightingControllerUrl } = useBuildState()
  const { setLightingCompatibilityWarningCategories } = useBuildHover()
  const caseLightingByRow = useRef(new Map<string, CaseLightingSnapshot>())
  const coolerLightingByRow = useRef(new Map<string, ManagedLightingKind>())
  const mbArgbByRow = useRef(new Map<string, number | null>())
  const mbRgbByRow = useRef(new Map<string, number | null>())
  const caseFanLightingByRow = useRef(new Map<string, ManagedLightingKind>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCaseLighting = useCallback(
    (rowId: string, snapshot: CaseLightingSnapshot | null) => {
      const map = caseLightingByRow.current
      if (!snapshot) {
        if (!map.delete(rowId)) return
        bump()
        return
      }
      map.set(rowId, snapshot)
      bump()
    },
    [bump],
  )

  const reportCoolerFanLighting = useCallback(
    (rowId: string, kind: ManagedLightingKind | null) => {
      const map = coolerLightingByRow.current
      if (kind == null) {
        if (!map.delete(rowId)) return
        bump()
        return
      }
      map.set(rowId, kind)
      bump()
    },
    [bump],
  )

  const reportMotherboardArgbHeaders = useCallback(
    (rowId: string, count: number | null) => {
      mbArgbByRow.current.set(rowId, count)
      bump()
    },
    [bump],
  )

  const reportMotherboardRgbHeaders = useCallback(
    (rowId: string, count: number | null) => {
      mbRgbByRow.current.set(rowId, count)
      bump()
    },
    [bump],
  )

  const reportCaseFanLighting = useCallback(
    (rowId: string, kind: ManagedLightingKind | null) => {
      const map = caseFanLightingByRow.current
      if (kind == null) {
        if (!map.delete(rowId)) return
        bump()
        return
      }
      map.set(rowId, kind)
      bump()
    },
    [bump],
  )

  const evaluated = useMemo(() => {
    void version
    const caseSnap = pickLastCaseSnapshot(caseLightingByRow.current)
    const caseFanLightings: CaseFanLightingReport[] = []
    for (const [rowId, kind] of caseFanLightingByRow.current) {
      caseFanLightings.push({ rowId, kind })
    }

    return evaluateLightingCompatibility({
      caseBundledFanLighting: caseSnap?.bundledFanLighting ?? 'none',
      caseChassisLighting: caseSnap?.chassisLighting ?? 'none',
      caseHasLightingController: caseSnap?.hasLightingController ?? false,
      caseLightingKnown: caseSnap != null,
      lightingAccessorySelected: shouldPersistBuildLinkUrl(lightingControllerUrl),
      coolerFanLighting: pickLastKind(coolerLightingByRow.current),
      caseFanLightings,
      motherboardArgbHeaders: pickLastNumber(mbArgbByRow.current),
      motherboardRgbHeaders: pickLastNumber(mbRgbByRow.current),
      motherboardInBuild: mbArgbByRow.current.size > 0,
    })
  }, [version, lightingControllerUrl])

  useEffect(() => {
    setLightingCompatibilityWarningCategories(evaluated.sceneWarningCategories)
  }, [evaluated.sceneWarningCategories, setLightingCompatibilityWarningCategories])

  const lightingControllerWarningMessage = useMemo(() => {
    if (!evaluated.showLightingControllerField || !evaluated.needsLightingAdapter) return null
    const parts: string[] = []
    if (evaluated.needsArgbController) parts.push(t('lightingControllerNeededArgb'))
    if (evaluated.needsRgbController) parts.push(t('lightingControllerNeededRgb'))
    if (
      evaluated.needsLightingAdapter &&
      !evaluated.needsArgbController &&
      !evaluated.needsRgbController
    ) {
      parts.push(t('lightingCaseNoControllerWarning'))
    }
    return parts.length > 0 ? parts.join('\n\n') : null
  }, [evaluated, t])

  const caseNoLightingControllerWarning = useMemo(() => {
    if (!evaluated.needsLightingAdapter) return null
    return t('lightingCaseNoControllerWarning')
  }, [evaluated.needsLightingAdapter, t])

  const getLimitedLightingInfoForField = useCallback(
    (categoryId: CategoryId, rowId: string) => {
      for (const info of evaluated.limitedLightingInfos) {
        if (info.category !== categoryId) continue
        if (info.category === 'caseFan') {
          if (info.rowId === rowId) return info.message
          continue
        }
        if (categoryId === 'case' || categoryId === 'cooler') return info.message
      }
      return null
    },
    [evaluated.limitedLightingInfos],
  )

  const value = useMemo(
    () => ({
      reportCaseLighting,
      reportCoolerFanLighting,
      reportMotherboardArgbHeaders,
      reportMotherboardRgbHeaders,
      reportCaseFanLighting,
      showLightingControllerField: evaluated.showLightingControllerField,
      lightingControllerWarningMessage,
      caseFanLightingMixWarning: evaluated.caseFanLightingMixWarning,
      motherboardHeaderMixWarning: evaluated.argbRgbHeaderMismatchWarning,
      caseNoLightingControllerWarning,
      getLimitedLightingInfoForField,
    }),
    [
      reportCaseLighting,
      reportCoolerFanLighting,
      reportMotherboardArgbHeaders,
      reportMotherboardRgbHeaders,
      reportCaseFanLighting,
      evaluated.showLightingControllerField,
      evaluated.caseFanLightingMixWarning,
      evaluated.argbRgbHeaderMismatchWarning,
      lightingControllerWarningMessage,
      caseNoLightingControllerWarning,
      getLimitedLightingInfoForField,
    ],
  )

  return (
    <BuildLightingCompatibilityContext.Provider value={value}>
      {children}
    </BuildLightingCompatibilityContext.Provider>
  )
}

export function useBuildLightingCompatibility() {
  const ctx = useContext(BuildLightingCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildLightingCompatibility must be used within BuildLightingCompatibilityProvider',
    )
  }
  return ctx
}

export function useCaseNoLightingControllerWarningForCaseRow(
  categoryId: CategoryId,
  _rowId: string,
  isFirstRow: boolean,
): string | null {
  const { caseNoLightingControllerWarning } = useBuildLightingCompatibility()
  if (categoryId !== 'case' || !isFirstRow) return null
  return caseNoLightingControllerWarning
}

export function useLightingCaseFanMixWarningForCaseRow(
  categoryId: CategoryId,
  _rowId: string,
  isFirstRow: boolean,
): string | null {
  const { caseFanLightingMixWarning } = useBuildLightingCompatibility()
  if (categoryId !== 'case' || !isFirstRow) return null
  return caseFanLightingMixWarning
}

export function useLightingMotherboardHeaderMixWarning(
  categoryId: CategoryId,
  _rowId: string,
  isFirstRow: boolean,
): string | null {
  const { motherboardHeaderMixWarning } = useBuildLightingCompatibility()
  if (categoryId !== 'motherboard' || !isFirstRow) return null
  return motherboardHeaderMixWarning
}

export function useLimitedLightingInfoMessage(
  categoryId: CategoryId,
  rowId: string,
  productLoaded: boolean,
  categoryMismatch: boolean,
): string | null {
  const { getLimitedLightingInfoForField } = useBuildLightingCompatibility()
  if (categoryMismatch || !productLoaded) return null
  return getLimitedLightingInfoForField(categoryId, rowId)
}