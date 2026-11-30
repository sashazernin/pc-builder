import { useEffect, useState } from 'react'
import { isOnlinerCatalogUrl } from '../../api/loadOnlinerProduct'
import { validateBuildLinkUrl } from '../../build/validateBuildLink'
import { useLocale } from '../../i18n/LocaleProvider'
import { useOnlinerProduct } from '../../hooks/useOnlinerProduct'
import { hasOnlinerProductContent, OnlinerProductPreview } from '../OnlinerProductPreview'
import { useBuildLightingCompatibility } from './BuildLightingCompatibilityContext'
import { useBuildState } from './BuildStateContext'

export function BuildLightingControllerSection() {
  const { t } = useLocale()
  const { lightingControllerUrl = '', setLightingControllerUrl } = useBuildState()
  const { showLightingControllerField, lightingControllerWarningMessage } =
    useBuildLightingCompatibility()
  const trimmedUrl = lightingControllerUrl.trim()
  const isOnlinerUrl = isOnlinerCatalogUrl(trimmedUrl)
  const { product, loading, error } = useOnlinerProduct(isOnlinerUrl ? trimmedUrl : '')
  const [debouncedUrl, setDebouncedUrl] = useState(trimmedUrl)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedUrl(trimmedUrl), 450)
    return () => window.clearTimeout(timer)
  }, [trimmedUrl])

  const debouncedValidation = validateBuildLinkUrl(debouncedUrl)
  const isExternalLink = debouncedValidation === 'external'
  const onlinerProductLoaded = Boolean(
    !loading && !error && product && hasOnlinerProductContent(product),
  )
  const linkResolved = onlinerProductLoaded || isExternalLink
  const linkOnlyUrl = isExternalLink && trimmedUrl ? trimmedUrl : null
  const showLinkRow = !linkResolved

  if (!showLightingControllerField) return null

  const linkInput = (
    <input
      type="url"
      className="build-field__input"
      placeholder={t('linkPlaceholder')}
      value={lightingControllerUrl}
      onChange={(e) => setLightingControllerUrl(e.target.value)}
      inputMode="url"
      autoComplete="off"
      tabIndex={showLinkRow ? undefined : -1}
    />
  )

  return (
    <div className="build-lighting-controller" aria-label={t('lightingControllerLinkLabel')}>
      {showLinkRow ? (
        <label className="build-field build-lighting-controller__field">
          <span className="build-lighting-controller__label">{t('lightingControllerLinkLabel')}</span>
          {linkInput}
        </label>
      ) : (
        <label className="visually-hidden">
          <span>{t('lightingControllerLinkLabel')}</span>
          {linkInput}
        </label>
      )}
      {lightingControllerWarningMessage ? (
        <div className="onliner-product-warning" role="alert">
          {lightingControllerWarningMessage}
        </div>
      ) : null}
      {trimmedUrl || linkResolved ? (
        <OnlinerProductPreview
          variant="compact"
          product={product}
          loading={isOnlinerUrl ? loading : false}
          error={isOnlinerUrl ? error : null}
          linkOnlyUrl={linkOnlyUrl}
          onClear={linkResolved ? () => setLightingControllerUrl('') : undefined}
        />
      ) : null}
    </div>
  )
}