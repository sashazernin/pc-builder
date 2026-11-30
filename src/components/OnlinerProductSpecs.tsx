import { useLocale } from '../i18n/LocaleProvider'
import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { normalizeFormFactorSpecDisplayValue } from '../build/extractFormFactorFromSpecifications'
import { parseCaseFanLayoutParsed } from '../build/parseCaseFanLayoutFromSpecText'
import {
  isCaseFanLayoutSpecName,
} from '../build/extractCaseFanLayoutFromSpecifications'
import { CaseFanLayoutBreakdown } from './caseFan/CaseFanLayoutBreakdown'

type OnlinerProductSpecsProps = {
  specifications: OnlinerSpecifications
}

function formatSpecValue(
  specName: string,
  value: string | boolean | null,
  t: (key: 'productSpecYes' | 'productSpecNo' | 'productSpecEmpty') => string,
): string {
  const normalized = normalizeFormFactorSpecDisplayValue(specName, value)
  if (normalized === true) return t('productSpecYes')
  if (normalized === false) return t('productSpecNo')
  if (normalized === null || normalized === '') return t('productSpecEmpty')
  return typeof normalized === 'string' ? normalized : String(normalized)
}

export function OnlinerProductSpecs({ specifications }: OnlinerProductSpecsProps) {
  const { t } = useLocale()

  if (Object.keys(specifications).length === 0) return null

  return (
    <div className="onliner-product-preview__specs">
      {Object.entries(specifications).map(([group, items]) => (
        <section key={group} className="onliner-product-preview__group">
          <h3 className="onliner-product-preview__group-title">{group}</h3>
          <dl className="onliner-product-preview__spec-list">
            {Object.entries(items).map(([name, value]) => {
              const layoutParsed =
                typeof value === 'string' && isCaseFanLayoutSpecName(name)
                  ? parseCaseFanLayoutParsed(value)
                  : null
              return (
                <div key={name} className="onliner-product-preview__spec-block">
                  <div className="onliner-product-preview__spec-row">
                    <dt className="onliner-product-preview__spec-name">{name}</dt>
                    <dd className="onliner-product-preview__spec-value">
                      {formatSpecValue(name, value, t)}
                    </dd>
                  </div>
                  {layoutParsed ? (
                    <CaseFanLayoutBreakdown
                      layout={layoutParsed}
                      className="case-fan-layout-breakdown--in-specs"
                    />
                  ) : null}
                </div>
              )
            })}
          </dl>
        </section>
      ))}
    </div>
  )
}