import type { BuildFormCategoryId } from '../../build/buildUrlState'

export type BuildCategoryConfig = {
  id: BuildFormCategoryId
  /** Кнопка «+» — ещё одно поле-ссылка */
  allowMore?: boolean
}

export const BUILD_FORM_LEFT: BuildCategoryConfig[] = [
  { id: 'psu' },
  { id: 'cpu' },
  { id: 'ram', allowMore: true },
  { id: 'gpu', allowMore: true },
  { id: 'motherboard' },
]

export const BUILD_FORM_RIGHT: BuildCategoryConfig[] = [
  { id: 'case' },
  { id: 'optical' },
  { id: 'cooler' },
  { id: 'disk', allowMore: true },
]

export const BUILD_FORM_CATEGORIES: BuildCategoryConfig[] = [
  ...BUILD_FORM_LEFT,
  ...BUILD_FORM_RIGHT,
]