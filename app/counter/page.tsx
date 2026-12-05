'use client'

import { useEffect, useRef, useState } from 'react'
import type { Order } from '@/lib/types'
import { formatRupees } from '@/lib/money'

export default function CounterPage() {
  const [status, setStatus] = useState<'loading' | 'authed' | 'pin'>('loading')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [rateLimited, setRateLimited] = useState(false)
  const [orders, setOrders] = useState<Order[]>([])
  const [paid, setPaid] = useState<Order[]>([])
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<number>(0)
  const [failCount, setFailCount] = useState(0)
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null)
  const [highlight, setHighlight] = useState<Set<string>>(new Set())
  const [counterHidden, setCounterHidden] = useState<Set<string>>(new Set())
  const counterHiddenRef = useRef<Set<string>>(new Set())
  const [counterFlight, setCounterFlight] = useState<Set<string>>(new Set())
  const [counterToast, setCounterToast] = useState<{ message: string; kind: 'ok' | 'bad' } | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const soundRef = useRef(soundEnabled)

  counterHiddenRef.current = counterHidden
  soundRef.current = soundEnabled

  useEffect(() => { setSoundEnabled(localStorage.getItem('soundEnabled') === '1') }, [])
  function toggleSound() { const v = !soundEnabled; setSoundEnabled(v); localStorage.setItem('soundEnabled', v ? '1' : '0') }

  async function logout() {
    await fetch('/api/logout', { method: 'POST' })
    setStatus('pin')
  }

  useEffect(() => {
    let cancelled = false
    fetch('/api/staff/session')
      .then((r) => { if (!cancelled) setStatus(r.ok ? 'authed' : 'pin') })
      .catch(() => { if (!cancelled) setStatus('pin') })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (status !== 'authed' || intervalRef.current) return
    let cancelled = false
    async function load() {
      try {
        const [p, pd] = await Promise.all([
          fetch('/api/staff/orders?status=pending'),
          fetch('/api/staff/orders?status=paid'),
        ])
        if (cancelled) return
        if (p.status === 401 || pd.status === 401) { setStatus('pin'); return }
        if (!p.ok || !pd.ok) { setFailCount((c) => c + 1); return }
        setFailCount(0)
        setLastUpdated(Date.now())
        const data = await p.json()
        const visible = data.filter((o: Order) => !counterHiddenRef.current.has(o.id))
        setOrders((prev) => {
          const prevIds = new Set(prev.map((o) => o.id))
          const newIds = visible.filter((o: Order) => !prevIds.has(o.id)).map((o: Order) => o.id)
          if (newIds.length && soundRef.current) {
            try {
              const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
              const osc = ctx.createOscillator(); const gain = ctx.createGain()
              osc.connect(gain); gain.connect(ctx.destination); osc.frequency.value = 660; gain.gain.value = 0.2
              osc.start(); osc.stop(ctx.currentTime + 0.2)
            } catch {}
          }
          if (newIds.length) setHighlight((h) => new Set([...h, ...newIds]))
          setTimeout(() => setHighlight((h) => { const n = new Set(h); newIds.forEach((id: string) => n.delete(id)); return n }), 2000)
          return visible
        })
        counterHiddenRef.current = new Set([...counterHiddenRef.current].filter((id) => data.some((o: Order) => o.id === id)))
        const paidData = await pd.json()
        const today = new Date().toDateString()
        setPaid(paidData.filter((o: Order) => new Date(o.created_at).toDateString() === today))
      } catch { setFailCount((c) => c + 1) }
    }
    load()
    intervalRef.current = setInterval(load, 2000)
    return () => {
      cancelled = true
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
    }
  }, [status])

  useEffect(() => {
    return () => { if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null } }
  }, [])

  useEffect(() => {
    if (!counterToast) return
    const t = setTimeout(() => setCounterToast(null), 4000)
    return () => clearTimeout(t)
  }, [counterToast])

  async function updateStatus(order: Order, action: 'paid' | 'cancelled') {
    setConfirmCancel(null)
    setCounterToast(null)
    setCounterFlight((p) => { const n = new Set(p); n.add(order.id); return n })
    setCounterHidden((p) => { const n = new Set(p); n.add(order.id); return n })
    let statusCode: number | null = null
    try {
      const res = await fetch(`/api/staff/orders/${order.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) })
      if (!res.ok) { statusCode = res.status; throw res }
      setCounterToast({ message: action === 'paid' ? `Order #${order.order_no} marked paid` : `Order #${order.order_no} cancelled`, kind: 'ok' })
    } catch (err) {
      statusCode = statusCode ?? (err instanceof Response ? err.status : null)
      setCounterHidden((p) => { const n = new Set(p); n.delete(order.id); return n })
      setCounterToast({ message: `Could not ${action === 'paid' ? 'mark paid' : 'cancel'} order #${order.order_no}, try again (${statusCode ?? 'network error'})`, kind: 'bad' })
    } finally {
      setCounterFlight((p) => { const n = new Set(p); n.delete(order.id); return n })
    }
  }

  async function submitPin() {
    const res = await fetch('/api/verify-pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) })
    if (res.status === 429) { setRateLimited(true); return }
    const data = await res.json()
    if (data.ok) setStatus('authed'); else { setPin(''); setPinError('Wrong PIN') }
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
        <div className="w-80 space-y-3 rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 shadow">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} className="mx-auto" />
          <h1 className="text-center text-2xl font-semibold text-[var(--ink)]">Counter PIN</h1>
          <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)]" />
          {rateLimited ? <p className="text-sm text-[var(--danger)]">Too many attempts. Try later.</p> : null}
          {pinError ? <p className="text-sm text-[var(--danger)]">{pinError}</p> : null}
          <button onClick={submitPin} className="h-11 w-full rounded-xl bg-[var(--primary)] text-white">Enter</button>
        </div>
      </main>
    )
  }

  const lost = failCount >= 2
  const secs = Math.floor((Date.now() - lastUpdated) / 1000)

  return (
    <main className="min-h-dvh bg-[var(--bg)] p-4 text-[var(--ink)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
        <div className="flex items-center gap-3">
          <img src="/logo-transparent.png" alt="" style={{ width: 44 }} />
          <h1 className="text-xl font-semibold">Counter</h1>
          <a href="/kitchen" className="text-sm text-[var(--primary)]">Kitchen</a>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm ${lost ? 'text-[var(--danger)]' : 'text-[var(--muted)]'}`}>{lost ? 'Connection lost, retrying...' : `Updated ${secs}s ago`}</span>
          <button onClick={toggleSound} className="text-sm text-[var(--muted)]">Sound {soundEnabled ? 'on' : 'off'}</button>
          <button onClick={logout} className="text-sm text-[var(--muted)]">Log out</button>
        </div>
      </header>

      {counterToast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-xl px-4 py-3 text-white shadow-lg ${counterToast.kind === 'bad' ? 'bg-[var(--danger)]' : 'bg-[var(--ok)]'}`}>
          {counterToast.message}
        </div>
      )}

      <div className="mt-4 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section>
          <h2 className="mb-3 text-lg font-semibold">Waiting for payment</h2>
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-10 text-[var(--muted)]">
              <img src="/logo-transparent.png" alt="" style={{ width: 64, opacity: 0.2 }} />
              <p className="mt-3">No orders waiting</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className={`rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-4 ${highlight.has(order.id) ? 'bg-[var(--primary-soft)]' : ''}`} style={{ transition: 'background-color 2s' }}>
                  <div className="flex items-center justify-between">
                    <span className="text-[28px] font-bold text-[var(--primary)]">#{order.order_no ?? order.id.slice(0, 6)}</span>
                    <span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Table {order.table_no}</span>
                    {order.parent_order_no != null && (
                      <span className="rounded-full border border-[var(--line)] bg-[var(--primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--primary)] ml-2">ADD-ON to #{order.parent_order_no}</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[var(--muted)]">{order.customer_name} · {order.customer_phone}</p>
                  <p className="text-xs text-[var(--muted)]">{Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000)} min ago</p>
                  <ul className="mt-3 space-y-1 text-sm">
                    {order.items.map((item, i) => (
                      <li key={i}>
                        {item.qty} × {item.name}
                        <span className="text-[var(--muted)]"> {[item.size, ...item.addons.map((a) => a.name), item.onion === 'without' ? 'Without onion' : null, item.note].filter(Boolean).join(' · ')}</span>
                        {item.onion === 'without' ? <span className="ml-2 rounded bg-[var(--warn-soft)] px-2 py-0.5 text-xs text-[var(--warn)]">Without onion</span> : null}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[24px] font-bold">{formatRupees(order.total)}</p>
                  <div className="mt-3 flex gap-2">
                    <button disabled={counterFlight.has(order.id)} onClick={() => updateStatus(order, 'paid')} className="h-14 flex-1 rounded-[16px] bg-[var(--primary)] text-white">Mark paid</button>
                    {confirmCancel === order.id ? (
                      <div className="flex items-center gap-2 text-sm">
                        <span>Cancel this order?</span>
                        <button disabled={counterFlight.has(order.id)} onClick={() => updateStatus(order, 'cancelled')} className={`text-[var(--danger)] ${counterFlight.has(order.id) ? 'opacity-60 pointer-events-none' : ''}`}>Yes</button>
                        <button onClick={() => setConfirmCancel(null)} className="text-[var(--muted)]">No</button>
                      </div>
                    ) : (
                      <button onClick={() => setConfirmCancel(order.id)} className="text-sm text-[var(--danger)]">Cancel</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <aside>
          <h2 className="mb-3 text-lg font-semibold">Paid today</h2>
          <p className="mb-2 text-sm text-[var(--muted)]">{paid.length} orders · {formatRupees(paid.reduce((s, o) => s + o.total, 0))}</p>
          <ul className="space-y-2 text-sm">
            {paid.map((o) => (
              <li key={o.id} className="flex justify-between rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2">
                <span>#{o.order_no ?? o.id.slice(0, 6)} Table {o.table_no}</span>
                <span>{formatRupees(o.total)}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  )
}
