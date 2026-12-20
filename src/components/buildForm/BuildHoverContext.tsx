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
import { BUILD_FORM_CATEGORIES } from './buildFormConfig'

type BuildHoverContextValue = {
  /** Подсветка детали на сцене */
  sceneHoverCategory: CategoryId | null
  /** Подсветка заголовка и полей в форме */
  formHighlightCategory: CategoryId | null
  /** Выбранная категория в компактной форме (узкий экран) */
  activeFormCategory: CategoryId
  selectFormCategory: (id: CategoryId) => void
  selectAndFocusFormCategory: (id: CategoryId) => void
  /** Категории с хотя бы одним неверным товаром */
  categoryMismatchSet: ReadonlySet<CategoryId>
  /** Категории с хотя бы одним успешно подобранным товаром */
  categoryFilledSet: ReadonlySet<CategoryId>
  setSceneHover: (id: CategoryId | null) => void
  setFormHighlight: (id: CategoryId | null) => void
  registerCategoryInput: (id: CategoryId, element: HTMLInputElement | null) => void
  focusCategoryFirstInput: (id: CategoryId) => void
  reportRowCategoryMismatch: (categoryId: CategoryId, rowId: string, mismatch: boolean) => void
  reportRowCategoryFilled: (categoryId: CategoryId, rowId: string, filled: boolean) => void
  setSocketMismatchActive: (active: boolean) => void
  setCoolerCpuSocketMismatchActive: (active: boolean) => void
  setCoolerMotherboardSocketMismatchActive: (active: boolean) => void
  setRamMismatchActive: (active: boolean) => void
  setFormFactorMismatchActive: (active: boolean) => void
  setPsuFormFactorMismatchActive: (active: boolean) => void
  setIntegratedGraphicsMissingActive: (active: boolean) => void
  setGpuLengthMismatchActive: (active: boolean) => void
  setCoolerHeightMismatchActive: (active: boolean) => void
  setCpuCoolerThermalErrorActive: (active: boolean) => void
  setCpuCoolerThermalWarningActive: (active: boolean) => void
  setStorageSlotsMismatchActive: (active: boolean) => void
  setOpticalBayMismatchActive: (active: boolean) => void
  setCaseFanSizeMismatchActive: (active: boolean) => void
  setCaseLiquidCoolingMismatchActive: (active: boolean) => void
  setLightingCompatibilityWarningCategories: (
    categories: ReadonlySet<'case' | 'cooler' | 'motherboard'>,
  ) => void
  reportRowOpticalIdeUnsupported: (rowId: string, unsupported: boolean) => void
  reportRowCompatibilityError: (categoryId: CategoryId, rowId: string, active: boolean) => void
  reportRowCompatibilityWarning: (categoryId: CategoryId, rowId: string, active: boolean) => void
  categoryHasMismatch: (id: CategoryId) => boolean
  categoryHasWarning: (id: CategoryId) => boolean
  categoryHasSuccessfulFill: (id: CategoryId) => boolean
}

const BuildHoverContext = createContext<BuildHoverContextValue | null>(null)

function rowStateKey(categoryId: CategoryId, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

function categoriesFromRowMap(map: Map<string, CategoryId>): ReadonlySet<CategoryId> {
  const next = new Set<CategoryId>()
  for (const cat of map.values()) next.add(cat)
  return next
}

export function BuildHoverProvider({ children }: { children: ReactNode }) {
  const [sceneHoverCategory, setSceneHoverCategory] = useState<CategoryId | null>(null)
  const [formHighlightCategory, setFormHighlightCategory] = useState<CategoryId | null>(null)
  const [activeFormCategory, setActiveFormCategory] = useState<CategoryId>(
    () => BUILD_FORM_CATEGORIES[0]?.id ?? 'cpu',
  )
  const [categoryMismatchSet, setCategoryMismatchSet] = useState<ReadonlySet<CategoryId>>(
    () => new Set(),
  )
  const [categoryFilledSet, setCategoryFilledSet] = useState<ReadonlySet<CategoryId>>(() => new Set())
  const [categoryErrorSet, setCategoryErrorSet] = useState<ReadonlySet<CategoryId>>(() => new Set())
  const [categoryWarningSet, setCategoryWarningSet] = useState<ReadonlySet<CategoryId>>(() => new Set())
  const [socketMismatchActive, setSocketMismatchActiveState] = useState(false)
  const [coolerCpuSocketMismatchActive, setCoolerCpuSocketMismatchActiveState] = useState(false)
  const [coolerMotherboardSocketMismatchActive, setCoolerMotherboardSocketMismatchActiveState] =
    useState(false)
  const [ramMismatchActive, setRamMismatchActiveState] = useState(false)
  const [formFactorMismatchActive, setFormFactorMismatchActiveState] = useState(false)
  const [psuFormFactorMismatchActive, setPsuFormFactorMismatchActiveState] = useState(false)
  const [integratedGraphicsMissingActive, setIntegratedGraphicsMissingActiveState] = useState(false)
  const [gpuLengthMismatchActive, setGpuLengthMismatchActiveState] = useState(false)
  const [coolerHeightMismatchActive, setCoolerHeightMismatchActiveState] = useState(false)
  const [cpuCoolerThermalErrorActive, setCpuCoolerThermalErrorActiveState] = useState(false)
  const [cpuCoolerThermalWarningActive, setCpuCoolerThermalWarningActiveState] = useState(false)
  const [storageSlotsMismatchActive, setStorageSlotsMismatchActiveState] = useState(false)
  const [opticalBayMismatchActive, setOpticalBayMismatchActiveState] = useState(false)
  const [caseFanSizeMismatchActive, setCaseFanSizeMismatchActiveState] = useState(false)
  const [caseLiquidCoolingMismatchActive, setCaseLiquidCoolingMismatchActiveState] = useState(false)
  const [opticalIdeUnsupportedActive, setOpticalIdeUnsupportedActive] = useState(false)
  const [lightingCompatibilityWarningCategories, setLightingCompatibilityWarningCategoriesState] =
    useState<ReadonlySet<'case' | 'cooler' | 'motherboard'>>(() => new Set())
  const inputsByCategory = useRef(new Map<CategoryId, Set<HTMLInputElement>>())
  const mismatchRows = useRef(new Map<string, CategoryId>())
  const filledRows = useRef(new Map<string, CategoryId>())
  const compatibilityErrorRows = useRef(new Map<string, CategoryId>())
  const compatibilityWarningRows = useRef(new Map<string, CategoryId>())
  const opticalIdeUnsupportedRows = useRef(new Set<string>())

  const setSceneHover = useCallback((id: CategoryId | null) => {
    setSceneHoverCategory(id)
  }, [])

  const setFormHighlight = useCallback((id: CategoryId | null) => {
    setFormHighlightCategory(id)
  }, [])

  const registerCategoryInput = useCallback(
    (id: CategoryId, element: HTMLInputElement | null) => {
      const inputs = inputsByCategory.current.get(id)
      if (element) {
        if (inputs) inputs.add(element)
        else inputsByCategory.current.set(id, new Set([element]))
      } else if (inputs) {
        inputs.delete(element as unknown as HTMLInputElement)
        if (inputs.size === 0) inputsByCategory.current.delete(id)
      }
    },
    [],
  )

  const focusCategoryFirstInput = useCallback((id: CategoryId) => {
    const inputs = inputsByCategory.current.get(id)
    let target: HTMLInputElement | undefined
    if (inputs) {
      for (const input of inputs) {
        if (input.offsetParent === null) continue
        if (!input.value.trim()) {
          target = input
          break
        }
      }
    }
    if (!target) return
    target.focus({ preventScroll: false })
    target.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])

  const selectFormCategory = useCallback((id: CategoryId) => {
    setActiveFormCategory(id)
    setFormHighlightCategory(id)
    setSceneHoverCategory(id)
  }, [])

  const selectAndFocusFormCategory = useCallback(
    (id: CategoryId) => {
      selectFormCategory(id)
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => focusCategoryFirstInput(id))
      })
    },
    [selectFormCategory, focusCategoryFirstInput],
  )

  const reportRowCategoryMismatch = useCallback(
    (categoryId: CategoryId, rowId: string, mismatch: boolean) => {
      const key = rowStateKey(categoryId, rowId)
      const map = mismatchRows.current
      if (mismatch) map.set(key, categoryId)
      else map.delete(key)
      setCategoryMismatchSet(categoriesFromRowMap(map))
    },
    [],
  )

  const reportRowCategoryFilled = useCallback(
    (categoryId: CategoryId, rowId: string, filled: boolean) => {
      const key = rowStateKey(categoryId, rowId)
      const map = filledRows.current
      if (filled) map.set(key, categoryId)
      else map.delete(key)
      setCategoryFilledSet(categoriesFromRowMap(map))
    },
    [],
  )

  const setSocketMismatchActive = useCallback((active: boolean) => {
    setSocketMismatchActiveState(active)
  }, [])

  const setCoolerCpuSocketMismatchActive = useCallback((active: boolean) => {
    setCoolerCpuSocketMismatchActiveState(active)
  }, [])

  const setCoolerMotherboardSocketMismatchActive = useCallback((active: boolean) => {
    setCoolerMotherboardSocketMismatchActiveState(active)
  }, [])

  const setRamMismatchActive = useCallback((active: boolean) => {
    setRamMismatchActiveState(active)
  }, [])

  const setFormFactorMismatchActive = useCallback((active: boolean) => {
    setFormFactorMismatchActiveState(active)
  }, [])

  const setPsuFormFactorMismatchActive = useCallback((active: boolean) => {
    setPsuFormFactorMismatchActiveState(active)
  }, [])

  const setIntegratedGraphicsMissingActive = useCallback((active: boolean) => {
    setIntegratedGraphicsMissingActiveState(active)
  }, [])

  const setGpuLengthMismatchActive = useCallback((active: boolean) => {
    setGpuLengthMismatchActiveState(active)
  }, [])

  const setCoolerHeightMismatchActive = useCallback((active: boolean) => {
    setCoolerHeightMismatchActiveState(active)
  }, [])

  const setCpuCoolerThermalErrorActive = useCallback((active: boolean) => {
    setCpuCoolerThermalErrorActiveState(active)
  }, [])

  const setCpuCoolerThermalWarningActive = useCallback((active: boolean) => {
    setCpuCoolerThermalWarningActiveState(active)
  }, [])

  const setStorageSlotsMismatchActive = useCallback((active: boolean) => {
    setStorageSlotsMismatchActiveState(active)
  }, [])

  const setOpticalBayMismatchActive = useCallback((active: boolean) => {
    setOpticalBayMismatchActiveState(active)
  }, [])

  const setCaseFanSizeMismatchActive = useCallback((active: boolean) => {
    setCaseFanSizeMismatchActiveState(active)
  }, [])

  const setCaseLiquidCoolingMismatchActive = useCallback((active: boolean) => {
    setCaseLiquidCoolingMismatchActiveState(active)
  }, [])

  const setLightingCompatibilityWarningCategories = useCallback(
    (categories: ReadonlySet<'case' | 'cooler' | 'motherboard'>) => {
      setLightingCompatibilityWarningCategoriesState(categories)
    },
    [],
  )

  const reportRowOpticalIdeUnsupported = useCallback((rowId: string, unsupported: boolean) => {
    const map = opticalIdeUnsupportedRows.current
    if (unsupported) map.add(rowId)
    else map.delete(rowId)
    setOpticalIdeUnsupportedActive(map.size > 0)
  }, [])

  const reportRowCompatibilityError = useCallback(
    (categoryId: CategoryId, rowId: string, active: boolean) => {
      const key = rowStateKey(categoryId, rowId)
      const map = compatibilityErrorRows.current
      if (active) map.set(key, categoryId)
      else map.delete(key)
      setCategoryErrorSet(categoriesFromRowMap(map))
    },
    [],
  )

  const reportRowCompatibilityWarning = useCallback(
    (categoryId: CategoryId, rowId: string, active: boolean) => {
      const key = rowStateKey(categoryId, rowId)
      const map = compatibilityWarningRows.current
      if (active) map.set(key, categoryId)
      else map.delete(key)
      setCategoryWarningSet(categoriesFromRowMap(map))
    },
    [],
  )

  const categoryHasSocketIssue = useCallback(
    (id: CategoryId) => socketMismatchActive && (id === 'cpu' || id === 'motherboard'),
    [socketMismatchActive],
  )

  const categoryHasCoolerSocketIssue = useCallback(
    (id: CategoryId) =>
      (coolerCpuSocketMismatchActive && id === 'cpu') ||
      (coolerMotherboardSocketMismatchActive && id === 'motherboard') ||
      ((coolerCpuSocketMismatchActive || coolerMotherboardSocketMismatchActive) && id === 'cooler'),
    [coolerCpuSocketMismatchActive, coolerMotherboardSocketMismatchActive],
  )

  const categoryHasRamIssue = useCallback(
    (id: CategoryId) => ramMismatchActive && (id === 'ram' || id === 'motherboard'),
    [ramMismatchActive],
  )

  const categoryHasFormFactorIssue = useCallback(
    (id: CategoryId) => formFactorMismatchActive && (id === 'case' || id === 'motherboard'),
    [formFactorMismatchActive],
  )

  const categoryHasPsuFormFactorIssue = useCallback(
    (id: CategoryId) => psuFormFactorMismatchActive && (id === 'case' || id === 'psu'),
    [psuFormFactorMismatchActive],
  )

  const categoryHasIntegratedGraphicsIssue = useCallback(
    (id: CategoryId) => integratedGraphicsMissingActive && (id === 'cpu' || id === 'motherboard'),
    [integratedGraphicsMissingActive],
  )

  const categoryHasGpuLengthIssue = useCallback(
    (id: CategoryId) => gpuLengthMismatchActive && (id === 'case' || id === 'gpu'),
    [gpuLengthMismatchActive],
  )

  const categoryHasCoolerHeightIssue = useCallback(
    (id: CategoryId) => coolerHeightMismatchActive && (id === 'case' || id === 'cooler'),
    [coolerHeightMismatchActive],
  )

  const categoryHasCpuCoolerThermalError = useCallback(
    (id: CategoryId) => cpuCoolerThermalErrorActive && (id === 'cpu' || id === 'cooler'),
    [cpuCoolerThermalErrorActive],
  )

  const categoryHasCpuCoolerThermalWarning = useCallback(
    (id: CategoryId) => cpuCoolerThermalWarningActive && (id === 'cpu' || id === 'cooler'),
    [cpuCoolerThermalWarningActive],
  )

  const categoryHasStorageSlotsIssue = useCallback(
    (id: CategoryId) =>
      storageSlotsMismatchActive && (id === 'motherboard' || id === 'disk' || id === 'optical'),
    [storageSlotsMismatchActive],
  )

  const categoryHasOpticalBayIssue = useCallback(
    (id: CategoryId) => opticalBayMismatchActive && (id === 'case' || id === 'optical'),
    [opticalBayMismatchActive],
  )

  const categoryHasOpticalIdeIssue = useCallback(
    (id: CategoryId) => opticalIdeUnsupportedActive && id === 'optical',
    [opticalIdeUnsupportedActive],
  )

  const categoryHasCaseFanSizeIssue = useCallback(
    (id: CategoryId) => caseFanSizeMismatchActive && id === 'case',
    [caseFanSizeMismatchActive],
  )

  const categoryHasCaseLiquidCoolingIssue = useCallback(
    (id: CategoryId) =>
      caseLiquidCoolingMismatchActive && (id === 'case' || id === 'cooler'),
    [caseLiquidCoolingMismatchActive],
  )

  const categoryHasLightingCompatibilityWarning = useCallback(
    (id: CategoryId) =>
      (id === 'case' || id === 'cooler' || id === 'motherboard') &&
      lightingCompatibilityWarningCategories.has(id),
    [lightingCompatibilityWarningCategories],
  )

  const categoryHasMismatch = useCallback(
    (id: CategoryId) =>
      categoryMismatchSet.has(id) ||
      categoryErrorSet.has(id) ||
      categoryHasSocketIssue(id) ||
      categoryHasCoolerSocketIssue(id) ||
      categoryHasRamIssue(id) ||
      categoryHasFormFactorIssue(id) ||
      categoryHasPsuFormFactorIssue(id) ||
      categoryHasIntegratedGraphicsIssue(id) ||
      categoryHasGpuLengthIssue(id) ||
      categoryHasCoolerHeightIssue(id) ||
      categoryHasCpuCoolerThermalError(id) ||
      categoryHasStorageSlotsIssue(id) ||
      categoryHasOpticalBayIssue(id) ||
      categoryHasOpticalIdeIssue(id) ||
      categoryHasCaseFanSizeIssue(id) ||
      categoryHasCaseLiquidCoolingIssue(id),
    [
      categoryMismatchSet,
      categoryErrorSet,
      categoryHasSocketIssue,
      categoryHasCoolerSocketIssue,
      categoryHasRamIssue,
      categoryHasFormFactorIssue,
      categoryHasPsuFormFactorIssue,
      categoryHasIntegratedGraphicsIssue,
      categoryHasGpuLengthIssue,
      categoryHasCoolerHeightIssue,
      categoryHasCpuCoolerThermalError,
      categoryHasStorageSlotsIssue,
      categoryHasOpticalBayIssue,
      categoryHasOpticalIdeIssue,
      categoryHasCaseFanSizeIssue,
      categoryHasCaseLiquidCoolingIssue,
    ],
  )

  const categoryHasWarning = useCallback(
    (id: CategoryId) =>
      categoryWarningSet.has(id) ||
      categoryHasCpuCoolerThermalWarning(id) ||
      categoryHasLightingCompatibilityWarning(id),
    [categoryWarningSet, categoryHasCpuCoolerThermalWarning, categoryHasLightingCompatibilityWarning],
  )

  const categoryHasSuccessfulFill = useCallback(
    (id: CategoryId) =>
      categoryFilledSet.has(id) &&
      !categoryHasMismatch(id) &&
      !categoryHasWarning(id),
    [categoryFilledSet, categoryHasMismatch, categoryHasWarning],
  )

  const value = useMemo(
    () => ({
      sceneHoverCategory,
      formHighlightCategory,
      activeFormCategory,
      selectFormCategory,
      selectAndFocusFormCategory,
      categoryMismatchSet,
      categoryFilledSet,
      setSceneHover,
      setFormHighlight,
      registerCategoryInput,
      focusCategoryFirstInput,
      reportRowCategoryMismatch,
      reportRowCategoryFilled,
      setSocketMismatchActive,
      setCoolerCpuSocketMismatchActive,
      setCoolerMotherboardSocketMismatchActive,
      setRamMismatchActive,
      setFormFactorMismatchActive,
      setPsuFormFactorMismatchActive,
      setIntegratedGraphicsMissingActive,
      setGpuLengthMismatchActive,
      setCoolerHeightMismatchActive,
      setCpuCoolerThermalErrorActive,
      setCpuCoolerThermalWarningActive,
      setStorageSlotsMismatchActive,
      setOpticalBayMismatchActive,
      setCaseFanSizeMismatchActive,
      setCaseLiquidCoolingMismatchActive,
      setLightingCompatibilityWarningCategories,
      reportRowOpticalIdeUnsupported,
      reportRowCompatibilityError,
      reportRowCompatibilityWarning,
      categoryHasMismatch,
      categoryHasWarning,
      categoryHasSuccessfulFill,
    }),
    [
      sceneHoverCategory,
      formHighlightCategory,
      activeFormCategory,
      selectFormCategory,
      selectAndFocusFormCategory,
      categoryMismatchSet,
      categoryFilledSet,
      setSceneHover,
      setFormHighlight,
      registerCategoryInput,
      focusCategoryFirstInput,
      reportRowCategoryMismatch,
      reportRowCategoryFilled,
      setSocketMismatchActive,
      setCoolerCpuSocketMismatchActive,
      setCoolerMotherboardSocketMismatchActive,
      setRamMismatchActive,
      setFormFactorMismatchActive,
      setPsuFormFactorMismatchActive,
      setIntegratedGraphicsMissingActive,
      setGpuLengthMismatchActive,
      setCoolerHeightMismatchActive,
      setCpuCoolerThermalErrorActive,
      setCpuCoolerThermalWarningActive,
      setStorageSlotsMismatchActive,
      setOpticalBayMismatchActive,
      setCaseFanSizeMismatchActive,
      setCaseLiquidCoolingMismatchActive,
      setLightingCompatibilityWarningCategories,
      reportRowOpticalIdeUnsupported,
      reportRowCompatibilityError,
      reportRowCompatibilityWarning,
      categoryHasMismatch,
      categoryHasWarning,
      categoryHasSuccessfulFill,
    ],
  )

  return <BuildHoverContext.Provider value={value}>{children}</BuildHoverContext.Provider>
}

export function useBuildHover() {
  const ctx = useContext(BuildHoverContext)
  if (!ctx) throw new Error('useBuildHover must be used within BuildHoverProvider')
  return ctx
}
