import { NextResponse } from 'next/server'
import { requireStaff, staffAuthErrorResponse } from '@/lib/staff-auth'
import { createAdminClient } from '@/lib/supabase-admin'
import { revalidatePath } from 'next/cache'

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = staffAuthErrorResponse(requireStaff(req))
  if (denied) return denied

  const { id } = await params
  const body = await req.json().catch(() => ({}))

  const allowedFields = ['name', 'price', 'available', 'is_bestseller'] as const
  const patch: Record<string, any> = {}

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      patch[field] = body[field]
    }
  }

  if (patch.name !== undefined) {
    if (typeof patch.name !== 'string' || patch.name.trim().length === 0 || patch.name.trim().length > 60) {
      return NextResponse.json({ error: 'Name must be 1-60 characters' }, { status: 400 })
    }
    patch.name = patch.name.trim()
  }

  if (patch.price !== undefined) {
    const price = Number(patch.price)
    if (!Number.isInteger(price) || price < 0 || price > 5000) {
      return NextResponse.json({ error: 'Price must be an integer between 0 and 5000' }, { status: 400 })
    }
    patch.price = price
  }

  if (patch.available !== undefined) {
    if (typeof patch.available !== 'boolean') {
      return NextResponse.json({ error: 'Available must be a boolean' }, { status: 400 })
    }
  }

  if (patch.is_bestseller !== undefined) {
    if (typeof patch.is_bestseller !== 'boolean') {
      return NextResponse.json({ error: 'Bestseller must be a boolean' }, { status: 400 })
    }
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('menu_items')
    .update(patch)
    .eq('id', id)
    .select('id,name,category,description,price,is_veg,photo_url,allergens,sizes,addons,onion_optional,available,sort_order,is_bestseller')
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }
    return NextResponse.json({ error: error.message, code: error.code }, { status: 500 })
  }

  revalidatePath('/api/menu')

  return NextResponse.json(data)
}