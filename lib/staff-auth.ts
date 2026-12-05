import crypto from 'node:crypto'

export type StaffAuthResult = 'ok' | 'unauthorized' | 'misconfigured'

function staffConfig(): { pin: string; secret: string } | null {
  const pin = process.env.STAFF_PIN
  const secret = process.env.SESSION_SECRET
  if (!pin || !secret) return null
  return { pin, secret }
}

export function isStaffConfigured(): boolean {
  return staffConfig() !== null
}

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export function verifyToken(token: string | undefined): boolean {
  const cfg = staffConfig()
  if (!cfg) return false
  if (!token) return false
  const idx = token.lastIndexOf('.')
  if (idx < 0) return false
  const payload = token.slice(0, idx)
  const sig = token.slice(idx + 1)
  const expected = crypto.createHmac('sha256', cfg.secret).update(payload).digest('hex')
  if (!timingSafeEqualString(sig, expected)) return false
  const exp = Number(payload.split(':')[1])
  return Number.isFinite(exp) && Date.now() < exp
}

export function requireStaff(req: Request): StaffAuthResult {
  if (!staffConfig()) return 'misconfigured'
  const cookie = req.headers.get('cookie') || ''
  const match = cookie.match(/(?:^|;\s*)staff_token=([^;]+)/)
  const token = match ? decodeURIComponent(match[1]) : undefined
  return verifyToken(token) ? 'ok' : 'unauthorized'
}

export function staffAuthErrorResponse(result: StaffAuthResult): Response | null {
  if (result === 'misconfigured') {
    return Response.json({ error: 'server not configured' }, { status: 500 })
  }
  if (result === 'unauthorized') {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }
  return null
}