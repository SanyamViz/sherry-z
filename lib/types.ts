export type MenuSize = {
  name: string
  price: number
}

export type MenuAddon = {
  name: string
  price: number
}

export type MenuItem = {
  id: string
  name: string
  category: string
  description: string | null
  price: number
  is_veg: boolean
  photo_url: string | null
  allergens: string[]
  sizes: MenuSize[] | null
  addons: MenuAddon[] | null
  onion_optional: boolean
  available: boolean
  sort_order: number
  is_bestseller: boolean
}

export type MenuItemInsert = Omit<MenuItem, 'id'>

export type CartItem = {
  menuItemId: string
  name: string
  category?: string
  photo_url?: string | null
  size?: string
  addons: MenuAddon[]
  onion: 'with' | 'without' | null
  note?: string
  qty: number
  unitPrice: number
}

export type OrderStatus = 'pending' | 'paid' | 'ready' | 'served' | 'cancelled'

export type Order = {
  id: string
  order_no: number
  table_no: number
  customer_name: string | null
  customer_phone: string | null
  items: CartItem[]
  total: number
  status: OrderStatus
  created_at: string
  paid_at: string | null
  ready_at: string | null
  served_at: string | null
  parent_order_id: string | null
  parent_order_no: number | null
  cancel_reason: string | null
}
