import { useId } from 'react'
import { useLocale } from '../../i18n/LocaleProvider'
import type { BuildCategoryConfig } from './buildFormConfig'
import { useBuildHover } from './BuildHoverContext'
import { useBuildState } from './BuildStateContext'
import { BuildCaseFanSlotsSection } from './BuildCaseFanSlotsSection'
import { BuildLinkField } from './BuildLinkField'

type BuildCategorySectionProps = {
  config: BuildCategoryConfig
}

export function BuildCategorySection({ config }: BuildCategorySectionProps) {
  const { t } = useLocale()
  const { formHighlightCategory, setSceneHover, setFormHighlight } = useBuildHover()
  const { getCategoryRows, updateRowValue, addCategoryRow, removeCategoryRow } = useBuildState()
  const titleId = useId()
  const isFormHighlighted = formHighlightCategory === config.id
  const title = t(`categories.${config.id}`)

  const links = getCategoryRows(config.id)
  const rows = config.allowMore ? links : links.slice(0, 1)

  return (
    <section
      className={[
        'build-category',
        isFormHighlighted ? 'build-category--active' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-labelledby={titleId}
    >
      <div
        className="build-category__head"
        onPointerEnter={() => {
          setSceneHover(config.id)
          setFormHighlight(config.id)
        }}
        onPointerLeave={() => {
          setSceneHover(null)
          setFormHighlight(null)
        }}
      >
        <h2
          id={titleId}
          className={[
            'build-category__title',
            isFormHighlighted ? 'build-category__title--highlighted' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {title}
          {config.allowMore ? (
            <button
              type="button"
              className="build-category__add"
              onClick={() => addCategoryRow(config.id)}
              aria-label={t('addLink', { title })}
            >
              +
            </button>
          ) : null}
        </h2>
      </div>

      {rows.map((row, index) => (
        <BuildLinkField
          key={row.id}
          categoryId={config.id}
          rowId={row.id}
          value={row.value}
          onChange={(value) => updateRowValue(config.id, row.id, value)}
          onClear={() => updateRowValue(config.id, row.id, '')}
          onRemove={() => removeCategoryRow(config.id, row.id)}
          showRemove={Boolean(config.allowMore && index > 0)}
          isFirstInCategory={index === 0}
        />
      ))}
      {config.id === 'case' ? <BuildCaseFanSlotsSection /> : null}
    </section>
  )
}