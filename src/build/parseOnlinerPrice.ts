/**
 * Текст вместо цены («Снят с продажи» и т.п.) — как есть для ошибки в UI.
 * null — цены нет или строка распознана как нормальная цена.
 */
export function getOnlinerPriceUnavailableLabel(price: string | null): string | null {
  if (!price) return null
  const label = price.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
  if (!label) return null
  if (parseOnlinerPriceAmount(label) !== null) return null
  return label
}

/** Строка цены Onlíner → число (BYN) */
export function parseOnlinerPriceAmount(price: string | null): number | null {
  if (!price) return null
  const normalized = price.replace(/\u00a0/g, ' ').trim()
  const withoutPrefix = normalized.replace(/^от\s+/iu, '')
  const match = withoutPrefix.match(/([\d\s]+)[,.](\d{2})\b/)
  if (!match) return null
  const intPart = match[1].replace(/\s/g, '')
  if (!intPart) return null
  const amount = Number.parseFloat(`${intPart}.${match[2]}`)
  return Number.isFinite(amount) ? amount : null
}

export function formatBuildPriceAmount(amount: number): string {
  const [intRaw, frac] = amount.toFixed(2).split('.')
  const intFormatted = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${intFormatted},${frac} BYN`
}