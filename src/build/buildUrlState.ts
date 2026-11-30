import type { CategoryId } from '../i18n/messages'
import { shouldPersistBuildLinkUrl } from './validateBuildLink'
import { BUILD_ALL_CATEGORY_IDS } from './buildCategories'

/** catalog.onliner.by в URL */
export const ONLINER_SITE_KEY = 'onl' as const

export type BuildUrlPayload = {
  [ONLINER_SITE_KEY]?: Record<string, string | string[]>
  [site: string]: Record<string, string | string[]> | undefined
}

export type BuildFormCategoryId = Exclude<CategoryId, 'caseFan'>

export type BuildLinksState = Record<BuildFormCategoryId, string[]>

/** Слоты вентиляторов корпуса — отдельно от категорий схемы */
export const CASE_FAN_URL_KEY = 'cf' as const

/** Ссылка на контроллер подсветки */
export const LIGHTING_CONTROLLER_URL_KEY = 'lc' as const

/** CategoryId ↔ короткий ключ в `?b=` */
export const CATEGORY_TO_URL_KEY: Record<BuildFormCategoryId, string> = {
  gpu: 'vd',
  cpu: 'cpu',
  ram: 'ram',
  psu: 'psu',
  motherboard: 'mb',
  case: 'case',
  optical: 'opt',
  cooler: 'cool',
  disk: 'disk',
}

const LEGACY_DISK_URL_KEYS = ['ssd', 'hdd'] as const

const URL_KEY_TO_CATEGORY = Object.fromEntries(
  Object.entries(CATEGORY_TO_URL_KEY).map(([category, key]) => [key, category]),
) as Record<string, BuildFormCategoryId>

export type DecodedBuildUrl = {
  links: BuildLinksState
  caseFanUrls: string[]
  lightingControllerUrl: string
}

export function createEmptyBuildLinks(): BuildLinksState {
  return Object.fromEntries(
    BUILD_ALL_CATEGORY_IDS.map((id) => [id, ['']]),
  ) as BuildLinksState
}

function normalizeUrlList(value: string | string[] | undefined): string[] {
  if (value == null) return []
  const list = Array.isArray(value) ? value : [value]
  return list.map((u) => u.trim()).filter(Boolean)
}

export function encodeBuildUrlPayload(
  links: BuildLinksState,
  caseFanUrls: string[] = [],
  lightingControllerUrl = '',
): BuildUrlPayload {
  const onl: Record<string, string | string[]> = {}

  for (const categoryId of BUILD_ALL_CATEGORY_IDS) {
    const urls = links[categoryId]
      .map((u) => u.trim())
      .filter((u) => u && shouldPersistBuildLinkUrl(u))

    if (urls.length === 0) continue

    const key = CATEGORY_TO_URL_KEY[categoryId]
    onl[key] = urls.length === 1 ? urls[0] : urls
  }

  const fans = caseFanUrls.map((u) => u.trim())
  const hasPersistableFanUrl = fans.some((u) => u && shouldPersistBuildLinkUrl(u))
  if (hasPersistableFanUrl) {
    onl[CASE_FAN_URL_KEY] =
      fans.length === 1 ? fans[0] : fans.map((u) => (u && shouldPersistBuildLinkUrl(u) ? u : ''))
  }

  const lc = lightingControllerUrl.trim()
  if (lc && shouldPersistBuildLinkUrl(lc)) {
    onl[LIGHTING_CONTROLLER_URL_KEY] = lc
  }

  if (Object.keys(onl).length === 0) return {}
  return { [ONLINER_SITE_KEY]: onl }
}

function appendDiskUrls(state: BuildLinksState, urls: string[]) {
  if (urls.length === 0) return
  const current = state.disk.map((u) => u.trim()).filter(Boolean)
  state.disk = [...current, ...urls]
}

export function decodeBuildUrlPayload(payload: BuildUrlPayload): DecodedBuildUrl {
  const next = createEmptyBuildLinks()
  const caseFanUrls: string[] = []
  let lightingControllerUrl = ''

  const onl = payload[ONLINER_SITE_KEY]
  if (!onl || typeof onl !== 'object') {
    return { links: next, caseFanUrls, lightingControllerUrl }
  }

  for (const [key, raw] of Object.entries(onl)) {
    if (key === LIGHTING_CONTROLLER_URL_KEY) {
      const fromList = normalizeUrlList(raw)
      const u = (typeof raw === 'string' ? raw.trim() : fromList[0]) || ''
      if (u && shouldPersistBuildLinkUrl(u)) lightingControllerUrl = u
      continue
    }

    if (key === CASE_FAN_URL_KEY) {
      if (Array.isArray(raw)) {
        caseFanUrls.push(
          ...raw
            .map((v) => (typeof v === 'string' ? v.trim() : ''))
            .filter((u) => u && shouldPersistBuildLinkUrl(u)),
        )
      } else if (typeof raw === 'string') {
        const u = raw.trim()
        if (u && shouldPersistBuildLinkUrl(u)) caseFanUrls.push(u)
      }
      continue
    }

    const urls = normalizeUrlList(raw).filter(shouldPersistBuildLinkUrl)
    if (urls.length === 0) continue

    const categoryId = URL_KEY_TO_CATEGORY[key]
    if (categoryId) {
      if (categoryId === 'disk') {
        appendDiskUrls(next, urls)
      } else if (BUILD_ALL_CATEGORY_IDS.includes(categoryId)) {
        next[categoryId] = urls
      }
      continue
    }

    if (LEGACY_DISK_URL_KEYS.includes(key as (typeof LEGACY_DISK_URL_KEYS)[number])) {
      appendDiskUrls(next, urls)
    }
  }

  return { links: next, caseFanUrls, lightingControllerUrl }
}

export function serializeBuildQueryValue(
  links: BuildLinksState,
  caseFanUrls: string[] = [],
  lightingControllerUrl = '',
): string | null {
  const payload = encodeBuildUrlPayload(links, caseFanUrls, lightingControllerUrl)
  if (Object.keys(payload).length === 0) return null
  return JSON.stringify(payload)
}

export function parseBuildQueryValue(raw: string | null | undefined): DecodedBuildUrl | null {
  if (!raw?.trim()) return null
  try {
    const parsed = JSON.parse(raw) as BuildUrlPayload
    if (typeof parsed !== 'object' || parsed === null) return null
    return decodeBuildUrlPayload(parsed)
  } catch {
    return null
  }
}

export function buildLinksToRowValues(links: BuildLinksState): Record<BuildFormCategoryId, string[]> {
  const result = {} as Record<BuildFormCategoryId, string[]>
  for (const id of BUILD_ALL_CATEGORY_IDS) {
    const values = links[id].filter((v) => v.trim().length > 0)
    result[id] = values.length > 0 ? values : ['']
  }
  return result
}