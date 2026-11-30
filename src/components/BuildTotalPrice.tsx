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
    <button type="button" className="build-total-price-panel__reset" onClick={resetBuild}>
      {t('buildReset')}
    </button>
    </div>
  )
}