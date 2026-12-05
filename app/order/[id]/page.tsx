import { Suspense } from 'react'
import { OrderView } from '@/components/order/order-view'

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4">
        <div className="w-full max-w-sm rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 text-center shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} className="mx-auto" />
          <div className="skeleton mx-auto mt-5 h-4 w-24 rounded" />
          <p className="mt-3 text-sm text-[var(--muted)]">Loading…</p>
        </div>
      </main>
    }>
      <OrderLoader params={params} />
    </Suspense>
  )
}

async function OrderLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderView id={id} />
}
