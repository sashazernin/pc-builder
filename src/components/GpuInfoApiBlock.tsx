import type { GpuInfoRecord } from '../gpuInfo/gpuInfoTypes'
import './GpuInfoApiBlock.css'

type GpuInfoApiBlockProps = {
  chipName: string
  match: GpuInfoRecord | null
  databaseStatus: 'loading' | 'ready' | 'error'
  databaseError: string | null
  entryCount: number
  className?: string
}

function formatGpuInfoValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'boolean') return value ? 'да' : 'нет'
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value === 'string') return value.trim() || '—'
  if (Array.isArray(value)) return value.map((item) => formatGpuInfoValue(item)).join(', ')
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export function GpuInfoApiBlock({
  chipName,
  match,
  databaseStatus,
  databaseError,
  entryCount,
  className,
}: GpuInfoApiBlockProps) {
  return (
    <section
      className={['gpu-info-api-block', className].filter(Boolean).join(' ')}
      aria-label="Данные gpu-info-api"
    >
      <h3 className="gpu-info-api-block__title">gpu-info-api (voidful)</h3>
      <p className="gpu-info-api-block__chip">
        Графический процессор (Onlíner): <strong>{chipName}</strong>
      </p>

      {databaseStatus === 'loading' ? (
        <p className="gpu-info-api-block__status">Загрузка базы видеокарт…</p>
      ) : null}

      {databaseStatus === 'error' ? (
        <p className="gpu-info-api-block__status gpu-info-api-block__status--error">
          Не удалось загрузить базу: {databaseError ?? 'ошибка'}
        </p>
      ) : null}

      {databaseStatus === 'ready' && !match ? (
        <p className="gpu-info-api-block__status">
          Совпадений в базе ({entryCount} записей) не найдено.
        </p>
      ) : null}

      {databaseStatus === 'ready' && match ? (
        <dl className="gpu-info-api-block__spec-list">
          {Object.entries(match).map(([name, value]) => (
            <div key={name} className="gpu-info-api-block__spec-row">
              <dt className="gpu-info-api-block__spec-name">{name}</dt>
              <dd className="gpu-info-api-block__spec-value">{formatGpuInfoValue(value)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  )
}