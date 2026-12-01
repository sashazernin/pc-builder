/** Расчётное энергопотребление материнской платы (Вт) по каноническому форм-фактору */
const MOTHERBOARD_POWER_W_BY_FORM_FACTOR: Readonly<Record<string, number>> = {
  'Thin Mini-ITX': 15,
  'mini-ITX': 25,
  'micro-ATX': 30,
  ATX: 40,
  'E-ATX': 55,
  CEB: 70,
  'SSI EEB': 70,
}

export function motherboardPowerWattsForFormFactor(canonicalFormFactor: string): number | null {
  const key = canonicalFormFactor.trim()
  if (!key) return null
  const watts = MOTHERBOARD_POWER_W_BY_FORM_FACTOR[key]
  return watts != null ? watts : null
}