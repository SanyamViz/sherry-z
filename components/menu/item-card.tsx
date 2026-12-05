'use client'

import { MenuItem } from '@/lib/types'
import { formatRupees } from '@/lib/money'
import { DishImage } from '@/components/menu/dish-image'

export function ItemCard({ item, onAdd, inCart, priority }: { item: MenuItem; onAdd: (item: MenuItem) => void; inCart?: number; priority?: boolean }) {
  return (
    <button data-dish-card onClick={() => onAdd(item)} className="block w-full min-w-0 rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-2 text-left shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
      <DishImage item={item} className="aspect-square w-full rounded-[14px]" />
      <span className="mt-2 block px-1 line-clamp-2 text-[15px] font-medium text-[var(--ink)]">{item.name}</span>
      <span className="block px-1 pb-2 text-sm font-semibold text-[var(--primary)]">{formatRupees(item.price)}</span>
    </button>
  )
}
