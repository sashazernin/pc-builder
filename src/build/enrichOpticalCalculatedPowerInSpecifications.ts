import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import {
  CALCULATED_POWER_CONSUMPTION_SPEC_NAME,
  prependCalculatedTdpToTechnicalSpecs,
} from './enrichCalculatedTdpSpecHelpers'
import {
  collectOpticalClassificationText,
  opticalPowerWattsFromSpecifications,
} from './opticalPowerByDriveType'

export type OpticalPowerEnrichHints = {
  url?: string | null
  title?: string | null
}

function isOnlinerOpticalCatalogUrl(url: string): boolean {
  return /catalog\.onliner\.by\/dvd\//i.test(url)
}

function isOpticalByHints(hints?: OpticalPowerEnrichHints): boolean {
  const pageUrl = hints?.url?.trim()
  if (pageUrl && isOnlinerOpticalCatalogUrl(pageUrl)) return true
  const title = hints?.title?.trim().toLowerCase()
  if (!title) return false
  return /\bdvd\b|blu-?ray|bd-r|оптическ|привод|diskette|floppy|дискет/.test(title)
}

export function calculateOpticalPowerWFromSpecifications(
  specifications: OnlinerSpecifications,
  hints?: OpticalPowerEnrichHints,
): number | null {
  const watts = opticalPowerWattsFromSpecifications(specifications, hints?.title ?? null)
  if (watts == null) return null

  if (isOpticalByHints(hints)) return watts

  const text = collectOpticalClassificationText(specifications, hints?.title ?? null)
  if (!/(dvd|blu|\bbd\b|дискет|floppy|bd-)/i.test(text)) return null

  return watts
}

export function enrichOpticalCalculatedPowerInSpecifications(
  specifications: OnlinerSpecifications,
  hints?: OpticalPowerEnrichHints,
): OnlinerSpecifications {
  const powerW = calculateOpticalPowerWFromSpecifications(specifications, hints)
  if (powerW === null) return specifications
  return prependCalculatedTdpToTechnicalSpecs(
    specifications,
    powerW,
    CALCULATED_POWER_CONSUMPTION_SPEC_NAME,
  )
}