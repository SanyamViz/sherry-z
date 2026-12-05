'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Order } from '@/lib/types'
import { formatRupees } from '@/lib/money'

type OrderRow = Order

const STEPS = [
  { key: 'pending', label: 'Pay at counter' },
  { key: 'paid', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
] as const

function stepIndex(status: Order['status']) {
  if (status === 'ready') return 2
  if (status === 'paid') return 1
  return 0
}

export function OrderView({ id }: { id: string }) {
  const [order, setOrder] = useState<OrderRow | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    let cancelled = false
    async function load() {
      try {
        const res = await fetch(`/api/orders/${id}`)
        const data = await res.json()
        if (cancelled) return
        if (!res.ok) { setError(data.error || 'Order not found'); return }
        setOrder(data)
        if (data.status === 'ready' || data.status === 'cancelled') clearInterval(t)
      } catch {}
    }
    load()
    const t = setInterval(load, 3000)
    return () => { cancelled = true; clearInterval(t) }
  }, [id])

  if (error) return <main className="p-6 text-red-600">{error}</main>
  if (!order) return <main className="p-6">Loading…</main>

  const current = stepIndex(order.status)

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-[var(--bg)] px-4 py-8 text-[var(--ink)]">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10" style={{ backgroundImage: 'url(/bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center', filter: 'grayscale(1) blur(3px)', opacity: 0.07 }} />
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10" style={{ background: 'linear-gradient(to bottom, var(--bg) 0%, transparent 35%)' }} />
      <p className="font-serif text-2xl">Sherry&apos;z</p>
      <h1 className="mt-4 text-4xl font-bold">#{order.order_no ?? order.id.slice(0, 6)}</h1>
      <p className="mt-1 text-sm text-[#8a6f60]">Table {order.table_no}</p>

      <ul className="mt-6 space-y-2">
        {order.items.map((item, i) => (
          <li key={i} className="flex justify-between text-sm">
            <span>{item.qty}× {item.name}</span>
            <span>{formatRupees(item.unitPrice * item.qty)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between font-semibold">
        <span>Total</span>
        <span>{formatRupees(order.total)}</span>
      </p>

      <ol className="mt-8 space-y-3">
        {STEPS.map((step, i) => (
          <li key={step.key} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${i <= current ? 'bg-[#3f2a22] text-white' : 'bg-[#f6ebdf] text-[#8a6f60]'}`}>
            <span className="size-6 rounded-full bg-white/20 text-center text-xs leading-6">{i + 1}</span>
            {step.label}
          </li>
        ))}
      </ol>

      {order.status === 'cancelled' ? (
        <p className="mt-6 rounded-2xl bg-red-100 p-4 text-sm text-red-700">
          This order was cancelled, please contact the counter.
        </p>
      ) : order.status === 'pending' ? (
        <p className="mt-6 rounded-2xl bg-white p-4 text-sm text-[#7a3b28]">
          Please pay at the counter and tell them your order number.
        </p>
      ) : null}
    </main>
  )
}
