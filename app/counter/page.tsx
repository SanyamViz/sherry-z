'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Order } from '@/lib/types'
import { formatRupees } from '@/lib/money'

const PIN = '' // unused, verified server-side

export default function CounterPage() {
  const [authed, setAuthed] = useState(false)
  const [pin, setPin] = useState('')
  const [orders, setOrders] = useState<Order[]>([])
  const [paid, setPaid] = useState<Order[]>([])

  useEffect(() => {
    if (sessionStorage.getItem('staff-authed') === '1') setAuthed(true)
  }, [])

  useEffect(() => {
    if (!authed || !supabase) return
    let cancelled = false
    supabase
      .from('orders')
      .select('*')
      .in('status', ['pending', 'paid'])
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (cancelled || !data) return
        const all = data as Order[]
        setOrders(all.filter((o) => o.status === 'pending'))
        const today = new Date().toDateString()
        setPaid(all.filter((o) => o.status === 'paid' && new Date(o.created_at).toDateString() === today))
      })

    const channel = supabase
      .channel('counter-orders')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
        const o = payload.new as Order
        if (o.status === 'pending') {
          setOrders((prev) => [o, ...prev])
          try {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            osc.connect(gain)
            gain.connect(ctx.destination)
            osc.frequency.value = 660
            gain.gain.value = 0.2
            osc.start()
            osc.stop(ctx.currentTime + 0.2)
          } catch {}
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, (payload) => {
        const o = payload.new as Order
        setOrders((prev) => prev.filter((x) => x.id !== o.id || o.status === 'pending').map((x) => (x.id === o.id ? o : x)).filter((x) => x.status === 'pending'))
        if (o.status === 'paid') {
          const today = new Date().toDateString()
          if (new Date(o.created_at).toDateString() === today) {
            setPaid((prev) => [o, ...prev.filter((x) => x.id !== o.id)])
          }
        }
      })
      .subscribe()

    return () => {
      cancelled = true
      supabase!.removeChannel(channel)
    }
  }, [authed])

  async function updateStatus(order: Order, status: 'paid' | 'cancelled') {
    if (!supabase) return
    const patch: Record<string, unknown> = { status }
    if (status === 'paid') patch.paid_at = new Date().toISOString()
    await supabase.from('orders').update(patch).eq('id', order.id)
    setOrders((prev) => prev.filter((o) => o.id !== order.id))
  }

  if (!authed) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#f3eadf]">
        <div className="w-72 space-y-3 rounded-2xl bg-white p-6 shadow">
          <h1 className="font-serif text-2xl">Counter PIN</h1>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="h-11 w-full rounded-xl border px-3"
          />
          <button
            onClick={async () => {
              const res = await fetch('/api/verify-pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) })
              const data = await res.json()
              if (data.ok) { sessionStorage.setItem('staff-authed', '1'); setAuthed(true) } else setPin('')
            }}
            className="h-11 w-full rounded-xl bg-[#c46a45] text-white"
          >
            Enter
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-[#f3eadf] p-4">
      <h1 className="font-serif text-2xl">Counter</h1>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {orders.map((order) => (
          <div key={order.id} className="rounded-2xl bg-white p-4 shadow">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">#{order.order_no ?? order.id.slice(0, 6)}</span>
              <span className="text-sm text-[#8a6f60]">Table {order.table_no}</span>
            </div>
            <p className="mt-1 text-sm">{order.customer_name} · {order.customer_phone}</p>
            <p className="text-xs text-[#8a6f60]">{new Date(order.created_at).toLocaleTimeString()}</p>
            <ul className="mt-3 space-y-1 text-sm">
              {order.items.map((item, i) => (
                <li key={i}>
                  {item.qty}× {item.name}{' '}
                  {[item.size, ...item.addons.map((a) => a.name), item.onion ? (item.onion === 'with' ? 'with onion' : 'no onion') : null, item.note]
                    .filter(Boolean)
                    .join(' · ')}
                </li>
              ))}
            </ul>
            <p className="mt-2 font-semibold">{formatRupees(order.total)}</p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => updateStatus(order, 'paid')}
                className="flex-1 rounded-xl bg-green-600 py-2 text-white"
              >
                Paid
              </button>
              <button
                onClick={() => updateStatus(order, 'cancelled')}
                className="rounded-xl bg-red-100 px-4 py-2 text-red-700"
              >
                Cancel
              </button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-8 font-serif text-xl">Paid today</h2>
      <ul className="mt-2 space-y-1 text-sm text-[#8a6f60]">
        {paid.map((o) => (
          <li key={o.id}>
            #{o.order_no ?? o.id.slice(0, 6)} · Table {o.table_no} · {formatRupees(o.total)}
          </li>
        ))}
      </ul>
    </main>
  )
}
