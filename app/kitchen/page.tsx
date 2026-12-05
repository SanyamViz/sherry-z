'use client'

import { useEffect, useState } from 'react'
import type { Order, MenuItem } from '@/lib/types'
import { fetchAvailableMenu } from '@/lib/menu'

export default function KitchenPage() {
  const [authed, setAuthed] = useState(false)
  const [pin, setPin] = useState('')
  const [orders, setOrders] = useState<Order[]>([])
  const [allergens, setAllergens] = useState<Record<string, string[]>>({})
  const [soundEnabled, setSoundEnabled] = useState(false)
  useEffect(() => { setSoundEnabled(localStorage.getItem('soundEnabled') === '1') }, [])
  function toggleSound() { const v = !soundEnabled; setSoundEnabled(v); localStorage.setItem('soundEnabled', v ? '1' : '0') }
  const [now, setNow] = useState(0)
  const [prevCount, setPrevCount] = useState(0)

  useEffect(() => { setNow(Date.now()) }, [])

  useEffect(() => {
    fetchAvailableMenu().then((r) => {
      const map: Record<string, string[]> = {}
      for (const it of r.items) map[it.id] = it.allergens ?? []
      setAllergens(map)
    })
  }, [])

  useEffect(() => {
    fetch('/api/staff/orders?status=paid').then((r) => { if (r.ok) setAuthed(true) })
  }, [])

  useEffect(() => {
    if (!authed) return
    let cancelled = false
    async function load() {
      const res = await fetch('/api/staff/orders?status=paid')
      if (cancelled || !res.ok) return
      const data = await res.json()
      if (data.length > prevCount && soundEnabled) {
        try {
          const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.connect(gain); gain.connect(ctx.destination)
          osc.frequency.value = 660; gain.gain.value = 0.2
          osc.start(); osc.stop(ctx.currentTime + 0.2)
        } catch {}
      }
      setPrevCount(data.length)
      setOrders(data)
    }
    load()
    const t = setInterval(load, 2000)
    return () => { cancelled = true; clearInterval(t) }
  }, [authed])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  async function markReady(order: Order) {
    await fetch(`/api/staff/orders/${order.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'ready' }) })
    setOrders((prev) => prev.filter((o) => o.id !== order.id))
  }

  function elapsed(ms: number) {
    const s = Math.floor(ms / 1000)
    const m = Math.floor(s / 60)
    const r = s % 60
    return `${m}:${String(r).padStart(2, '0')}`
  }

  if (!authed) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-black text-white">
        <div className="w-80 space-y-4 rounded-2xl bg-zinc-900 p-6">
          <h1 className="text-2xl font-bold">Kitchen PIN</h1>
          <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} className="h-14 w-full rounded-xl bg-zinc-800 px-3 text-xl" />
          <button onClick={async () => { const res = await fetch('/api/verify-pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) }); const data = await res.json(); if (data.ok) setAuthed(true); else setPin('') }} className="h-14 w-full rounded-xl bg-amber-500 text-xl font-bold text-black">Enter</button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-zinc-900 p-4 text-white">
      <h1 className="text-3xl font-bold">Kitchen</h1>
      <button onClick={toggleSound} className="mt-2 text-sm text-zinc-400">Enable sound: {soundEnabled ? 'On' : 'Off'}</button>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {orders.map((order) => {
          const base = order.paid_at ?? order.created_at
          const ms = now - new Date(base).getTime()
          const mins = ms / 60000
          const color = mins >= 15 ? 'border-red-500 bg-red-950' : mins >= 10 ? 'border-amber-400 bg-amber-950' : 'border-zinc-700 bg-zinc-800'
          return (
            <div key={order.id} className={`rounded-2xl border-4 p-5 ${color}`}>
              <div className="flex items-center justify-between">
                <span className="text-4xl font-black">#{order.order_no ?? order.id.slice(0, 6)}</span>
                <span className="text-2xl font-bold">{elapsed(ms)}</span>
              </div>
              <p className="mt-1 text-xl">Table {order.table_no}</p>
              <ul className="mt-4 space-y-3 text-xl">
                {order.items.map((item, i) => {
                  const itemAllergens = allergens[item.menuItemId] ?? []
                  return (
                    <li key={i} className="border-b border-zinc-700 pb-2">
                      <div className="font-bold">{item.qty}× {item.name}</div>
                      <div className="text-lg text-zinc-300">{[item.size, ...item.addons.map((a) => a.name), item.onion === 'without' ? 'WITHOUT ONION' : item.onion === 'with' ? 'with onion' : null, item.note].filter(Boolean).join(' · ')}</div>
                      {item.onion === 'without' ? <div className="mt-1 text-lg font-bold text-red-400">NO ONION</div> : null}
                      {itemAllergens.length > 0 ? <div className="mt-1 text-base text-amber-300">Allergens: {itemAllergens.join(', ')}</div> : null}
                    </li>
                  )
                })}
              </ul>
              <button onClick={() => markReady(order)} className="mt-5 h-16 w-full rounded-xl bg-green-500 text-2xl font-black text-black">Ready</button>
            </div>
          )
        })}
      </div>
    </main>
  )
}
