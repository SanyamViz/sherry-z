'use client'

import { DietDot } from '@/components/menu/diet-dot'
import { formatRupees } from '@/lib/money'
import type { MenuItem } from '@/lib/types'

export function ItemCard({
  item,
  onAdd,
}: {
  item: MenuItem
  onAdd: (item: MenuItem) => void
}) {
  const photo = item.photo_url?.trim() ? item.photo_url : null

  return (
    <article className="flex gap-3 rounded-2xl border border-[#eadccb] bg-[#fffdfb] p-3 shadow-sm">
      {photo ? (
        <img
          src={photo}
          alt=""
          className="size-24 shrink-0 rounded-2xl object-cover"
        />
      ) : (
        <div
          className="size-24 shrink-0 rounded-2xl bg-gradient-to-br from-[#f3d7c4] to-[#e7b89a]"
          aria-hidden
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-2">
          <h3 className="min-w-0 flex-1 font-medium leading-snug text-[#3f2a22]">
            {item.name}
          </h3>
          <DietDot veg={item.is_veg} />
          <span className="sr-only">{item.is_veg ? 'Vegetarian' : 'Non-vegetarian'}</span>
        </div>
        {item.allergens.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-1">
            {item.allergens.map((allergen) => (
              <li
                key={allergen}
                className="rounded-full bg-[#f6ebdf] px-2 py-0.5 text-[11px] text-[#7a5b4a]"
              >
                {allergen}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <p className="font-semibold text-[#3f2a22]">{formatRupees(item.price)}</p>
          <button
            type="button"
            onClick={() => onAdd(item)}
            className="rounded-full bg-[#c46a45] px-4 py-1.5 text-sm font-medium text-white active:bg-[#a45536]"
          >
            Add
          </button>
        </div>
      </div>
    </article>
  )
}
