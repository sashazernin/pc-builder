import type { CSSProperties, ElementType, HTMLAttributes, ReactNode } from 'react'
import './SquareScaleContainer.css'

type SquareScaleContainerProps = {
  children: ReactNode
  /** Соотношение сторон внутреннего макета (ширина / высота) */
  contentAspect?: number
  /** Внешняя рамка; по умолчанию квадрат. Совпадает с contentAspect — без пустых полей по краям */
  containerAspect?: number
  className?: string
  style?: CSSProperties
  as?: ElementType
} & Omit<HTMLAttributes<HTMLElement>, 'style' | 'className' | 'children'>

/**
 * Квадратный контейнер: внутренний макет целиком уменьшается, если не влезает,
 * без искажения пропорций и относительных позиций дочерних элементов.
 */
export function SquareScaleContainer({
  children,
  contentAspect = 1,
  containerAspect = 1,
  className,
  style,
  as: Root = 'div',
  ...rest
}: SquareScaleContainerProps) {
  const layoutMatched = containerAspect === contentAspect
  const rootClass = [
    'square-scale-container',
    layoutMatched ? 'square-scale-container--layout-matched' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Root
      className={rootClass}
      style={
        {
          ...style,
          '--content-aspect': contentAspect,
          '--container-aspect': containerAspect,
        } as CSSProperties
      }
      {...rest}
    >
      <div className="square-scale-container__fit">
        <div className="square-scale-container__stage">{children}</div>
      </div>
    </Root>
  )
}