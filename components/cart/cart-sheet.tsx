'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useCart } from '@/components/cart/cart-provider'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { DishImage } from '@/components/menu/dish-image'
import { formatRupees } from '@/lib/money'
import { suggestExtras } from '@/lib/menu'
import { placeOrder } from '@/lib/orders'
import type { CartItem, MenuItem } from '@/lib/types'

function cartImageItem(item: CartItem, menu: MenuItem[]) {
  const match = menu.find((entry) => entry.id === item.menuItemId)
  return {
    photo_url: item.photo_url ?? match?.photo_url ?? null,
    category: item.category ?? match?.category,
    name: item.name,
  }
}

export function CartSheet({
  menu,
  onClose,
  onPickItem,
}: {
  menu: MenuItem[]
  onClose: () => void
  onPickItem: (item: MenuItem) => void
}) {
  const router = useRouter()
  const {
    items,
    total,
    tableNo,
    setQty,
    removeItem,
    customerName,
    customerPhone,
    setCustomerName,
    setCustomerPhone,
    clearCart,
    parentOrderId,
  } = useCart()

  const nameInputRef = useRef<HTMLInputElement>(null)
  const phoneInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('sherryz-customer')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed.name) setCustomerName(parsed.name)
        if (parsed.phone) setCustomerPhone(parsed.phone)
      }
    } catch {}
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [idempotencyKey] = useState(() => crypto.randomUUID())
  const [nameError, setNameError] = useState('')
  const [phoneError, setPhoneError] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [placed, setPlaced] = useState<{ orderNo: number | null } | null>(null)

  const suggestions = suggestExtras(
    menu,
    items.map((item) => item.menuItemId),
  )

  async function submit() {
    const name = customerName.trim()
    const phone = customerPhone.trim()
    const nextNameError = name ? '' : 'Name is required'
    const nextPhoneError = /^\d{10}$/.test(phone) ? '' : 'Enter a 10-digit phone number'
    setNameError(nextNameError)
    setPhoneError(nextPhoneError)
    setFormError('')

    if (nextNameError) {
      nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (nextPhoneError) {
      phoneInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (tableNo === null || items.length === 0) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table_no: tableNo, customer_name: name, customer_phone: phone, items, idempotency_key: idempotencyKey, parent_order_id: parentOrderId }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.reason === 'not_found') {
          const notFound = new Set(data.itemName ? [data.itemName] : [])
          const toRemove: number[] = []
          items.forEach((it, idx) => { if (notFound.has(it.menuItemId)) toRemove.push(idx) })
          toRemove.sort((a, b) => b - a).forEach((idx) => removeItem(idx))
          setFormError('Some items were removed because the menu changed')
          return
        }
        if (data.reason === 'unavailable') {
          setFormError(`${data.itemName} is currently unavailable`)
          return
        }
        throw new Error(data.error || 'Could not place the order')
      }
      clearCart()
      try { localStorage.setItem('sherryz-customer', JSON.stringify({ name, phone })) } catch {}
      router.push(`/order/${data.id}`)
      onClose()
     } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not place the order')
    } finally {
      setSubmitting(false)
    }
  }

  if (placed) {
    return (
      <BottomSheet title="Order placed" onClose={onClose}>
        <p className="text-sm leading-6 text-[var(--muted)]">
          {placed.orderNo
            ? `Order ${placed.orderNo} is in for table ${tableNo}.`
            : `Your order is in for table ${tableNo}.`}{' '}
          We&apos;ll start it shortly.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 h-12 w-full rounded-full bg-[var(--primary)] font-medium text-white"
        >
          Done
        </button>
      </BottomSheet>
    )
  }

  return (
    <BottomSheet
      title="Your cart"
      onClose={onClose}
      footer={
        <button
          type="submit"
          form="place-order"
          disabled={submitting || items.length === 0}
          className="h-12 w-full rounded-full bg-[var(--primary)] font-medium text-white disabled:bg-[var(--primary-soft)]"
        >
          {submitting ? 'Placing order…' : 'Place order'}
        </button>
      }
    >
      {items.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">Your cart is empty.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li key={`${item.menuItemId}-${index}`} className="py-3 border-b border-[var(--line)]">
              <div className="flex items-start justify-between gap-3">
                <DishImage item={cartImageItem(item, menu)} className="h-14 w-14 shrink-0 rounded-[12px]" />
                <div className="min-w-0">
                  <p className="font-medium text-[var(--ink)]">{item.name}</p>
                  <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                    {[
                      item.size,
                      ...item.addons.map((addon) => addon.name),
                      item.onion === 'with'
                        ? 'With onion'
                        : item.onion === 'without'
                          ? 'Without onion'
                          : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {item.note ? (
                    <p className="mt-1 text-xs text-[var(--muted)]">Note: {item.note}</p>
                  ) : null}
                </div>
                <p className="shrink-0 text-sm font-semibold text-[var(--ink)]">
                  {formatRupees(item.unitPrice * item.qty)}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.qty <= 1) {
                        removeItem(index)
                        if (items.length <= 1) onClose()
                      } else {
                        setQty(index, item.qty - 1)
                      }
                    }}
                    className="flex size-8 items-center justify-center rounded-full bg-[var(--card)] text-lg"
                    aria-label={`Decrease ${item.name}`}
                  >
                    −
                  </button>
                  <span className="w-5 text-center text-sm font-medium">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty(index, item.qty + 1)}
                    className="flex size-8 items-center justify-center rounded-full bg-[var(--card)] text-lg"
                    aria-label={`Increase ${item.name}`}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="text-sm text-[var(--danger)]"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {suggestions.length > 0 ? (
        <section className="mt-5">
          <h3 className="text-sm font-medium text-[var(--ink)]">Add something extra?</h3>
          <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {suggestions.map((item) => (
<li key={item.id} className="w-36 shrink-0 py-3 border-b border-[var(--line)]">
                <DishImage item={item} className="mb-2 h-16 w-full rounded-[12px]" />
                <p className="text-sm font-medium text-[var(--ink)]">{item.name}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">{formatRupees(item.price)}</p>
                <button
                  type="button"
                  onClick={() => onPickItem(item)}
                  className="mt-2 text-sm font-medium text-[var(--primary)]"
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <form
        id="place-order"
        className="mt-5 space-y-3"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <p className="flex items-center justify-between text-sm font-semibold text-[var(--ink)]">
          <span>Total</span>
          <span>{formatRupees(total)}</span>
        </p>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[var(--ink)]">Name</span>
          <input
            ref={nameInputRef}
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            autoComplete="name"
            className="h-11 w-full rounded-2xl border border-[var(--line)] bg-[var(--card)] px-3 text-base outline-none focus:border-[var(--primary)]"
          />
          {nameError ? <span className="mt-1 block text-xs text-[var(--danger)]">{nameError}</span> : null}
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[var(--ink)]">Phone</span>
          <input
            ref={phoneInputRef}
            value={customerPhone}
            onChange={(event) =>
              setCustomerPhone(event.target.value.replace(/\D/g, '').slice(0, 10))
            }
            inputMode="numeric"
            autoComplete="tel"
            placeholder="10-digit mobile"
            className="h-11 w-full rounded-2xl border border-[var(--line)] bg-[var(--card)] px-3 text-base outline-none focus:border-[var(--primary)]"
          />
          {phoneError ? (
            <span className="mt-1 block text-xs text-[var(--danger)]">{phoneError}</span>
          ) : null}
        </label>
        {formError ? <p className="text-sm text-[var(--danger)]">{formError}</p> : null}
      </form>
    </BottomSheet>
  )
}




