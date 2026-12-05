import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-admin'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = createAdminClient()
  const { data, error } = await supabase.from('orders').select('order_no, table_no, status, items, total, parent_order_id, created_at').eq('id', id).single()
  if (error || !data) return NextResponse.json({ error: 'not found' }, { status: 404 })

  let parentOrderNo: number | null = null
  if (data.parent_order_id) {
    const { data: parent } = await supabase.from('orders').select('order_no').eq('id', data.parent_order_id).single()
    if (parent) parentOrderNo = parent.order_no
  }

  return NextResponse.json({ ...data, parent_order_no: parentOrderNo })
}
