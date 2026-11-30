import { OnlinerFetchPanel } from '../components/OnlinerFetchPanel'
import './TestPage.css'

export function TestPage() {
  return (
    <main className="test-page">
      <h2 className="test-page__title">Проверка загрузки Onlíner</h2>
      <p className="test-page__hint">
        Dev-only: парсинг цены, изображения и характеристик. Результат также в консоли.
      </p>
      <OnlinerFetchPanel />
    </main>
  )
}