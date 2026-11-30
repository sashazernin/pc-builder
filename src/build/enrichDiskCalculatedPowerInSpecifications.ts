import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import {
  CALCULATED_POWER_CONSUMPTION_SPEC_NAME,
  findSpecText,
  prependCalculatedTdpToTechnicalSpecs,
} from './enrichCalculatedTdpSpecHelpers'
import { classifyDiskStorageConnection } from './extractStorageFromSpecifications'

const DISK_FORM_FACTOR_KEYS = new Set(['форм-фактор', 'form factor', 'form-factor'])
const DISK_TYPE_KEYS = new Set(['тип', 'type', 'накопитель', 'тип накопителя'])
const DISK_INTERFACE_KEYS = new Set(['интерфейс', 'interface'])

export type DiskPowerEnrichHints = {
  url?: string | null
  title?: string | null
}

type DiskFormFactorClass = '3.5' | '2.5' | 'm2'

function normalizeText(text: string): string {
  return text.replace(/\u00a0/g, ' ').trim().toLowerCase()
}

function isM2FormFactorText(text: string): boolean {
  const n = normalizeText(text)
  return /\bm\.?\s*2\b/.test(n) || n.includes('m.2') || n === 'm2'
}

function parseDiskFormFactorClass(specifications: OnlinerSpecifications): DiskFormFactorClass | null {
  const formFactor = findSpecText(specifications, DISK_FORM_FACTOR_KEYS)
  if (!formFactor) {
    if (classifyDiskStorageConnection(specifications) === 'm2') return 'm2'
    return null
  }
  const n = normalizeText(formFactor)
  if (isM2FormFactorText(formFactor)) return 'm2'
  if (n.includes('3.5') || n.includes('3,5')) return '3.5'
  if (n.includes('2.5') || n.includes('2,5')) return '2.5'
  return null
}

function isOnlinerDiskCatalogUrl(url: string): boolean {
  return /catalog\.onliner\.by\/(hdd|ssd)\//i.test(url)
}

function isSsdDisk(
  specifications: OnlinerSpecifications,
  hints?: DiskPowerEnrichHints,
): boolean | null {
  const pageUrl = hints?.url?.trim()
  if (pageUrl) {
    if (/\/ssd\//i.test(pageUrl)) return true
    if (/\/hdd\//i.test(pageUrl)) return false
  }

  const typeText = findSpecText(specifications, DISK_TYPE_KEYS)
  if (typeText) {
    const n = normalizeText(typeText)
    if (/ssd|твердотел|solid\s*state|nvme/i.test(n)) return true
    if (/hdd|жестк|hard\s*disk|винчестер/i.test(n)) return false
  }

  const iface = findSpecText(specifications, DISK_INTERFACE_KEYS)
  if (iface) {
    const n = normalizeText(iface)
    if (/nvme|pci\s*express/i.test(n)) return true
    if (/sata/i.test(n) && classifyDiskStorageConnection(specifications) === 'm2') return true
  }

  const title = hints?.title?.trim().toLowerCase()
  if (title) {
    if (/\bssd\b|твердотел|nvme/i.test(title)) return true
    if (/\bhdd\b|жестк|винчестер/i.test(title)) return false
  }

  if (classifyDiskStorageConnection(specifications) === 'm2') return true

  return null
}

function diskPowerWatts(isSsd: boolean, formFactor: DiskFormFactorClass): number | null {
  if (isSsd) {
    if (formFactor === 'm2') return 10
    if (formFactor === '2.5') return 5
    return null
  }
  if (formFactor === '3.5') return 10
  if (formFactor === '2.5') return 5
  return null
}

function shouldCalculateDiskPower(
  specifications: OnlinerSpecifications,
  hints?: DiskPowerEnrichHints,
): boolean {
  const url = hints?.url?.trim()
  if (url && isOnlinerDiskCatalogUrl(url)) return true
  if (parseDiskFormFactorClass(specifications) != null) return true
  if (classifyDiskStorageConnection(specifications) != null) return true
  return false
}

export function calculateDiskPowerWFromSpecifications(
  specifications: OnlinerSpecifications,
  hints?: DiskPowerEnrichHints,
): number | null {
  if (!shouldCalculateDiskPower(specifications, hints)) return null

  const isSsd = isSsdDisk(specifications, hints)
  const formFactor = parseDiskFormFactorClass(specifications)
  if (isSsd == null || formFactor == null) return null

  return diskPowerWatts(isSsd, formFactor)
}

export function enrichDiskCalculatedPowerInSpecifications(
  specifications: OnlinerSpecifications,
  hints?: DiskPowerEnrichHints,
): OnlinerSpecifications {
  const powerW = calculateDiskPowerWFromSpecifications(specifications, hints)
  if (powerW === null) return specifications
  return prependCalculatedTdpToTechnicalSpecs(
    specifications,
    powerW,
    CALCULATED_POWER_CONSUMPTION_SPEC_NAME,
  )
}