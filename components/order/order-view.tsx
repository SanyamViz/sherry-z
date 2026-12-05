'use client'

import { useEffect, useState } from 'react'
import type { CartItem, MenuItem, Order } from '@/lib/types'
import { formatRupees } from '@/lib/money'
import { fetchAvailableMenu } from '@/lib/menu'
import { DishImage } from '@/components/menu/dish-image'
import { useNow } from '@/hooks/use-now'
import { PENDING_EXPIRY_MINUTES } from '@/lib/config'

type OrderRow = Order & {
  wifi?: { name: string; password: string } | null
}

const STEPS = [
  { key: 'pending', label: 'Pay at counter' },
  { key: 'paid', label: 'Preparing' },
  { key: 'served', label: 'Served' },
] as const

function stepIndex(status: Order['status']) {
  if (status === 'served' || status === 'ready') return 2
  if (status === 'paid') return 1
  return 0
}

const MESSAGES: Record<string, string> = {
  pending: 'Please pay at the counter and mention your order number',
  paid: 'Your order is being prepared',
  ready: 'Your order is served. Enjoy your meal!',
  served: 'Your order is served. Enjoy your meal!',
}

export function OrderView({ id }: { id: string }) {
  const [order, setOrder] = useState<OrderRow | null>(null)
  const [error, setError] = useState('')
  const [menu, setMenu] = useState<MenuItem[]>([])
  const now = useNow()

  useEffect(() => {
    let cancelled = false
    fetchAvailableMenu()
      .then((result) => { if (!cancelled) setMenu(result.items) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  function imageFor(item: CartItem) {
    const match = menu.find((entry) => entry.id === item.menuItemId)
    return {
      photo_url: item.photo_url ?? match?.photo_url ?? null,
      category: item.category ?? match?.category,
      name: item.name,
    }
  }

  useEffect(() => {
    if (!id) return
    let cancelled = false
    let intervalId: ReturnType<typeof setInterval> | null = null
    async function load() {
      try {
        const res = await fetch(`/api/orders/${id}`)
        const data = await res.json()
        if (cancelled) return
        if (!res.ok) { setError(data.error || 'Order not found'); return }
        setOrder(data)
        if (data.status === 'ready' || data.status === 'served' || data.status === 'cancelled') {
          if (intervalId) clearInterval(intervalId)
        }
      } catch {}
    }
    load()
    intervalId = setInterval(load, 3000)
    return () => { cancelled = true; if (intervalId) clearInterval(intervalId) }
  }, [id])

  const isExpired = order?.status === 'cancelled' && order.cancel_reason === 'expired'

if (error) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4">
        <div className="w-full max-w-sm rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 text-center shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} className="mx-auto" />
          <p className="mt-4 text-center text-lg text-[var(--ink)]">{error}</p>
          <a href="/t/1" className="mt-5 inline-block rounded-2xl bg-[var(--primary)] px-5 py-3 font-medium text-white">Back to menu</a>
        </div>
      </main>
    )
  }
  if (!order) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4">
        <div className="w-full max-w-sm rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 text-center shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} className="mx-auto" />
          <div className="skeleton mx-auto mt-5 h-4 w-24 rounded" />
          <p className="mt-3 text-sm text-[var(--muted)]">Loading…</p>
        </div>
      </main>
    )
  }

  const current = stepIndex(order.status)

  return (
<main className="mx-auto min-h-dvh max-w-lg px-4 py-8 text-[var(--ink)]">
      <div aria-hidden className="pointer-events-none fixed inset-0" style={{ zIndex: -1, backgroundImage: 'url(/bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center top', filter: 'grayscale(1) blur(2px)', opacity: 0.45 }} />
      <div aria-hidden className="pointer-events-none fixed inset-0" style={{ zIndex: -1, background: 'linear-gradient(to bottom, rgba(237,241,245,0.55) 0%, rgba(237,241,245,0.25) 45%, rgba(237,241,245,0.08) 100%)' }} />
      <div className="flex justify-center">
        <img src="/logo-transparent.png" alt="logo" style={{ width: 52 }} />
      </div>

      <div className="mt-6 rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 text-center shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
        <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">Order number</p>
        <p className="mt-2 text-[56px] font-bold text-[var(--primary)]">{order.order_no ?? order.id.slice(0, 6)}</p>
        <span className="mt-3 inline-block rounded-full border border-[var(--line)] bg-[var(--primary-soft)] px-3 py-1 text-sm text-[var(--primary)]">Table {order.table_no}</span>
        {order.parent_order_no != null && (
          <a href={`/order/${order.parent_order_id}`} className="mt-3 inline-block rounded-full border border-[var(--line)] bg-[var(--primary-soft)] px-3 py-1 text-sm font-semibold text-[var(--primary)] ml-2">Add-on to #{order.parent_order_no}</a>
        )}
      </div>

      <div className="mt-6 rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
        <ol className="flex items-center justify-between gap-2">
          {STEPS.map((step, i) => {
            const done = i < current
            const active = i === current
            return (
              <li key={step.key} className="flex flex-1 flex-col items-center gap-2">
                <span
                  className={`flex size-9 items-center justify-center rounded-full border-2 text-sm font-semibold ${done ? 'border-[var(--primary)] bg-[var(--primary)] text-white' : active ? 'border-[var(--primary)] bg-[var(--card)] text-[var(--primary)] animate-pulse motion-reduce:animate-none' : 'border-[var(--line)] bg-[var(--card)] text-[var(--muted)]'}`}
                >
                  {done ? '✓' : i + 1}
                </span>
                <span className="text-center text-[12px] text-[var(--muted)]">{step.label}</span>
              </li>
            )
          })}
        </ol>
        {order.status === 'pending' ? (
          <p className="mt-4 text-center text-sm font-semibold text-[var(--primary)]">
            Pay at the counter within {(() => {
              const createdAt = new Date(order.created_at).getTime()
              const expiryMs = createdAt + PENDING_EXPIRY_MINUTES * 60 * 1000
              const remainingMs = expiryMs - now
              const mm = String(Math.max(0, Math.floor(remainingMs / 60000))).padStart(2, '0')
              const ss = String(Math.max(0, Math.floor((remainingMs % 60000) / 1000))).padStart(2, '0')
              return `${mm}:${ss}`
            })()}
          </p>
        ) : isExpired ? (
          <div className="mt-4 text-center text-sm text-[var(--danger)]">
            <p>This order was cancelled because it was not paid within 20 minutes.</p>
            <a href={`/t/${order.table_no}`} className="mt-2 inline-block rounded-2xl bg-[var(--primary)] px-5 py-3 font-medium text-white">Order again</a>
          </div>
        ) : (
          <p className="mt-4 text-center text-sm text-[var(--muted)]">{MESSAGES[order.status] ?? ''}</p>
        )}
      </div>

      {isExpired ? null : order.status === 'cancelled' ? (
        <div className="mt-6 rounded-2xl bg-[var(--danger-soft)] p-4 text-sm text-[var(--danger)]">This order was cancelled. Please speak to the counter.</div>
      ) : null}

      <div className="mt-6 rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
        <ul className="space-y-3">
{order.items.map((item, i) => (
            <li key={i} className="flex items-start justify-between gap-3 text-sm">
              <DishImage item={imageFor(item)} className="h-10 w-10 shrink-0 rounded-[10px]" />
              <div className="min-w-0">
                <p className="font-medium text-[var(--ink)]">{item.name}</p>
                <p className="text-xs text-[var(--muted)]">{[item.size, ...item.addons.map((a) => a.name)].filter(Boolean).join(' · ')}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[var(--ink)]">{item.qty}×</p>
                <p className="text-[var(--muted)]">{formatRupees(item.unitPrice * item.qty)}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between border-t border-[var(--line)] pt-3 font-semibold">
          <span>Total</span>
          <span>{formatRupees(order.total)}</span>
        </div>
      </div>

      {(() => {
        const wifi = (order as any).wifi as { name: string; password: string } | null | undefined
        const showWifi = ['paid', 'ready', 'served'].includes(order.status)
        if (!showWifi) {
          return (
            <div className="mt-6 rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-4 text-center text-[var(--muted)]">
              WiFi password unlocks once your payment is confirmed
            </div>
          )
        }
        if (wifi?.name) {
          return (
            <div className="mt-6 rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-4 shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[var(--ink)]">WiFi</h3>
                <span className="text-sm font-medium text-[var(--primary)]">{wifi.name}</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <label className="text-sm text-[var(--muted)]">Password:</label>
                <code className="flex-1 font-mono text-[var(--ink)] bg-[var(--bg)] rounded-xl px-3 py-2 text-center">{wifi.password || '(none)'}</code>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(wifi.password)
                    } catch {
                      const ta = document.createElement('textarea')
                      ta.value = wifi.password
                      document.body.appendChild(ta)
                      ta.select()
                      document.execCommand('copy')
                      document.body.removeChild(ta)
                    }
                  }}
                  className="h-10 rounded-xl bg-[var(--primary)] px-4 text-white text-sm"
                >
                  Copy
                </button>
              </div>
            </div>
          )
        }
        return null
      })()}

      <div className="mt-6 flex justify-center">
<a href={`/t/${order.table_no}?from=${order.id}`} className="rounded-2xl border border-[var(--line)] bg-[var(--card)] px-5 py-3 font-medium text-[var(--primary)]">Order more</a>
      </div>
    </main>
  )
}



