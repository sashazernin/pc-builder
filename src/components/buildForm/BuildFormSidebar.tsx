import type { BuildCategoryConfig } from './buildFormConfig'
import { BuildCategorySection } from './BuildCategorySection'
import './BuildForm.css'

type BuildFormSidebarProps = {
  categories: BuildCategoryConfig[]
}

export function BuildFormSidebar({ categories }: BuildFormSidebarProps) {
  return (
    <aside className="build-form">
      {categories.map((category) => (
        <BuildCategorySection key={category.id} config={category} />
      ))}
    </aside>
  )
}