import { NextResponse } from 'next/server'
import { requireStaff } from '@/lib/staff-auth'
import { createAdminClient } from '@/lib/supabase-admin'

export async function GET(req: Request) {
  if (!requireStaff(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const url = new URL(req.url)
  const status = url.searchParams.get('status') || 'pending'
  const supabase = createAdminClient()
  const { data } = await supabase.from('orders').select('*').eq('status', status).order('created_at', { ascending: false })
  return NextResponse.json(data ?? [])
}
