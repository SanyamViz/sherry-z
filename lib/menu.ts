import { supabase } from '@/lib/supabase'
import type { MenuItem, MenuItemInsert } from '@/lib/types'

export type DietFilter = 'all' | 'veg' | 'nonveg'
export type MenuSource = 'supabase' | 'sample'

const UPSELL_CATEGORIES = [
  'side',
  'sides',
  'drink',
  'drinks',
  'beverage',
  'beverages',
  'dessert',
  'desserts',
  'extra',
  'extras',
]

function sampleItems(rows: MenuItemInsert[]): MenuItem[] {
  return rows
    .filter((row) => row.available)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((row, index) => ({
      ...row,
      id: `sample-${index + 1}`,
      description: row.description ?? null,
      photo_url: row.photo_url ?? null,
      allergens: row.allergens ?? [],
      sizes: row.sizes ?? null,
      addons: row.addons ?? null,
      is_bestseller: row.is_bestseller ?? false,
    }))
}

function normalize(row: MenuItem): MenuItem {
  return {
    ...row,
    description: row.description ?? null,
    photo_url: row.photo_url ?? null,
    allergens: Array.isArray(row.allergens) ? row.allergens : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : null,
    addons: Array.isArray(row.addons) ? row.addons : null,
    price: Number(row.price),
    sort_order: Number(row.sort_order),
    is_bestseller: Boolean(row.is_bestseller),
  }
}

export async function fetchAvailableMenu(): Promise<{
  items: MenuItem[]
  source: MenuSource
}> {
  if (!supabase) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Supabase is not configured')
    }
    const { default: sample } = await import('@/data/menu.json')
    return { source: 'sample', items: sampleItems(sample as MenuItemInsert[]) }
  }

  const { data, error } = await supabase
    .from('menu_items')
    .select(
      'id,name,category,description,price,is_veg,photo_url,allergens,sizes,addons,onion_optional,available,sort_order,is_bestseller',
    )
    .eq('available', true)
    .order('sort_order', { ascending: true })

  if (error) throw new Error(error.message)

  return {
    source: 'supabase',
    items: ((data ?? []) as MenuItem[]).map(normalize),
  }
}

export function filterMenu(items: MenuItem[], diet: DietFilter, query: string) {
  const needle = query.trim().toLowerCase()
  return items.filter((item) => {
    if (diet === 'veg' && !item.is_veg) return false
    if (diet === 'nonveg' && item.is_veg) return false
    if (!needle) return true
    const haystack = `${item.name} ${item.description ?? ''}`.toLowerCase()
    return haystack.includes(needle)
  })
}

export function groupMenu(items: MenuItem[]) {
  const order: string[] = []
  const groups = new Map<string, MenuItem[]>()

  for (const item of items) {
    const existing = groups.get(item.category)
    if (existing) {
      existing.push(item)
    } else {
      order.push(item.category)
      groups.set(item.category, [item])
    }
  }

  return order.map((category) => ({
    category,
    items: groups.get(category) ?? [],
  }))
}

export function getCategoriesWithBestsellers(items: MenuItem[]): string[] {
  const hasBestsellers = items.some((item) => item.is_bestseller)
  if (!hasBestsellers) return []
  const bestsellerCategories = new Set<string>()
  for (const item of items) {
    if (item.is_bestseller) bestsellerCategories.add(item.category)
  }
  return Array.from(bestsellerCategories)
}

export function categoryDomId(category: string) {
  const slug = category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `category-${slug || 'menu'}`
}

export function suggestExtras(menu: MenuItem[], cartIds: string[], limit = 3) {
  const taken = new Set(cartIds)
  return menu
    .filter((item) => {
      if (taken.has(item.id) || !item.available) return false
      const category = item.category.toLowerCase()
      return UPSELL_CATEGORIES.some((name) => category.includes(name))
    })
    .slice(0, limit)
}
