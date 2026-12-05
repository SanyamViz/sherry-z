'use client'

import { useState } from 'react'
import Image from 'next/image'
import { formatRupees, unitPrice } from '@/lib/money'
import { DishImage } from '@/components/menu/dish-image'
import type { CartItem, MenuItem } from '@/lib/types'

export function ItemSheet({
  item,
  onClose,
  onAdd,
}: {
  item: MenuItem
  onClose: () => void
  onAdd: (item: CartItem) => void
}) {
  const sizes = item.sizes ?? []
  const addons = item.addons ?? []
  const [sizeName, setSizeName] = useState(sizes[0]?.name ?? '')
  const [addonNames, setAddonNames] = useState<string[]>([])
  const [onion, setOnion] = useState<'with' | 'without'>('with')
  const [note, setNote] = useState('')
  const [qty, setQty] = useState(1)

  const selectedAddons = addons.filter((addon) => addonNames.includes(addon.name))
  const each = unitPrice(item, sizes.length > 0 ? sizeName : undefined, selectedAddons)
  const lineTotal = Math.round(each * qty * 100) / 100

  function toggleAddon(name: string) {
    setAddonNames((current) =>
      current.includes(name) ? current.filter((entry) => entry !== name) : [...current, name],
    )
  }

  function addToCart() {
    const trimmed = note.trim()
    onAdd({
      menuItemId: item.id,
      name: item.name,
      ...(sizes.length > 0 ? { size: sizeName } : {}),
      addons: selectedAddons,
      onion: item.onion_optional ? onion : null,
      ...(trimmed ? { note: trimmed } : {}),
      qty,
      unitPrice: each,
    })
    onClose()
  }

  const tint = '#E3EBF3'

  return (
    <div className="fixed inset-0 flex items-end justify-center bg-[rgba(27,36,51,0.45)]" style={{ zIndex: 50 }} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item.name}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-[24px] bg-[var(--card)] shadow-[0_-12px_40px_rgba(27,36,51,0.18)]"
      >
        <div className="flex justify-center px-4 pt-3">
          <div className="h-1.5 w-10 rounded-full bg-[var(--line)]" aria-hidden />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-full px-2 py-1 text-sm text-[var(--muted)]"
        >
          Close
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          <div className="relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-[16px]" style={{ backgroundColor: tint, border: '1px solid rgba(27,36,51,0.04)' }}>
            {item.photo_url ? (
              <Image src={item.photo_url} alt={item.name} fill sizes="100vw" className="object-cover" />
            ) : (
              <Image src="/logo.png" alt="" width={64} height={64} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.14] mix-blend-multiply" style={{ width: '40%', height: 'auto' }} />
            )}
          </div>
          <h2 className="text-[20px] font-semibold text-[var(--ink)]">{item.name}</h2>
          <p className="mt-1 text-[var(--primary)] font-semibold">{formatRupees(item.price)}</p>
          {item.allergens?.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.allergens.map((a) => (
                <span key={a} className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-[12px] text-[var(--primary)]">{a}</span>
              ))}
            </div>
          ) : null}
          {item.description ? <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{item.description}</p> : null}

          {sizes.length > 0 ? (
            <fieldset className="mt-4">
              <legend className="mb-2 text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">Size</legend>
              <div className="grid grid-cols-2 gap-2">
                {sizes.map((size) => {
                  const selected = size.name === sizeName
                  return (
                    <button
                      key={size.name}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSizeName(size.name)}
                      className={`flex items-center justify-between rounded-2xl border px-3 py-3 text-sm ${selected ? 'border-[var(--primary)] bg-[var(--primary)] text-white' : 'border-[var(--line)] bg-white text-[var(--ink)]'}`}
                    >
                      <span className="font-medium">{size.name}</span>
                      <span className={selected ? 'text-white/80' : 'text-[var(--muted)]'}>{formatRupees(size.price)}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>
          ) : null}

          {addons.length > 0 ? (
            <fieldset className="mt-4">
              <legend className="mb-2 text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">Add-ons</legend>
              <div className="space-y-2">
                {addons.map((addon) => {
                  const checked = addonNames.includes(addon.name)
                  return (
                    <label key={addon.name} className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-white px-3 py-3 text-sm">
                      <button
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleAddon(addon.name)}
                        className={`flex size-5 items-center justify-center rounded-full border ${checked ? 'border-[var(--primary)] bg-[var(--primary)] text-white' : 'border-[var(--line)] bg-white text-transparent'}`}
                      >
                        ✓
                      </button>
                      <span className="flex-1 text-[var(--ink)]">{addon.name}</span>
                      <span className="text-[var(--muted)]">+{formatRupees(addon.price)}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ) : null}

          {item.onion_optional ? (
            <fieldset className="mt-4">
              <legend className="mb-2 text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">Onion</legend>
              <div className="grid grid-cols-2 gap-2">
                {(['with', 'without'] as const).map((option) => {
                  const selected = onion === option
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setOnion(option)}
                      className={`rounded-2xl border px-3 py-3 text-sm capitalize ${selected ? 'border-[var(--primary)] bg-[var(--primary)] text-white' : 'border-[var(--line)] bg-white text-[var(--ink)]'}`}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          ) : null}

          <label className="mt-4 block">
            <span className="mb-2 block text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">Note</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              placeholder="Optional note for the kitchen"
              className="w-full resize-none rounded-[14px] border border-[var(--line)] bg-white px-3 py-2 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)] focus:outline focus:outline-2 focus:outline-[var(--primary)]"
            />
          </label>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">Quantity</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQty((current) => Math.max(1, current - 1))}
                disabled={qty <= 1}
                className="flex size-8 items-center justify-center rounded-full border border-[var(--line)] bg-white text-lg text-[var(--ink)] disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="w-6 text-center font-medium text-[var(--ink)]">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((current) => Math.min(99, current + 1))}
                className="flex size-8 items-center justify-center rounded-full border border-[var(--line)] bg-white text-lg text-[var(--ink)]"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>
          {qty > 1 ? <p className="mt-2 text-right text-sm text-[var(--muted)]">{formatRupees(each)} each</p> : null}
        </div>
        <div className="border-t border-[var(--line)] bg-[var(--card)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={addToCart}
            className="flex h-[52px] w-full items-center justify-between rounded-[16px] bg-[var(--primary)] px-5 font-medium text-white"
          >
            <span>Add to cart</span>
            <span>{formatRupees(lineTotal)}</span>
          </button>
        </div>
      </div>
    </div>
  )
}





