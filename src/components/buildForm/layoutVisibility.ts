export const COMPACT_LAYOUT_MQ = '(max-width: 1100px)'

/** Поле в активной для текущей ширины разметке (сайдбар или компакт). */
export function isBuildFieldVisibleForLayout(element: HTMLElement): boolean {
  const compact = window.matchMedia(COMPACT_LAYOUT_MQ).matches
  if (compact) {
    return element.closest('.build-compact-form') != null
  }
  return element.closest('.build-form') != null
}