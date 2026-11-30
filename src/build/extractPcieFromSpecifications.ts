import type { OnlinerSpecifications } from '../api/parseOnlinerHtml'

const MOTHERBOARD_PCIE_VERSION_KEYS = new Set([
  'версия pci express',
  'pci express version',
])

const GPU_INTERFACE_KEYS = new Set(['интерфейс', 'interface'])

const MOTHERBOARD_PCIE_X16_COUNT_KEYS = new Set([
  'всего pci express x16',
  'total pci express x16',
])

const MOTHERBOARD_PCIE_X8_COUNT_KEYS = new Set([
  'всего pci express x8',
  'total pci express x8',
])

const MOTHERBOARD_PCIE_X4_COUNT_KEYS = new Set([
  'всего pci express x4',
  'total pci express x4',
])

const MOTHERBOARD_PCIE_X1_COUNT_KEYS = new Set([
  'всего pci express x1',
  'total pci express x1',
])

const PCI_EXTRA_KEYS = new Set(['дополнительные характеристики pci', 'additional pci'])

export type PcieLinkSpec = {
  generation: number
  lanes: number
}

export type MotherboardPcieInfo = {
  generation: number | null
  /** null — поле не указано; 0 — слотов x16 нет */
  x16SlotCount: number | null
  x8SlotCount: number | null
  x4SlotCount: number | null
  x1SlotCount: number | null
  /** Упорядоченный список физических слотов (лучшие — первые) */
  physicalSlots: PcieLinkSpec[]
  /** Уникальные связки из текста (legacy / отладка) */
  slotLinks: PcieLinkSpec[]
}

function normalizeSpecText(value: string): string {
  return value.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
}

function findSpecValues(
  specifications: OnlinerSpecifications,
  keys: Set<string>,
): string[] {
  const values: string[] = []
  for (const items of Object.values(specifications)) {
    for (const [name, value] of Object.entries(items)) {
      if (typeof value !== 'string' || !value.trim()) continue
      if (keys.has(name.trim().toLowerCase())) values.push(value)
    }
  }
  return values
}

function pushUniqueLink(target: PcieLinkSpec[], seen: Set<string>, spec: PcieLinkSpec) {
  const key = `${spec.lanes}:${spec.generation}`
  if (seen.has(key)) return
  seen.add(key)
  target.push(spec)
}

function parseMotherboardSlotCountField(text: string): number | null {
  const normalized = normalizeSpecText(text).toLowerCase()
  if (!normalized) return null
  if (normalized === 'нет' || normalized === 'no' || normalized === '—' || normalized === '-') {
    return 0
  }
  const match = normalized.match(/^(\d+)$/)
  return match ? Number.parseInt(match[1], 10) : null
}

/** «2 x PCIe 4.0 x1 Slots» → две записи {4.0, x1} */
export function expandSlotBatchesFromText(text: string): PcieLinkSpec[] {
  const normalized = normalizeSpecText(text)
  if (!normalized) return []

  const slots: PcieLinkSpec[] = []
  const batchRe =
    /(\d+)\s*x\s*PCI\s*E(?:xpress)?\s*(\d+(?:\.\d+)?)\s*x\s*(\d+)\s*(?:Slot|Slots|слот|слота|слотов)?/gi

  for (const match of normalized.matchAll(batchRe)) {
    const count = Number.parseInt(match[1], 10)
    const generation = Number.parseFloat(match[2])
    const lanes = Number.parseInt(match[3], 10)
    if (!Number.isFinite(count) || count < 1) continue
    if (!Number.isFinite(generation) || !Number.isFinite(lanes)) continue
    for (let i = 0; i < count; i++) {
      slots.push({ generation, lanes })
    }
  }

  return slots
}

/** Все пары поколение + линии в произвольном тексте («PCIe 5.0 x16», «x8 4.0») */
export function parseAllPcieLinksFromText(text: string): PcieLinkSpec[] {
  const normalized = normalizeSpecText(text)
  if (!normalized) return []

  const links: PcieLinkSpec[] = []
  const seen = new Set<string>()

  const genThenLanes = /PCI\s*E(?:xpress)?\s*(\d+(?:\.\d+)?)\s*x\s*(\d+)/gi
  for (const match of normalized.matchAll(genThenLanes)) {
    const generation = Number.parseFloat(match[1])
    const lanes = Number.parseInt(match[2], 10)
    if (Number.isFinite(generation) && Number.isFinite(lanes)) {
      pushUniqueLink(links, seen, { generation, lanes })
    }
  }

  const compactGenLanes = /(\d+(?:\.\d+)?)\s*x\s*(\d+)/gi
  for (const match of normalized.matchAll(compactGenLanes)) {
    const generation = Number.parseFloat(match[1])
    const lanes = Number.parseInt(match[2], 10)
    if (Number.isFinite(generation) && Number.isFinite(lanes)) {
      pushUniqueLink(links, seen, { generation, lanes })
    }
  }

  const lanesThenGen = /x\s*(\d+)\s+(\d+(?:\.\d+)?)/gi
  for (const match of normalized.matchAll(lanesThenGen)) {
    const lanes = Number.parseInt(match[1], 10)
    const generation = Number.parseFloat(match[2])
    if (Number.isFinite(generation) && Number.isFinite(lanes)) {
      pushUniqueLink(links, seen, { generation, lanes })
    }
  }

  return links
}

export function sortSlotsForGpuAssignment(slots: PcieLinkSpec[]): PcieLinkSpec[] {
  return [...slots].sort((a, b) => {
    if (b.lanes !== a.lanes) return b.lanes - a.lanes
    return b.generation - a.generation
  })
}

function buildPhysicalSlotsFromCounts(
  generation: number | null,
  counts: { x16: number | null; x8: number | null; x4: number | null; x1: number | null },
): PcieLinkSpec[] {
  if (generation == null) return []
  const slots: PcieLinkSpec[] = []
  const pushN = (n: number | null, lanes: number) => {
    if (n == null || n <= 0) return
    for (let i = 0; i < n; i++) slots.push({ lanes, generation })
  }
  pushN(counts.x16, 16)
  pushN(counts.x8, 8)
  pushN(counts.x4, 4)
  pushN(counts.x1, 1)
  return sortSlotsForGpuAssignment(slots)
}

function buildMotherboardPhysicalSlots(
  generation: number | null,
  counts: { x16: number | null; x8: number | null; x4: number | null; x1: number | null },
  extraTexts: string[],
): PcieLinkSpec[] {
  const fromExtra: PcieLinkSpec[] = []
  for (const text of extraTexts) {
    fromExtra.push(...expandSlotBatchesFromText(text))
  }
  if (fromExtra.length > 0) {
    return sortSlotsForGpuAssignment(fromExtra)
  }
  return buildPhysicalSlotsFromCounts(generation, counts)
}

/** Поколение: 5.0 из «5.0» или из хвоста «x16 5.0» */
export function parsePcieGeneration(text: string): number | null {
  const normalized = normalizeSpecText(text)
  if (!normalized) return null

  const lone = normalized.match(/^(\d+(?:\.\d+)?)$/)
  if (lone) {
    const version = Number.parseFloat(lone[1])
    return Number.isFinite(version) ? version : null
  }

  const lanesThenGen = normalized.match(/x\s*\d+\s+(\d+(?:\.\d+)?)\s*$/i)
  if (lanesThenGen) {
    const version = Number.parseFloat(lanesThenGen[1])
    return Number.isFinite(version) ? version : null
  }

  const genThenLanes = normalized.match(
    /PCI\s*E(?:xpress)?\s*(\d+(?:\.\d+)?)\s*x\s*\d+/i,
  )
  if (genThenLanes) {
    const version = Number.parseFloat(genThenLanes[1])
    return Number.isFinite(version) ? version : null
  }

  return null
}

/** Видеокарта: «PCI Express x16 5.0» — сначала линии, потом поколение */
export function parseGpuPcieInterface(text: string): PcieLinkSpec | null {
  const normalized = normalizeSpecText(text)
  if (!normalized) return null

  const lanesFirst = normalized.match(/PCI\s*E(?:xpress)?\s*x\s*(\d+)\s+(\d+(?:\.\d+)?)/i)
  if (lanesFirst) {
    const lanes = Number.parseInt(lanesFirst[1], 10)
    const generation = Number.parseFloat(lanesFirst[2])
    if (Number.isFinite(lanes) && Number.isFinite(generation)) {
      return { lanes, generation }
    }
  }

  const genFirst = normalized.match(/PCI\s*E(?:xpress)?\s*(\d+(?:\.\d+)?)\s*x\s*(\d+)/i)
  if (genFirst) {
    const generation = Number.parseFloat(genFirst[1])
    const lanes = Number.parseInt(genFirst[2], 10)
    if (Number.isFinite(lanes) && Number.isFinite(generation)) {
      return { lanes, generation }
    }
  }

  const generation = parsePcieGeneration(normalized)
  const lanesMatch = normalized.match(/x\s*(\d+)/i)
  const lanes = lanesMatch ? Number.parseInt(lanesMatch[1], 10) : null
  if (generation != null && lanes != null && Number.isFinite(lanes)) {
    return { generation, lanes }
  }
  return null
}

export function extractGpuPcieSpec(
  specifications: OnlinerSpecifications,
): PcieLinkSpec | null {
  for (const text of findSpecValues(specifications, GPU_INTERFACE_KEYS)) {
    const spec = parseGpuPcieInterface(text)
    if (spec) return spec
  }
  return null
}

export function extractMotherboardPcieInfo(
  specifications: OnlinerSpecifications,
): MotherboardPcieInfo {
  let generation: number | null = null
  for (const text of findSpecValues(specifications, MOTHERBOARD_PCIE_VERSION_KEYS)) {
    const parsed = parsePcieGeneration(text)
    if (parsed != null) {
      generation = parsed
      break
    }
  }

  let x16SlotCount: number | null = null
  for (const text of findSpecValues(specifications, MOTHERBOARD_PCIE_X16_COUNT_KEYS)) {
    const parsed = parseMotherboardSlotCountField(text)
    if (parsed != null) {
      x16SlotCount = parsed
      break
    }
  }

  let x8SlotCount: number | null = null
  for (const text of findSpecValues(specifications, MOTHERBOARD_PCIE_X8_COUNT_KEYS)) {
    const parsed = parseMotherboardSlotCountField(text)
    if (parsed != null) {
      x8SlotCount = parsed
      break
    }
  }

  let x4SlotCount: number | null = null
  for (const text of findSpecValues(specifications, MOTHERBOARD_PCIE_X4_COUNT_KEYS)) {
    const parsed = parseMotherboardSlotCountField(text)
    if (parsed != null) {
      x4SlotCount = parsed
      break
    }
  }

  let x1SlotCount: number | null = null
  for (const text of findSpecValues(specifications, MOTHERBOARD_PCIE_X1_COUNT_KEYS)) {
    const parsed = parseMotherboardSlotCountField(text)
    if (parsed != null) {
      x1SlotCount = parsed
      break
    }
  }

  const extraTexts = findSpecValues(specifications, PCI_EXTRA_KEYS)
  const slotLinks: PcieLinkSpec[] = []
  for (const text of extraTexts) {
    slotLinks.push(...parseAllPcieLinksFromText(text))
  }

  const physicalSlots = buildMotherboardPhysicalSlots(
    generation,
  { x16: x16SlotCount, x8: x8SlotCount, x4: x4SlotCount, x1: x1SlotCount },
    extraTexts,
  )

  return {
    generation,
    x16SlotCount,
    x8SlotCount,
    x4SlotCount,
    x1SlotCount,
    physicalSlots,
    slotLinks,
  }
}

export function formatPcieGenerationNumber(generation: number): string {
  return Number.isInteger(generation) ? `${generation}.0` : String(generation)
}

export function formatPcieLinkLabel(spec: PcieLinkSpec): string {
  const genLabel = formatPcieGenerationNumber(spec.generation)
  return `PCI Express x${spec.lanes} ${genLabel}`
}

/** Слот для видеокарты по индексу в очереди установки (0 — первая карта) */
export function assignMotherboardSlotToGpu(
  info: MotherboardPcieInfo,
  gpuIndex: number,
): PcieLinkSpec | null {
  if (gpuIndex < 0) return null
  return info.physicalSlots[gpuIndex] ?? null
}

export type GpuMotherboardPcieCompare = {
  generationLowerOnBoard: boolean
  lanesTooWideForBoard: boolean
  boardLink: PcieLinkSpec | null
}

export function compareGpuToAssignedSlot(
  gpu: PcieLinkSpec,
  boardLink: PcieLinkSpec | null,
): GpuMotherboardPcieCompare {
  if (!boardLink) {
    return { generationLowerOnBoard: false, lanesTooWideForBoard: false, boardLink: null }
  }
  return {
    generationLowerOnBoard: gpu.generation > boardLink.generation,
    lanesTooWideForBoard: gpu.lanes > boardLink.lanes,
    boardLink,
  }
}