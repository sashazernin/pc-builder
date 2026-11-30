import { useMemo } from 'react'
import type { OnlinerProductParse } from '../api/parseOnlinerHtml'
import { extractGpuProcessorFromSpecifications } from '../gpuInfo/extractGpuProcessorFromSpecifications'
import { useGpuInfoDatabase } from '../gpuInfo/GpuInfoDatabaseContext'
import { isOnlinerVideocardUrl } from '../gpuInfo/isOnlinerVideocardUrl'
import { GpuInfoApiBlock } from './GpuInfoApiBlock'

type GpuInfoProductSectionProps = {
  product: OnlinerProductParse
  className?: string
}

/** Доп. данные видеокарты из gpu-info-api по полю «Графический процессор». */
export function GpuInfoProductSection({ product, className }: GpuInfoProductSectionProps) {
  const { status, entryCount, errorMessage, lookupByChipOrGpuName } = useGpuInfoDatabase()

  const chipName = useMemo(
    () => extractGpuProcessorFromSpecifications(product.specifications),
    [product],
  )

  const isVideocard = isOnlinerVideocardUrl(product.url)

  const match = useMemo(() => {
    if (!chipName || status !== 'ready') return null
    return lookupByChipOrGpuName(chipName)
  }, [chipName, status, lookupByChipOrGpuName])

  if (!isVideocard || !chipName) return null

  return (
    <GpuInfoApiBlock
      className={className}
      chipName={chipName}
      match={match}
      databaseStatus={status}
      databaseError={errorMessage}
      entryCount={entryCount}
    />
  )
}