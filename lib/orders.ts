import { supabase } from '@/lib/supabase'
import type { CartItem } from '@/lib/types'
import { createAdminClient } from '@/lib/supabase-admin'
import { pendingExpiryMs } from '@/lib/config'

export async function placeOrder(input: {
  tableNo: number
  customerName: string
  customerPhone: string
  items: CartItem[]
  total: number
}) {
  if (!supabase) {
    throw new Error('Connect Supabase to place an order.')
  }

  const { data, error } = await supabase
    .from('orders')
    .insert({
      table_no: input.tableNo,
      customer_name: input.customerName,
      customer_phone: input.customerPhone,
      items: input.items,
      total: input.total,
      status: 'pending',
    })
    .select('id, order_no')
    .single()

  if (error) {
    const err = new Error(error.message) as Error & { code?: string }
    err.code = error.code
    throw err
  }

  return data as { id: string; order_no: number | null }
}

export async function expireStaleOrders() {
  const supabase = createAdminClient()
  const expiryThreshold = new Date(Date.now() - pendingExpiryMs()).toISOString()
  const { error } = await supabase
    .from('orders')
    .update({ status: 'cancelled', cancel_reason: 'expired' })
    .eq('status', 'pending')
    .lt('created_at', expiryThreshold)
  if (error) {
    const err = new Error(error.message) as Error & { code?: string }
    err.code = error.code
    throw err
  }
}
