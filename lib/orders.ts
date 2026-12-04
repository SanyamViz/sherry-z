import { supabase } from '@/lib/supabase'
import type { CartItem } from '@/lib/types'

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

  if (error) throw new Error(error.message)

  return data as { id: string; order_no: number | null }
}
