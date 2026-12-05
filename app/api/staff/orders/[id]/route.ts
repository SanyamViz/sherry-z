import { NextResponse } from 'next/server'
import { requireStaff, staffAuthErrorResponse } from '@/lib/staff-auth'
import { createAdminClient } from '@/lib/supabase-admin'

const TRANSITIONS: Record<string, string[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['ready', 'cancelled'],
  ready: ['unready', 'served'],
  served: [],
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = staffAuthErrorResponse(requireStaff(req))
  if (denied) return denied
  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const action = body?.action
  const supabase = createAdminClient()
  const { data: order } = await supabase.from('orders').select('status').eq('id', id).single()
  if (!order) return NextResponse.json({ error: 'not found' }, { status: 404 })
  const patch: any = {}
  if (action === 'unready') {
    if (order.status !== 'ready') return NextResponse.json({ error: 'invalid transition' }, { status: 400 })
    patch.status = 'paid'
    patch.ready_at = null
  } else if (!TRANSITIONS[order.status]?.includes(action)) {
    return NextResponse.json({ error: 'invalid transition' }, { status: 400 })
  } else {
    patch.status = action
    if (action === 'paid') patch.paid_at = new Date().toISOString()
    if (action === 'ready') patch.ready_at = new Date().toISOString()
    if (action === 'served') patch.served_at = new Date().toISOString()
  }
  const { error: updateError } = await supabase.from('orders').update(patch).eq('id', id)
  if (updateError) return NextResponse.json({ error: updateError.message, code: updateError.code }, { status: 500 })
  return NextResponse.json({ ok: true })
}
