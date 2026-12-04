'use client'

import { DietDot } from '@/components/menu/diet-dot'
import type { DietFilter } from '@/lib/menu'

const OPTIONS: { id: DietFilter; label: string; veg?: boolean }[] = [
  { id: 'all', label: 'All' },
  { id: 'veg', label: 'Veg', veg: true },
  { id: 'nonveg', label: 'Non-veg', veg: false },
]

export function MenuToolbar({
  query,
  diet,
  onQuery,
  onDiet,
}: {
  query: string
  diet: DietFilter
  onQuery: (query: string) => void
  onDiet: (diet: DietFilter) => void
}) {
  return (
    <div className="space-y-3 px-4 pt-3">
      <label className="block">
        <span className="sr-only">Search the menu</span>
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search the menu"
          className="h-11 w-full rounded-full border border-[#eadccb] bg-white px-4 text-sm text-[#3f2a22] outline-none placeholder:text-[#b39b8b] focus:border-[#c46a45]"
        />
      </label>
      <div className="flex gap-2" role="group" aria-label="Veg or non-veg">
        {OPTIONS.map((option) => {
          const selected = diet === option.id
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onDiet(option.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm ${
                selected
                  ? 'bg-[#3f2a22] text-white'
                  : 'bg-white text-[#3f2a22] ring-1 ring-[#eadccb]'
              }`}
            >
              {option.veg === undefined ? null : <DietDot veg={option.veg} />}
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
