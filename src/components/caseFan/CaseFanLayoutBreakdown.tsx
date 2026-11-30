import type { CaseFanLayoutFanGroup, CaseFanLayoutParsed, CaseFanLayoutZone } from '../../build/caseFanLayoutTypes'
import { useLocale } from '../../i18n/LocaleProvider'
import { formatMessage } from '../../i18n/messages'
import './CaseFanLayoutBreakdown.css'

type CaseFanLayoutBreakdownProps = {
  layout: CaseFanLayoutParsed
  /** Итого слотов / установлено в сборке — в том же блоке */
  summaryAvailable?: string
  summaryInstalled?: string
  className?: string
}

function formatFanGroups(groups: readonly CaseFanLayoutFanGroup[]): string {
  return groups.map((g) => `${g.count}×${g.sizeMm} мм`).join(', ')
}

function formatZoneLine(zone: CaseFanLayoutZone): string {
  const optionsText = zone.options.map((opt) => formatFanGroups(opt)).join(' или ')
  if (!zone.zoneLabel.trim()) return optionsText
  return `${zone.zoneLabel}: ${optionsText}`
}

export function CaseFanLayoutBreakdown({
  layout,
  summaryAvailable,
  summaryInstalled,
  className,
}: CaseFanLayoutBreakdownProps) {
  const { t } = useLocale()

  const hasSummary = summaryAvailable != null && summaryInstalled != null

  return (
    <div className={['case-fan-layout-breakdown', className].filter(Boolean).join(' ')}>
      {hasSummary ? (
        <p className="case-fan-layout-breakdown__summary" role="status">
          {formatMessage(t('caseFanSlotsSummary'), {
            available: summaryAvailable,
            installed: summaryInstalled,
          })}
        </p>
      ) : null}

      <p className="case-fan-layout-breakdown__heading">{t('caseFanAvailableFansTitle')}</p>
      <ul className="case-fan-layout-breakdown__list">
        {layout.available.map((zone, index) => (
          <li key={`avail-${index}-${zone.zoneLabel}`} className="case-fan-layout-breakdown__item">
            {formatZoneLine(zone)}
          </li>
        ))}
      </ul>

      {layout.installed && layout.installed.length > 0 ? (
        <>
          <p className="case-fan-layout-breakdown__heading case-fan-layout-breakdown__heading--sub">
            {t('caseFanInstalledFromLayoutTitle')}
          </p>
          <ul className="case-fan-layout-breakdown__list">
            {layout.installed.map((zone, index) => (
              <li key={`inst-${index}-${zone.zoneLabel}`} className="case-fan-layout-breakdown__item">
                {formatZoneLine(zone)}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  )
}