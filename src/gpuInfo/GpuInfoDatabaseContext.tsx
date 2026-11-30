import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { loadGpuInfoDatabase } from './loadGpuInfoDatabase'
import { lookupGpuInDatabase } from './lookupGpuInDatabase'
import type { GpuInfoRecord } from './gpuInfoTypes'

export type GpuInfoDatabaseStatus = 'loading' | 'ready' | 'error'

type GpuInfoDatabaseContextValue = {
  status: GpuInfoDatabaseStatus
  entryCount: number
  errorMessage: string | null
  lookupByChipOrGpuName: (name: string) => GpuInfoRecord | null
}

const GpuInfoDatabaseContext = createContext<GpuInfoDatabaseContextValue | null>(null)

export function GpuInfoDatabaseProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<GpuInfoRecord[]>([])
  const [status, setStatus] = useState<GpuInfoDatabaseStatus>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    void loadGpuInfoDatabase()
      .then((list) => {
        if (cancelled) return
        setEntries(list)
        setStatus('ready')
        setErrorMessage(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setEntries([])
        setStatus('error')
        setErrorMessage(err instanceof Error ? err.message : 'load failed')
      })

    return () => {
      cancelled = true
    }
  }, [])

  const lookupByChipOrGpuName = useCallback(
    (name: string) => lookupGpuInDatabase(entries, name),
    [entries],
  )

  const value = useMemo(
    () => ({
      status,
      entryCount: entries.length,
      errorMessage,
      lookupByChipOrGpuName,
    }),
    [status, entries.length, errorMessage, lookupByChipOrGpuName],
  )

  return (
    <GpuInfoDatabaseContext.Provider value={value}>{children}</GpuInfoDatabaseContext.Provider>
  )
}

export function useGpuInfoDatabase() {
  const ctx = useContext(GpuInfoDatabaseContext)
  if (!ctx) {
    throw new Error('useGpuInfoDatabase must be used within GpuInfoDatabaseProvider')
  }
  return ctx
}