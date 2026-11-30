import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import {
  CALCULATED_POWER_CONSUMPTION_SPEC_NAME,
  prependCalculatedTdpToTechnicalSpecs,
} from './enrichCalculatedTdpSpecHelpers'
import { extractMotherboardFormFactor } from './extractFormFactorFromSpecifications'
import { motherboardPowerWattsForFormFactor } from './motherboardPowerByFormFactor'

export const CALCULATED_MOTHERBOARD_POWER_SPEC_NAME = CALCULATED_POWER_CONSUMPTION_SPEC_NAME

export type MotherboardPowerEnrichHints = {
  url?: string | null
  title?: string | null
}

function isOnlinerMotherboardCatalogUrl(url: string): boolean {
  return /catalog\.onliner\.by\/motherboard\//i.test(url)
}

function isMotherboardByHints(hints?: MotherboardPowerEnrichHints): boolean {
  const pageUrl = hints?.url?.trim()
  if (pageUrl && isOnlinerMotherboardCatalogUrl(pageUrl)) return true
  const title = hints?.title?.trim().toLowerCase()
  if (!title) return false
  return (
    title.includes('материнск') ||
    title.includes('motherboard') ||
    title.includes('mainboard') ||
    title.includes('матплат')
  )
}

function shouldCalculateMotherboardPower(
  specifications: OnlinerSpecifications,
  hints?: MotherboardPowerEnrichHints,
): boolean {
  if (isMotherboardByHints(hints)) return true
  return extractMotherboardFormFactor(specifications) != null
}

export function calculateMotherboardPowerWFromSpecifications(
  specifications: OnlinerSpecifications,
  hints?: MotherboardPowerEnrichHints,
): number | null {
  if (!shouldCalculateMotherboardPower(specifications, hints)) return null

  const formFactor = extractMotherboardFormFactor(specifications)
  if (!formFactor) return null

  return motherboardPowerWattsForFormFactor(formFactor)
}

export function enrichMotherboardCalculatedPowerInSpecifications(
  specifications: OnlinerSpecifications,
  hints?: MotherboardPowerEnrichHints,
): OnlinerSpecifications {
  const powerW = calculateMotherboardPowerWFromSpecifications(specifications, hints)
  if (powerW === null) return specifications
  return prependCalculatedTdpToTechnicalSpecs(
    specifications,
    powerW,
    CALCULATED_POWER_CONSUMPTION_SPEC_NAME,
  )
}