/** Канонические обозначения форм-фактора блока питания */
const CANONICAL_BY_KEY: Record<string, string> = {
  atx: 'ATX',
  sfx: 'SFX',
  'sfx-l': 'SFX-L',
  sfxl: 'SFX-L',
  'sfx l': 'SFX-L',
  tfx: 'TFX',
  'flex atx': 'Flex ATX',
  flexatx: 'Flex ATX',
  'flex-atx': 'Flex ATX',
  eps: 'EPS',
}

function preprocessPsuFormFactorText(raw: string): string {
  let s = raw.replace(/\u00a0/g, ' ').trim()
  if (!s) return ''
  if (/^sfx\s*[-]?\s*l$/i.test(s)) return 'SFX-L'
  if (/^flex\s*atx$/i.test(s)) return 'Flex ATX'
  return s
}

function normalizationKeys(raw: string): string[] {
  const pre = preprocessPsuFormFactorText(raw)
  const lower = pre.toLowerCase()
  const keys = new Set<string>()
  keys.add(lower.replace(/[\s._]+/g, ''))
  keys.add(lower.replace(/\s+/g, '-'))
  keys.add(lower)
  keys.add(lower.replace(/\s+/g, ' '))
  return [...keys]
}

export function canonicalPsuFormFactor(raw: string): string | null {
  if (!raw.trim()) return null
  for (const key of normalizationKeys(raw)) {
    const canonical = CANONICAL_BY_KEY[key]
    if (canonical) return canonical
  }
  const pre = preprocessPsuFormFactorText(raw)
  return pre || null
}

export function formatPsuFormFactorList(factors: string[]): string {
  return factors.join(', ')
}

export function caseSupportsPsuFormFactor(
  caseSupported: string[],
  psuFormFactor: string,
): boolean {
  const psu = canonicalPsuFormFactor(psuFormFactor)
  if (!psu) return true
  if (caseSupported.length === 0) return true
  const supported = new Set(
    caseSupported.map((f) => canonicalPsuFormFactor(f) ?? f.trim()),
  )
  return supported.has(psu)
}