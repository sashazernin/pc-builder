import type { BuildCategoryConfig } from './buildFormConfig'
import { BuildCategorySection } from './BuildCategorySection'
import './BuildForm.css'

type BuildFormSidebarProps = {
  categories: BuildCategoryConfig[]
  side: 'left' | 'right'
}

export function BuildFormSidebar({ categories, side }: BuildFormSidebarProps) {
  return (
    <aside className={`build-form build-form--desktop-only build-form--${side}`}>
      {categories.map((category) => (
        <BuildCategorySection key={category.id} config={category} />
      ))}
    </aside>
  )
}