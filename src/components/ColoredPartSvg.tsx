import type { CSSProperties, ReactNode } from 'react'
import './ColoredPartSvg.css'

export const DEFAULT_PART_FILL = '#ffffff'
export const DEFAULT_PART_STROKE = '#000000'

export type ColoredPartSvgProps = {
  /** Сырой SVG из ?raw */
  markup: string
  fillColor?: string
  strokeColor?: string
  className?: string
  children?: ReactNode
}

function withoutSvgDimensions(markup: string): string {
  return markup
    .replace(/\swidth="[^"]*"/gi, '')
    .replace(/\sheight="[^"]*"/gi, '')
}

export function ColoredPartSvg({
  markup,
  fillColor = DEFAULT_PART_FILL,
  strokeColor = DEFAULT_PART_STROKE,
  className,
}: ColoredPartSvgProps) {
  const rootClass = ['pc-part-art', className].filter(Boolean).join(' ')

  const useCustomFill = fillColor !== DEFAULT_PART_FILL
  const useCustomStroke = strokeColor !== DEFAULT_PART_STROKE
  const style =
    useCustomFill || useCustomStroke
      ? ({
          ...(useCustomFill ? { '--pc-part-fill': fillColor } : {}),
          ...(useCustomStroke ? { '--pc-part-stroke': strokeColor } : {}),
        } as CSSProperties)
      : undefined

  return (
    <span
      className={rootClass}
      style={style}
      dangerouslySetInnerHTML={{ __html: withoutSvgDimensions(markup) }}
      aria-hidden
    />
  )
}