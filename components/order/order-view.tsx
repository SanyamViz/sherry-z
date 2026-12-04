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
    if (!id || !supabase) return
    let cancelled = false
    supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setError(error.message)
        else setOrder(data as OrderRow)
      })

    const channel = supabase
      .channel(`order-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` },
        (payload) => {
          setOrder(payload.new as OrderRow)
          if ((payload.new as OrderRow).status === 'ready') {
            try { navigator.vibrate?.(200) } catch {}
            try {
              const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
              const osc = ctx.createOscillator()
              const gain = ctx.createGain()
              osc.connect(gain)
              gain.connect(ctx.destination)
              osc.frequency.value = 880
              gain.gain.value = 0.2
              osc.start()
              osc.stop(ctx.currentTime + 0.3)
            } catch {}
          }
        },
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase!.removeChannel(channel)
    }
  }, [id])

  if (error) return <main className="p-6 text-red-600">{error}</main>
  if (!order) return <main className="p-6">Loading…</main>

  const current = stepIndex(order.status)

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-[#f3eadf] px-4 py-8 text-[#3f2a22]">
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

      {order.status === 'pending' ? (
        <p className="mt-6 rounded-2xl bg-white p-4 text-sm text-[#7a3b28]">
          Please pay at the counter and tell them your order number.
        </p>
      ) : null}
    </main>
  )
}
