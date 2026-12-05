import { NextResponse } from 'next/server'
import { requireStaff, staffAuthErrorResponse } from '@/lib/staff-auth'
import { createAdminClient } from '@/lib/supabase-admin'
import { expireStaleOrders } from '@/lib/orders'

export async function GET(req: Request) {
  const denied = staffAuthErrorResponse(requireStaff(req))
  if (denied) return denied
  await expireStaleOrders()
  const url = new URL(req.url)
  const status = url.searchParams.get('status') || 'pending'
  const supabase = createAdminClient()
  const { data } = await supabase.from('orders').select('*').eq('status', status).order('created_at', { ascending: false })
  const rows = data ?? []

  let parentOrderNo: Record<string, number | null> = {}
  const parentIds = [...new Set(rows.map((o) => o.parent_order_id).filter(Boolean))]
  if (parentIds.length) {
    const { data: parents } = await supabase.from('orders').select('id, order_no').in('id', parentIds)
    parentOrderNo = Object.fromEntries((parents ?? []).map((p) => [p.id, p.order_no]))
  }

  return NextResponse.json(rows.map((o) => ({ ...o, parent_order_no: parentOrderNo[o.parent_order_id ?? ''] ?? null })))
}
