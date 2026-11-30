import { useEffect, useRef, useState } from 'react'
import { isOnlinerCatalogUrl, loadOnlinerProduct } from '../api/loadOnlinerProduct'
import type { OnlinerProductParse } from '../api/parseOnlinerHtml'

type OnlinerProductState = {
  product: OnlinerProductParse | null
  loading: boolean
  error: string | null
}

const EMPTY: OnlinerProductState = { product: null, loading: false, error: null }

export function useOnlinerProduct(url: string | null | undefined, debounceMs = 650): OnlinerProductState {
  const [state, setState] = useState<OnlinerProductState>(EMPTY)
  const requestSeq = useRef(0)

  useEffect(() => {
    const trimmed = (url ?? '').trim()
    if (!trimmed) {
      setState(EMPTY)
      return
    }

    if (!isOnlinerCatalogUrl(trimmed)) {
      setState({ product: null, loading: false, error: null })
      return
    }

    setState((s) => ({ ...s, loading: true, error: null }))

    const seq = ++requestSeq.current

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const product = await loadOnlinerProduct(trimmed)
          if (requestSeq.current !== seq) return
          setState({ product, loading: false, error: null })
        } catch {
          if (requestSeq.current !== seq) return
          setState({
            product: null,
            loading: false,
            error: 'loadFailed',
          })
        }
      })()
    }, debounceMs)

    return () => {
      window.clearTimeout(timer)
    }
  }, [url, debounceMs])

  return state
}