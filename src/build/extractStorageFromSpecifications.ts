import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { parseCaseBay525Count } from './extractOpticalBayFromSpecifications'
import { extractOpticalConnectionInterface } from './extractUsbCFromSpecifications'

const MOTHERBOARD_M2_KEYS = new Set(['m.2', 'm2'])
const MOTHERBOARD_SATA_30_KEYS = new Set([
  'sata 3.0',
  'sata iii',
  'sata3',
  'sata 3',
])
const MOTHERBOARD_SATA_20_KEYS = new Set([
  'sata 2.0',
  'sata ii',
  'sata2',
  'sata 2',
])

const DISK_FORM_FACTOR_KEYS = new Set(['форм-фактор', 'form factor', 'form-factor'])
const DISK_INTERFACE_KEYS = new Set(['интерфейс', 'interface'])

export type DiskStorageConnection = 'm2' | 'sata'

function normalizeSpecName(name: string): string {
  return name.replace(/\u00a0/g, ' ').trim().toLowerCase()
}

function findSpecText(specifications: OnlinerSpecifications, keys: Set<string>): string | null {
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (keys.has(normalizeSpecName(name))) return value.trim()
    }
  }
  return null
}

function parsePortCountFromSpecText(text: string): number | null {
  return parseCaseBay525Count(text)
}

export function extractMotherboardM2SlotCount(
  specifications: OnlinerSpecifications,
): number | null {
  const text = findSpecText(specifications, MOTHERBOARD_M2_KEYS)
  if (!text) return null
  return parsePortCountFromSpecText(text)
}

export function extractMotherboardSataPortCount(
  specifications: OnlinerSpecifications,
): number | null {
  const sata30 = findSpecText(specifications, MOTHERBOARD_SATA_30_KEYS)
  const sata20 = findSpecText(specifications, MOTHERBOARD_SATA_20_KEYS)
  if (!sata30 && !sata20) return null
  const count30 = sata30 ? parsePortCountFromSpecText(sata30) : null
  const count20 = sata20 ? parsePortCountFromSpecText(sata20) : null
  if (count30 === null && count20 === null) return null
  return (count30 ?? 0) + (count20 ?? 0)
}

function normalizeDiskSpecText(text: string): string {
  return text.replace(/\u00a0/g, ' ').trim().toLowerCase()
}

function isM2FormFactorText(text: string): boolean {
  const n = normalizeDiskSpecText(text)
  return /\bm\.?\s*2\b/.test(n) || n.includes('m.2') || n === 'm2'
}

export function classifyDiskStorageConnection(
  specifications: OnlinerSpecifications,
): DiskStorageConnection | null {
  const formFactor = findSpecText(specifications, DISK_FORM_FACTOR_KEYS)
  const iface = findSpecText(specifications, DISK_INTERFACE_KEYS)
  const ff = formFactor ? normalizeDiskSpecText(formFactor) : ''
  const ifc = iface ? normalizeDiskSpecText(iface) : ''

  if (formFactor && isM2FormFactorText(formFactor)) return 'm2'
  if (/pci\s*express|nvme/i.test(ifc) && (ff.includes('m.2') || ff.includes('m2'))) return 'm2'

  if (/sata/i.test(ifc)) return 'sata'
  if ((ff.includes('2.5') || ff.includes('3.5') || ff.includes('2,5')) && /sata/i.test(ifc)) {
    return 'sata'
  }

  return null
}

export function extractOpticalUsesSata(specifications: OnlinerSpecifications): boolean {
  const text = extractOpticalConnectionInterface(specifications)
  if (!text) return false
  const n = normalizeDiskSpecText(text)
  if (n.includes('usb') || n.includes('ide') || n.includes('pata')) return false
  return n.includes('sata')
}