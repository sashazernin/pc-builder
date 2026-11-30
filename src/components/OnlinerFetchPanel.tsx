import { useCallback, useState } from 'react'
import { loadOnlinerProduct } from '../api/loadOnlinerProduct'
import type { OnlinerProductParse } from '../api/parseOnlinerHtml'
import { GpuInfoProductSection } from './GpuInfoProductSection'
import { OnlinerProductPreview } from './OnlinerProductPreview'
import './OnlinerFetchPanel.css'

export function OnlinerFetchPanel() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [product, setProduct] = useState<OnlinerProductParse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleRequest = useCallback(async () => {
    const trimmed = url.trim()
    if (!trimmed) return

    setLoading(true)
    setProduct(null)
    setError(null)

    try {
      const parsed = await loadOnlinerProduct(trimmed)
      setProduct(parsed)
    } catch {
      setError('loadFailed')
    } finally {
      setLoading(false)
    }
  }, [url])

  return (
    <section className="onliner-fetch-panel" aria-label="Проверка загрузки Onlíner">
      <div className="onliner-fetch-panel__main">
        <label className="onliner-fetch-panel__field">
          <span className="onliner-fetch-panel__label">URL товара Onlíner</span>
          <input
            type="url"
            className="onliner-fetch-panel__input"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://catalog.onliner.by/..."
            disabled={loading}
            inputMode="url"
            autoComplete="off"
          />
        </label>
        <button
          type="button"
          className="onliner-fetch-panel__submit"
          onClick={() => void handleRequest()}
          disabled={loading}
        >
          {loading ? 'Загрузка…' : 'Запросить'}
        </button>
      </div>
      <OnlinerProductPreview product={product} loading={loading} error={error} />
      {product && !loading && !error ? <GpuInfoProductSection product={product} /> : null}
    </section>
  )
}