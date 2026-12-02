import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { findSpecText, normalizeSpecName, parseCountFromSpecText } from './enrichCalculatedTdpSpecHelpers'

/** Управляемая подсветка вентиляторов / корпуса */
export type ManagedLightingKind = 'none' | 'argb' | 'rgb' | 'rgb_static' | 'unknown'

export type LightingClassifyHints = {
  /** «да» у вентилятора трактуем как RGB */
  fanYesMeansRgb?: boolean
}

function normalizeLightingText(text: string): string {
  return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
}

function isNegativeLightingText(text: string): boolean {
  const n = normalizeLightingText(text)
  return !n || n === 'нет' || n === 'no' || n === '—' || n === '-' || n === '0'
}

/** Классификация значения характеристики подсветки */
export function classifyLightingSpecText(
  text: string,
  hints: LightingClassifyHints = {},
): ManagedLightingKind {
  const n = normalizeLightingText(text)
  if (isNegativeLightingText(n)) return 'none'

  if (hints.fanYesMeansRgb && (n === 'да' || n === 'yes')) return 'rgb'

  if (
    n.includes('argb') ||
    n.includes('a-rgb') ||
    n.includes('addressable') ||
    n.includes('адресн')
  ) {
    return 'argb'
  }

  if (
    n.includes('неуправляем') ||
    n.includes('uncontrolled') ||
    (n.includes('многоцвет') && n.includes('неуправ'))
  ) {
    return 'rgb_static'
  }

  if (
    n.includes('rgb') ||
    n.includes('многоцвет') ||
    n === 'да' ||
    n === 'yes' ||
    n.includes('multicolor')
  ) {
    return 'rgb'
  }

  return 'none'
}

function finalizeLightingKind(kind: ManagedLightingKind): ManagedLightingKind {
  return kind === 'unknown' ? 'none' : kind
}

function findSpecValueWhereNameMatches(
  specifications: OnlinerSpecifications,
  predicate: (normalizedName: string) => boolean,
): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (!predicate(normalizeSpecName(name))) continue
      return value.trim()
    }
  }
  return null
}

function findSpecEntryWhereNameMatches(
  specifications: OnlinerSpecifications,
  predicate: (normalizedName: string) => boolean,
): string | boolean | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (value == null) continue
      if (typeof value === 'string' && !value.trim()) continue
      if (!predicate(normalizeSpecName(name))) continue
      return value
    }
  }
  return null
}

/** Onliner: да/нет часто как boolean (i-tip / i-x), иначе текст «да». */
export function specValueIsAffirmative(value: string | boolean | null): boolean {
  if (value === true) return true
  if (value === false || value == null) return false
  if (typeof value !== 'string') return false
  return !isNegativeLightingText(value)
}

const CASE_BUNDLED_FAN_PWM_NAME = 'управление оборотами комплектных вентиляторов (pwm)'

/** Подсветка комплектных вентиляторов корпуса (система охлаждения) */
export function extractCaseBundledFanLighting(
  specifications: OnlinerSpecifications,
): ManagedLightingKind {
  const text = findSpecValueWhereNameMatches(
    specifications,
    (n) =>
      (n.includes('подсвет') && n.includes('комплект') && n.includes('вентилятор')) ||
      (n.includes('lighting') && n.includes('included') && n.includes('fan')),
  )
  if (!text) return 'none'
  return finalizeLightingKind(classifyLightingSpecText(text))
}

/** Подсветка корпуса (конструкция) */
export function extractCaseChassisLighting(
  specifications: OnlinerSpecifications,
): ManagedLightingKind {
  const text = findSpecValueWhereNameMatches(
    specifications,
    (n) =>
      (n.includes('подсвет') && n.includes('корпус')) ||
      n === 'подсветка корпуса' ||
      (n.includes('case') && n.includes('lighting')),
  )
  if (!text) return 'none'
  return finalizeLightingKind(classifyLightingSpecText(text))
}

function matchesBundledFanPwmSpecName(normalizedName: string): boolean {
  if (normalizedName === CASE_BUNDLED_FAN_PWM_NAME) return true
  return (
    (normalizedName.includes('pwm') && normalizedName.includes('комплект') && normalizedName.includes('вентилятор')) ||
    (normalizedName.includes('управлен') &&
      normalizedName.includes('оборот') &&
      normalizedName.includes('комплект') &&
      normalizedName.includes('вентилятор')) ||
    (normalizedName.includes('pwm') && normalizedName.includes('included') && normalizedName.includes('fan')) ||
    (normalizedName.includes('speed') &&
      normalizedName.includes('control') &&
      normalizedName.includes('included') &&
      normalizedName.includes('fan'))
  )
}

function caseHasBundledFanPwmControl(specifications: OnlinerSpecifications): boolean {
  const entry = findSpecEntryWhereNameMatches(specifications, matchesBundledFanPwmSpecName)
  if (entry == null) return false
  return specValueIsAffirmative(entry)
}

/** Есть ли встроенный контроллер подсветки или PWM-хаб для комплектных вентиляторов */
export function extractCaseHasLightingController(specifications: OnlinerSpecifications): boolean {
  const entry = findSpecEntryWhereNameMatches(
    specifications,
    (n) =>
      (n.includes('контроллер') && n.includes('подсвет')) ||
      (n.includes('lighting') && n.includes('controller')),
  )
  if (entry != null && specValueIsAffirmative(entry)) return true
  return caseHasBundledFanPwmControl(specifications)
}

/** Подсветка вентилятора кулера */
export function extractCoolerFanLighting(specifications: OnlinerSpecifications): ManagedLightingKind {
  const text = findSpecValueWhereNameMatches(
    specifications,
    (n) =>
      (n.includes('подсвет') && (n.includes('вентилятор') || n.includes('fan'))) ||
      n.includes('fan lighting') ||
      n.includes('подсветка вентилятора'),
  )
  if (!text) return 'none'
  return finalizeLightingKind(classifyLightingSpecText(text, { fanYesMeansRgb: true }))
}

/** Подсветка добавленного корпусного вентилятора */
export function extractCaseFanLighting(specifications: OnlinerSpecifications): ManagedLightingKind {
  const text = findSpecValueWhereNameMatches(
    specifications,
    (n) => n.includes('подсвет'),
  )
  if (!text) return 'none'
  return finalizeLightingKind(classifyLightingSpecText(text, { fanYesMeansRgb: true }))
}

function parseHeaderCountFromSpecText(text: string): number | null {
  if (isNegativeLightingText(text)) return 0
  const count = parseCountFromSpecText(text)
  if (count != null) return count
  const n = normalizeLightingText(text)
  if (n.includes('нет') || n === 'no') return 0
  return null
}

/** Количество разъёмов ARGB 5В на материнской плате (0 — нет; null — не указано). */
export function extractMotherboardArgbHeaderCount(specifications: OnlinerSpecifications): number | null {
  const direct = findSpecText(
    specifications,
    new Set(['разъемы для подсветки argb 5в', 'разъёмы для подсветки argb 5в']),
  )
  if (direct) return parseHeaderCountFromSpecText(direct)

  const fuzzy = findSpecValueWhereNameMatches(
    specifications,
    (n) =>
      (n.includes('argb') && (n.includes('разъем') || n.includes('разъём') || n.includes('header'))) ||
      (n.includes('argb') && n.includes('5в')) ||
      (n.includes('argb') && n.includes('5v')),
  )
  if (!fuzzy) return null
  return parseHeaderCountFromSpecText(fuzzy)
}

/** Количество разъёмов RGB 12В на материнской плате. */
export function extractMotherboardRgbHeaderCount(specifications: OnlinerSpecifications): number | null {
  const direct = findSpecText(
    specifications,
    new Set(['разъемы для подсветки rgb 12в', 'разъёмы для подсветки rgb 12в']),
  )
  if (direct) return parseHeaderCountFromSpecText(direct)

  const fuzzy = findSpecValueWhereNameMatches(
    specifications,
    (n) =>
      (n.includes('rgb') && (n.includes('разъем') || n.includes('разъём') || n.includes('header'))) ||
      (n.includes('rgb') && n.includes('12в')) ||
      (n.includes('rgb') && n.includes('12v')),
  )
  if (!fuzzy) return null
  return parseHeaderCountFromSpecText(fuzzy)
}

export function motherboardHasArgbHeaders(count: number | null): boolean {
  return count != null && count > 0
}

export function motherboardHasRgbHeaders(count: number | null): boolean {
  return count != null && count > 0
}

export function isManagedAddressableLighting(kind: ManagedLightingKind): boolean {
  return kind === 'argb' || kind === 'rgb'
}

export function lightingKindLabelRu(kind: ManagedLightingKind): string {
  switch (kind) {
    case 'argb':
      return 'ARGB (5 В)'
    case 'rgb':
      return 'RGB (12 В)'
    case 'rgb_static':
      return 'многоцветная неуправляемая'
    case 'none':
      return 'без подсветки'
    default:
      return 'не указано'
  }
}