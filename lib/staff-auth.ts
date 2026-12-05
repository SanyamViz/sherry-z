import crypto from 'node:crypto'

export function verifyToken(token: string | undefined): boolean {
  if (!token) return false
  const idx = token.lastIndexOf('.')
  if (idx < 0) return false
  const payload = token.slice(0, idx)
  const sig = token.slice(idx + 1)
  const expected = crypto.createHmac('sha256', process.env.SESSION_SECRET!).update(payload).digest('hex')
  if (sig.length !== expected.length) return false
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false
  const exp = Number(payload.split(':')[1])
  return Number.isFinite(exp) && Date.now() < exp
}

export function requireStaff(req: Request): boolean {
  const cookie = req.headers.get('cookie') || ''
  const match = cookie.match(/staff_token=([^;]+)/)
  return verifyToken(match ? decodeURIComponent(match[1]) : undefined)
}
