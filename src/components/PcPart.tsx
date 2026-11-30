import type { CSSProperties, ReactNode } from 'react'
import type { CategoryId } from '../i18n/messages'
import { useBuildHover } from './buildForm/BuildHoverContext'

type PcPartProps = {
  label: string
  children: ReactNode
  className?: string
  style?: CSSProperties
  /** Категория в форме — подсветка заголовка при наведении */
  categoryId?: CategoryId
}

export function PcPart({ label, children, className, style, categoryId }: PcPartProps) {
  const {
    sceneHoverCategory,
    setSceneHover,
    setFormHighlight,
    focusCategoryFirstInput,
    categoryHasMismatch,
    categoryHasWarning,
    categoryHasSuccessfulFill,
  } = useBuildHover()
  const isHighlighted = categoryId != null && sceneHoverCategory === categoryId
  const isInvalid = categoryId != null && categoryHasMismatch(categoryId)
  const isWarning =
    categoryId != null && !isInvalid && categoryHasWarning(categoryId)
  const isFilled = categoryId != null && !isInvalid && !isWarning && categoryHasSuccessfulFill(categoryId)

  return (
    <button
      type="button"
      className={[
        'pc-part',
        className,
        isHighlighted ? 'pc-part--highlighted' : '',
        isInvalid ? 'pc-part--invalid' : '',
        isWarning ? 'pc-part--warning' : '',
        isFilled ? 'pc-part--filled' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      aria-label={label}
      onPointerEnter={() => {
        if (categoryId) {
          setSceneHover(categoryId)
          setFormHighlight(categoryId)
        }
      }}
      onPointerLeave={() => {
        setSceneHover(null)
        setFormHighlight(null)
      }}
      onClick={() => {
        if (categoryId) {
          focusCategoryFirstInput(categoryId)
          setSceneHover(categoryId)
          setFormHighlight(categoryId)
        }
      }}
    >
      {children}
    </button>
  )
}