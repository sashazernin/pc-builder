import type { ReactNode } from 'react'
import { useLocale } from '../i18n/LocaleProvider'
import { OnlinerProductDetailsButton } from './OnlinerProductDetailsButton'
import { OnlinerProductOpenSiteLink } from './OnlinerProductOpenSiteLink'
import type { OnlinerProductParse } from '../api/parseOnlinerHtml'
import { OnlinerProductSpecs } from './OnlinerProductSpecs'
import './OnlinerProductPreview.css'

export type OnlinerProductPreviewVariant = 'full' | 'compact'

/** Ссылка для открытия внешнего URL (без протокола — подставляем https). */
function externalLinkHref(url: string): string {
  const trimmed = url.trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

type OnlinerProductPreviewProps = {
  product: OnlinerProductParse | null
  loading: boolean
  error: string | null
  /** Карточка только со ссылкой (без загрузки Onliner и без ошибки) */
  linkOnlyUrl?: string | null
  categoryMismatchMessage?: string | null
  compatibilityNoticeMessage?: string | null
  /** Синяя подсказка (например, неуправляемая подсветка) */
  compatibilityInfoMessage?: string | null
  variant?: OnlinerProductPreviewVariant
  onShowDetails?: () => void
  onClear?: () => void
  /** Кнопки справа от карточки (напр. удаление строки), по вертикали с карточкой */
  trailingOutside?: ReactNode
  /** Блок внутри карточки под основным содержимым (напр. счётчик количества) */
  cardFooter?: ReactNode
}

export function hasOnlinerProductContent(product: OnlinerProductParse | null): boolean {
  if (!product) return false
  return Boolean(
    product.title ||
      product.price ||
      product.imageUrl ||
      product.url ||
      Object.keys(product.specifications).length > 0,
  )
}

export function OnlinerProductPreview({
  product,
  loading,
  error,
  categoryMismatchMessage,
  compatibilityNoticeMessage,
  compatibilityInfoMessage,
  variant = 'full',
  onShowDetails,
  onClear,
  trailingOutside,
  cardFooter,
  linkOnlyUrl,
}: OnlinerProductPreviewProps) {
  const { t } = useLocale()
  const isCompact = variant === 'compact'
  const linkOnly = linkOnlyUrl?.trim() ?? ''
  const showLinkOnly = Boolean(linkOnly) && !loading && !error
  const hasSpecs = product && Object.keys(product.specifications).length > 0
  const showProductBody =
    !showLinkOnly && !loading && !error && product && hasOnlinerProductContent(product)

  const showCompatibilityIssue = Boolean(categoryMismatchMessage) && !loading && !error
  const showCompatibilityNotice =
    Boolean(compatibilityNoticeMessage) && !loading && !error && !showCompatibilityIssue

  const showPreviewCard = Boolean(loading || error || showProductBody || showLinkOnly)

  const showCompatibilityInfo = Boolean(compatibilityInfoMessage) && !loading && !error

  if (!showCompatibilityIssue && !showCompatibilityNotice && !showCompatibilityInfo && !showPreviewCard) {
    return null
  }

  const previewCard = showPreviewCard ? (
    <div
      className={[
        'onliner-product-preview',
        isCompact ? 'onliner-product-preview--compact' : '',
        loading ? 'onliner-product-preview--loading' : '',
        error ? 'onliner-product-preview--error' : '',
        showCompatibilityIssue && showProductBody ? 'onliner-product-preview--issue-card' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        product?.imageUrl
          ? ({ '--preview-image': `url("${product.imageUrl}")` } as React.CSSProperties)
          : undefined
      }
    >
      {loading ? <p className="onliner-product-preview__status">{t('productLoading')}</p> : null}

      {error ? (
        <p className="onliner-product-preview__status onliner-product-preview__status--error">
          {t('productLoadFailed')}
        </p>
      ) : null}

      {showLinkOnly ? (
        <div
          className={[
            'onliner-product-preview__body',
            isCompact ? 'onliner-product-preview__body--compact' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <div className="onliner-product-preview__meta">
            <a
              className="onliner-product-preview__url"
              href={externalLinkHref(linkOnly)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {linkOnly}
            </a>
          </div>
          {isCompact && onClear ? (
            <div className="onliner-product-preview__actions">
              <button
                type="button"
                className="onliner-product-preview__icon-btn onliner-product-preview__icon-btn--clear onliner-product-preview__icon-btn--sm"
                onClick={onClear}
                aria-label={t('clearField')}
              >
                <span className="onliner-product-preview__icon-btn-glyphs" aria-hidden>
                  ×
                </span>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {showProductBody ? (
        <>
          <div
            className={[
              'onliner-product-preview__body',
              isCompact ? 'onliner-product-preview__body--compact' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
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
              {!isCompact && product.url ? (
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
            {isCompact && (onClear || product.url || (hasSpecs && onShowDetails)) ? (
              <div className="onliner-product-preview__actions">
                {onClear ? (
                  <button
                    type="button"
                    className="onliner-product-preview__icon-btn onliner-product-preview__icon-btn--clear"
                    onClick={onClear}
                    aria-label={t('clearField')}
                  >
                    <span className="onliner-product-preview__icon-btn-glyphs" aria-hidden>
                      ×
                    </span>
                  </button>
                ) : null}
                {hasSpecs && onShowDetails ? (
                  <OnlinerProductDetailsButton
                    label={t('productDetails')}
                    onClick={onShowDetails}
                  />
                ) : null}
                {product.url ? (
                  <OnlinerProductOpenSiteLink
                    href={product.url}
                    label={t('productOpenOnSite')}
                  />
                ) : null}
              </div>
            ) : null}
          </div>

          {!isCompact && hasSpecs ? (
            <OnlinerProductSpecs specifications={product.specifications} />
          ) : null}

          {cardFooter ? (
            <div className="onliner-product-preview__footer">{cardFooter}</div>
          ) : null}
        </>
      ) : null}
    </div>
  ) : null

  return (
    <div className="onliner-product-preview-stack" aria-live="polite">
      {showCompatibilityIssue ? (
        <div className="onliner-product-issue" role="alert">
          {categoryMismatchMessage}
        </div>
      ) : null}

      {showCompatibilityNotice ? (
        <div className="onliner-product-warning" role="status">
          {compatibilityNoticeMessage}
        </div>
      ) : null}

      {showCompatibilityInfo ? (
        <div className="onliner-product-info" role="status">
          {compatibilityInfoMessage}
        </div>
      ) : null}

      {previewCard && trailingOutside ? (
        <div className="build-field-row">
          <div className="build-field-row__inputs">{previewCard}</div>
          {trailingOutside}
        </div>
      ) : (
        previewCard
      )}
    </div>
  )
}