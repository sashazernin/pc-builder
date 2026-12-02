import { useEffect, useRef, useState } from 'react'
import { isOnlinerCatalogUrl, loadOnlinerProduct } from '../api/loadOnlinerProduct'
import type { OnlinerProductParse } from '../api/parseOnlinerHtml'

type OnlinerProductState = {
  product: OnlinerProductParse | null
  loading: boolean
  error: string | null
}

const EMPTY: OnlinerProductState = { product: null, loading: false, error: null }

const productCache = new Map<string, OnlinerProductState>()
const inFlight = new Map<string, Promise<OnlinerProductParse>>()

function cacheKey(url: string) {
  return url.trim()
}

function readCached(url: string): OnlinerProductState | null {
  const key = cacheKey(url)
  if (!key) return null
  return productCache.get(key) ?? null
}

function writeCache(url: string, state: OnlinerProductState) {
  const key = cacheKey(url)
  if (!key) return
  productCache.set(key, state)
}

export function useOnlinerProduct(url: string | null | undefined, debounceMs = 650): OnlinerProductState {
  const trimmed = (url ?? '').trim()
  const [state, setState] = useState<OnlinerProductState>(() => {
    if (!trimmed) return EMPTY
    if (!isOnlinerCatalogUrl(trimmed)) return { product: null, loading: false, error: null }
    return readCached(trimmed) ?? EMPTY
  })
  const requestSeq = useRef(0)

  useEffect(() => {
    if (!trimmed) {
      setState(EMPTY)
      return
    }

    if (!isOnlinerCatalogUrl(trimmed)) {
      setState({ product: null, loading: false, error: null })
      return
    }

    const cached = readCached(trimmed)
    if (cached && !cached.loading && (cached.product || cached.error)) {
      setState(cached)
      return
    }

    setState((s) => ({ ...s, loading: true, error: null }))

    const seq = ++requestSeq.current

    const timer = window.setTimeout(() => {
      void (async () => {
        const key = cacheKey(trimmed)
        try {
          let promise = inFlight.get(key)
          if (!promise) {
            promise = loadOnlinerProduct(trimmed)
            inFlight.set(key, promise)
          }
          const product = await promise
          inFlight.delete(key)
          if (requestSeq.current !== seq) return
          const next: OnlinerProductState = { product, loading: false, error: null }
          writeCache(trimmed, next)
          setState(next)
        } catch {
          inFlight.delete(key)
          if (requestSeq.current !== seq) return
          const next: OnlinerProductState = {
            product: null,
            loading: false,
            error: 'loadFailed',
          }
          writeCache(trimmed, next)
          setState(next)
        }
      })()
    }, debounceMs)

    return () => {
      window.clearTimeout(timer)
    }
  }, [trimmed, debounceMs])

  return state
}