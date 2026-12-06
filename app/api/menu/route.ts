import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { unstable_noStore } from 'next/cache'

export async function GET() {
  unstable_noStore()
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('menu_items')
    .select(
      'id,name,category,description,price,is_veg,photo_url,allergens,sizes,addons,onion_optional,available,sort_order,is_bestseller',
    )
    .eq('available', true)
    .order('sort_order', { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: 500 })
  }

  const normalize = (row: any) => ({
    ...row,
    description: row.description ?? null,
    photo_url: row.photo_url ?? null,
    allergens: Array.isArray(row.allergens) ? row.allergens : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : null,
    addons: Array.isArray(row.addons) ? row.addons : null,
    price: Number(row.price),
    sort_order: Number(row.sort_order),
    is_bestseller: Boolean(row.is_bestseller),
  })

  return NextResponse.json({
    source: 'supabase',
    items: ((data ?? []) as any[]).map(normalize),
  }, {
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=60',
    },
  })
}