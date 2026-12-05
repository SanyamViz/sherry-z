'use client'

import { useState } from 'react'
import { getDishImage } from '@/lib/dish-image'

const TINTS = [
  'var(--primary-soft)',
  'var(--primary-soft-2)',
  'var(--primary-soft-3)',
  'var(--teal-soft)',
  'var(--blue-soft)',
  'var(--purple-soft)',
] as const

const failedUrls = new Set<string>()

function tintFor(category: string) {
  let h = 0
  for (let i = 0; i < category.length; i++) h = (h * 31 + category.charCodeAt(i)) >>> 0
  return TINTS[h % TINTS.length]
}

export function DishImage({ item, className, style }: { item: { photo_url?: string | null; category?: string | null; name?: string }; className?: string; style?: React.CSSProperties }) {
  const src = getDishImage(item)
  const tint = tintFor(item.category || '')
  const [, force] = useState(0)

  if (!src || failedUrls.has(src)) {
    return (
      <div className={className} style={{ ...style, backgroundColor: tint, position: 'relative' }}>
        <img src="/logo-transparent.png" alt="" style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: '40%', height: 'auto', opacity: 0.14 }} />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={item.name || ''}
      className={className}
      style={{ ...style, objectFit: 'cover' }}
      loading="lazy"
      onError={() => {
        failedUrls.add(src)
        force((n) => n + 1)
      }}
    />
  )
}