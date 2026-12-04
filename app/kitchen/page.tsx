'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Order, MenuItem } from '@/lib/types'
import { fetchAvailableMenu } from '@/lib/menu'

const PIN = ''

function elapsed(ms: number) {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${String(r).padStart(2, '0')}`
}

export default function KitchenPage() {
  const [authed, setAuthed] = useState(false)
  const [pin, setPin] = useState('')
  const [orders, setOrders] = useState<Order[]>([])
  const [allergens, setAllergens] = useState<Record<string, string[]>>({})
  const [now, setNow] = useState(0)

  useEffect(() => {
    setNow(Date.now())
  }, [])

  useEffect(() => {
    if (sessionStorage.getItem('staff-authed') === '1') setAuthed(true)
  }, [])

  useEffect(() => {
    fetchAvailableMenu().then((r) => {
      const map: Record<string, string[]> = {}
      for (const it of r.items) map[it.id] = it.allergens ?? []
      setAllergens(map)
    })
  }, [])

  useEffect(() => {
    if (!authed || !supabase) return
    let cancelled = false
    supabase
      .from('orders')
      .select('*')
      .eq('status', 'paid')
      .order('paid_at', { ascending: true })
      .then(({ data }) => {
        if (cancelled || !data) return
        setOrders(data as Order[])
      })

    const channel = supabase
      .channel('kitchen-orders')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
        const o = payload.new as Order
        if (o.status === 'paid') setOrders((prev) => [...prev, o].sort((a, b) => (a.paid_at ?? a.created_at).localeCompare(b.paid_at ?? b.created_at)))
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, (payload) => {
        const o = payload.new as Order
        setOrders((prev) => {
          if (o.status !== 'paid') return prev.filter((x) => x.id !== o.id)
          const rest = prev.filter((x) => x.id !== o.id)
          return [...rest, o].sort((a, b) => (a.paid_at ?? a.created_at).localeCompare(b.paid_at ?? b.created_at))
        })
      })
      .subscribe()

    return () => {
      cancelled = true
      supabase!.removeChannel(channel)
    }
  }, [authed])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  async function markReady(order: Order) {
    if (!supabase) return
    await supabase.from('orders').update({ status: 'ready', ready_at: new Date().toISOString() }).eq('id', order.id)
    setOrders((prev) => prev.filter((o) => o.id !== order.id))
  }

  if (!authed) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-black text-white">
        <div className="w-80 space-y-4 rounded-2xl bg-zinc-900 p-6">
          <h1 className="text-2xl font-bold">Kitchen PIN</h1>
          <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} className="h-14 w-full rounded-xl bg-zinc-800 px-3 text-xl" />
          <button onClick={async () => { const res = await fetch('/api/verify-pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) }); const data = await res.json(); if (data.ok) { sessionStorage.setItem('staff-authed', '1'); setAuthed(true) } else setPin('') }} className="h-14 w-full rounded-xl bg-amber-500 text-xl font-bold text-black">Enter</button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-zinc-900 p-4 text-white">
      <h1 className="text-3xl font-bold">Kitchen</h1>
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
                      <div className="text-lg text-zinc-300">
                        {[item.size, ...item.addons.map((a) => a.name), item.onion === 'without' ? 'WITHOUT ONION' : item.onion === 'with' ? 'with onion' : null, item.note].filter(Boolean).join(' · ')}
                      </div>
                      {item.onion === 'without' ? <div className="mt-1 text-lg font-bold text-red-400">NO ONION</div> : null}
                      {itemAllergens.length > 0 ? <div className="mt-1 text-base text-amber-300">Allergens: {itemAllergens.join(', ')}</div> : null}
                    </li>
                  )
                })}
              </ul>
              <button
                onClick={() => markReady(order)}
                className="mt-5 h-16 w-full rounded-xl bg-green-500 text-2xl font-black text-black"
              >
                Ready
              </button>
            </div>
          )
        })}
      </div>
    </main>
  )
}
