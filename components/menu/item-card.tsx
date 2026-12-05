'use client'

import Image from 'next/image'
import { MenuItem } from '@/lib/types'

const TINTS = ['#DCE6F2', '#E3EBF3', '#E6E3F1', '#E0EEEC', '#E9EEF5', '#DDE3F0']

function tintFor(category: string) {
  let h = 0
  for (let i = 0; i < category.length; i++) h = (h * 31 + category.charCodeAt(i)) >>> 0
  return TINTS[h % TINTS.length]
}

export function ItemCard({ item, onAdd, inCart, priority }: { item: MenuItem; onAdd: (item: MenuItem) => void; inCart?: number; priority?: boolean }) {
  const tint = tintFor(item.category)
  const slug = item.category.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/\s+/g, '-')
  const src = item.photo_url || `/menu/categories/${slug}.webp`
  return (
    <button onClick={() => onAdd(item)} className="block w-full min-w-0 rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-2 text-left shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
      <div className="relative aspect-square w-full overflow-hidden rounded-[14px]" style={{ backgroundColor: tint, border: '1px solid rgba(27,36,51,0.04)' }}>
        <Image src={src} alt={item.name} fill sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw" className="object-cover" loading={priority ? 'eager' : 'lazy'} onError={(e) => { (e.target as any).src = '/logo.png' }} />
      </div>
      <span className="mt-2 block px-1 line-clamp-2 text-[15px] font-medium text-[var(--ink)]">{item.name}</span>
      <span className="block px-1 pb-2 text-sm font-semibold text-[var(--primary)]">₹{item.price}</span>
    </button>
  )
}
