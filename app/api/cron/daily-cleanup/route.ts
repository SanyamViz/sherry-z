import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-admin'
import { pendingExpiryMs } from '@/lib/config'

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const now = new Date()
  const expiryThreshold = new Date(now.getTime() - pendingExpiryMs()).toISOString()
  const twelveHoursAgo = new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString()

  const { error: pendingError, count: expiredCount } = await supabase
    .from('orders')
    .update({ status: 'cancelled', cancel_reason: 'expired' }, { count: 'exact' })
    .eq('status', 'pending')
    .lt('created_at', expiryThreshold)

  if (pendingError) return NextResponse.json({ error: pendingError.message, code: pendingError.code }, { status: 500 })

  const { error: paidError, count: servedCount } = await supabase
    .from('orders')
    .update({ status: 'served', served_at: new Date().toISOString() }, { count: 'exact' })
    .in('status', ['paid', 'ready'])
    .lt('created_at', twelveHoursAgo)

  if (paidError) return NextResponse.json({ error: paidError.message, code: paidError.code }, { status: 500 })

  return NextResponse.json({ expired: expiredCount ?? 0, served: servedCount ?? 0 })
}