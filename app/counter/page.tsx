'use client'

import { useEffect, useRef, useState } from 'react'
import type { Order } from '@/lib/types'
import { formatRupees } from '@/lib/money'
import { useNow } from '@/hooks/use-now'
import { businessDayStart, PENDING_EXPIRY_MINUTES } from '@/lib/config'

function playTone() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const osc = ctx.createOscillator(); const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination); osc.frequency.value = 660; gain.gain.value = 0.2
    osc.start(); osc.stop(ctx.currentTime + 0.2)
  } catch {}
}

export default function CounterPage() {
  const [status, setStatus] = useState<'loading' | 'authed' | 'pin'>('loading')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [rateLimited, setRateLimited] = useState(false)
  const [orders, setOrders] = useState<Order[]>([])
  const [ready, setReady] = useState<Order[]>([])
  const [settled, setSettled] = useState<Order[]>([])
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<number>(0)
  const [failCount, setFailCount] = useState(0)
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null)
  const [highlight, setHighlight] = useState<Set<string>>(new Set())
  const [counterHidden, setCounterHidden] = useState<Set<string>>(new Set())
  const counterHiddenRef = useRef<Set<string>>(new Set())
  const [readyHidden, setReadyHidden] = useState<Set<string>>(new Set())
  const readyHiddenRef = useRef<Set<string>>(new Set())
  const [counterFlight, setCounterFlight] = useState<Set<string>>(new Set())
  const [counterToast, setCounterToast] = useState<{ message: string; kind: 'ok' | 'bad' } | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const soundRef = useRef(soundEnabled)
  const playedPendingRef = useRef<Set<string>>(new Set())
  const playedReadyRef = useRef<Set<string>>(new Set())

  const now = useNow()

  counterHiddenRef.current = counterHidden
  readyHiddenRef.current = readyHidden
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
        const [p, r, pd, sv] = await Promise.all([
          fetch('/api/staff/orders?status=pending'),
          fetch('/api/staff/orders?status=ready'),
          fetch('/api/staff/orders?status=paid'),
          fetch('/api/staff/orders?status=served'),
        ])
        if (cancelled) return
        if ([p, r, pd, sv].some((x) => x.status === 401)) { setStatus('pin'); return }
        if ([p, r, pd, sv].some((x) => !x.ok)) { setFailCount((c) => c + 1); return }
        setFailCount(0)
        setLastUpdated(Date.now())
        const pendingData = (await p.json()) as Order[]
        const readyData = (await r.json()) as Order[]
        const paidData = (await pd.json()) as Order[]
        const servedData = (await sv.json()) as Order[]

        const pendingVisible = pendingData.filter((o) => !counterHiddenRef.current.has(o.id))
        setOrders((prev) => {
          const prevIds = new Set(prev.map((o) => o.id))
          const newOrders = pendingVisible.filter((o) => !prevIds.has(o.id))
          const newIds = newOrders.map((o) => o.id)
          if (newIds.length) {
            const unplayedIds = newIds.filter((id) => !playedPendingRef.current.has(id))
            if (unplayedIds.length && soundRef.current) {
              playTone()
              unplayedIds.forEach((id) => playedPendingRef.current.add(id))
            }
            setHighlight((h) => new Set([...h, ...newIds]))
            setTimeout(() => setHighlight((h) => { const n = new Set(h); newIds.forEach((id) => n.delete(id)); return n }), 2000)
          }
          playedPendingRef.current = new Set([...playedPendingRef.current].filter((id) => pendingData.some((o) => o.id === id)))
          return pendingVisible
        })
        counterHiddenRef.current = new Set([...counterHiddenRef.current].filter((id) => pendingData.some((o) => o.id === id)))

        const servedIds = new Set(servedData.map((o) => o.id))
        const cancelledIds = new Set(paidData.filter((o) => o.status === 'cancelled').map((o) => o.id))
        const readyVisible = readyData.filter((o) => !readyHiddenRef.current.has(o.id) && !servedIds.has(o.id) && !cancelledIds.has(o.id))
        setReady((prev) => {
          const prevIds = new Set(prev.map((o) => o.id))
          const newOrders = readyVisible.filter((o) => !prevIds.has(o.id))
          const newIds = newOrders.map((o) => o.id)
          if (newIds.length) {
            const unplayedIds = newIds.filter((id) => !playedReadyRef.current.has(id))
            if (unplayedIds.length && soundRef.current) {
              playTone()
              unplayedIds.forEach((id) => playedReadyRef.current.add(id))
            }
            setHighlight((h) => new Set([...h, ...newIds]))
            setTimeout(() => setHighlight((h) => { const n = new Set(h); newIds.forEach((id) => n.delete(id)); return n }), 2000)
          }
          playedReadyRef.current = new Set([...playedReadyRef.current].filter((id) => readyData.some((o) => o.id === id)))
          return readyVisible
        })
        readyHiddenRef.current = new Set([...readyHiddenRef.current].filter((id) => readyData.some((o) => o.id === id)))

        const dayStart = businessDayStart().toISOString()
        const all = [...paidData, ...readyData, ...servedData]
          .filter((o) => o.status !== 'cancelled' && new Date(o.created_at) >= new Date(dayStart))
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        setSettled(all)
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
    if (!counterToast) return
    const t = setTimeout(() => setCounterToast(null), 4000)
    return () => clearTimeout(t)
  }, [counterToast])

  async function updateStatus(order: Order, action: 'paid' | 'cancelled' | 'served') {
    setConfirmCancel(null)
    setCounterToast(null)
    setCounterFlight((p) => { const n = new Set(p); n.add(order.id); return n })
    if (action === 'served') setReadyHidden((p) => { const n = new Set(p); n.add(order.id); return n })
    else setCounterHidden((p) => { const n = new Set(p); n.add(order.id); return n })
    let statusCode: number | null = null
    try {
      const res = await fetch(`/api/staff/orders/${order.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) })
      if (!res.ok) { statusCode = res.status; throw res }
      const message = action === 'paid'
        ? `Order #${order.order_no} marked paid`
        : action === 'served'
          ? `Order #${order.order_no} served`
          : `Order #${order.order_no} cancelled`
      setCounterToast({ message, kind: 'ok' })
    } catch (err) {
      statusCode = statusCode ?? (err instanceof Response ? err.status : null)
      if (action === 'served') setReadyHidden((p) => { const n = new Set(p); n.delete(order.id); return n })
      else setCounterHidden((p) => { const n = new Set(p); n.delete(order.id); return n })
      const verb = action === 'paid' ? 'mark paid' : action === 'served' ? 'serve' : 'cancel'
      setCounterToast({ message: `Could not ${verb} order #${order.order_no}, try again (${statusCode ?? 'network error'})`, kind: 'bad' })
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
          <a href="/admin/menu" className="text-sm text-[var(--primary)]">Menu</a>
          <a href="/admin/settings" className="text-sm text-[var(--primary)]">Settings</a>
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

      <div className="mt-4 space-y-6">
        <section>
          <h2 className="mb-3 text-lg font-semibold">Waiting for payment</h2>
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-10 text-[var(--muted)]">
              <img src="/logo-transparent.png" alt="" style={{ width: 64, opacity: 0.2 }} />
              <p className="mt-3">No orders waiting</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const createdAt = new Date(order.created_at).getTime()
                const expiryMs = createdAt + PENDING_EXPIRY_MINUTES * 60 * 1000
                const remainingMs = expiryMs - now
                const expired = remainingMs <= 0
                const mm = String(Math.max(0, Math.floor(remainingMs / 60000))).padStart(2, '0')
                const ss = String(Math.max(0, Math.floor((remainingMs % 60000) / 1000))).padStart(2, '0')
                const expiryCls = expired ? 'text-[var(--danger)]' : remainingMs < 5 * 60 * 1000 ? 'text-[var(--warn)]' : 'text-[var(--muted)]'
                return (
                  <div key={order.id} className={`rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-4 ${highlight.has(order.id) ? 'bg-[var(--primary-soft)]' : ''}`} style={{ transition: 'background-color 2s' }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[28px] font-bold text-[var(--primary)]">#{order.order_no ?? order.id.slice(0, 6)}</span>
                      <span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Table {order.table_no}</span>
                      {order.parent_order_no != null && (
                        <span className="rounded-full border border-[var(--line)] bg-[var(--primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--primary)] ml-2">ADD-ON to #{order.parent_order_no}</span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[var(--muted)]">{order.customer_name} · {order.customer_phone}</p>
                    <p className={`text-xs font-semibold ${expiryCls}`}>Expires in {mm}:{ss}</p>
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
                )
              })}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            Ready to serve
            <span className="rounded-full bg-[var(--primary)] px-2 py-0.5 text-sm font-semibold text-white">{ready.length}</span>
          </h2>
          {ready.length === 0 ? (
            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-6 text-center text-[var(--muted)]">Nothing ready to serve</div>
          ) : (
            <div className="space-y-4">
              {ready.map((order) => {
                const base = order.ready_at ?? order.created_at
                const ms = now - new Date(base).getTime()
                const mins = ms / 60000
                const mm = String(Math.floor(ms / 60000)).padStart(2, '0')
                const ss = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')
                const timerCls = mins >= 6 ? 'text-[var(--danger)]' : mins >= 3 ? 'text-[var(--warn)]' : 'text-[var(--muted)]'
                const summary = order.items.map((i) => `${i.qty}× ${i.name}`).join(' · ')
                return (
                  <div key={order.id} className={`rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-4 ${highlight.has(order.id) ? 'bg-[var(--primary-soft)]' : ''}`} style={{ transition: 'background-color 2s' }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[28px] font-bold text-[var(--primary)]">#{order.order_no ?? order.id.slice(0, 6)}</span>
                      <span className="rounded-full bg-[var(--primary)] px-4 py-1.5 text-lg font-semibold text-white">Table {order.table_no}</span>
                    </div>
                    <p className="mt-1 text-sm text-[var(--muted)]">{summary}</p>
                    <p className={`mt-1 text-sm font-semibold ${timerCls}`}>{mm}:{ss}</p>
                    <button disabled={counterFlight.has(order.id)} onClick={() => updateStatus(order, 'served')} className="mt-3 h-14 w-full rounded-[16px] bg-[var(--ok)] text-lg font-bold text-white disabled:opacity-60">Served</button>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <aside>
          <h2 className="mb-3 text-lg font-semibold">Served and paid today</h2>
          <p className="mb-2 text-sm text-[var(--muted)]">{settled.length} orders · {formatRupees(settled.reduce((s, o) => s + o.total, 0))}</p>
          <ul className="space-y-2 text-sm">
            {settled.map((o) => (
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