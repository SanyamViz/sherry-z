import { NextResponse } from 'next/server'
import { requireStaff, staffAuthErrorResponse } from '@/lib/staff-auth'
import { getSettings, updateSettings } from '@/lib/settings'

export async function GET(req: Request) {
  const denied = staffAuthErrorResponse(requireStaff(req))
  if (denied) return denied
  try {
    const settings = await getSettings()
    return NextResponse.json(settings)
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed to load settings' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  const denied = staffAuthErrorResponse(requireStaff(req))
  if (denied) return denied
  try {
    const body = await req.json().catch(() => ({}))
    const settings = await updateSettings(body)
    return NextResponse.json(settings)
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed to save settings' }, { status: 400 })
  }
}