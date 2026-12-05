'use client'

import { MenuItem } from '@/lib/types'
import { formatRupees } from '@/lib/money'
import { DishImage } from '@/components/menu/dish-image'

export function ItemCard({ item, onAdd, inCart, priority }: { item: MenuItem; onAdd: (item: MenuItem) => void; inCart?: number; priority?: boolean }) {
  return (
    <button data-dish-card onClick={() => onAdd(item)} className="block w-full min-w-0 rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-2 text-left shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
      <div className="relative">
        <DishImage item={item} className="aspect-square w-full rounded-[14px]" />
        {item.is_bestseller && (
          <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-[var(--warn)] text-white text-[10px]">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
          </span>
        )}
      </div>
      <span className="mt-2 block px-1 line-clamp-2 text-[15px] font-medium text-[var(--ink)]">{item.name}</span>
      <span className="block px-1 pb-2 text-sm font-semibold text-[var(--primary)]">{formatRupees(item.price)}</span>
    </button>
  )
}
