import { Suspense } from 'react'
import { MenuScreen } from '@/components/menu/menu-screen'

export default function TablePage({ params }: { params: Promise<{ table: string }> }) {
  return (
    <Suspense fallback={<main className="p-6">Loading…</main>}>
      <TableLoader params={params} />
    </Suspense>
  )
}

async function TableLoader({ params }: { params: Promise<{ table: string }> }) {
  const { table } = await params
  return <MenuScreen table={table} />
}
