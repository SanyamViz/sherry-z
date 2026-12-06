'use client'

import { useEffect, useRef, useState } from 'react'
import type { Order } from '@/lib/types'
import { useNow } from '@/hooks/use-now'

export default function KitchenPage() {
  const [status, setStatus] = useState<'loading' | 'authed' | 'pin'>('loading')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [rateLimited, setRateLimited] = useState(false)
  const [orders, setOrders] = useState<Order[]>([])
  const [allergens, setAllergens] = useState<Record<string, string[]>>({})
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [hiddenReady, setHiddenReady] = useState<Set<string>>(new Set())
  const hiddenReadyRef = useRef<Set<string>>(new Set())
  const [readyFlight, setReadyFlight] = useState<Set<string>>(new Set())
  const [recentlyReady, setRecentlyReady] = useState<Order[]>([])
  const [toast, setToast] = useState<{ message: string; kind: 'ok' | 'bad' } | null>(null)
  const [lastUpdated, setLastUpdated] = useState(0)
  const [failCount, setFailCount] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const soundRef = useRef(soundEnabled)
  const playedPaidRef = useRef<Set<string>>(new Set())

  const now = useNow()

  hiddenReadyRef.current = hiddenReady
  soundRef.current = soundEnabled

  function playTone() {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination); osc.frequency.value = 660; gain.gain.value = 0.2
      osc.start(); osc.stop(ctx.currentTime + 0.2)
    } catch {}
  }

  useEffect(() => { setSoundEnabled(localStorage.getItem('soundEnabled') === '1') }, [])
  function toggleSound() { const v = !soundEnabled; setSoundEnabled(v); localStorage.setItem('soundEnabled', v ? '1' : '0') }

  async function logout() {
    await fetch('/api/logout', { method: 'POST' })
    setStatus('pin')
  }

  useEffect(() => {
    let cancelled = false
    fetch('/api/menu')
      .then((res) => res.json())
      .then((result) => {
        if (!cancelled) {
          const map: Record<string, string[]> = {}
          for (const it of result.items) map[it.id] = it.allergens ?? []
          setAllergens(map)
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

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
        const res = await fetch('/api/staff/orders?status=paid')
        if (cancelled) return
        if (res.status === 401) { setStatus('pin'); return }
        if (!res.ok) { setFailCount((c) => c + 1); return }
        setFailCount(0); setLastUpdated(Date.now())
        const data = (await res.json()) as Order[]
        const paidData = data.filter((o) => o.status === 'paid')
        const newOrders = paidData.filter((o) => !hiddenReadyRef.current.has(o.id))
        const newIds = newOrders.map((o) => o.id)
        const unplayedIds = newIds.filter((id) => !playedPaidRef.current.has(id))
        if (unplayedIds.length && soundRef.current) {
          playTone()
          unplayedIds.forEach((id) => playedPaidRef.current.add(id))
        }
        playedPaidRef.current = new Set([...playedPaidRef.current].filter((id) => data.some((o) => o.id === id)))
        setOrders(newOrders)
        hiddenReadyRef.current = new Set([...hiddenReadyRef.current].filter((id) => data.some((o) => o.id === id)))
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
    if ('wakeLock' in navigator) {
      let lock: any
      const request = async () => { try { lock = await (navigator as any).wakeLock.request('screen') } catch {} }
      request()
      const onVis = () => { if (document.visibilityState === 'visible') request() }
      document.addEventListener('visibilitychange', onVis)
      return () => document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(t)
  }, [toast])

  async function submitReady(order: Order) {
    setToast(null)
    setHiddenReady((p) => { const n = new Set(p); n.add(order.id); return n })
    setReadyFlight((p) => { const n = new Set(p); n.add(order.id); return n })
    let statusCode: number | null = null
    try {
      const res = await fetch(`/api/staff/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ready' }),
      })
      if (!res.ok) { statusCode = res.status; throw res }
      setRecentlyReady((prev) => [order, ...prev.filter((o) => o.id !== order.id)].slice(0, 5))
      setToast({ message: `Order #${order.order_no} marked ready`, kind: 'ok' })
    } catch (err) {
      statusCode = statusCode ?? (err instanceof Response ? err.status : null)
      setHiddenReady((p) => { const n = new Set(p); n.delete(order.id); return n })
      setToast({ message: `Could not mark order #${order.order_no} ready, try again (${statusCode ?? 'network error'})`, kind: 'bad' })
    } finally {
      setReadyFlight((p) => { const n = new Set(p); n.delete(order.id); return n })
    }
  }

  async function submitUnready(order: Order) {
    setHiddenReady((p) => { const n = new Set(p); n.delete(order.id); return n })
    setReadyFlight((p) => { const n = new Set(p); n.add(order.id); return n })
    let statusCode: number | null = null
    try {
      const res = await fetch(`/api/staff/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'unready' }),
      })
      if (!res.ok) { statusCode = res.status; throw res }
      setRecentlyReady((prev) => prev.filter((o) => o.id !== order.id))
      setToast({ message: `Order #${order.order_no} returned to paid`, kind: 'ok' })
    } catch (err) {
      statusCode = statusCode ?? (err instanceof Response ? err.status : null)
      setToast({ message: `Could not unready order #${order.order_no}, try again (${statusCode ?? 'network error'})`, kind: 'bad' })
    } finally {
      setReadyFlight((p) => { const n = new Set(p); n.delete(order.id); return n })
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
          <h1 className="text-center text-2xl font-semibold text-[var(--ink)]">Kitchen PIN</h1>
          <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} className="h-14 w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-xl text-[var(--ink)]" />
          {rateLimited ? <p className="text-sm text-[var(--danger)]">Too many attempts. Try later.</p> : null}
          {pinError ? <p className="text-sm text-[var(--danger)]">{pinError}</p> : null}
          <button onClick={submitPin} className="h-14 w-full rounded-xl bg-[var(--primary)] text-xl font-bold text-white">Enter</button>
        </div>
      </main>
    )
  }

  const lost = failCount >= 2

  return (
    <main className="min-h-dvh bg-[var(--bg)] p-4 text-[var(--ink)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
        <div className="flex items-center gap-3">
          <img src="/logo-transparent.png" alt="" style={{ width: 44 }} />
          <h1 className="text-xl font-semibold">Kitchen</h1>
          <a href="/counter" className="text-sm text-[var(--primary)]">Counter</a>
          <a href="/admin/menu" className="text-sm text-[var(--primary)]">Menu</a>
          <a href="/admin/settings" className="text-sm text-[var(--primary)]">Settings</a>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm ${lost ? 'text-[var(--danger)]' : 'text-[var(--muted)]'}`}>{lost ? 'Connection lost, retrying...' : 'Updated'}</span>
          <button onClick={toggleSound} className="text-sm text-[var(--muted)]">Sound {soundEnabled ? 'on' : 'off'}</button>
          <button onClick={logout} className="text-sm text-[var(--muted)]">Log out</button>
        </div>
      </header>

      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-xl px-4 py-3 text-white shadow-lg ${toast.kind === 'bad' ? 'bg-[var(--danger)]' : 'bg-[var(--ok)]'}`}>
          {toast.message}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="mt-10 text-center text-[var(--muted)]">
          <img src="/logo-transparent.png" alt="" style={{ width: 80, opacity: 0.15 }} className="mx-auto" />
          <p className="mt-4 text-xl">No orders to cook</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => {
            const base = order.paid_at ?? order.created_at
            const ms = now - new Date(base).getTime()
            const mins = ms / 60000
            const border = mins >= 15 ? 'border-[var(--danger)]' : mins >= 10 ? 'border-[var(--warn)]' : 'border-[var(--line)]'
            const timerCls = mins >= 15 ? 'bg-[var(--danger-soft)] text-[var(--danger)]' : mins >= 10 ? 'bg-[var(--warn-soft)] text-[var(--warn)]' : 'text-[var(--muted)]'
            const mm = Math.floor(ms / 60000)
            const ss = Math.floor((ms % 60000) / 1000)
            const disabled = readyFlight.has(order.id)
            return (
              <div key={order.id} className={`rounded-[20px] border-2 ${border} bg-[var(--card)] p-5`}>
                <div className="flex items-center justify-between">
                  <span className="text-[32px] font-bold text-[var(--primary)]">#{order.order_no ?? order.id.slice(0, 6)}</span>
                  <span className={`rounded-full px-3 py-1 text-lg font-semibold ${timerCls}`}>{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</span>
                </div>
                <p className="mt-1 text-xl font-semibold">Table {order.table_no}</p>
                {order.parent_order_no != null && (
                  <p className="mt-1 text-xs font-semibold text-[var(--primary)]"><span className="rounded-full border border-[var(--line)] bg-[var(--primary-soft)] px-2.5 py-0.5 mr-2">ADD-ON to</span> #{order.parent_order_no}</p>
                )}
                <ul className="mt-4 space-y-3">
                  {order.items.map((item, i) => {
                    const itemAllergens = allergens[item.menuItemId] ?? []
                    return (
                      <li key={i} className="border-b border-[var(--line)] pb-2">
                        <div className="text-[20px] font-bold">{item.qty} × {item.name}</div>
                        <div className="text-sm text-[var(--muted)]">{[item.size, ...item.addons.map((a) => a.name)].filter(Boolean).join(' · ')}</div>
                        {item.onion === 'without' ? <span className="mt-1 inline-block rounded bg-[var(--danger-soft)] px-2 py-1 text-sm font-bold uppercase text-[var(--danger)]">WITHOUT ONION</span> : null}
                        {item.note ? <div className="mt-1 rounded bg-[var(--warn-soft)] p-2 text-sm text-[var(--warn)]">{item.note}</div> : null}
                        {itemAllergens.length > 0 ? (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {itemAllergens.map((a) => <span key={a} className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-xs text-[var(--primary)]">{a}</span>)}
                          </div>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
                <button disabled={disabled} onClick={() => submitReady(order)} className={`mt-5 h-16 w-full rounded-[16px] bg-[var(--ok)] text-lg font-bold text-white ${disabled ? 'opacity-60 pointer-events-none' : ''}`}>Ready</button>
              </div>
            )
          })}
        </div>
      )}

      {recentlyReady.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2">
          <div className="rounded-full bg-[var(--ink)] px-3 py-1 text-xs font-semibold text-white">Recently ready</div>
          <div className="flex gap-2 overflow-x-auto px-4">
            {recentlyReady.map((order) => (
              <div key={order.id} className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-sm min-w-fit shrink-0">
                <span>#{order.order_no} · Table {order.table_no}</span>
                <button disabled={readyFlight.has(order.id)} onClick={() => submitUnready(order)} className="text-[var(--primary)] text-xs font-semibold underline hover:opacity-80">Undo</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  )
}
