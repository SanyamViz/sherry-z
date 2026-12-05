export function categorySlug(category: string) {
  return category
    .toLowerCase()
    .replace(/['\u2019]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function getDishImage(item: { photo_url?: string | null; category?: string | null }) {
  if (item.photo_url) return item.photo_url
  if (item.category) return `/menu/categories/${categorySlug(item.category)}.webp`
  return ''
}