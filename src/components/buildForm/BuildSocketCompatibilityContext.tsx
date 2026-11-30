import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { CategoryId } from '../../i18n/messages'
import { useBuildHover } from './BuildHoverContext'

type SocketCategory = 'cpu' | 'motherboard'

function isSocketCategory(id: CategoryId): id is SocketCategory {
  return id === 'cpu' || id === 'motherboard'
}

function rowSocketKey(categoryId: SocketCategory, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

type BuildSocketCompatibilityContextValue = {
  reportRowSocket: (categoryId: CategoryId, rowId: string, socket: string | null) => void
  incompatible: boolean
  cpuSocket: string | null
  motherboardSocket: string | null
}

const BuildSocketCompatibilityContext = createContext<BuildSocketCompatibilityContextValue | null>(
  null,
)

function pickSocketFromMap(map: Map<string, string>): string | null {
  if (map.size === 0) return null
  return [...map.values()].pop() ?? null
}

export function BuildSocketCompatibilityProvider({ children }: { children: ReactNode }) {
  const { setSocketMismatchActive } = useBuildHover()
  const cpuSockets = useRef(new Map<string, string>())
  const motherboardSockets = useRef(new Map<string, string>())
  const [version, setVersion] = useState(0)

  const reportRowSocket = useCallback(
    (categoryId: CategoryId, rowId: string, socket: string | null) => {
      if (!isSocketCategory(categoryId)) return
      const key = rowSocketKey(categoryId, rowId)
      const map = categoryId === 'cpu' ? cpuSockets.current : motherboardSockets.current
      if (socket) map.set(key, socket)
      else map.delete(key)
      setVersion((v) => v + 1)
    },
    [],
  )

  const { cpuSocket, motherboardSocket, incompatible } = useMemo(() => {
    void version
    const cpu = pickSocketFromMap(cpuSockets.current)
    const mb = pickSocketFromMap(motherboardSockets.current)
    const clash = Boolean(cpu && mb && cpu !== mb)
    return { cpuSocket: cpu, motherboardSocket: mb, incompatible: clash }
  }, [version])

  useEffect(() => {
    setSocketMismatchActive(incompatible)
  }, [incompatible, setSocketMismatchActive])

  const value = useMemo(
    () => ({
      reportRowSocket,
      incompatible,
      cpuSocket,
      motherboardSocket,
    }),
    [reportRowSocket, incompatible, cpuSocket, motherboardSocket],
  )

  return (
    <BuildSocketCompatibilityContext.Provider value={value}>
      {children}
    </BuildSocketCompatibilityContext.Provider>
  )
}

export function useBuildSocketCompatibility() {
  const ctx = useContext(BuildSocketCompatibilityContext)
  if (!ctx) {
    throw new Error('useBuildSocketCompatibility must be used within BuildSocketCompatibilityProvider')
  }
  return ctx
}

export function useSocketMismatchMessage(
  categoryId: CategoryId,
  productLoaded: boolean,
  categoryMismatch: boolean,
  format: (cpu: string, mb: string) => string,
): string | null {
  const { incompatible, cpuSocket, motherboardSocket } = useBuildSocketCompatibility()
  if (categoryMismatch || !productLoaded || !incompatible) return null
  if (categoryId !== 'cpu' && categoryId !== 'motherboard') return null
  if (!cpuSocket || !motherboardSocket) return null
  return format(cpuSocket, motherboardSocket)
}