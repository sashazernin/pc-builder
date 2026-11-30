import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { enrichCoolerCalculatedTdpInSpecifications } from './enrichCoolerCalculatedTdpInSpecifications'
import { enrichCoolerCalculatedPowerInSpecifications } from './enrichCoolerCalculatedPowerInSpecifications'
import { enrichDiskCalculatedPowerInSpecifications } from './enrichDiskCalculatedPowerInSpecifications'
import { enrichCpuCalculatedTdpInSpecifications } from './enrichCpuCalculatedTdpInSpecifications'
import { enrichMotherboardCalculatedPowerInSpecifications } from './enrichMotherboardCalculatedPowerInSpecifications'
import { enrichOpticalCalculatedPowerInSpecifications } from './enrichOpticalCalculatedPowerInSpecifications'

type ProductSpecsDisplaySource = {
  specifications: OnlinerSpecifications
  url: string | null
  title: string | null
}

const hints = (product: ProductSpecsDisplaySource) => ({
  url: product.url,
  title: product.title,
})

/** Характеристики для модалки «Информация о товаре» (расчётные поля CPU, кулера, матплаты) */
export function productSpecificationsForDisplay(
  product: ProductSpecsDisplaySource,
): OnlinerSpecifications {
  const afterCpu = enrichCpuCalculatedTdpInSpecifications(product.specifications, hints(product))
  const afterCoolerTdp = enrichCoolerCalculatedTdpInSpecifications(afterCpu, hints(product))
  const afterCooler = enrichCoolerCalculatedPowerInSpecifications(afterCoolerTdp, hints(product))
  const afterMotherboard = enrichMotherboardCalculatedPowerInSpecifications(
    afterCooler,
    hints(product),
  )
  const afterDisk = enrichDiskCalculatedPowerInSpecifications(afterMotherboard, hints(product))
  return enrichOpticalCalculatedPowerInSpecifications(afterDisk, hints(product))
}