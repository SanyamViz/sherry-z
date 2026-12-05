import { NextResponse } from 'next/server'
import crypto from 'node:crypto'

const attempts = new Map<string, { count: number; reset: number }>()

function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

function signToken(exp: number) {
  const secret = process.env.SESSION_SECRET!
  const payload = `staff:${exp}`
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex')
  return `${payload}.${sig}`
}

export function verifyToken(token: string | undefined): boolean {
  if (!token) return false
  const idx = token.lastIndexOf('.')
  if (idx < 0) return false
  const payload = token.slice(0, idx)
  const sig = token.slice(idx + 1)
  const expected = crypto.createHmac('sha256', process.env.SESSION_SECRET!).update(payload).digest('hex')
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false
  const exp = Number(payload.split(':')[1])
  return Number.isFinite(exp) && Date.now() < exp
}

export function requireStaff(req: Request): boolean {
  const cookie = req.headers.get('cookie') || ''
  const match = cookie.match(/staff_token=([^;]+)/)
  return verifyToken(match ? decodeURIComponent(match[1]) : undefined)
}

export async function POST(req: Request) {
  const ip = clientIp(req)
  const now = Date.now()
  const rec = attempts.get(ip)
  if (rec && now < rec.reset && rec.count >= 5) {
    return NextResponse.json({ ok: false }, { status: 429 })
  }
  const body = await req.json().catch(() => ({}))
  const pin = String(body?.pin ?? '')
  if (pin !== '' && pin === process.env.STAFF_PIN) {
    const exp = now + 12 * 60 * 60 * 1000
    const token = signToken(exp)
    const res = NextResponse.json({ ok: true })
    res.cookies.set('staff_token', token, { httpOnly: true, secure: true, sameSite: 'strict', expires: new Date(exp), path: '/' })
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
