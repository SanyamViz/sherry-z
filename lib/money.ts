import type { MenuAddon, MenuItem } from '@/lib/types'

export function roundMoney(value: number) {
  return Math.round(value * 100) / 100
}

export function formatRupees(value: number) {
  const amount = roundMoney(value)
  const text = Number.isInteger(amount) ? String(amount) : amount.toFixed(2)
  return `₹${text}`
}

export function unitPrice(
  item: MenuItem,
  sizeName: string | undefined,
  addons: MenuAddon[],
) {
  const size = item.sizes?.find((entry) => entry.name === sizeName)
  const base = size ? size.price : item.price
  const extra = addons.reduce((sum, addon) => sum + addon.price, 0)
  return roundMoney(base + extra)
}
