import { NextResponse } from 'next/server'
import { requireStaff, staffAuthErrorResponse } from '@/lib/staff-auth'
import { createAdminClient } from '@/lib/supabase-admin'

export async function GET(req: Request) {
  const denied = staffAuthErrorResponse(requireStaff(req))
  if (denied) return denied

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('menu_items')
    .select('id,name,category,description,price,is_veg,photo_url,allergens,sizes,addons,onion_optional,available,sort_order,is_bestseller')
    .order('sort_order', { ascending: true })

  if (error) return NextResponse.json({ error: error.message, code: error.code }, { status: 500 })

  return NextResponse.json(data ?? [])
}