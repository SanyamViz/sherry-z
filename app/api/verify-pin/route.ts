import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const pin = String(body?.pin ?? '')
  const ok = pin !== '' && pin === process.env.STAFF_PIN
  return NextResponse.json({ ok })
}
