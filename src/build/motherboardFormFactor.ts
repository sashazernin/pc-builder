/** Канонические подписи для сравнения корпус ↔ матплата */
const CANONICAL_BY_NORMALIZED_KEY: Record<string, string> = {
  atx: 'ATX',
  eatx: 'E-ATX',
  'e-atx': 'E-ATX',
  'ee-atx': 'EE-ATX',
  eebatx: 'EE-ATX',
  matx: 'micro-ATX',
  microatx: 'micro-ATX',
  'micro-atx': 'micro-ATX',
  minidtx: 'mini-DTX',
  'mini-dtx': 'mini-DTX',
  miniitx: 'mini-ITX',
  'mini-itx': 'mini-ITX',
  'thin-mini-itx': 'Thin Mini-ITX',
  thinminiitx: 'Thin Mini-ITX',
  'xl-atx': 'XL-ATX',
  xlatx: 'XL-ATX',
  ceb: 'CEB',
  sbc: 'SBC',
  'ssi-eeb': 'SSI EEB',
  ssieeb: 'SSI EEB',
}

function preprocessFormFactorText(raw: string): string {
  let s = raw.replace(/\u00a0/g, ' ').trim()
  if (!s) return ''

  if (/^m\.?\s*atx$/i.test(s) || /^matx$/i.test(s)) return 'micro-ATX'
  if (/^e\.?\s*atx$/i.test(s) || /^eatx$/i.test(s)) return 'E-ATX'
  if (/micro\s*atx/i.test(s)) return 'micro-ATX'
  if (/mini\s*itx|miniitx/i.test(s)) return 'mini-ITX'
  if (/mini\s*dtx|minidtx/i.test(s)) return 'mini-DTX'
  if (/thin\s*mini\s*itx/i.test(s)) return 'Thin Mini-ITX'
  if (/xl\s*atx|xl-atx/i.test(s)) return 'XL-ATX'
  if (/ssi\s*eeb/i.test(s)) return 'SSI EEB'
  if (/ee\s*[-.]?\s*atx/i.test(s)) return 'EE-ATX'

  return s
}

function normalizationKeys(raw: string): string[] {
  const pre = preprocessFormFactorText(raw)
  const lower = pre.toLowerCase()
  const keys = new Set<string>()
  keys.add(lower.replace(/[\s._]+/g, ''))
  keys.add(lower.replace(/\s+/g, '-'))
  keys.add(lower)
  return [...keys]
}

export function canonicalMotherboardFormFactor(raw: string): string | null {
  if (!raw.trim()) return null
  for (const key of normalizationKeys(raw)) {
    const canonical = CANONICAL_BY_NORMALIZED_KEY[key]
    if (canonical) return canonical
  }
  const pre = preprocessFormFactorText(raw)
  return pre || null
}

export function formatMotherboardFormFactorList(factors: string[]): string {
  return factors.join(', ')
}

export function caseSupportsMotherboardFormFactor(
  caseSupported: string[],
  motherboardFormFactor: string,
): boolean {
  const mb = canonicalMotherboardFormFactor(motherboardFormFactor)
  if (!mb) return true
  if (caseSupported.length === 0) return true
  const supported = new Set(
    caseSupported.map((f) => canonicalMotherboardFormFactor(f) ?? f.trim()),
  )
  return supported.has(mb)
}