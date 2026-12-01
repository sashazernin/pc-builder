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

export type IntegratedGraphicsIssue = 'cpu' | 'motherboard' | 'both'

type IgpuCategory = 'cpu' | 'motherboard'

function rowKey(categoryId: IgpuCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

type BuildIntegratedGraphicsCompatibilityContextValue = {
  /** undefined — строка снята с учёта; null — в сборке, характеристика не распознана */
  reportCpuIntegratedGraphics: (rowId: string, hasIgpu: boolean | null | undefined) => void
  reportMotherboardIntegratedGraphicsSupport: (
    rowId: string,
    supports: boolean | null | undefined,
  ) => void
  reportGpuInBuild: (rowId: string, inBuild: boolean) => void
  incompatible: boolean
  issue: IntegratedGraphicsIssue | null
}

const BuildIntegratedGraphicsCompatibilityContext =
  createContext<BuildIntegratedGraphicsCompatibilityContextValue | null>(null)

function pickLastBoolean(map: Map<string, boolean | null>): boolean | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

function hasAnyRow(map: Map<string, unknown>): boolean {
  return map.size > 0
}

function computeIssue(
  cpuIgpu: boolean | null,
  mbSupport: boolean | null,
): IntegratedGraphicsIssue | null {
  if (cpuIgpu === false && mbSupport === false) return 'both'
  if (cpuIgpu === false) return 'cpu'
  if (mbSupport === false) return 'motherboard'
  return null
}

export function BuildIntegratedGraphicsCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setIntegratedGraphicsMissingActive } = useBuildHover()
  const cpuByRow = useRef(new Map<string, boolean | null>())
  const mbByRow = useRef(new Map<string, boolean | null>())
  const gpuByRow = useRef(new Map<string, boolean>())
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const reportCpuIntegratedGraphics = useCallback(
    (rowId: string, hasIgpu: boolean | null | undefined) => {
      const key = rowKey('cpu', rowId)
      const map = cpuByRow.current
      if (hasIgpu === undefined) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      if (map.get(key) === hasIgpu) return
      map.set(key, hasIgpu)
      bump()
    },
    [bump],
  )

  const reportMotherboardIntegratedGraphicsSupport = useCallback(
    (rowId: string, supports: boolean | null | undefined) => {
      const key = rowKey('motherboard', rowId)
      const map = mbByRow.current
      if (supports === undefined) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      if (map.get(key) === supports) return
      map.set(key, supports)
      bump()
    },
    [bump],
  )

  const reportGpuInBuild = useCallback(
    (rowId: string, inBuild: boolean) => {
      const key = `gpu\0${rowId}`
      const map = gpuByRow.current
      if (!inBuild) {
        if (!map.has(key)) return
        map.delete(key)
        bump()
        return
      }
      if (map.has(key)) return
      map.set(key, true)
      bump()
    },
    [bump],
  )

  const { incompatible, issue } = useMemo(() => {
    void version
    const gpuInBuild = hasAnyRow(gpuByRow.current)
    if (gpuInBuild) return { incompatible: false, issue: null as IntegratedGraphicsIssue | null }

    const cpuInBuild = hasAnyRow(cpuByRow.current)
    const mbInBuild = hasAnyRow(mbByRow.current)
    if (!cpuInBuild || !mbInBuild) {
      return { incompatible: false, issue: null as IntegratedGraphicsIssue | null }
    }

    const cpuIgpu = pickLastBoolean(cpuByRow.current)
    const mbSupport = pickLastBoolean(mbByRow.current)
    const canBootWithoutGpu = cpuIgpu === true && mbSupport === true
    if (canBootWithoutGpu) {
      return { incompatible: false, issue: null as IntegratedGraphicsIssue | null }
    }

    const nextIssue = computeIssue(cpuIgpu, mbSupport)
    if (nextIssue == null) {
      return { incompatible: false, issue: null as IntegratedGraphicsIssue | null }
    }

    return { incompatible: true, issue: nextIssue }
  }, [version])

  useEffect(() => {
    setIntegratedGraphicsMissingActive(incompatible)
  }, [incompatible, setIntegratedGraphicsMissingActive])

  const value = useMemo(
    () => ({
      reportCpuIntegratedGraphics,
      reportMotherboardIntegratedGraphicsSupport,
      reportGpuInBuild,
      incompatible,
      issue,
    }),
    [
      reportCpuIntegratedGraphics,
      reportMotherboardIntegratedGraphicsSupport,
      reportGpuInBuild,
      incompatible,
      issue,
    ],
  )

  return (
    <BuildIntegratedGraphicsCompatibilityContext.Provider value={value}>
      {children}
    </BuildIntegratedGraphicsCompatibilityContext.Provider>
  )
}

export function useBuildIntegratedGraphicsCompatibility() {
  const ctx = useContext(BuildIntegratedGraphicsCompatibilityContext)
  if (!ctx) {
    throw new Error(
      'useBuildIntegratedGraphicsCompatibility must be used within BuildIntegratedGraphicsCompatibilityProvider',
    )
  }
  return ctx
}

export function useIntegratedGraphicsRequiredMessage(
  categoryId: CategoryId,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (issue: IntegratedGraphicsIssue) => string,
): string | null {
  const { incompatible, issue } = useBuildIntegratedGraphicsCompatibility()
  if (categoryMismatch || !productLoaded || !incompatible || issue == null) return null
  if (categoryId !== 'cpu' && categoryId !== 'motherboard') return null
  return format(issue)
}