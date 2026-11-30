import type { BuildFormCategoryId } from './buildUrlState'
import { BUILD_FORM_LEFT, BUILD_FORM_RIGHT } from '../components/buildForm/buildFormConfig'

export const BUILD_ALL_CATEGORY_IDS: BuildFormCategoryId[] = [
  ...BUILD_FORM_LEFT.map((c) => c.id),
  ...BUILD_FORM_RIGHT.map((c) => c.id),
]