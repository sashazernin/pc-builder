import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

type BuildProductPriceContextValue = {
  totalAmount: number
  pricedPartCount: number
  reportRowPrice: (rowKey: string, amount: number | null) => void
}

const BuildProductPriceContext = createContext<BuildProductPriceContextValue | null>(null)

export function buildPriceRowKey(categoryId: string, rowId: string): string {
  return `${categoryId}\0${rowId}`
}

export function BuildProductPriceProvider({ children }: { children: ReactNode }) {
  const amountsRef = useRef(new Map<string, number>())
  const [version, setVersion] = useState(0)

  const reportRowPrice = useCallback((rowKey: string, amount: number | null) => {
    const map = amountsRef.current
    if (amount == null || amount <= 0) map.delete(rowKey)
    else map.set(rowKey, amount)
    setVersion((v) => v + 1)
  }, [])

  const { totalAmount, pricedPartCount } = useMemo(() => {
    void version
    const map = amountsRef.current
    let total = 0
    for (const amount of map.values()) total += amount
    return { totalAmount: total, pricedPartCount: map.size }
  }, [version])

  const value = useMemo(
    () => ({
      totalAmount,
      pricedPartCount,
      reportRowPrice,
    }),
    [totalAmount, pricedPartCount, reportRowPrice],
  )

  return (
    <BuildProductPriceContext.Provider value={value}>{children}</BuildProductPriceContext.Provider>
  )
}

export function useBuildProductPrice() {
  const ctx = useContext(BuildProductPriceContext)
  if (!ctx) throw new Error('useBuildProductPrice must be used within BuildProductPriceProvider')
  return ctx
}