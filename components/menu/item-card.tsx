'use client'

import Image from 'next/image'
import { MenuItem } from '@/lib/types'

const TINTS = ['#DCE6F2', '#E3EBF3', '#E6E3F1', '#E0EEEC', '#E9EEF5', '#DDE3F0']

function tintFor(category: string) {
  let h = 0
  for (let i = 0; i < category.length; i++) h = (h * 31 + category.charCodeAt(i)) >>> 0
  return TINTS[h % TINTS.length]
}

export function ItemCard({ item, onAdd, inCart }: { item: MenuItem; onAdd: (item: MenuItem) => void; inCart?: number }) {
  const tint = tintFor(item.category)
  return (
    <button onClick={() => onAdd(item)} className="block w-full min-w-0 rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-2 text-left shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
      <div className="relative aspect-square w-full overflow-hidden rounded-[14px]" style={{ backgroundColor: tint, border: '1px solid rgba(27,36,51,0.04)' }}>
        {item.photo_url ? (
          <Image src={item.photo_url} alt={item.name} fill sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw" className="object-cover" />
        ) : (
          <Image src="/logo.png" alt="" width={64} height={64} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.14] mix-blend-multiply" style={{ width: '40%', height: 'auto' }} />
        )}
        <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--primary)] text-white text-xl">+</span>
        {inCart ? <span className="absolute top-2 right-2 rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs text-white">{inCart}</span> : null}
      </div>
      <span className="mt-2 block px-1 line-clamp-2 text-[15px] font-medium text-[var(--ink)]">{item.name}</span>
      <span className="block px-1 pb-2 text-sm font-semibold text-[var(--primary)]">₹{item.price}</span>
    </button>
  )
}
