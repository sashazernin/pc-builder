import { useEffect, useMemo, useRef, useState } from 'react'
import { isOnlinerCatalogUrl } from '../../api/loadOnlinerProduct'
import {
  extractCaseCompatibleMotherboardFormFactors,
  extractMotherboardFormFactor,
} from '../../build/extractFormFactorFromSpecifications'
import {
  extractCaseSupportedPsuFormFactors,
  extractPsuFormFactor,
} from '../../build/extractPsuFormFactorFromSpecifications'
import {
  extractCoolerSupportedSocketsFromSpecifications,
  extractSocketFromSpecifications,
} from '../../build/extractSocketFromSpecifications'
import { isProductMatchingCategory } from '../../build/matchProductCategory'
import {
  getOnlinerPriceUnavailableLabel,
  parseOnlinerPriceAmount,
} from '../../build/parseOnlinerPrice'
import {
  isInvalidBuildLink,
  isOnlinerBuildLink,
  validateBuildLinkUrl,
} from '../../build/validateBuildLink'
import { useLocale } from '../../i18n/LocaleProvider'
import { formatMessage } from '../../i18n/messages'
import { useOnlinerProduct } from '../../hooks/useOnlinerProduct'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { OnlinerProductModal } from '../OnlinerProductModal'
import { hasOnlinerProductContent, OnlinerProductPreview } from '../OnlinerProductPreview'
import type { CategoryId } from '../../i18n/messages'
import {
  useBuildBuildPower,
  usePsuWattageBelowRecommendedWarningMessage,
  usePsuWattageInsufficientErrorMessage,
} from './BuildBuildPowerContext'
import { buildPriceRowKey, useBuildProductPrice } from './BuildProductPriceContext'
import { useBuildHover } from './BuildHoverContext'
import { COMPACT_LAYOUT_MQ, isBuildFieldVisibleForLayout } from './layoutVisibility'
import {
  extractGpuPcieSpec,
  extractMotherboardPcieInfo,
  useBuildPcieCompatibility,
  useGpuInsufficientSlotsErrorMessage,
  useGpuPciePerformanceNotices,
} from './BuildPcieCompatibilityContext'
import {
  extractMotherboardMemorySpec,
  extractRamMemorySpec,
} from '../../build/extractMemoryFromSpecifications'
import {
  extractMotherboardMaxMemoryFrequencyMhz,
  extractMotherboardMaxMemoryGb,
  extractMotherboardMemorySlotCount,
  extractRamFrequencyMhz,
  extractRamKitModuleCount,
  extractRamKitTotalCapacityGb,
  formatMemoryCapacityGbLabel,
} from '../../build/extractRamSlotsFromSpecifications'
import {
  useBuildRamCompatibility,
  useRamCapacityOverflowErrorMessage,
  useRamFrequencyWarningMessage,
  useRamInsufficientSlotsErrorMessage,
  useRamMismatchMessage,
} from './BuildRamCompatibilityContext'
import {
  useBuildFormFactorCompatibility,
  useFormFactorMismatchMessage,
} from './BuildFormFactorCompatibilityContext'
import {
  useBuildPsuFormFactorCompatibility,
  usePsuFormFactorMismatchMessage,
} from './BuildPsuFormFactorCompatibilityContext'
import {
  useBuildIntegratedGraphicsCompatibility,
  useIntegratedGraphicsRequiredMessage,
} from './BuildIntegratedGraphicsCompatibilityContext'
import {
  extractCpuIntegratedGraphics,
  extractMotherboardIntegratedGraphicsSupport,
} from '../../build/extractIntegratedGraphicsFromSpecifications'
import {
  useBuildSocketCompatibility,
  useSocketMismatchMessage,
} from './BuildSocketCompatibilityContext'
import {
  useBuildCoolerSocketCompatibility,
  useCoolerCpuSocketMismatchMessage,
  useCoolerMotherboardSocketMismatchMessage,
} from './BuildCoolerSocketCompatibilityContext'
import {
  extractCaseMaxGpuLengthMm,
  extractGpuLengthMm,
} from '../../build/extractGpuLengthFromSpecifications'
import {
  useBuildGpuLengthCompatibility,
  useGpuLengthMismatchMessage,
} from './BuildGpuLengthCompatibilityContext'
import {
  extractCaseMaxCpuCoolerHeightMm,
  extractCoolerHeightMm,
} from '../../build/extractCoolerHeightFromSpecifications'
import {
  useBuildCoolerHeightCompatibility,
  useCoolerHeightMismatchMessage,
} from './BuildCoolerHeightCompatibilityContext'
import {
  useBuildCaseLiquidCoolingCompatibility,
  useCaseLiquidCoolingSizeMismatchMessage,
  useCaseLiquidCoolingUnsupportedMessage,
} from './BuildCaseLiquidCoolingCompatibilityContext'
import {
  extractCaseSupportedLiquidCoolerSizesMm,
  extractCaseSupportsLiquidCooling,
  extractLiquidCoolerAioSizeMm,
} from '../../build/extractCaseLiquidCoolingSupportFromSpecifications'
import { isLiquidCpuCooler } from '../../build/extractLiquidCoolerCaseFanOccupancy'
import { calculateRowBuildPowerWatts } from '../../build/calculateRowBuildPowerWatts'
import { calculateCoolerTdpFromSpecifications } from '../../build/enrichCoolerCalculatedTdpInSpecifications'
import { calculateCpuTdpFromSpecifications } from '../../build/enrichCpuCalculatedTdpInSpecifications'
import { extractPsuRatedWattageWFromSpecifications } from '../../build/extractPsuRatedWattageFromSpecifications'
import { extractGpuProcessorFromSpecifications } from '../../gpuInfo/extractGpuProcessorFromSpecifications'
import { extractGpuTdpWattsFromGpuInfoRecord } from '../../gpuInfo/extractGpuTdpWattsFromGpuInfoRecord'
import { useGpuInfoDatabase } from '../../gpuInfo/GpuInfoDatabaseContext'
import {
  useBuildCpuCoolerThermalCompatibility,
  useCpuCoolerThermalErrorMessage,
  useCpuCoolerThermalWarningMessage,
} from './BuildCpuCoolerThermalCompatibilityContext'
import {
  extractCaseBay525Count,
  extractOpticalIsInternalForPc,
} from '../../build/extractOpticalBayFromSpecifications'
import { extractCaseFanSlotCounts } from '../../build/extractCaseFanSlotsFromSpecifications'
import {
  extractCaseFanLayoutParsedFromSpecifications,
  extractCaseFanSlotSizesMm,
} from '../../build/extractCaseFanLayoutFromSpecifications'
import { extractFanFrameSizeMm } from '../../build/extractFanFrameSizeFromSpecifications'
import { extractLiquidCoolerCaseFanOccupancy } from '../../build/extractLiquidCoolerCaseFanOccupancy'
import { useBuildCaseFanSlots, useCaseFanSizeMismatchMessage } from './BuildCaseFanSlotsContext'
import {
  useBuildOpticalBayCompatibility,
  useOpticalBayMismatchMessage,
} from './BuildOpticalBayCompatibilityContext'
import {
  extractOpticalUsesIde,
  extractOpticalUsesUsbC,
  extractUsbCAvailability,
} from '../../build/extractUsbCFromSpecifications'
import {
  useBuildOpticalUsbCWarning,
  useOpticalUsbCAdapterWarningMessage,
} from './BuildOpticalUsbCWarningContext'
import {
  classifyDiskStorageConnection,
  extractMotherboardM2SlotCount,
  extractMotherboardSataPortCount,
  extractOpticalUsesSata,
} from '../../build/extractStorageFromSpecifications'
import {
  useBuildStorageCompatibility,
  useStorageM2SlotsErrorMessage,
  useStorageSataPortsErrorMessage,
} from './BuildStorageCompatibilityContext'
import {
  extractCaseBundledFanLighting,
  extractCaseChassisLighting,
  extractCaseFanLighting,
  extractCaseHasLightingController,
  extractCoolerFanLighting,
  extractMotherboardArgbHeaderCount,
  extractMotherboardRgbHeaderCount,
} from '../../build/extractLightingFromSpecifications'
import {
  useBuildLightingCompatibility,
  useCaseNoLightingControllerWarningForCaseRow,
  useLightingCaseFanMixWarningForCaseRow,
  useLightingMotherboardHeaderMixWarning,
  useLimitedLightingInfoMessage,
} from './BuildLightingCompatibilityContext'

type BuildLinkFieldProps = {
  categoryId: CategoryId
  rowId: string
  value: string
  onChange: (value: string) => void
  onClear: () => void
  onRemove?: () => void
  showRemove: boolean
  isFirstInCategory?: boolean
  affectsScene?: boolean
  linkPlaceholder?: string
  /** Индекс слота в «Расположение вентиляторов» корпуса (для caseFan) */
  caseFanSlotIndex?: number
  caseFanQuantity?: number
  caseFanQuantityMax?: number
  onCaseFanQuantityChange?: (quantity: number) => void
}

export function BuildLinkField({
  categoryId,
  rowId,
  value,
  onChange,
  onClear,
  onRemove,
  showRemove,
  isFirstInCategory = false,
  affectsScene = true,
  linkPlaceholder: linkPlaceholderProp,
  caseFanSlotIndex,
  caseFanQuantity = 1,
  caseFanQuantityMax,
  onCaseFanQuantityChange,
}: BuildLinkFieldProps) {
  const { t } = useLocale()
  const compactLayout = useMediaQuery(COMPACT_LAYOUT_MQ)
  const linkInputRef = useRef<HTMLInputElement | null>(null)
  const {
    setSceneHover,
    registerCategoryInput,
    reportRowCategoryMismatch,
    reportRowCategoryFilled,
    reportRowOpticalIdeUnsupported,
    reportRowCompatibilityError,
    reportRowCompatibilityWarning,
  } = useBuildHover()
  const { reportRowPrice } = useBuildProductPrice()
  const { reportRowBuildPowerW, reportPsuRatedW } = useBuildBuildPower()
  const { status: gpuDatabaseStatus, lookupByChipOrGpuName } = useGpuInfoDatabase()
  const {
    reportCaseFanSlotCounts,
    reportCaseFanLayoutSizes,
    reportCaseFanLayoutParsed,
    reportCaseFanProductSize,
    reportLiquidCoolerOccupiedCaseFanSlots,
  } = useBuildCaseFanSlots()
  const placeholder = linkPlaceholderProp ?? t('linkPlaceholder')
  const trimmedUrl = value.trim()
  const isOnlinerUrl = isOnlinerCatalogUrl(trimmedUrl)
  const { product, loading, error } = useOnlinerProduct(isOnlinerUrl ? trimmedUrl : '')
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [debouncedUrl, setDebouncedUrl] = useState(() => value.trim())

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedUrl(trimmedUrl), 450)
    return () => window.clearTimeout(timer)
  }, [trimmedUrl])

  const categoryMismatch = useMemo(() => {
    if (loading || error || !product) return false
    if (!isOnlinerCatalogUrl(trimmedUrl)) return false
    if (!product.title && !product.url) return false
    return !isProductMatchingCategory(categoryId, product.title, trimmedUrl)
  }, [categoryId, product, loading, error, trimmedUrl])

  const categoryMismatchMessage = categoryMismatch
    ? formatMessage(t('productCategoryMismatch'), { category: t(`categories.${categoryId}`) })
    : null

  const debouncedValidation = validateBuildLinkUrl(debouncedUrl)
  const isExternalLink = debouncedValidation === 'external'
  const onlinerProductLoaded = Boolean(
    !loading && !error && product && hasOnlinerProductContent(product),
  )
  const linkResolved = onlinerProductLoaded || isExternalLink
  /** Товар Onliner загружен (внешние ссылки в проверки не входят). */
  const productLoaded = onlinerProductLoaded

  const { reportRowSocket } = useBuildSocketCompatibility()
  const { reportCoolerSupportedSockets } = useBuildCoolerSocketCompatibility()
  const { reportCaseCompatibleFormFactors, reportMotherboardFormFactor } =
    useBuildFormFactorCompatibility()
  const { reportCaseSupportedPsuFormFactors, reportPsuFormFactor } =
    useBuildPsuFormFactorCompatibility()
  const {
    reportCpuIntegratedGraphics,
    reportMotherboardIntegratedGraphicsSupport,
    reportGpuInBuild,
  } = useBuildIntegratedGraphicsCompatibility()
  const { reportCaseMaxGpuLengthMm, reportGpuLengthMm } = useBuildGpuLengthCompatibility()
  const { reportCaseMaxCpuCoolerHeightMm, reportCoolerHeightMm } =
    useBuildCoolerHeightCompatibility()
  const {
    reportCaseSupportsLiquidCooling,
    reportCaseSupportedAioSizesMm,
    reportCoolerIsLiquid,
    reportCoolerAioSizeMm,
  } = useBuildCaseLiquidCoolingCompatibility()
  const { reportCpuHeatW, reportCoolerDissipationW } = useBuildCpuCoolerThermalCompatibility()
  const { reportCaseBay525Count, reportOpticalInternalForPc } = useBuildOpticalBayCompatibility()
  const {
    reportOpticalUsesUsbC,
    reportCaseUsbCAvailability,
    reportMotherboardUsbCAvailability,
  } = useBuildOpticalUsbCWarning()
  const {
    reportRowMemory,
    reportRowRamModuleCount,
    reportRowRamCapacityGb,
    reportRowRamFrequencyMhz,
    reportMotherboardMemorySlotCount,
    reportMotherboardMaxMemoryGb,
    reportMotherboardMaxMemoryFrequencyMhz,
  } = useBuildRamCompatibility()
  const { reportRowGpuPcie, reportMotherboardPcie } = useBuildPcieCompatibility()
  const {
    reportMotherboardM2Slots,
    reportMotherboardSataPorts,
    reportDiskConnection,
    reportOpticalUsesSata,
  } = useBuildStorageCompatibility()
  const {
    reportCaseLighting,
    reportCoolerFanLighting,
    reportMotherboardArgbHeaders,
    reportMotherboardRgbHeaders,
    reportCaseFanLighting,
  } = useBuildLightingCompatibility()

  const socketMismatchMessage = useSocketMismatchMessage(
    categoryId,
    productLoaded,
    categoryMismatch,
    (cpuSocket, motherboardSocket) =>
      formatMessage(t('socketMismatch'), { cpuSocket, motherboardSocket }),
  )

  const coolerCpuSocketMismatchMessage = useCoolerCpuSocketMismatchMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (cpuSocket, coolerSockets) =>
      formatMessage(t('coolerCpuSocketMismatch'), { cpuSocket, coolerSockets }),
  )

  const coolerMotherboardSocketMismatchMessage = useCoolerMotherboardSocketMismatchMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (motherboardSocket, coolerSockets) =>
      formatMessage(t('coolerMotherboardSocketMismatch'), { motherboardSocket, coolerSockets }),
  )

  const coolerSocketMismatchMessage =
    categoryId === 'cooler'
      ? [coolerCpuSocketMismatchMessage, coolerMotherboardSocketMismatchMessage]
          .filter((message): message is string => Boolean(message))
          .join('\n\n') || null
      : coolerCpuSocketMismatchMessage ?? coolerMotherboardSocketMismatchMessage

  const formFactorMismatchMessage = useFormFactorMismatchMessage(
    categoryId,
    productLoaded,
    categoryMismatch,
    (motherboardFormFactor, caseFormFactors) =>
      formatMessage(t('caseMotherboardFormFactorMismatch'), {
        motherboardFormFactor,
        caseFormFactors,
      }),
  )

  const psuFormFactorMismatchMessage = usePsuFormFactorMismatchMessage(
    categoryId,
    productLoaded,
    categoryMismatch,
    (psuFormFactor, casePsuFormFactors) =>
      formatMessage(t('casePsuFormFactorMismatch'), { psuFormFactor, casePsuFormFactors }),
  )

  const integratedGraphicsRequiredMessage = useIntegratedGraphicsRequiredMessage(
    categoryId,
    productLoaded,
    categoryMismatch,
    (issue) => {
      if (issue === 'both') return t('integratedGraphicsRequiredBoth')
      if (issue === 'motherboard') return t('integratedGraphicsRequiredMotherboard')
      return t('integratedGraphicsRequiredCpu')
    },
  )

  const gpuLengthMismatchMessage = useGpuLengthMismatchMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (gpuLengthMm, caseMaxLengthMm) =>
      formatMessage(t('gpuLengthExceedsCaseMaxError'), { gpuLengthMm, caseMaxLengthMm }),
  )

  const coolerHeightMismatchMessage = useCoolerHeightMismatchMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (coolerHeightMm, caseMaxHeightMm) =>
      formatMessage(t('coolerHeightExceedsCaseMaxError'), { coolerHeightMm, caseMaxHeightMm }),
  )

  const caseLiquidCoolingUnsupportedMessage = useCaseLiquidCoolingUnsupportedMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    t('caseLiquidCoolingUnsupportedError'),
  )

  const caseLiquidCoolingSizeMismatchMessage = useCaseLiquidCoolingSizeMismatchMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (coolerSizeMm, caseSizesMm) =>
      formatMessage(t('caseLiquidCoolingSizeMismatchError'), { coolerSizeMm, caseSizesMm }),
  )

  const cpuCoolerThermalErrorMessage = useCpuCoolerThermalErrorMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (minRequiredW, coolerW) =>
      formatMessage(t('cpuCoolerInsufficientDissipationError'), { minRequiredW, coolerW }),
  )

  const opticalBayMismatchMessage = useOpticalBayMismatchMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    () => t('opticalInternalNo525BayError'),
  )

  const storageM2SlotsErrorMessage = useStorageM2SlotsErrorMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (usedCount, slotCount) =>
      formatMessage(t('storageM2SlotsInsufficientError'), { usedCount, slotCount }),
  )

  const caseFanSizeMismatchMessage = useCaseFanSizeMismatchMessage(
    categoryId,
    rowId,
    caseFanSlotIndex,
    categoryId === 'caseFan' ? caseFanQuantity : undefined,
    productLoaded,
    categoryMismatch,
    (fanSizeMm, slotSizeMm) =>
      formatMessage(t('caseFanSizeMismatchError'), { fanSizeMm, slotSizeMm }),
  )

  const storageSataPortsErrorMessage = useStorageSataPortsErrorMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (usedCount, portCount) =>
      formatMessage(t('storageSataPortsInsufficientError'), { usedCount, portCount }),
  )

  const storageSlotsErrorMessage =
    categoryId === 'motherboard'
      ? [storageM2SlotsErrorMessage, storageSataPortsErrorMessage]
          .filter((message): message is string => Boolean(message))
          .join('\n\n') || null
      : storageM2SlotsErrorMessage ?? storageSataPortsErrorMessage

  const opticalIdeUnsupportedMessage =
    categoryId === 'optical' &&
    productLoaded &&
    !categoryMismatch &&
    product &&
    extractOpticalUsesIde(product.specifications)
      ? t('opticalIdeUnsupportedError')
      : null

  const ramMemoryMismatchMessage = useRamMismatchMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (ramMemory, motherboardMemory) =>
      formatMessage(t('ramMemoryMismatch'), { ramMemory, motherboardMemory }),
  )

  const invalidLink =
    trimmedUrl.length > 0 && isInvalidBuildLink(validateBuildLinkUrl(debouncedUrl))
  const linkLoadFailed = !loading && Boolean(error) && trimmedUrl.length > 0
  const validOnlinerUrl = trimmedUrl.length > 0 && isOnlinerBuildLink(debouncedValidation)
  const invalidLinkMessage = invalidLink ? t('invalidProductLink') : null
  const productNotFoundMessage =
    linkLoadFailed && validOnlinerUrl && !invalidLink ? t('productNotFound') : null

  const productPriceUnavailableMessage =
    productLoaded && product?.price
      ? getOnlinerPriceUnavailableLabel(product.price)
      : null

  const gpuTdpW = useMemo(() => {
    if (categoryId !== 'gpu' || !productLoaded || !product) return null
    const chipName = extractGpuProcessorFromSpecifications(product.specifications)
    if (!chipName || gpuDatabaseStatus !== 'ready') return null
    const match = lookupByChipOrGpuName(chipName)
    return match ? extractGpuTdpWattsFromGpuInfoRecord(match) : null
  }, [categoryId, productLoaded, product, gpuDatabaseStatus, lookupByChipOrGpuName])

  const psuWattageInsufficientMessage = usePsuWattageInsufficientErrorMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (buildW, psuW) => formatMessage(t('psuWattageInsufficientError'), { buildW, psuW }),
  )

  const gpuInsufficientSlotsMessage = useGpuInsufficientSlotsErrorMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (gpuCount, slotCount) =>
      formatMessage(t('gpuSlotsInsufficientError'), { gpuCount, slotCount }),
  )

  const ramInsufficientSlotsMessage = useRamInsufficientSlotsErrorMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (moduleCount, slotCount) =>
      formatMessage(t('ramSlotsInsufficientError'), { moduleCount, slotCount }),
  )

  const ramCapacityExceededMessage = useRamCapacityOverflowErrorMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    (totalGb, maxGb) =>
      formatMessage(t('ramCapacityExceededError'), {
        totalGb: formatMemoryCapacityGbLabel(Number(totalGb)),
        maxGb: formatMemoryCapacityGbLabel(Number(maxGb)),
      }),
  )

  const compatibilityWarningMessage =
    invalidLinkMessage ??
    productNotFoundMessage ??
    productPriceUnavailableMessage ??
    categoryMismatchMessage ??
    socketMismatchMessage ??
    coolerSocketMismatchMessage ??
    formFactorMismatchMessage ??
    psuFormFactorMismatchMessage ??
    integratedGraphicsRequiredMessage ??
    gpuLengthMismatchMessage ??
    coolerHeightMismatchMessage ??
    cpuCoolerThermalErrorMessage ??
    opticalBayMismatchMessage ??
    opticalIdeUnsupportedMessage ??
    ramMemoryMismatchMessage ??
    ramCapacityExceededMessage ??
    ramInsufficientSlotsMessage ??
    gpuInsufficientSlotsMessage ??
    storageSlotsErrorMessage ??
    caseFanSizeMismatchMessage ??
    caseLiquidCoolingUnsupportedMessage ??
    caseLiquidCoolingSizeMismatchMessage ??
    psuWattageInsufficientMessage

  const fieldInvalidExcludingSlotOverflow = Boolean(
    invalidLinkMessage ??
      productNotFoundMessage ??
      productPriceUnavailableMessage ??
      categoryMismatchMessage ??
      socketMismatchMessage ??
      coolerSocketMismatchMessage ??
      formFactorMismatchMessage ??
      psuFormFactorMismatchMessage ??
      integratedGraphicsRequiredMessage ??
      gpuLengthMismatchMessage ??
      coolerHeightMismatchMessage ??
      caseLiquidCoolingUnsupportedMessage ??
      caseLiquidCoolingSizeMismatchMessage ??
      cpuCoolerThermalErrorMessage ??
      opticalBayMismatchMessage ??
      opticalIdeUnsupportedMessage ??
      ramMemoryMismatchMessage ??
      psuWattageInsufficientMessage,
  )

  const fieldInvalid =
    fieldInvalidExcludingSlotOverflow ||
    Boolean(ramCapacityExceededMessage) ||
    Boolean(ramInsufficientSlotsMessage) ||
    Boolean(gpuInsufficientSlotsMessage) ||
    Boolean(storageSlotsErrorMessage) ||
    Boolean(caseFanSizeMismatchMessage) ||
    Boolean(caseLiquidCoolingUnsupportedMessage) ||
    Boolean(caseLiquidCoolingSizeMismatchMessage)

  const psuWattageBelowRecommendedMessage = usePsuWattageBelowRecommendedWarningMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    fieldInvalid,
    (recommendedW, psuW) =>
      formatMessage(t('psuWattageBelowRecommendedWarning'), { recommendedW, psuW }),
  )

  const cpuCoolerThermalWarningMessage = useCpuCoolerThermalWarningMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    fieldInvalid,
    (recommendedW, coolerW) =>
      formatMessage(t('cpuCoolerMarginalDissipationWarning'), { recommendedW, coolerW }),
  )

  const ramFrequencyWarning = useRamFrequencyWarningMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    fieldInvalid,
    (ramFrequency, motherboardFrequency) =>
      formatMessage(t('ramFrequencyAboveMotherboardWarning'), {
        ramFrequency,
        motherboardFrequency,
      }),
  )

  const caseNoLightingControllerWarning = useCaseNoLightingControllerWarningForCaseRow(
    categoryId,
    rowId,
    isFirstInCategory,
  )

  const lightingCaseFanMixWarning = useLightingCaseFanMixWarningForCaseRow(
    categoryId,
    rowId,
    isFirstInCategory,
  )

  const lightingMotherboardHeaderMixWarning = useLightingMotherboardHeaderMixWarning(
    categoryId,
    rowId,
    isFirstInCategory,
  )

  const limitedLightingInfoMessage = useLimitedLightingInfoMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
  )

  const opticalUsbCAdapterWarning = useOpticalUsbCAdapterWarningMessage(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    fieldInvalid,
    (missingAt) => {
      if (missingAt === 'both') return t('opticalUsbCAdapterWarningBoth')
      if (missingAt === 'case') return t('opticalUsbCAdapterWarningCase')
      return t('opticalUsbCAdapterWarningMotherboard')
    },
  )

  const pciePerformanceNotices = useGpuPciePerformanceNotices(
    categoryId,
    rowId,
    productLoaded,
    categoryMismatch,
    fieldInvalidExcludingSlotOverflow,
    (motherboardLink, gpuLink) =>
      formatMessage(t('gpuPcieGenPerformanceWarning'), { motherboardLink, gpuLink }),
    (motherboardLink, gpuLink) =>
      formatMessage(t('gpuPcieGenAndLanesPerformanceWarning'), { motherboardLink, gpuLink }),
    (gpuLink, gpuLanes, boardLanes) =>
      formatMessage(t('gpuPcieLanesPerformanceWarning'), { gpuLink, gpuLanes, boardLanes }),
  )

  const compatibilityNotices = [
    psuWattageBelowRecommendedMessage,
    caseNoLightingControllerWarning,
    lightingCaseFanMixWarning,
    lightingMotherboardHeaderMixWarning,
    cpuCoolerThermalWarningMessage,
    ramFrequencyWarning,
    opticalUsbCAdapterWarning,
    ...pciePerformanceNotices,
  ].filter((message): message is string => Boolean(message))
  const compatibilityNoticeMessage =
    compatibilityNotices.length > 0 ? compatibilityNotices.join('\n\n') : null

  const rowFilledSuccessfully = productLoaded && !fieldInvalid

  useEffect(() => {
    if (categoryId !== 'cpu' && categoryId !== 'motherboard') return
    const socket =
      productLoaded && product
        ? extractSocketFromSpecifications(product.specifications)
        : null
    reportRowSocket(categoryId, rowId, socket)
    return () => reportRowSocket(categoryId, rowId, null)
  }, [categoryId, rowId, productLoaded, product, reportRowSocket])

  useEffect(() => {
    const inBuild = productLoaded && !categoryMismatch
    if (categoryId === 'cpu') {
      if (!inBuild || !product) {
        reportCpuIntegratedGraphics(rowId, undefined)
      } else {
        reportCpuIntegratedGraphics(rowId, extractCpuIntegratedGraphics(product.specifications))
      }
    } else if (categoryId === 'motherboard') {
      if (!inBuild || !product) {
        reportMotherboardIntegratedGraphicsSupport(rowId, undefined)
      } else {
        reportMotherboardIntegratedGraphicsSupport(
          rowId,
          extractMotherboardIntegratedGraphicsSupport(product.specifications),
        )
      }
    } else if (categoryId === 'gpu') {
      reportGpuInBuild(rowId, inBuild)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    categoryMismatch,
    reportCpuIntegratedGraphics,
    reportMotherboardIntegratedGraphicsSupport,
    reportGpuInBuild,
  ])

  useEffect(() => {
    return () => {
      if (categoryId === 'cpu') reportCpuIntegratedGraphics(rowId, undefined)
      if (categoryId === 'motherboard') reportMotherboardIntegratedGraphicsSupport(rowId, undefined)
      if (categoryId === 'gpu') reportGpuInBuild(rowId, false)
    }
  }, [
    categoryId,
    rowId,
    reportCpuIntegratedGraphics,
    reportMotherboardIntegratedGraphicsSupport,
    reportGpuInBuild,
  ])

  useEffect(() => {
    if (categoryId !== 'cooler') return
    const sockets =
      productLoaded && product
        ? extractCoolerSupportedSocketsFromSpecifications(product.specifications)
        : null
    reportCoolerSupportedSockets(rowId, sockets)
    return () => reportCoolerSupportedSockets(rowId, null)
  }, [categoryId, rowId, productLoaded, product, reportCoolerSupportedSockets])

  useEffect(() => {
    if (categoryId === 'case') {
      const factors =
        productLoaded && product
          ? extractCaseCompatibleMotherboardFormFactors(product.specifications)
          : null
      reportCaseCompatibleFormFactors(rowId, factors)
      const psuFactors =
        productLoaded && product
          ? extractCaseSupportedPsuFormFactors(product.specifications)
          : null
      reportCaseSupportedPsuFormFactors(rowId, psuFactors)
    } else if (categoryId === 'motherboard') {
      const formFactor =
        productLoaded && product
          ? extractMotherboardFormFactor(product.specifications)
          : null
      reportMotherboardFormFactor(rowId, formFactor)
    } else if (categoryId === 'psu') {
      const psuFf =
        productLoaded && product ? extractPsuFormFactor(product.specifications) : null
      reportPsuFormFactor(rowId, psuFf)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    reportCaseCompatibleFormFactors,
    reportMotherboardFormFactor,
    reportCaseSupportedPsuFormFactors,
    reportPsuFormFactor,
  ])

  useEffect(() => {
    return () => {
      if (categoryId === 'case') {
        reportCaseCompatibleFormFactors(rowId, null)
        reportCaseSupportedPsuFormFactors(rowId, null)
      }
      if (categoryId === 'motherboard') reportMotherboardFormFactor(rowId, null)
      if (categoryId === 'psu') reportPsuFormFactor(rowId, null)
    }
  }, [
    categoryId,
    rowId,
    reportCaseCompatibleFormFactors,
    reportMotherboardFormFactor,
    reportCaseSupportedPsuFormFactors,
    reportPsuFormFactor,
  ])

  useEffect(() => {
    if (categoryId === 'case') {
      const maxMm =
        productLoaded && product
          ? extractCaseMaxGpuLengthMm(product.specifications)
          : null
      reportCaseMaxGpuLengthMm(rowId, maxMm)
    } else if (categoryId === 'gpu') {
      const lengthMm =
        productLoaded && product ? extractGpuLengthMm(product.specifications) : null
      reportGpuLengthMm(rowId, lengthMm)
    }
  }, [categoryId, rowId, productLoaded, product, reportCaseMaxGpuLengthMm, reportGpuLengthMm])

  useEffect(() => {
    return () => {
      if (categoryId === 'case') reportCaseMaxGpuLengthMm(rowId, null)
      if (categoryId === 'gpu') reportGpuLengthMm(rowId, null)
    }
  }, [categoryId, rowId, reportCaseMaxGpuLengthMm, reportGpuLengthMm])

  useEffect(() => {
    if (categoryId === 'case') {
      const maxMm =
        productLoaded && product
          ? extractCaseMaxCpuCoolerHeightMm(product.specifications)
          : null
      reportCaseMaxCpuCoolerHeightMm(rowId, maxMm)
    } else if (categoryId === 'cooler') {
      const heightMm =
        productLoaded && product ? extractCoolerHeightMm(product.specifications) : null
      reportCoolerHeightMm(rowId, heightMm)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    reportCaseMaxCpuCoolerHeightMm,
    reportCoolerHeightMm,
  ])

  useEffect(() => {
    return () => {
      if (categoryId === 'case') reportCaseMaxCpuCoolerHeightMm(rowId, null)
      if (categoryId === 'cooler') reportCoolerHeightMm(rowId, null)
    }
  }, [categoryId, rowId, reportCaseMaxCpuCoolerHeightMm, reportCoolerHeightMm])

  useEffect(() => {
    const enrichHints =
      product?.url || product?.title
        ? { url: product.url, title: product.title }
        : undefined
    if (categoryId === 'cpu') {
      const heatW =
        productLoaded && product
          ? calculateCpuTdpFromSpecifications(product.specifications, enrichHints)
          : null
      reportCpuHeatW(rowId, heatW)
    } else if (categoryId === 'cooler') {
      const dissipationW =
        productLoaded && product
          ? calculateCoolerTdpFromSpecifications(product.specifications, enrichHints)
          : null
      reportCoolerDissipationW(rowId, dissipationW)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    reportCpuHeatW,
    reportCoolerDissipationW,
  ])

  useEffect(() => {
    return () => {
      if (categoryId === 'cpu') reportCpuHeatW(rowId, null)
      if (categoryId === 'cooler') reportCoolerDissipationW(rowId, null)
    }
  }, [categoryId, rowId, reportCpuHeatW, reportCoolerDissipationW])

  useEffect(() => {
    if (categoryId === 'case') {
      const bays =
        productLoaded && product
          ? extractCaseBay525Count(product.specifications)
          : null
      reportCaseBay525Count(rowId, bays)
      const fanCounts =
        productLoaded && product ? extractCaseFanSlotCounts(product.specifications) : null
      reportCaseFanSlotCounts(rowId, fanCounts)
      const layoutSizes =
        productLoaded && product ? extractCaseFanSlotSizesMm(product.specifications) : null
      reportCaseFanLayoutSizes(rowId, layoutSizes)
      const layoutParsed =
        productLoaded && product
          ? extractCaseFanLayoutParsedFromSpecifications(product.specifications)
          : null
      reportCaseFanLayoutParsed(rowId, layoutParsed)
      const liquidSupported =
        productLoaded && product && !categoryMismatch
          ? extractCaseSupportsLiquidCooling(product.specifications)
          : null
      reportCaseSupportsLiquidCooling(rowId, liquidSupported)
      const aioSizes =
        productLoaded && product && !categoryMismatch
          ? extractCaseSupportedLiquidCoolerSizesMm(product.specifications)
          : null
      reportCaseSupportedAioSizesMm(rowId, aioSizes)
    } else if (categoryId === 'optical') {
      const internal =
        productLoaded && product
          ? extractOpticalIsInternalForPc(product.specifications)
          : null
      reportOpticalInternalForPc(rowId, internal === null ? null : internal)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    reportCaseBay525Count,
    reportOpticalInternalForPc,
    reportCaseFanSlotCounts,
    reportCaseFanLayoutSizes,
    reportCaseFanLayoutParsed,
    reportCaseSupportsLiquidCooling,
    reportCaseSupportedAioSizesMm,
  ])

  useEffect(() => {
    if (categoryId !== 'cooler') return
    const isLiquid =
      productLoaded && product && !categoryMismatch
        ? isLiquidCpuCooler(product.specifications)
        : null
    reportCoolerIsLiquid(rowId, isLiquid)
    const aioSizeMm =
      productLoaded && product && !categoryMismatch && isLiquid
        ? extractLiquidCoolerAioSizeMm(product.specifications)
        : null
    reportCoolerAioSizeMm(rowId, aioSizeMm)
    const occupied =
      productLoaded && product && !categoryMismatch
        ? extractLiquidCoolerCaseFanOccupancy(product.specifications)
        : null
    reportLiquidCoolerOccupiedCaseFanSlots(rowId, occupied)
    return () => {
      reportCoolerIsLiquid(rowId, null)
      reportCoolerAioSizeMm(rowId, null)
      reportLiquidCoolerOccupiedCaseFanSlots(rowId, null)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    categoryMismatch,
    reportCoolerIsLiquid,
    reportCoolerAioSizeMm,
    reportLiquidCoolerOccupiedCaseFanSlots,
  ])

  useEffect(() => {
    if (categoryId !== 'caseFan') return
    const sizeMm =
      productLoaded && product && !categoryMismatch
        ? extractFanFrameSizeMm(product.specifications)
        : null
    reportCaseFanProductSize(
      rowId,
      sizeMm,
      caseFanSlotIndex ?? null,
      Math.max(1, caseFanQuantity),
    )
    return () => reportCaseFanProductSize(rowId, null, null, 1)
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    categoryMismatch,
    caseFanSlotIndex,
    caseFanQuantity,
    reportCaseFanProductSize,
  ])

  useEffect(() => {
    return () => {
      if (categoryId === 'case') {
        reportCaseBay525Count(rowId, null)
        reportCaseFanSlotCounts(rowId, null)
        reportCaseFanLayoutSizes(rowId, null)
        reportCaseFanLayoutParsed(rowId, null)
        reportCaseSupportsLiquidCooling(rowId, null)
        reportCaseSupportedAioSizesMm(rowId, null)
      }
      if (categoryId === 'optical') reportOpticalInternalForPc(rowId, null)
      if (categoryId === 'cooler') {
        reportCoolerIsLiquid(rowId, null)
        reportCoolerAioSizeMm(rowId, null)
      }
    }
  }, [
    categoryId,
    rowId,
    reportCaseBay525Count,
    reportOpticalInternalForPc,
    reportCaseFanSlotCounts,
    reportCaseFanLayoutSizes,
    reportCaseFanLayoutParsed,
    reportCaseSupportsLiquidCooling,
    reportCaseSupportedAioSizesMm,
    reportCoolerIsLiquid,
    reportCoolerAioSizeMm,
  ])

  useEffect(() => {
    if (categoryId !== 'optical') return
    const unsupported = Boolean(
      productLoaded && product && !categoryMismatch && extractOpticalUsesIde(product.specifications),
    )
    reportRowOpticalIdeUnsupported(rowId, unsupported)
    return () => reportRowOpticalIdeUnsupported(rowId, false)
  }, [categoryId, rowId, productLoaded, product, categoryMismatch, reportRowOpticalIdeUnsupported])

  useEffect(() => {
    if (categoryId === 'optical') {
      const usesUsbC =
        productLoaded && product
          ? extractOpticalUsesUsbC(product.specifications)
          : null
      reportOpticalUsesUsbC(rowId, usesUsbC)
    } else if (categoryId === 'case') {
      const hasUsbC =
        productLoaded && product
          ? extractUsbCAvailability(product.specifications)
          : null
      reportCaseUsbCAvailability(rowId, hasUsbC)
    } else if (categoryId === 'motherboard') {
      const hasUsbC =
        productLoaded && product
          ? extractUsbCAvailability(product.specifications)
          : null
      reportMotherboardUsbCAvailability(rowId, hasUsbC)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    reportOpticalUsesUsbC,
    reportCaseUsbCAvailability,
    reportMotherboardUsbCAvailability,
  ])

  useEffect(() => {
    return () => {
      if (categoryId === 'optical') reportOpticalUsesUsbC(rowId, null)
      if (categoryId === 'case') reportCaseUsbCAvailability(rowId, null)
      if (categoryId === 'motherboard') reportMotherboardUsbCAvailability(rowId, null)
    }
  }, [
    categoryId,
    rowId,
    reportOpticalUsesUsbC,
    reportCaseUsbCAvailability,
    reportMotherboardUsbCAvailability,
  ])

  useEffect(() => {
    if (categoryId !== 'ram' && categoryId !== 'motherboard') return
    let spec = null
    if (productLoaded && product) {
      spec =
        categoryId === 'ram'
          ? extractRamMemorySpec(product.specifications)
          : extractMotherboardMemorySpec(product.specifications)
    }
    reportRowMemory(categoryId, rowId, spec)
  }, [categoryId, rowId, productLoaded, product, reportRowMemory])

  useEffect(() => {
    if (categoryId === 'ram') {
      const moduleCount =
        productLoaded && product
          ? (extractRamKitModuleCount(product.specifications) ?? 1)
          : null
      reportRowRamModuleCount(rowId, moduleCount)
      const capacityGb =
        productLoaded && product
          ? extractRamKitTotalCapacityGb(product.specifications)
          : null
      reportRowRamCapacityGb(rowId, capacityGb)
      const frequencyMhz =
        productLoaded && product
          ? extractRamFrequencyMhz(product.specifications)
          : null
      reportRowRamFrequencyMhz(rowId, frequencyMhz)
    } else if (categoryId === 'motherboard') {
      const slotCount =
        productLoaded && product
          ? extractMotherboardMemorySlotCount(product.specifications)
          : null
      reportMotherboardMemorySlotCount(rowId, slotCount)
      const maxGb =
        productLoaded && product
          ? extractMotherboardMaxMemoryGb(product.specifications)
          : null
      reportMotherboardMaxMemoryGb(rowId, maxGb)
      const maxFrequencyMhz =
        productLoaded && product
          ? extractMotherboardMaxMemoryFrequencyMhz(product.specifications)
          : null
      reportMotherboardMaxMemoryFrequencyMhz(rowId, maxFrequencyMhz)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    reportRowRamModuleCount,
    reportRowRamCapacityGb,
    reportRowRamFrequencyMhz,
    reportMotherboardMemorySlotCount,
    reportMotherboardMaxMemoryGb,
    reportMotherboardMaxMemoryFrequencyMhz,
  ])

  useEffect(() => {
    return () => {
      if (categoryId === 'ram' || categoryId === 'motherboard') {
        reportRowMemory(categoryId, rowId, null)
      }
      if (categoryId === 'ram') {
        reportRowRamModuleCount(rowId, null)
        reportRowRamCapacityGb(rowId, null)
        reportRowRamFrequencyMhz(rowId, null)
      }
      if (categoryId === 'motherboard') {
        reportMotherboardMemorySlotCount(rowId, null)
        reportMotherboardMaxMemoryGb(rowId, null)
        reportMotherboardMaxMemoryFrequencyMhz(rowId, null)
      }
    }
  }, [
    categoryId,
    rowId,
    reportRowMemory,
    reportRowRamModuleCount,
    reportRowRamCapacityGb,
    reportRowRamFrequencyMhz,
    reportMotherboardMemorySlotCount,
    reportMotherboardMaxMemoryGb,
    reportMotherboardMaxMemoryFrequencyMhz,
  ])

  useEffect(() => {
    if (categoryId === 'gpu') {
      const spec =
        productLoaded && product ? extractGpuPcieSpec(product.specifications) : null
      reportRowGpuPcie(rowId, spec)
    } else if (categoryId === 'motherboard') {
      const info =
        productLoaded && product ? extractMotherboardPcieInfo(product.specifications) : null
      reportMotherboardPcie(rowId, info)
    }
  }, [categoryId, rowId, productLoaded, product, reportRowGpuPcie, reportMotherboardPcie])

  useEffect(() => {
    if (categoryId === 'motherboard') {
      const m2Slots =
        productLoaded && product
          ? extractMotherboardM2SlotCount(product.specifications)
          : null
      const sataPorts =
        productLoaded && product
          ? extractMotherboardSataPortCount(product.specifications)
          : null
      reportMotherboardM2Slots(rowId, m2Slots)
      reportMotherboardSataPorts(rowId, sataPorts)
    } else if (categoryId === 'disk') {
      const connection =
        productLoaded && product
          ? classifyDiskStorageConnection(product.specifications)
          : null
      reportDiskConnection(rowId, connection)
    } else if (categoryId === 'optical') {
      const usesSata =
        productLoaded && product && !categoryMismatch
          ? extractOpticalUsesSata(product.specifications)
          : null
      reportOpticalUsesSata(rowId, usesSata)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    categoryMismatch,
    reportMotherboardM2Slots,
    reportMotherboardSataPorts,
    reportDiskConnection,
    reportOpticalUsesSata,
  ])

  useEffect(() => {
    return () => {
      if (categoryId === 'gpu') reportRowGpuPcie(rowId, null)
      if (categoryId === 'motherboard') {
        reportMotherboardPcie(rowId, null)
        reportMotherboardM2Slots(rowId, null)
        reportMotherboardSataPorts(rowId, null)
      }
      if (categoryId === 'disk') reportDiskConnection(rowId, null)
      if (categoryId === 'optical') reportOpticalUsesSata(rowId, null)
    }
  }, [
    categoryId,
    rowId,
    reportRowGpuPcie,
    reportMotherboardPcie,
    reportMotherboardM2Slots,
    reportMotherboardSataPorts,
    reportDiskConnection,
    reportOpticalUsesSata,
  ])

  useEffect(() => {
    reportRowCategoryMismatch(
      categoryId,
      rowId,
      categoryMismatch || Boolean(invalidLinkMessage) || Boolean(productNotFoundMessage),
    )
    return () => reportRowCategoryMismatch(categoryId, rowId, false)
  }, [
    categoryId,
    rowId,
    categoryMismatch,
    invalidLinkMessage,
    productNotFoundMessage,
    reportRowCategoryMismatch,
  ])

  useEffect(() => {
    reportRowCategoryFilled(categoryId, rowId, rowFilledSuccessfully)
    return () => reportRowCategoryFilled(categoryId, rowId, false)
  }, [categoryId, rowId, rowFilledSuccessfully, reportRowCategoryFilled])

  useEffect(() => {
    const hasError = Boolean(compatibilityWarningMessage)
    reportRowCompatibilityError(categoryId, rowId, hasError)
    return () => reportRowCompatibilityError(categoryId, rowId, false)
  }, [categoryId, rowId, compatibilityWarningMessage, reportRowCompatibilityError])

  useEffect(() => {
    const hasWarning = Boolean(compatibilityNoticeMessage)
    reportRowCompatibilityWarning(categoryId, rowId, hasWarning)
    return () => reportRowCompatibilityWarning(categoryId, rowId, false)
  }, [categoryId, rowId, compatibilityNoticeMessage, reportRowCompatibilityWarning])

  useEffect(() => {
    if (!product) setDetailsOpen(false)
  }, [product])

  useEffect(() => {
    const rowKey = buildPriceRowKey(categoryId, rowId)
    if (loading || error || !product?.price || getOnlinerPriceUnavailableLabel(product.price)) {
      reportRowPrice(rowKey, null)
      return
    }
    const unit = parseOnlinerPriceAmount(product.price)
    if (unit == null) {
      reportRowPrice(rowKey, null)
      return
    }
    const qty = categoryId === 'caseFan' ? Math.max(1, caseFanQuantity) : 1
    reportRowPrice(rowKey, unit * qty)
    return () => reportRowPrice(rowKey, null)
  }, [categoryId, rowId, product?.price, loading, error, caseFanQuantity, reportRowPrice])

  useEffect(() => {
    if (categoryId !== 'psu') return
    const ratedW =
      productLoaded && product && !categoryMismatch
        ? extractPsuRatedWattageWFromSpecifications(product.specifications)
        : null
    reportPsuRatedW(rowId, ratedW)
    return () => reportPsuRatedW(rowId, null)
  }, [categoryId, rowId, productLoaded, product, categoryMismatch, reportPsuRatedW])

  useEffect(() => {
    const contributesPower =
      categoryId === 'cpu' ||
      categoryId === 'cooler' ||
      categoryId === 'motherboard' ||
      categoryId === 'disk' ||
      categoryId === 'optical' ||
      categoryId === 'ram' ||
      categoryId === 'gpu' ||
      categoryId === 'case' ||
      categoryId === 'caseFan'
    if (!contributesPower) return

    const cleanup = () => reportRowBuildPowerW(categoryId, rowId, null)

    if (!productLoaded || !product || categoryMismatch) {
      cleanup()
      return cleanup
    }

    const enrichHints = { url: product.url, title: product.title }
    const opticalUsesSata =
      categoryId === 'optical' ? extractOpticalUsesSata(product.specifications) : null
    const installedCaseFanCount =
      categoryId === 'case'
        ? (extractCaseFanSlotCounts(product.specifications)?.installedCount ?? 0)
        : undefined

    const watts = calculateRowBuildPowerWatts(categoryId, product.specifications, enrichHints, {
      caseFanQuantity,
      installedCaseFanCount,
      gpuTdpW,
      opticalUsesSata,
    })
    reportRowBuildPowerW(categoryId, rowId, watts)
    return cleanup
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    categoryMismatch,
    caseFanQuantity,
    gpuTdpW,
    reportRowBuildPowerW,
  ])

  useEffect(() => {
    if (categoryId !== 'case') return
    if (productLoaded && product && !categoryMismatch) {
      reportCaseLighting(rowId, {
        bundledFanLighting: extractCaseBundledFanLighting(product.specifications),
        chassisLighting: extractCaseChassisLighting(product.specifications),
        hasLightingController: extractCaseHasLightingController(product.specifications),
      })
    } else {
      reportCaseLighting(rowId, null)
    }
    return () => reportCaseLighting(rowId, null)
  }, [categoryId, rowId, productLoaded, product, categoryMismatch, reportCaseLighting])

  useEffect(() => {
    if (categoryId !== 'cooler') return
    const kind =
      productLoaded && product && !categoryMismatch
        ? extractCoolerFanLighting(product.specifications)
        : null
    reportCoolerFanLighting(rowId, kind)
    return () => reportCoolerFanLighting(rowId, null)
  }, [categoryId, rowId, productLoaded, product, categoryMismatch, reportCoolerFanLighting])

  useEffect(() => {
    if (categoryId !== 'motherboard') return
    if (productLoaded && product && !categoryMismatch) {
      reportMotherboardArgbHeaders(rowId, extractMotherboardArgbHeaderCount(product.specifications))
      reportMotherboardRgbHeaders(rowId, extractMotherboardRgbHeaderCount(product.specifications))
    } else {
      reportMotherboardArgbHeaders(rowId, null)
      reportMotherboardRgbHeaders(rowId, null)
    }
    return () => {
      reportMotherboardArgbHeaders(rowId, null)
      reportMotherboardRgbHeaders(rowId, null)
    }
  }, [
    categoryId,
    rowId,
    productLoaded,
    product,
    categoryMismatch,
    reportMotherboardArgbHeaders,
    reportMotherboardRgbHeaders,
  ])

  useEffect(() => {
    if (categoryId !== 'caseFan') return
    const kind =
      productLoaded && product && !categoryMismatch
        ? extractCaseFanLighting(product.specifications)
        : null
    reportCaseFanLighting(rowId, kind)
    return () => reportCaseFanLighting(rowId, null)
  }, [categoryId, rowId, productLoaded, product, categoryMismatch, reportCaseFanLighting])

  const showLinkRow = !trimmedUrl || !linkResolved

  useEffect(() => {
    if (!affectsScene) return
    const el = linkInputRef.current
    if (el && isBuildFieldVisibleForLayout(el)) {
      registerCategoryInput(categoryId, el)
      return () => registerCategoryInput(categoryId, null)
    }
    return undefined
  }, [
    compactLayout,
    categoryId,
    affectsScene,
    showLinkRow,
    registerCategoryInput,
  ])

  const linkOnlyUrl = isExternalLink && trimmedUrl ? trimmedUrl : null

  const caseFanQuantityControl =
    onlinerProductLoaded &&
    categoryId === 'caseFan' &&
    onCaseFanQuantityChange &&
    caseFanQuantityMax != null ? (
      <div className="build-case-fan-qty" role="group" aria-label={t('caseFanSlotLinkLabel')}>
        <button
          type="button"
          className="build-case-fan-qty__btn"
          disabled={caseFanQuantity <= 1}
          onClick={() => onCaseFanQuantityChange(caseFanQuantity - 1)}
          aria-label={t('caseFanQuantityDecrease')}
        >
          −
        </button>
        <span className="build-case-fan-qty__value">{caseFanQuantity}</span>
        <button
          type="button"
          className="build-case-fan-qty__btn"
          disabled={caseFanQuantity >= caseFanQuantityMax}
          onClick={() => onCaseFanQuantityChange(caseFanQuantity + 1)}
          aria-label={t('caseFanQuantityIncrease')}
        >
          +
        </button>
      </div>
    ) : null

  const linkInput = (
    <input
      ref={(element) => {
        linkInputRef.current = element
      }}
      type="url"
      className={[
        'build-field__input',
        fieldInvalid ? 'build-field__input--invalid' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-invalid={fieldInvalid || undefined}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      inputMode="url"
      autoComplete="off"
      tabIndex={showLinkRow ? undefined : -1}
    />
  )

  return (
    <div
      className="build-field-block"
      onPointerEnter={() => {
        if (affectsScene) setSceneHover(categoryId)
      }}
      onPointerLeave={() => {
        if (affectsScene) setSceneHover(null)
      }}
    >
      {showLinkRow ? (
        <div className="build-field-row">
          <label className="build-field build-field-row__inputs">
            <span className="visually-hidden">{placeholder}</span>
            {linkInput}
          </label>
          {value.length > 0 && !(showRemove && onRemove) ? (
            <button
              type="button"
              className="build-field-row__remove onliner-product-preview__icon-btn onliner-product-preview__icon-btn--clear"
              onClick={onClear}
              aria-label={t('clearField')}
            >
              <span className="onliner-product-preview__icon-btn-glyphs" aria-hidden>
                ×
              </span>
            </button>
          ) : showRemove && onRemove ? (
            <button
              type="button"
              className="build-field-row__remove onliner-product-preview__icon-btn onliner-product-preview__icon-btn--clear"
              onClick={onRemove}
              aria-label={t('removeLink')}
            >
              <span className="onliner-product-preview__icon-btn-glyphs" aria-hidden>
                ×
              </span>
            </button>
          ) : null}
        </div>
      ) : (
        <label className="visually-hidden">
          <span>{placeholder}</span>
          {linkInput}
        </label>
      )}
      {trimmedUrl ? (
        <OnlinerProductPreview
        variant="compact"
        product={product}
        loading={isOnlinerUrl ? loading : false}
        error={
          isOnlinerUrl && !invalidLinkMessage && !productNotFoundMessage ? error : null
        }
        linkOnlyUrl={linkOnlyUrl}
        categoryMismatchMessage={compatibilityWarningMessage}
        compatibilityNoticeMessage={compatibilityNoticeMessage}
        compatibilityInfoMessage={limitedLightingInfoMessage}
        onShowDetails={() => setDetailsOpen(true)}
        onClear={
          linkResolved
            ? () => {
                if (showRemove && onRemove) onRemove()
                else onClear()
              }
            : undefined
        }
        cardFooter={caseFanQuantityControl}
      />
      ) : null}
      {detailsOpen && product ? (
        <OnlinerProductModal product={product} onClose={() => setDetailsOpen(false)} />
      ) : null}
    </div>
  )
}
