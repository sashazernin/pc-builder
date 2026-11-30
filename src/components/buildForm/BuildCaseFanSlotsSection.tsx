import { useLayoutEffect, useMemo } from 'react'
import {
  buildCaseFanLayoutSlots,
  occupiedSlotIndicesFromLayout,
} from '../../build/buildCaseFanLayoutSlots'
import {
  caseFanBaseSlotIndex,
  caseFanBaseSlotIndexFromLayout,
  caseFanRowSlotWeight,
  countCaseFanUserAdded,
} from '../../build/caseFanRowState'
import { formatMessage } from '../../i18n/messages'
import { useLocale } from '../../i18n/LocaleProvider'
import { CaseFanLayoutBreakdown } from '../caseFan/CaseFanLayoutBreakdown'
import { useBuildCaseFanSlots } from './BuildCaseFanSlotsContext'
import { BuildLightingControllerSection } from './BuildLightingControllerSection'
import { BuildLinkField } from './BuildLinkField'
import { useBuildState } from './BuildStateContext'

export function BuildCaseFanSlotsSection() {
  const { t } = useLocale()
  const { counts, caseFanLayoutParsed } = useBuildCaseFanSlots()
  const {
    caseFanRows,
    updateCaseFanRowValue,
    updateCaseFanRowQuantity,
    addCaseFanRow,
    removeCaseFanRow,
    ensureInitialCaseFanRow,
    clampCaseFanRowsForEmptySlots,
    countCaseFanSlotsUsed,
  } = useBuildState()

  const emptySlots = counts?.effectiveEmptySlots ?? counts?.emptySlots ?? 0

  useLayoutEffect(() => {
    if (!counts) return
    ensureInitialCaseFanRow()
    clampCaseFanRowsForEmptySlots(emptySlots)
  }, [counts, emptySlots, ensureInitialCaseFanRow, clampCaseFanRowsForEmptySlots])

  const slotsUsed = useMemo(() => countCaseFanSlotsUsed(caseFanRows), [caseFanRows, countCaseFanSlotsUsed])
  const userAddedCount = useMemo(
    () => countCaseFanUserAdded(caseFanRows),
    [caseFanRows],
  )

  if (!counts) return null

  const installedCount = counts.installedCount
  const coolerOccupiedSlots = counts.coolerOccupiedSlots ?? 0
  const caseFanSlotOffset = installedCount + coolerOccupiedSlots
  const layoutSlotCount = caseFanLayoutParsed
    ? buildCaseFanLayoutSlots(caseFanLayoutParsed).length
    : 0
  const occupiedFromLayout = caseFanLayoutParsed
    ? occupiedSlotIndicesFromLayout(caseFanLayoutParsed)
    : null
  const slotsRemaining = Math.max(0, emptySlots - slotsUsed)
  const canAddRow = slotsRemaining > 0
  const summaryAvailable = String(counts.totalSlots)
  const summaryInstalled = String(installedCount + userAddedCount)

  return (
    <div className="build-case-fan-slots" aria-label={t('caseFanSlotLinkLabel')}>
      <h3 className="build-case-fan-slots__title">{t('caseFanSlotsSectionTitle')}</h3>
      {caseFanLayoutParsed ? (
        <CaseFanLayoutBreakdown
          layout={caseFanLayoutParsed}
          summaryAvailable={summaryAvailable}
          summaryInstalled={summaryInstalled}
        />
      ) : (
        <div className="build-field-row build-case-fan-slots__installed">
          <div
            className="build-field build-field-row__inputs build-case-fan-slots__badge"
            role="status"
          >
            <span className="build-field__input build-case-fan-slots__badge-text">
              {formatMessage(t('caseFanSlotsSummary'), {
                available: summaryAvailable,
                installed: summaryInstalled,
              })}
            </span>
          </div>
        </div>
      )}

      {caseFanRows.map((row, index) => {
        const rowUsesSlot = Boolean(row.value.trim())
        const rowWeight = caseFanRowSlotWeight(row)
        const maxQuantity = rowUsesSlot ? Math.max(1, emptySlots - (slotsUsed - rowWeight)) : 1

        return (
          <BuildLinkField
            key={row.id}
            categoryId="caseFan"
            rowId={row.id}
            value={row.value}
            onChange={(value) => updateCaseFanRowValue(row.id, value)}
            onClear={() => updateCaseFanRowValue(row.id, '')}
            onRemove={() => removeCaseFanRow(row.id)}
            showRemove={caseFanRows.length > 1 && index > 0}
            affectsScene={false}
            linkPlaceholder={t('caseFanSlotLinkLabel')}
            caseFanSlotIndex={
              caseFanLayoutParsed && occupiedFromLayout && layoutSlotCount > 0
                ? caseFanBaseSlotIndexFromLayout(
                    caseFanRows,
                    index,
                    occupiedFromLayout,
                    layoutSlotCount,
                  )
                : caseFanBaseSlotIndex(caseFanRows, index, caseFanSlotOffset)
            }
            caseFanQuantity={row.quantity}
            caseFanQuantityMax={maxQuantity}
            onCaseFanQuantityChange={(qty) => updateCaseFanRowQuantity(row.id, qty)}
          />
        )
      })}

      {canAddRow ? (
        <button
          type="button"
          className="build-case-fan-slots__add"
          onClick={() => addCaseFanRow()}
        >
          <span className="build-case-fan-slots__add-icon" aria-hidden>
            +
          </span>
          {t('addCaseFan')}
        </button>
      ) : null}

      <BuildLightingControllerSection />
    </div>
  )
}