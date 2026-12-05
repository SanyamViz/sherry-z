import type { MenuItem } from '@/lib/types'

export function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/\s+/g, '-')
}

export function getDishImage(item: { photo_url?: string | null; category?: string }) {
  if (item.photo_url) return item.photo_url
  if (item.category) return `/menu/categories/${slug(item.category)}.webp`
  return ''
}
