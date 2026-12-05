import { NextResponse } from 'next/server'
import { requireStaff } from '@/lib/staff-auth'

export async function GET(req: Request) {
  if (!requireStaff(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  return NextResponse.json({ ok: true })
}
