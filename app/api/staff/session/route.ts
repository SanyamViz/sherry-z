import { NextResponse } from 'next/server'
import { requireStaff, staffAuthErrorResponse } from '@/lib/staff-auth'

export async function GET(req: Request) {
  const denied = staffAuthErrorResponse(requireStaff(req))
  if (denied) return denied
  return NextResponse.json({ ok: true })
}