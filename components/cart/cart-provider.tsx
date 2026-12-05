'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { roundMoney } from '@/lib/money'
import type { CartItem } from '@/lib/types'

const STORAGE_KEY = 'sherryz-cart'

type CartState = {
  ready: boolean
  tableNo: number | null
  items: CartItem[]
  customerName: string
  customerPhone: string
  parentOrderId: string | null
}

type StoredCart = {
  tableNo: number
  items: CartItem[]
  customerName: string
  customerPhone: string
  parentOrderId: string | null
}

type CartContextValue = CartState & {
  count: number
  total: number
  setTableNo: (tableNo: number) => void
  addItem: (item: CartItem) => void
  setQty: (index: number, qty: number) => void
  removeItem: (index: number) => void
  clearCart: () => void
  setCustomerName: (name: string) => void
  setCustomerPhone: (phone: string) => void
  setParentOrderId: (id: string | null) => void
}

const CartContext = createContext<CartContextValue | null>(null)

const initialState: CartState = {
  ready: false,
  tableNo: null,
  items: [],
  customerName: '',
  customerPhone: '',
  parentOrderId: null,
}

function lineSignature(item: CartItem) {
  const addons = item.addons
    .map((addon) => addon.name)
    .sort()
    .join('|')
  return [item.menuItemId, item.size ?? '', addons, item.onion ?? '', item.note ?? ''].join(
    '~',
  )
}

function readStorage(): StoredCart | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredCart>
    if (typeof parsed.tableNo !== 'number' || !Array.isArray(parsed.items)) return null
    return {
      tableNo: parsed.tableNo,
      items: parsed.items,
      customerName: typeof parsed.customerName === 'string' ? parsed.customerName : '',
      customerPhone: typeof parsed.customerPhone === 'string' ? parsed.customerPhone : '',
      parentOrderId: typeof parsed.parentOrderId === 'string' ? parsed.parentOrderId : null,
    }
  } catch {
    return null
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CartState>(initialState)

  const setTableNo = useCallback((tableNo: number) => {
    setState((prev) => {
      if (!prev.ready) {
        const stored = readStorage()
        const sameTable = stored?.tableNo === tableNo
        return {
          ready: true,
          tableNo,
          items: sameTable && stored ? stored.items : [],
          customerName: sameTable && stored ? stored.customerName : '',
          customerPhone: sameTable && stored ? stored.customerPhone : '',
          parentOrderId: sameTable && stored ? stored.parentOrderId : null,
        }
      }
      if (prev.tableNo === tableNo) return prev
      return { ...initialState, ready: true, tableNo }
    })
  }, [])

  const addItem = useCallback((item: CartItem) => {
    setState((prev) => {
      const signature = lineSignature(item)
      const index = prev.items.findIndex((existing) => lineSignature(existing) === signature)
      if (index === -1) return { ...prev, items: [...prev.items, item] }
      const items = prev.items.slice()
      const current = items[index]
      items[index] = { ...current, qty: current.qty + item.qty }
      return { ...prev, items }
    })
  }, [])

  const setQty = useCallback((index: number, qty: number) => {
    setState((prev) => {
      if (qty < 1 || !prev.items[index]) return prev
      const items = prev.items.slice()
      items[index] = { ...items[index], qty }
      return { ...prev, items }
    })
  }, [])

  const removeItem = useCallback((index: number) => {
    setState((prev) => {
      const items = prev.items.filter((_, itemIndex) => itemIndex !== index)
      return { ...prev, items, parentOrderId: items.length === 0 ? null : prev.parentOrderId }
    })
  }, [])

  const clearCart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      items: [],
      customerName: '',
      customerPhone: '',
      parentOrderId: null,
    }))
  }, [])

  const setCustomerName = useCallback((customerName: string) => {
    setState((prev) => ({ ...prev, customerName }))
  }, [])

  const setCustomerPhone = useCallback((customerPhone: string) => {
    setState((prev) => ({ ...prev, customerPhone }))
  }, [])

  const setParentOrderId = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, parentOrderId: id }))
  }, [])

  useEffect(() => {
    if (!state.ready || state.tableNo === null) return
    const stored: StoredCart = {
      tableNo: state.tableNo,
      items: state.items,
      customerName: state.customerName,
      customerPhone: state.customerPhone,
      parentOrderId: state.parentOrderId,
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
  }, [state])

  const count = state.items.reduce((sum, item) => sum + item.qty, 0)
  const total = roundMoney(
    state.items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
  )

  const value = useMemo<CartContextValue>(
    () => ({
      ...state,
      count,
      total,
      setTableNo,
      addItem,
      setQty,
      removeItem,
      clearCart,
      setCustomerName,
      setCustomerPhone,
      setParentOrderId,
    }),
    [
      state,
      count,
      total,
      setTableNo,
      addItem,
      setQty,
      removeItem,
      clearCart,
      setCustomerName,
      setCustomerPhone,
      setParentOrderId,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const value = useContext(CartContext)
  if (!value) throw new Error('useCart must be used within CartProvider')
  return value
}
