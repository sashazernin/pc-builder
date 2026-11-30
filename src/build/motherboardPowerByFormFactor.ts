/** Расчётное энергопотребление материнской платы (Вт) по каноническому форм-фактору */
const MOTHERBOARD_POWER_W_BY_FORM_FACTOR: Readonly<Record<string, number>> = {
  ATX: 70,
  CEB: 150,
  'E-ATX': 100,
  'micro-ATX': 60,
  'mini-ITX': 30,
  'SSI EEB': 150,
  'Thin Mini-ITX': 20,
}

export function motherboardPowerWattsForFormFactor(canonicalFormFactor: string): number | null {
  const key = canonicalFormFactor.trim()
  if (!key) return null
  const watts = MOTHERBOARD_POWER_W_BY_FORM_FACTOR[key]
  return watts != null ? watts : null
}