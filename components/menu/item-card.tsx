'use client'

import Image from 'next/image'
import { MenuItem } from '@/lib/types'

export function ItemCard({ item, onAdd, inCart }: { item: MenuItem; onAdd: (item: MenuItem) => void; inCart?: number }) {
  return (
    <button onClick={() => onAdd(item)} className="block w-full min-w-0 text-left">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--primary-soft)] to-[#F6F9FC]">
        {item.photo_url ? (
          <Image src={item.photo_url} alt={item.name} fill sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw" className="object-cover" />
        ) : (
          <Image src="/logo.png" alt="" fill className="object-contain opacity-25 mix-blend-multiply" />
        )}
        <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--primary)] text-white text-xl">+</span>
        {inCart ? <span className="absolute top-2 right-2 rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs text-white">{inCart}</span> : null}
      </div>
      <span className="mt-2 block line-clamp-2 text-[15px] font-medium text-[var(--ink)]">{item.name}</span>
      <span className="block text-sm font-semibold text-[var(--primary)]">₹{item.price}</span>
    </button>
  )
}
