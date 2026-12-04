import { Suspense } from 'react'
import { OrderView } from '@/components/order/order-view'

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="p-6">Loading…</main>}>
      <OrderLoader params={params} />
    </Suspense>
  )
}

async function OrderLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderView id={id} />
}
