import type { ManagedLightingKind } from './extractLightingFromSpecifications'
import { isManagedAddressableLighting, lightingKindLabelRu } from './extractLightingFromSpecifications'

export type CaseFanLightingReport = {
  rowId: string
  kind: ManagedLightingKind
}

export type LightingCompatibilityInput = {
  caseBundledFanLighting: ManagedLightingKind
  caseChassisLighting: ManagedLightingKind
  caseHasLightingController: boolean
  /** Корпус загружен и характеристики подсветки известны */
  caseLightingKnown: boolean
  /** Пользователь указал ссылку на контроллер или разветвитель */
  lightingAccessorySelected: boolean
  coolerFanLighting: ManagedLightingKind
  caseFanLightings: CaseFanLightingReport[]
  motherboardArgbHeaders: number | null
  motherboardRgbHeaders: number | null
  /** В сборке выбрана материнская плата (отчёт из формы) */
  motherboardInBuild: boolean
}

export type LightingCompatibilityResult = {
  needsArgbController: boolean
  needsRgbController: boolean
  /** Нет контроллера в корпусе, есть управляемая подсветка, аксессуар не выбран */
  needsLightingAdapter: boolean
  showLightingControllerField: boolean
  caseFanLightingMixWarning: string | null
  argbRgbHeaderMismatchWarning: string | null
  limitedLightingInfos: { category: 'case' | 'cooler' | 'caseFan'; rowId?: string; message: string }[]
  sceneWarningCategories: Set<'case' | 'cooler' | 'motherboard'>
}

function effectiveHeaderCount(count: number | null): number {
  return count ?? 0
}

function anyArgbInBuild(input: LightingCompatibilityInput): boolean {
  if (input.caseBundledFanLighting === 'argb') return true
  if (input.coolerFanLighting === 'argb') return true
  return input.caseFanLightings.some((f) => f.kind === 'argb')
}

function anyRgbInBuild(input: LightingCompatibilityInput): boolean {
  if (input.caseBundledFanLighting === 'rgb') return true
  if (input.coolerFanLighting === 'rgb') return true
  return input.caseFanLightings.some((f) => f.kind === 'rgb')
}

function compareFanLightingKinds(
  bundled: ManagedLightingKind,
  caseFans: CaseFanLightingReport[],
): string | null {
  const relevantBundled = isManagedAddressableLighting(bundled)
  if (!relevantBundled) return null

  const mismatched = caseFans.filter(
    (f) => isManagedAddressableLighting(f.kind) && f.kind !== bundled,
  )
  if (mismatched.length === 0) return null

  const fanParts = mismatched.map((f) => `доп. вентилятор: ${lightingKindLabelRu(f.kind)}`).join('; ')
  return `Комплектные вентиляторы корпуса: ${lightingKindLabelRu(bundled)}. ${fanParts}. Разные типы подключения подсветки.`
}

export function evaluateLightingCompatibility(
  input: LightingCompatibilityInput,
): LightingCompatibilityResult {
  const sceneWarningCategories = new Set<'case' | 'cooler' | 'motherboard'>()
  const limitedLightingInfos: LightingCompatibilityResult['limitedLightingInfos'] = []

  const argbHeaders = effectiveHeaderCount(input.motherboardArgbHeaders)
  const rgbHeaders = effectiveHeaderCount(input.motherboardRgbHeaders)

  const hasArgb = anyArgbInBuild(input)
  const hasRgb = anyRgbInBuild(input)
  const hasManagedLighting = hasArgb || hasRgb

  const accessoryCoversAdapter = input.lightingAccessorySelected

  const needsArgbController =
    hasArgb &&
    input.motherboardInBuild &&
    argbHeaders <= 0 &&
    !input.caseHasLightingController &&
    !accessoryCoversAdapter
  const needsRgbController =
    hasRgb &&
    input.motherboardInBuild &&
    rgbHeaders <= 0 &&
    !input.caseHasLightingController &&
    !accessoryCoversAdapter

  const showLightingControllerField =
    input.caseLightingKnown && !input.caseHasLightingController && hasManagedLighting

  const needsLightingAdapter =
    showLightingControllerField && !input.lightingAccessorySelected

  if (needsLightingAdapter) {
    sceneWarningCategories.add('case')
    if (isManagedAddressableLighting(input.coolerFanLighting)) {
      sceneWarningCategories.add('cooler')
    }
  }

  if (needsArgbController) {
    sceneWarningCategories.add('case')
    sceneWarningCategories.add('cooler')
    sceneWarningCategories.add('motherboard')
  }
  if (needsRgbController) {
    sceneWarningCategories.add('case')
    sceneWarningCategories.add('cooler')
    sceneWarningCategories.add('motherboard')
  }

  let argbRgbHeaderMismatchWarning: string | null = null
  if (input.motherboardInBuild && hasArgb && hasRgb) {
    const lacksArgb = argbHeaders <= 0
    const lacksRgb = rgbHeaders <= 0
    if (lacksArgb || lacksRgb) {
      sceneWarningCategories.add('motherboard')
      if (input.coolerFanLighting === 'argb' || input.coolerFanLighting === 'rgb') {
        sceneWarningCategories.add('cooler')
      }
      sceneWarningCategories.add('case')
      const parts: string[] = []
      if (lacksArgb) parts.push('ARGB 5 В (0 или не указано)')
      if (lacksRgb) parts.push('RGB 12 В (0 или не указано)')
      argbRgbHeaderMismatchWarning = `В сборке есть и ARGB, и RGB подсветка — на материнской плате нужны оба типа разъёмов. Не хватает: ${parts.join(' и ')}.`
    }
  }

  const caseFanLightingMixWarning = compareFanLightingKinds(
    input.caseBundledFanLighting,
    input.caseFanLightings,
  )
  if (caseFanLightingMixWarning) sceneWarningCategories.add('case')

  if (input.caseBundledFanLighting === 'rgb_static') {
    limitedLightingInfos.push({
      category: 'case',
      message: 'Комплектные вентиляторы: многоцветная неуправляемая подсветка (ограниченный режим).',
    })
  }
  if (input.caseChassisLighting === 'rgb_static') {
    limitedLightingInfos.push({
      category: 'case',
      message: 'Подсветка корпуса: многоцветная неуправляемая (ограниченный режим).',
    })
  }
  if (input.coolerFanLighting === 'rgb_static') {
    limitedLightingInfos.push({
      category: 'cooler',
      message: 'Подсветка вентилятора кулера: неуправляемая (ограниченный режим).',
    })
  }
  for (const fan of input.caseFanLightings) {
    if (fan.kind === 'rgb_static') {
      limitedLightingInfos.push({
        category: 'caseFan',
        rowId: fan.rowId,
        message: 'Подсветка вентилятора: многоцветная неуправляемая (ограниченный режим).',
      })
    }
  }

  return {
    needsArgbController,
    needsRgbController,
    needsLightingAdapter,
    showLightingControllerField,
    caseFanLightingMixWarning,
    argbRgbHeaderMismatchWarning,
    limitedLightingInfos,
    sceneWarningCategories,
  }
}