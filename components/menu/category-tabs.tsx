'use client'

import { categoryDomId } from '@/lib/menu'

export function CategoryTabs({
  categories,
  active,
  onSelect,
}: {
  categories: string[]
  active: string
  onSelect: (category: string) => void
}) {
  if (categories.length === 0) return null

  return (
    <div className="sticky top-0 z-20 py-2" style={{ paddingTop: 'calc(8px + env(safe-area-inset-top))' }}>
      <div className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-4">
        {categories.map((category) => {
          const selected = category === active
          return (
            <button
              key={category}
              id={`tab-${categoryDomId(category)}`}
              type="button"
              aria-current={selected ? 'true' : undefined}
              onClick={() => onSelect(category)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm shadow-[0_1px_4px_rgba(27,36,51,0.08)] ${
                selected
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-[var(--card)] text-[var(--ink)] border border-[var(--line)]'
              }`}
            >
              {category}
            </button>
          )
        })}
      </div>
    </div>
  )
}
