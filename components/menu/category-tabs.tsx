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
    <div className="sticky top-14 z-20 border-b border-[var(--line)] px-4 py-2" style={{ backgroundColor: 'rgba(237,241,245,0.45)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}>
      <div className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories.map((category) => {
          const selected = category === active
          return (
            <button
              key={category}
              id={`tab-${categoryDomId(category)}`}
              type="button"
              aria-current={selected ? 'true' : undefined}
              onClick={() => onSelect(category)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${
                selected
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white text-[var(--ink)] border border-[var(--line)]'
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
