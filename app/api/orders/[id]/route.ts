import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { expireStaleOrders } from '@/lib/orders'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await expireStaleOrders()
  const supabase = createAdminClient()
  const { data, error } = await supabase.from('orders').select('order_no, table_no, status, items, total, parent_order_id, created_at, cancel_reason').eq('id', id).single()
  if (error || !data) return NextResponse.json({ error: 'not found' }, { status: 404 })

  let parentOrderNo: number | null = null
  if (data.parent_order_id) {
    const { data: parent } = await supabase.from('orders').select('order_no').eq('id', data.parent_order_id).single()
    if (parent) parentOrderNo = parent.order_no
  }

  let wifi: { name: string; password: string } | null = null
  const showWifi = ['paid', 'ready', 'served'].includes(data.status)
  if (showWifi) {
    const { data: settings, error: settingsError } = await supabase.from('settings').select('key, value').in('key', ['wifi_name', 'wifi_password'])
    if (settingsError) return NextResponse.json({ error: settingsError.message, code: settingsError.code }, { status: 500 })
    const settingsMap = Object.fromEntries((settings ?? []).map((s) => [s.key, s.value]))
    if (settingsMap.wifi_name) {
      wifi = { name: settingsMap.wifi_name, password: settingsMap.wifi_password ?? '' }
    }
  }

  return NextResponse.json({ ...data, parent_order_no: parentOrderNo, wifi })
}
