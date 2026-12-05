import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { isStaffConfigured } from '@/lib/staff-auth'

const attempts = new Map<string, { count: number; reset: number }>()

function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

function signToken(exp: number) {
  const secret = process.env.SESSION_SECRET!
  const payload = `staff:${exp}`
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex')
  return `${payload}.${sig}`
}

export async function POST(req: Request) {
  if (!isStaffConfigured()) {
    return NextResponse.json({ error: 'server not configured' }, { status: 500 })
  }

  const ip = clientIp(req)
  const now = Date.now()
  const rec = attempts.get(ip)
  if (rec && now < rec.reset && rec.count >= 5) {
    return NextResponse.json({ ok: false }, { status: 429 })
  }

  const body = await req.json().catch(() => ({}))
  const pin = String(body?.pin ?? '')
  const expected = process.env.STAFF_PIN!

  if (pin !== '' && timingSafeEqualString(pin, expected)) {
    const exp = now + 8 * 60 * 60 * 1000
    const token = signToken(exp)
    const res = NextResponse.json({ ok: true })
    res.cookies.set('staff_token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      expires: new Date(exp),
      path: '/',
    })
    attempts.delete(ip)
    return res
  }

  const cur = attempts.get(ip)
  if (!cur || now >= cur.reset) {
    attempts.set(ip, { count: 1, reset: now + 10 * 60 * 1000 })
  } else {
    cur.count += 1
  }
  return NextResponse.json({ ok: false }, { status: 401 })
}