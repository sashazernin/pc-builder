import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import type { CategoryId } from '../i18n/messages'
import { shouldPersistBuildLinkUrl } from './validateBuildLink'
import { BUILD_ALL_CATEGORY_IDS } from './buildCategories'

/** catalog.onliner.by в URL */
export const ONLINER_SITE_KEY = 'onl' as const

/** wildberries.by в URL */
export const WILDBERRIES_SITE_KEY = 'wb' as const

/** Сайты без зарегистрированного ключа домена */
export const OTHER_SITE_KEY = 'other' as const

/** Общий префикс ссылок onliner — не хранится в параметре */
export const ONLINER_ORIGIN = 'https://catalog.onliner.by'

/** Общий префикс ссылок wildberries — не хранится в параметре */
export const WILDBERRIES_ORIGIN = 'https://www.wildberries.by/catalog'

/** Реестр сайтов: ключ в параметре → общий префикс ссылок (добавляйте новые домены сюда) */
const SITE_ORIGINS: Record<string, string> = {
  [ONLINER_SITE_KEY]: ONLINER_ORIGIN,
  [WILDBERRIES_SITE_KEY]: WILDBERRIES_ORIGIN,
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Ключ сайта для ссылки: зарегистрированный префикс или `other` */
function matchSiteKey(url: string): string {
  for (const [key, prefix] of Object.entries(SITE_ORIGINS)) {
    if (new RegExp(`^${escapeRegExp(prefix)}(/|$|\\?|#)`, 'i').test(url)) return key
  }
  return OTHER_SITE_KEY
}

/** Полная ссылка → значение для параметра: путь для зарегистрированных доменов, полный URL для остальных */
function encodeStoreUrl(url: string, siteKey: string): string {
  const prefix = SITE_ORIGINS[siteKey]
  if (!prefix) return url
  return url.replace(new RegExp(`^${escapeRegExp(prefix)}`, 'i'), '')
}

/** Значение из параметра → полная ссылка (поддержка старого формата с полными URL) */
function decodeStoreUrl(raw: string, siteKey: string): string {
  const u = raw.trim()
  if (!u) return ''
  if (/^https?:\/\//i.test(u)) return u
  const prefix = SITE_ORIGINS[siteKey]
  if (!prefix) return u
  return u.startsWith('/') ? `${prefix}${u}` : `${prefix}/${u}`
}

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

function normalizeUrlList(value: string | string[] | undefined, siteKey: string): string[] {
  if (value == null) return []
  const list = Array.isArray(value) ? value : [value]
  return list
    .map((u) => (typeof u === 'string' ? decodeStoreUrl(u, siteKey) : ''))
    .filter(Boolean)
}

type SiteBuckets = Record<string, Record<string, string | string[]>>

function pushStoreUrl(
  buckets: SiteBuckets,
  url: string,
  entryKey: string,
  position?: number,
) {
  const siteKey = matchSiteKey(url)
  const bucket = buckets[siteKey] ?? (buckets[siteKey] = {})
  const stored = encodeStoreUrl(url, siteKey)
  const existing = bucket[entryKey]
  if (existing == null) {
    bucket[entryKey] = stored
    return
  }
  const list = Array.isArray(existing) ? [...existing] : [existing]
  if (position != null) {
    while (list.length < position) list.push('')
    list[position] = stored
  } else {
    list.push(stored)
  }
  bucket[entryKey] = list
}

export function encodeBuildUrlPayload(
  links: BuildLinksState,
  caseFanUrls: string[] = [],
  lightingControllerUrl = '',
): BuildUrlPayload {
  const buckets: SiteBuckets = {}

  for (const categoryId of BUILD_ALL_CATEGORY_IDS) {
    const urls = links[categoryId]
      .map((u) => u.trim())
      .filter((u) => u && shouldPersistBuildLinkUrl(u))

    if (urls.length === 0) continue

    const key = CATEGORY_TO_URL_KEY[categoryId]
    if (urls.length === 1) {
      pushStoreUrl(buckets, urls[0], key)
    } else {
      urls.forEach((u, i) => pushStoreUrl(buckets, u, key, i))
    }
  }

  const fans = caseFanUrls.map((u) => u.trim())
  const persistableFans = fans.filter((u) => u && shouldPersistBuildLinkUrl(u))
  if (persistableFans.length > 0) {
    if (fans.length === 1) {
      pushStoreUrl(buckets, fans[0], CASE_FAN_URL_KEY)
    } else {
      fans.forEach((u, i) => {
        if (u && shouldPersistBuildLinkUrl(u)) pushStoreUrl(buckets, u, CASE_FAN_URL_KEY, i)
      })
    }
  }

  const lc = lightingControllerUrl.trim()
  if (lc && shouldPersistBuildLinkUrl(lc)) {
    pushStoreUrl(buckets, lc, LIGHTING_CONTROLLER_URL_KEY)
  }

  if (Object.keys(buckets).length === 0) return {}
  return buckets as BuildUrlPayload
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

  const siteKeys = Object.keys(payload).filter(
    (k) => payload[k] && typeof payload[k] === 'object',
  )
  if (siteKeys.length === 0) {
    return { links: next, caseFanUrls, lightingControllerUrl }
  }

  for (const siteKey of siteKeys) {
    const bucket = payload[siteKey] as Record<string, string | string[]>
    for (const [key, raw] of Object.entries(bucket)) {
      if (key === LIGHTING_CONTROLLER_URL_KEY) {
        const fromList = normalizeUrlList(raw, siteKey)
        const u = (typeof raw === 'string' ? decodeStoreUrl(raw, siteKey) : fromList[0]) || ''
        if (u && shouldPersistBuildLinkUrl(u)) lightingControllerUrl = u
        continue
      }

      if (key === CASE_FAN_URL_KEY) {
        if (Array.isArray(raw)) {
          caseFanUrls.push(
            ...raw
              .map((v) => (typeof v === 'string' ? decodeStoreUrl(v, siteKey) : ''))
              .filter((u) => u && shouldPersistBuildLinkUrl(u)),
          )
        } else if (typeof raw === 'string') {
          const u = decodeStoreUrl(raw, siteKey)
          if (u && shouldPersistBuildLinkUrl(u)) caseFanUrls.push(u)
        }
        continue
      }

      const urls = normalizeUrlList(raw, siteKey).filter(shouldPersistBuildLinkUrl)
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
  return compressToEncodedURIComponent(JSON.stringify(payload))
}

export function parseBuildQueryValue(raw: string | null | undefined): DecodedBuildUrl | null {
  const value = raw?.trim()
  if (!value) return null
  try {
    // Старый формат — несжатый JSON, начинается с '{'
    const json = value.startsWith('{') ? value : decompressFromEncodedURIComponent(value)
    if (!json) return null
    const parsed = JSON.parse(json) as BuildUrlPayload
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