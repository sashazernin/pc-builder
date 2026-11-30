import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'
import { parseCaseBay525Count } from './extractOpticalBayFromSpecifications'

const OPTICAL_CONNECTION_INTERFACE_KEYS = new Set([
  'интерфейс подключения',
  'connection interface',
])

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

function isUsbCSpecName(specName: string): boolean {
  const n = normalizeSpecName(specName)
  if (n.includes('thunderbolt') && !n.includes('type-c') && !n.includes('usb-c')) return false
  return (
    n.includes('type-c') ||
    n.includes('type c') ||
    n.includes('usb-c') ||
    (n.includes('usb') && n.includes('type') && n.includes('c'))
  )
}

function normalizeInterfaceText(text: string): string {
  return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
}

export function isUsbCConnectionInterface(interfaceText: string): boolean {
  const n = normalizeInterfaceText(interfaceText)
  return n.includes('usb-c') || n.includes('usb c') || n === 'usb-c'
}

export function isIdeConnectionInterface(interfaceText: string): boolean {
  const n = normalizeInterfaceText(interfaceText)
  if (n.includes('sata')) return false
  if (n.includes('usb')) return false
  if (n.includes('scsi')) return false
  if (n === 'ide' || /\bide\b/.test(n) || n.includes('pata')) return true
  if (/\bata\b/.test(n) || n.includes('ata-')) return true
  return false
}

export function extractOpticalConnectionInterface(
  specifications: OnlinerSpecifications,
): string | null {
  return findSpecText(specifications, OPTICAL_CONNECTION_INTERFACE_KEYS)
}

export function extractOpticalUsesUsbC(specifications: OnlinerSpecifications): boolean {
  const text = extractOpticalConnectionInterface(specifications)
  if (!text) return false
  return isUsbCConnectionInterface(text)
}

export function extractOpticalUsesIde(specifications: OnlinerSpecifications): boolean {
  const text = extractOpticalConnectionInterface(specifications)
  if (!text) return false
  return isIdeConnectionInterface(text)
}

/**
 * true — есть хотя бы один USB-C;
 * false — поля USB-C есть, все «нет»/0;
 * null — характеристик Type-C в таблице нет.
 */
export function extractUsbCAvailability(specifications: OnlinerSpecifications): boolean | null {
  let total = 0
  let sawUsbCField = false

  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (!isUsbCSpecName(name)) continue
      if (value === null || value === '') continue
      sawUsbCField = true
      const count = parseCaseBay525Count(value)
      if (count !== null) total += count
    }
  }

  if (!sawUsbCField) return null
  return total > 0
}

export function needsOpticalUsbCAdapterWarning(
  opticalUsesUsbC: boolean,
  caseUsbC: boolean | null,
  motherboardUsbC: boolean | null,
): boolean {
  if (!opticalUsesUsbC) return false
  return !(caseUsbC === true && motherboardUsbC === true)
}