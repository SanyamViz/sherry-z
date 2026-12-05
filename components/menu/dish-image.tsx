'use client'

import { useState } from 'react'
import type { MenuItem } from '@/lib/types'
import { getDishImage } from '@/lib/dish-image'

const TINTS = ['#DCE6F2', '#E3EBF3', '#E6E3F1', '#E0EEEC', '#E9EEF5', '#DDE3F0']

function tintFor(category: string) {
  let h = 0
  for (let i = 0; i < category.length; i++) h = (h * 31 + category.charCodeAt(i)) >>> 0
  return TINTS[h % TINTS.length]
}

export function DishImage({ item, className, style }: { item: { photo_url?: string | null; category?: string; name?: string }; className?: string; style?: React.CSSProperties }) {
  const candidates = [item.photo_url, item.category ? getDishImage({ category: item.category }) : ''].filter(Boolean) as string[]
  const [idx, setIdx] = useState(0)
  const failed = idx >= candidates.length
  const tint = tintFor(item.category || '')
  if (failed) {
    return (
      <div className={className} style={{ ...style, backgroundColor: tint, position: 'relative' }}>
        <img src="/logo.png" alt="" style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: '40%', height: 'auto', opacity: 0.14, mixBlendMode: 'multiply' }} />
      </div>
    )
  }
  return (
    <img
      src={candidates[idx]}
      alt={item.name || ''}
      className={className}
      style={{ ...style, objectFit: 'cover' }}
      loading="lazy"
      onError={() => setIdx((i) => i + 1)}
    />
  )
}
