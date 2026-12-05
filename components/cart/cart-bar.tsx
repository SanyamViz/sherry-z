'use client'

import { formatRupees } from '@/lib/money'
import { useCart } from '@/components/cart/cart-provider'

export function CartBar({ onOpen }: { onOpen: () => void }) {
  const { ready, count, total } = useCart()
  if (!ready || count === 0) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={onOpen}
        className="flex h-14 w-full max-w-lg items-center justify-between rounded-full bg-[var(--primary)] px-5 text-white shadow-[0_10px_30px_rgba(44,74,115,0.35)]"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-xs text-white">
          {count}
        </span>
        <span className="font-medium">View cart</span>
        <span className="font-semibold">{formatRupees(total)}</span>
      </button>
    </div>
  )
}
