import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { expireStaleOrders } from '@/lib/orders'

export async function POST(req: Request) {
  await expireStaleOrders()
  const body = await req.json().catch(() => ({}))
  const table_no = body?.table_no
  console.log('received body.table_no:', table_no)
  const tableNo = Number(table_no)
  if (!Number.isInteger(tableNo) || tableNo < 1 || tableNo > 12) return NextResponse.json({ error: `table_no must be 1-12, got: ${table_no}` }, { status: 400 })
  const customer_name = String(body?.customer_name ?? '').trim()
  const customer_phone = String(body?.customer_phone ?? '').trim()
  const lines = Array.isArray(body?.items) ? body.items : []
  if (!/^\d{10}$/.test(customer_phone)) return NextResponse.json({ error: 'bad phone' }, { status: 400 })
  if (lines.length === 0 || lines.length > 30) return NextResponse.json({ error: 'bad lines' }, { status: 400 })

  const supabase = createAdminClient()
  const idempotency_key = body?.idempotency_key ? String(body.idempotency_key) : null
  if (idempotency_key) {
    const { data: existing } = await supabase.from('orders').select('id, order_no').eq('idempotency_key', idempotency_key).maybeSingle()
    if (existing) return NextResponse.json(existing)
  }

  let parentOrderId: string | null = null
  const rawParent = body?.parentOrderId
  if (typeof rawParent === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawParent)) {
    const { data: parent } = await supabase.from('orders').select('id, table_no, created_at').eq('id', rawParent).maybeSingle()
    if (parent && parent.table_no === tableNo && new Date(parent.created_at) >= new Date(Date.now() - 3 * 60 * 60 * 1000)) {
      parentOrderId = rawParent
    }
  }
  const ids = [...new Set(lines.map((l: any) => l.menuItemId))]
  console.log('incoming menuItemIds:', lines.map((l: any) => l.menuItemId))
  const { data: menu, error: menuError } = await supabase.from('menu_items').select('*').in('id', ids)
  console.log('menu query error:', menuError)
  console.log('menu rows returned:', menu?.length ?? 0)
  if (menuError) return NextResponse.json({ error: 'menu lookup failed', detail: menuError.message, code: menuError.code }, { status: 500 })
  const menuMap = new Map((menu ?? []).map((m: any) => [m.id, m]))

  let total = 0
  const items: any[] = []
  for (const l of lines) {
    const m = menuMap.get(l.menuItemId)
    if (!m) return NextResponse.json({ error: 'item not found', itemName: l.menuItemId, reason: 'not_found' }, { status: 400 })
    if (!m.available) return NextResponse.json({ error: `${m.name} is currently unavailable`, itemName: m.name, reason: 'unavailable' }, { status: 400 })
    const qty = Number(l.qty)
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) return NextResponse.json({ error: 'bad qty' }, { status: 400 })
    let unit = Number(m.price)
    if (Array.isArray(m.sizes) && m.sizes.length > 0) {
      const size = m.sizes.find((s: any) => s.name === l.size)
      if (!size) return NextResponse.json({ error: 'bad size' }, { status: 400 })
      unit = Number(size.price)
    }
    const addons = Array.isArray(l.addons) ? l.addons : []
    const selectedAddons: any[] = []
    for (const a of addons) {
      const wanted = String(typeof a === 'string' ? a : a?.name ?? '').trim()
      const wantedLower = wanted.toLowerCase()
      const ad = (m.addons ?? []).find((x: any) => String(x.name).trim().toLowerCase() === wantedLower)
      if (!ad) {
        console.log('[orders] bad addon', { itemName: m.name, addon: wanted, received: a, menuAddons: m.addons })
        return NextResponse.json({ error: 'bad addon', itemName: m.name, addon: wanted }, { status: 400 })
      }
      unit += Number(ad.price)
      selectedAddons.push({ name: ad.name, price: ad.price })
    }
    const onion = m.onion_optional ? (l.onion === 'without' ? 'without' : 'with') : null
    const note = l.note ? String(l.note).trim() : undefined
    total += unit * qty
    items.push({ menuItemId: m.id, name: m.name, size: m.sizes?.length ? l.size : undefined, addons: selectedAddons, onion, note, qty, unitPrice: unit })
  }

  const { data, error } = await supabase.from('orders').insert({
    table_no: tableNo, customer_name, customer_phone, items, total, status: 'pending', idempotency_key, parent_order_id: parentOrderId,
  }).select('id, order_no').single()
  if (error) return NextResponse.json({ error: error.message, code: error.code }, { status: 500 })
  return NextResponse.json(data)
}
