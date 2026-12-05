'use client'

import { useEffect, useState } from 'react'

const PIN = ''

export default function AdminQrPage() {
  const [authed, setAuthed] = useState(false)
  const [pin, setPin] = useState('')
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    if (sessionStorage.getItem('staff-authed') === '1') setAuthed(true)
    setOrigin(window.location.origin)
  }, [])

  if (!authed) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)]">
        <div className="w-72 space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 shadow">
          <h1 className="font-serif text-2xl text-[var(--ink)]">Admin PIN</h1>
          <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)]" />
          <button onClick={async () => { const res = await fetch('/api/verify-pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) }); const data = await res.json(); if (data.ok) { sessionStorage.setItem('staff-authed', '1'); setAuthed(true) } else setPin('') }} className="h-11 w-full rounded-xl bg-[var(--primary)] text-white">Enter</button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-[var(--bg)] p-6 print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <h1 className="font-serif text-2xl text-[var(--ink)]">Table QR codes</h1>
        <button onClick={() => window.print()} className="rounded-full bg-[var(--primary)] px-4 py-2 text-white">Print</button>
      </div>
      <div className="grid grid-cols-3 gap-6 print:grid-cols-3">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
          <div key={n} className="flex flex-col items-center rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 text-center print:border-0">
            <p className="text-lg font-bold text-[var(--ink)]">Table {n}</p>
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`${origin}/t/${n}`)}`}
              alt={`QR for table ${n}`}
              className="my-3 h-40 w-40"
            />
            <p className="text-sm text-[var(--muted)]">Scan to order</p>
          </div>
        ))}
      </div>
    </main>
  )
}
