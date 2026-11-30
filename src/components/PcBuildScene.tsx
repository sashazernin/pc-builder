import {
  PartCase,
  PartCooler,
  PartCpu,
  PartGpu,
  PartHdd,
  PartMotherboard,
  PartOptical,
  PartPsu,
  PartRam,
  PartSsd,
} from '../parts/partComponents'
import { useLocale } from '../i18n/LocaleProvider'
import { PcPart } from './PcPart'
import { SquareScaleContainer } from './SquareScaleContainer'
import './PcBuildScene.css'

/** Координатная сетка частей (Figma) */
const SCENE_LAYOUT_ASPECT = 1120 / 820
/** Ниже сетки: меньше пустого поля сверху, низ под выступающие детали */
/** Шире для GPU слева, выше — запас под нижний выступ GPU/HDD */
const SCENE_FRAME_ASPECT = 1200 / 1240

export function PcBuildScene() {
  const { t } = useLocale()

  return (
    <SquareScaleContainer
      className="pc-build-scene"
      contentAspect={SCENE_LAYOUT_ASPECT}
      containerAspect={SCENE_FRAME_ASPECT}
      aria-label={t('sceneLabel')}
    >
      <PcPart label={t('parts.case')} className="pc-part--case" categoryId="case">
        <PartCase />
      </PcPart>

      <PcPart
        label={t('parts.motherboard')}
        className="pc-part--motherboard"
        categoryId="motherboard"
      >
        <PartMotherboard />
      </PcPart>

      <PcPart label={t('parts.cpu')} className="pc-part--cpu" categoryId="cpu">
        <PartCpu />
      </PcPart>

      <PcPart label={t('parts.ram')} className="pc-part--ram" categoryId="ram">
        <PartRam />
      </PcPart>

      <PcPart label={t('parts.psu')} className="pc-part--psu" categoryId="psu">
        <PartPsu />
      </PcPart>

      <PcPart label={t('parts.cooler')} className="pc-part--cooler" categoryId="cooler">
        <PartCooler />
      </PcPart>

      <PcPart label={t('parts.ssd')} className="pc-part--ssd" categoryId="disk">
        <PartSsd />
      </PcPart>

      <PcPart label={t('parts.hdd')} className="pc-part--hdd" categoryId="disk">
        <PartHdd />
      </PcPart>

      <PcPart label={t('parts.gpu')} className="pc-part--gpu" categoryId="gpu">
        <PartGpu />
      </PcPart>

      <PcPart label={t('parts.optical')} className="pc-part--optical" categoryId="optical">
        <PartOptical />
      </PcPart>
    </SquareScaleContainer>
  )
}