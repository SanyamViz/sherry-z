'use client'

import { useState } from 'react'
import { BottomSheet } from '@/components/ui/bottom-sheet'
import { formatRupees, unitPrice } from '@/lib/money'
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

  return (
    <BottomSheet
      title={item.name}
      onClose={onClose}
      zIndex={50}
      footer={
        <button
          type="button"
          onClick={addToCart}
          className="flex h-12 w-full items-center justify-between rounded-full bg-[#c46a45] px-5 font-medium text-white active:bg-[#a45536]"
        >
          <span>Add to cart</span>
          <span>{formatRupees(lineTotal)}</span>
        </button>
      }
    >
      {item.description ? (
        <p className="mb-4 text-sm leading-6 text-[#8a6f60]">{item.description}</p>
      ) : null}

      {sizes.length > 0 ? (
        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-medium text-[#3f2a22]">Size</legend>
          <div className="grid grid-cols-2 gap-2">
            {sizes.map((size) => {
              const selected = size.name === sizeName
              return (
                <button
                  key={size.name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSizeName(size.name)}
                  className={`rounded-2xl px-3 py-3 text-left text-sm ${
                    selected
                      ? 'bg-[#3f2a22] text-white'
                      : 'bg-[#f6ebdf] text-[#3f2a22]'
                  }`}
                >
                  <span className="block font-medium">{size.name}</span>
                  <span className={selected ? 'text-white/80' : 'text-[#8a6f60]'}>
                    {formatRupees(size.price)}
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>
      ) : null}

      {addons.length > 0 ? (
        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-medium text-[#3f2a22]">Add-ons</legend>
          <div className="space-y-2">
            {addons.map((addon) => {
              const checked = addonNames.includes(addon.name)
              return (
                <label
                  key={addon.name}
                  className="flex items-center gap-3 rounded-2xl bg-[#f6ebdf] px-3 py-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleAddon(addon.name)}
                    className="size-4 accent-[#c46a45]"
                  />
                  <span className="flex-1 text-[#3f2a22]">{addon.name}</span>
                  <span className="text-[#8a6f60]">+{formatRupees(addon.price)}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
      ) : null}

      {item.onion_optional ? (
        <fieldset className="mb-4">
          <legend className="mb-2 text-sm font-medium text-[#3f2a22]">Onion</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['with', 'without'] as const).map((option) => {
              const selected = onion === option
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setOnion(option)}
                  className={`rounded-2xl px-3 py-3 text-sm capitalize ${
                    selected ? 'bg-[#3f2a22] text-white' : 'bg-[#f6ebdf] text-[#3f2a22]'
                  }`}
                >
                  {option}
                </button>
              )
            })}
          </div>
        </fieldset>
      ) : null}

      <label className="mb-4 block">
        <span className="mb-2 block text-sm font-medium text-[#3f2a22]">Note</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
          placeholder="Optional note for the kitchen"
          className="w-full resize-none rounded-2xl border border-[#eadccb] bg-white px-3 py-2 text-sm text-[#3f2a22] outline-none placeholder:text-[#b39b8b] focus:border-[#c46a45]"
        />
      </label>

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#3f2a22]">Quantity</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setQty((current) => Math.max(1, current - 1))}
            className="flex size-9 items-center justify-center rounded-full bg-[#f6ebdf] text-lg text-[#3f2a22]"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-6 text-center font-medium">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((current) => Math.min(99, current + 1))}
            className="flex size-9 items-center justify-center rounded-full bg-[#f6ebdf] text-lg text-[#3f2a22]"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </div>
      {qty > 1 ? (
        <p className="mt-2 text-right text-sm text-[#8a6f60]">{formatRupees(each)} each</p>
      ) : null}
    </BottomSheet>
  )
}
