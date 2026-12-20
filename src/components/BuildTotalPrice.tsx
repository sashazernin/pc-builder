import { useState } from 'react'
import { createPortal } from 'react-dom'
import { FaInfoCircle } from 'react-icons/fa'
import { formatBuildPriceAmount } from '../build/parseOnlinerPrice'
import { useLocale } from '../i18n/LocaleProvider'
import { formatMessage } from '../i18n/messages'
import { useBuildBuildPower } from './buildForm/BuildBuildPowerContext'
import { useBuildProductPrice } from './buildForm/BuildProductPriceContext'
import { useBuildState } from './buildForm/BuildStateContext'
import './BuildTotalPrice.css'

export function BuildTotalPrice() {
  const { t } = useLocale()
  const { totalAmount, pricedPartCount } = useBuildProductPrice()
  const { totalBuildPowerW, recommendedPsuW, contributingPartCount } = useBuildBuildPower()
  const { resetBuild } = useBuildState()
  const [shareCopied, setShareCopied] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)

  const valueLabel =
    pricedPartCount > 0 ? formatBuildPriceAmount(totalAmount) : t('buildTotalEmpty')

  const powerValueLabel =
    contributingPartCount > 0
      ? formatMessage(t('buildPowerWattsValue'), { watts: String(totalBuildPowerW) })
      : t('buildPowerEmpty')

  const recommendedPsuValueLabel =
    contributingPartCount > 0
      ? formatMessage(t('buildPowerWattsValue'), { watts: String(recommendedPsuW) })
      : t('buildPowerEmpty')

  return (
    <div className="build-total-price-panel">
    <div className="build-total-price" aria-live="polite">
      <div className="build-total-price__columns">
        <div className="build-total-price__block">
          <p className="build-total-price__label">{t('buildTotalLabel')}</p>
          <p className="build-total-price__value">{valueLabel}</p>
        </div>
        <div className="build-total-price__block">
          <p className="build-total-price__label">{t('buildPowerConsumptionLabel')}</p>
          <p className="build-total-price__value build-total-price__value--power">{powerValueLabel}</p>
        </div>
        <div className="build-total-price__block">
          <p className="build-total-price__label">{t('buildRecommendedPsuLabel')}</p>
          <p className="build-total-price__value build-total-price__value--power">
            {recommendedPsuValueLabel}
          </p>
        </div>
      </div>
    </div>
    <div className="build-total-price-panel__actions">
      <button
        type="button"
        className="build-total-price-panel__action"
        onClick={() => setResetConfirmOpen(true)}
      >
        {t('buildReset')}
      </button>
      <button
        type="button"
        className="build-total-price-panel__action build-total-price-panel__action--share"
        onClick={async () => {
          const url = window.location.href
          const isTouchDevice = window.matchMedia('(pointer: coarse)').matches
          try {
            if (isTouchDevice && navigator.share) {
              await navigator.share({ url, title: document.title })
              return
            }
            await navigator.clipboard.writeText(url)
            setShareCopied(true)
            window.setTimeout(() => setShareCopied(false), 2000)
          } catch {
            /* пользователь отменил или буфер недоступен */
          }
        }}
      >
        {shareCopied ? t('buildShareCopied') : t('buildShare')}
      </button>
      </div>
      <p className="build-total-price-panel__about">
        <FaInfoCircle className="build-total-price-panel__about-icon" aria-hidden />
        <span>
          {t('buildAboutTextPre')}{' '}
          <a
            className="build-total-price-panel__about-link"
            href="https://catalog.onliner.by"
            target="_blank"
            rel="noreferrer"
          >
            https://catalog.onliner.by
          </a>{' '}
          {t('buildAboutTextPost')}
        </span>
      </p>
      {resetConfirmOpen
        ? createPortal(
            <div
              className="build-reset-confirm"
              role="dialog"
              aria-modal="true"
              aria-label={t('buildResetConfirmTitle')}
              onClick={(e) => {
                if (e.target === e.currentTarget) setResetConfirmOpen(false)
              }}
            >
              <div className="build-reset-confirm__card">
                <p className="build-reset-confirm__title">{t('buildResetConfirmTitle')}</p>
                <p className="build-reset-confirm__text">{t('buildResetConfirmText')}</p>
                <div className="build-reset-confirm__actions">
                  <button
                    type="button"
                    className="build-reset-confirm__btn"
                    onClick={() => {
                      setResetConfirmOpen(false)
                      resetBuild()
                    }}
                  >
                    {t('buildResetConfirmYes')}
                  </button>
                  <button
                    type="button"
                    className="build-reset-confirm__btn build-reset-confirm__btn--cancel"
                    onClick={() => setResetConfirmOpen(false)}
                  >
                    {t('buildResetConfirmCancel')}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}