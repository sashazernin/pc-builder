import { ColoredPartSvg, type ColoredPartSvgProps } from '../components/ColoredPartSvg'
import {
  svgCase,
  svgCooler,
  svgCpu,
  svgGpu,
  svgHdd,
  svgMotherboard,
  svgOptical,
  svgPsu,
  svgRam,
  svgSsd,
} from './partSvgs'

type PartSvgComponentProps = Omit<ColoredPartSvgProps, 'markup'>

function createPartComponent(markup: string) {
  return function PartSvg(props: PartSvgComponentProps) {
    return <ColoredPartSvg markup={markup} {...props} />
  }
}

/** По умолчанию: заливка белая, обводка чёрная */
export const PartCase = createPartComponent(svgCase)
export const PartMotherboard = createPartComponent(svgMotherboard)
export const PartCpu = createPartComponent(svgCpu)
export const PartRam = createPartComponent(svgRam)
export const PartPsu = createPartComponent(svgPsu)
export const PartCooler = createPartComponent(svgCooler)
export const PartSsd = createPartComponent(svgSsd)
export const PartHdd = createPartComponent(svgHdd)
export const PartGpu = createPartComponent(svgGpu)
export const PartOptical = createPartComponent(svgOptical)