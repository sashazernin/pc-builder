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
import { useSearchParams } from 'react-router-dom'
import type { CategoryId } from '../../i18n/messages'
import { BUILD_ALL_CATEGORY_IDS } from '../../build/buildCategories'
import {
  caseFanRowsToUrls,
  caseFanUrlsToRows,
  clampCaseFanRowsToEmptySlots,
  createCaseFanRow,
  countCaseFanSlotsUsed,
  type CaseFanLinkRow,
} from '../../build/caseFanRowState'
import {
  buildLinksToRowValues,
  createEmptyBuildLinks,
  encodeBuildUrlPayload,
  parseBuildQueryValue,
  serializeBuildQueryValue,
  type BuildFormCategoryId,
  type BuildLinksState,
} from '../../build/buildUrlState'

const BUILD_QUERY_KEY = 'b'
const URL_SYNC_MS = 400

export type LinkRow = {
  id: string
  value: string
}

type CategoryRows = Record<BuildFormCategoryId, LinkRow[]>

function createRow(value = ''): LinkRow {
  return { id: crypto.randomUUID(), value }
}

function valuesToRows(values: string[]): LinkRow[] {
  if (values.length === 0) return [createRow()]
  return values.map((value) => createRow(value))
}

function rowsToLinksState(rows: CategoryRows): BuildLinksState {
  const state = createEmptyBuildLinks()
  for (const id of BUILD_ALL_CATEGORY_IDS) {
    state[id] = rows[id].map((r) => r.value)
  }
  return state
}

function rowsFromLinksState(links: BuildLinksState, caseFanUrls: string[]): {
  rows: CategoryRows
  caseFanRows: CaseFanLinkRow[]
} {
  const values = buildLinksToRowValues(links)
  const rows = Object.fromEntries(
    BUILD_ALL_CATEGORY_IDS.map((id) => [id, valuesToRows(values[id])]),
  ) as CategoryRows

  const caseFanRows = caseFanUrlsToRows(caseFanUrls)

  return { rows, caseFanRows }
}

function createDefaultState(): { rows: CategoryRows; caseFanRows: CaseFanLinkRow[] } {
  return {
    rows: Object.fromEntries(
      BUILD_ALL_CATEGORY_IDS.map((id) => [id, valuesToRows([''])]),
    ) as CategoryRows,
    caseFanRows: [],
  }
}

type BuildStateContextValue = {
  getCategoryRows: (categoryId: BuildFormCategoryId) => LinkRow[]
  updateRowValue: (categoryId: BuildFormCategoryId, rowId: string, value: string) => void
  addCategoryRow: (categoryId: BuildFormCategoryId) => void
  removeCategoryRow: (categoryId: BuildFormCategoryId, rowId: string) => void
  caseFanRows: CaseFanLinkRow[]
  getCaseFanRows: () => CaseFanLinkRow[]
  updateCaseFanRowValue: (rowId: string, value: string) => void
  updateCaseFanRowQuantity: (rowId: string, quantity: number) => void
  addCaseFanRow: () => void
  removeCaseFanRow: (rowId: string) => void
  ensureInitialCaseFanRow: () => void
  clampCaseFanRowsForEmptySlots: (emptySlots: number) => void
  countCaseFanSlotsUsed: (rows?: CaseFanLinkRow[]) => number
  lightingControllerUrl: string
  setLightingControllerUrl: (url: string) => void
  resetBuild: () => void
}

const BuildStateContext = createContext<BuildStateContextValue | null>(null)

export function BuildStateProvider({ children }: { children: ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const skipUrlReadRef = useRef(false)
  const urlTimerRef = useRef<number | null>(null)

  const [rows, setRows] = useState<CategoryRows>(() => {
    const decoded = parseBuildQueryValue(searchParams.get(BUILD_QUERY_KEY))
    return decoded ? rowsFromLinksState(decoded.links, decoded.caseFanUrls).rows : createDefaultState().rows
  })
  const [caseFanRows, setCaseFanRows] = useState<CaseFanLinkRow[]>(() => {
    const decoded = parseBuildQueryValue(searchParams.get(BUILD_QUERY_KEY))
    return decoded
      ? rowsFromLinksState(decoded.links, decoded.caseFanUrls).caseFanRows
      : createDefaultState().caseFanRows
  })
  const [lightingControllerUrl, setLightingControllerUrlState] = useState(() => {
    const decoded = parseBuildQueryValue(searchParams.get(BUILD_QUERY_KEY))
    return decoded?.lightingControllerUrl ?? ''
  })

  const applyStateFromUrl = useCallback((encoded: string | null) => {
    const decoded = parseBuildQueryValue(encoded)
    if (!decoded) {
      const empty = createDefaultState()
      setRows(empty.rows)
      setCaseFanRows(empty.caseFanRows)
      setLightingControllerUrlState('')
      return
    }
    const next = rowsFromLinksState(decoded.links, decoded.caseFanUrls)
    setRows(next.rows)
    setCaseFanRows(next.caseFanRows)
    setLightingControllerUrlState(decoded.lightingControllerUrl ?? '')
  }, [])

  const buildQueryValue = searchParams.get(BUILD_QUERY_KEY)

  useEffect(() => {
    if (skipUrlReadRef.current) {
      skipUrlReadRef.current = false
      return
    }
    applyStateFromUrl(buildQueryValue)
  }, [buildQueryValue, applyStateFromUrl])

  /** Старый формат параметра сразу переписывается в новый (без запросов к Onliner) */
  const migrationDoneRef = useRef(false)
  useEffect(() => {
    if (migrationDoneRef.current) return
    migrationDoneRef.current = true
    syncUrl(rowsRef.current, caseFanRowsRef.current, lightingControllerUrlRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const lightingControllerUrlRef = useRef(lightingControllerUrl)
  lightingControllerUrlRef.current = lightingControllerUrl

  const syncUrl = useCallback(
    (
      nextRows: CategoryRows,
      nextCaseFanRows: CaseFanLinkRow[],
      nextLightingControllerUrl = lightingControllerUrlRef.current,
    ) => {
      if (urlTimerRef.current != null) {
        window.clearTimeout(urlTimerRef.current)
      }
      urlTimerRef.current = window.setTimeout(() => {
        const links = rowsToLinksState(nextRows)
        const caseFanUrls = caseFanRowsToUrls(nextCaseFanRows)
        const saved = encodeBuildUrlPayload(links, caseFanUrls, nextLightingControllerUrl)
        console.log('[build] saved', saved)
        const encoded = serializeBuildQueryValue(links, caseFanUrls, nextLightingControllerUrl)
        skipUrlReadRef.current = true
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev)
            if (encoded) next.set(BUILD_QUERY_KEY, encoded)
            else next.delete(BUILD_QUERY_KEY)
            return next
          },
          { replace: true },
        )
      }, URL_SYNC_MS)
    },
    [setSearchParams],
  )

  const caseFanRowsRef = useRef(caseFanRows)
  caseFanRowsRef.current = caseFanRows

  const updateRows = useCallback(
    (updater: (prev: CategoryRows) => CategoryRows) => {
      setRows((prev) => {
        const next = updater(prev)
        syncUrl(next, caseFanRowsRef.current, lightingControllerUrlRef.current)
        return next
      })
    },
    [syncUrl],
  )

  const rowsRef = useRef(rows)
  rowsRef.current = rows

  const updateCaseFanRows = useCallback(
    (updater: (prev: CaseFanLinkRow[]) => CaseFanLinkRow[]) => {
      setCaseFanRows((prev) => {
        const next = updater(prev)
        syncUrl(rowsRef.current, next, lightingControllerUrlRef.current)
        return next
      })
    },
    [syncUrl],
  )

  const setLightingControllerUrl = useCallback(
    (url: string) => {
      setLightingControllerUrlState(url)
      syncUrl(rowsRef.current, caseFanRowsRef.current, url)
    },
    [syncUrl],
  )

  const getCategoryRows = useCallback(
    (categoryId: BuildFormCategoryId) => rows[categoryId] ?? [createRow()],
    [rows],
  )

  const updateRowValue = useCallback(
    (categoryId: BuildFormCategoryId, rowId: string, value: string) => {
      updateRows((prev) => ({
        ...prev,
        [categoryId]: prev[categoryId].map((r) => (r.id === rowId ? { ...r, value } : r)),
      }))
    },
    [updateRows],
  )

  const addCategoryRow = useCallback(
    (categoryId: BuildFormCategoryId) => {
      updateRows((prev) => ({
        ...prev,
        [categoryId]: [...prev[categoryId], createRow()],
      }))
    },
    [updateRows],
  )

  const removeCategoryRow = useCallback(
    (categoryId: BuildFormCategoryId, rowId: string) => {
      updateRows((prev) => {
        const categoryRows = prev[categoryId]
        if (categoryRows.length <= 1) return prev
        return {
          ...prev,
          [categoryId]: categoryRows.filter((r) => r.id !== rowId),
        }
      })
    },
    [updateRows],
  )

  const getCaseFanRows = useCallback(() => caseFanRows, [caseFanRows])

  const updateCaseFanRowValue = useCallback(
    (rowId: string, value: string) => {
      updateCaseFanRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, value } : r)))
    },
    [updateCaseFanRows],
  )

  const updateCaseFanRowQuantity = useCallback(
    (rowId: string, quantity: number) => {
      const safe = Math.max(1, quantity)
      updateCaseFanRows((prev) =>
        prev.map((r) => (r.id === rowId ? { ...r, quantity: safe } : r)),
      )
    },
    [updateCaseFanRows],
  )

  const addCaseFanRow = useCallback(() => {
    updateCaseFanRows((prev) => [...prev, createCaseFanRow()])
  }, [updateCaseFanRows])

  const removeCaseFanRow = useCallback(
    (rowId: string) => {
      updateCaseFanRows((prev) => {
        if (prev.length <= 1) return prev
        return prev.filter((r) => r.id !== rowId)
      })
    },
    [updateCaseFanRows],
  )

  const ensureInitialCaseFanRow = useCallback(() => {
    updateCaseFanRows((prev) => (prev.length === 0 ? [createCaseFanRow()] : prev))
  }, [updateCaseFanRows])

  const clampCaseFanRowsForEmptySlots = useCallback(
    (emptySlots: number) => {
      updateCaseFanRows((prev) => {
        const clamped = clampCaseFanRowsToEmptySlots(prev, emptySlots)
        if (
          clamped.length === prev.length &&
          clamped.every((row, i) => {
            const p = prev[i]
            return p && row.id === p.id && row.value === p.value && row.quantity === p.quantity
          })
        ) {
          return prev
        }
        return clamped
      })
    },
    [updateCaseFanRows],
  )

  const countUsed = useCallback(
    (custom?: CaseFanLinkRow[]) => countCaseFanSlotsUsed(custom ?? caseFanRows),
    [caseFanRows],
  )

  const resetBuild = useCallback(() => {
    const empty = createDefaultState()
    if (urlTimerRef.current != null) {
      window.clearTimeout(urlTimerRef.current)
      urlTimerRef.current = null
    }
    skipUrlReadRef.current = true
    setRows(empty.rows)
    setCaseFanRows(empty.caseFanRows)
    setLightingControllerUrlState('')
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete(BUILD_QUERY_KEY)
        return next
      },
      { replace: true },
    )
  }, [setSearchParams])

  const value = useMemo(
    () => ({
      getCategoryRows,
      updateRowValue,
      addCategoryRow,
      removeCategoryRow,
      caseFanRows,
      getCaseFanRows,
      updateCaseFanRowValue,
      updateCaseFanRowQuantity,
      addCaseFanRow,
      removeCaseFanRow,
      ensureInitialCaseFanRow,
      clampCaseFanRowsForEmptySlots,
      countCaseFanSlotsUsed: countUsed,
      lightingControllerUrl,
      setLightingControllerUrl,
      resetBuild,
    }),
    [
      getCategoryRows,
      updateRowValue,
      addCategoryRow,
      removeCategoryRow,
      caseFanRows,
      getCaseFanRows,
      updateCaseFanRowValue,
      updateCaseFanRowQuantity,
      addCaseFanRow,
      removeCaseFanRow,
      ensureInitialCaseFanRow,
      clampCaseFanRowsForEmptySlots,
      countUsed,
      lightingControllerUrl,
      setLightingControllerUrl,
      resetBuild,
    ],
  )

  return <BuildStateContext.Provider value={value}>{children}</BuildStateContext.Provider>
}

export function useBuildState() {
  const ctx = useContext(BuildStateContext)
  if (!ctx) throw new Error('useBuildState must be used within BuildStateProvider')
  return ctx
}

/** Поля-ссылки вентиляторов корпуса: не участвуют в подсветке схемы */
export type CaseFanLinkCategoryId = 'caseFan'
export function isCaseFanLinkCategory(id: CategoryId): id is CaseFanLinkCategoryId {
  return id === 'caseFan'
}