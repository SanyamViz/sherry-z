'use client'

import { useEffect, useState } from 'react'

export default function AdminQrPage() {
  const [status, setStatus] = useState<'loading' | 'authed' | 'pin'>('loading')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [rateLimited, setRateLimited] = useState(false)
  const [siteUrl, setSiteUrl] = useState<string | null>(null)
  const [siteUrlError, setSiteUrlError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/site-url')
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error || 'Failed to load site URL')
        }
        const data = await res.json()
        if (!cancelled) setSiteUrl(data.url)
      })
      .catch((err) => { if (!cancelled) setSiteUrlError(err.message) })
    fetch('/api/staff/session')
      .then((r) => { if (!cancelled) setStatus(r.ok ? 'authed' : 'pin') })
      .catch(() => { if (!cancelled) setStatus('pin') })
    return () => { cancelled = true }
  }, [])

  async function submitPin() {
    const res = await fetch('/api/verify-pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) })
    if (res.status === 429) { setRateLimited(true); return }
    const data = await res.json()
    if (data.ok) setStatus('authed'); else { setPin(''); setPinError('Wrong PIN') }
  }

  async function logout() {
    await fetch('/api/logout', { method: 'POST' })
    setStatus('pin')
  }

  if (status === 'loading') {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-3">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} />
          <div className="h-5 w-5 rounded-full border-4 border-[var(--line)] border-t-[var(--primary)] animate-[spin_1s_linear_infinite]" />
        </div>
      </main>
    )
  }
  if (status === 'pin') {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)]">
        <div className="w-72 space-y-3 rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 shadow">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} className="mx-auto" />
          <h1 className="text-center text-2xl font-semibold text-[var(--ink)]">Admin PIN</h1>
          <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)]" />
          {rateLimited ? <p className="text-sm text-[var(--danger)]">Too many attempts. Try later.</p> : null}
          {pinError ? <p className="text-sm text-[var(--danger)]">{pinError}</p> : null}
          <button onClick={submitPin} className="h-11 w-full rounded-xl bg-[var(--primary)] text-white">Enter</button>
        </div>
      </main>
    )
  }

  if (siteUrlError) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)] p-6">
        <div className="w-full max-w-md rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 text-center shadow">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} className="mx-auto" />
          <h1 className="mt-4 text-xl font-semibold text-[var(--ink)]">Configuration error</h1>
          <p className="mt-3 text-sm text-[var(--danger)]">{siteUrlError}</p>
          <p className="mt-2 text-xs text-[var(--muted)]">Set NEXT_PUBLIC_SITE_URL in Vercel and .env.local (no www, no trailing slash)</p>
        </div>
      </main>
    )
  }

  if (!siteUrl) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-3">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} />
          <div className="h-5 w-5 rounded-full border-4 border-[var(--line)] border-t-[var(--primary)] animate-[spin_1s_linear_infinite]" />
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-[var(--bg)] p-6 print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-3">
          <img src="/logo-transparent.png" alt="" style={{ width: 44 }} />
          <h1 className="font-serif text-2xl text-[var(--ink)]">Table QR codes</h1>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => window.print()} className="rounded-full bg-[var(--primary)] px-4 py-2 text-white">Print</button>
          <button onClick={logout} className="text-sm text-[var(--muted)]">Log out</button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-6 print:grid-cols-3">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => {
          const tableUrl = `${siteUrl}/t/${n}`
          return (
            <div key={n} className="flex flex-col items-center rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 text-center print:border-0">
              <p className="text-lg font-bold text-[var(--ink)]">Table {n}</p>
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(tableUrl)}`}
                alt={`QR for table ${n}`}
                className="my-3 h-40 w-40"
              />
              <p className="text-xs text-[var(--muted)] break-all font-mono">{tableUrl}</p>
              <p className="text-sm text-[var(--muted)]">Scan to order</p>
            </div>
          )
        })}
      </div>
    </main>
  )
}