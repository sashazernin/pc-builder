import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useLocale } from '../i18n/LocaleProvider'
import type { OnlinerProductParse } from '../api/parseOnlinerHtml'
import { productSpecificationsForDisplay } from '../build/productSpecificationsForDisplay'
import { GpuInfoProductSection } from './GpuInfoProductSection'
import { OnlinerProductSpecs } from './OnlinerProductSpecs'
import './OnlinerProductModal.css'

type OnlinerProductModalProps = {
  product: OnlinerProductParse
  onClose: () => void
}

export function OnlinerProductModal({ product, onClose }: OnlinerProductModalProps) {
  const { t } = useLocale()
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const displaySpecifications = productSpecificationsForDisplay(product)

  useEffect(() => {
    const scrollY = window.scrollY
    const body = document.body
    const html = document.documentElement
    const prevBodyOverflow = body.style.overflow
    const prevHtmlOverflow = html.style.overflow
    const prevBodyPaddingRight = body.style.paddingRight
    const scrollbarGap = window.innerWidth - html.clientWidth

    body.style.overflow = 'hidden'
    html.style.overflow = 'hidden'
    if (scrollbarGap > 0) {
      body.style.paddingRight = `${scrollbarGap}px`
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    dialogRef.current?.focus()

    return () => {
      body.style.overflow = prevBodyOverflow
      html.style.overflow = prevHtmlOverflow
      body.style.paddingRight = prevBodyPaddingRight
      window.scrollTo(0, scrollY)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  return createPortal(
    <div className="onliner-product-modal" role="presentation">
      <button
        type="button"
        className="onliner-product-modal__backdrop"
        aria-label={t('productModalClose')}
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        className="onliner-product-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="onliner-product-modal__head">
          <h2 id={titleId} className="onliner-product-modal__heading">
            {t('productDetails')}
          </h2>
          <button
            type="button"
            className="onliner-product-modal__close"
            onClick={onClose}
            aria-label={t('productModalClose')}
          >
            ×
          </button>
        </header>

        <div className="onliner-product-modal__body">
          <div className="onliner-product-preview__body">
            {product.imageUrl ? (
              <img
                className="onliner-product-preview__image"
                src={product.imageUrl}
                alt={product.title ?? ''}
                width={140}
                height={110}
                loading="lazy"
                decoding="async"
              />
            ) : null}
            <div className="onliner-product-preview__meta">
              {product.title ? (
                <p className="onliner-product-preview__title">{product.title}</p>
              ) : null}
              {product.price ? (
                <p className="onliner-product-preview__price">{product.price}</p>
              ) : null}
              {product.url ? (
                <a
                  className="onliner-product-preview__url"
                  href={product.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {product.url}
                </a>
              ) : null}
            </div>
          </div>

          <OnlinerProductSpecs specifications={displaySpecifications} />
          <GpuInfoProductSection
            product={product}
            className="gpu-info-api-block--in-modal"
          />
        </div>
      </div>
    </div>,
    document.body,
  )
}