import { Suspense } from 'react'
import { MenuScreen } from '@/components/menu/menu-screen'
import { MenuSkeleton } from '@/components/menu/menu-skeleton'

export default function TablePage({ params }: { params: Promise<{ table: string }> }) {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <TableLoader params={params} />
    </Suspense>
  )
}

async function TableLoader({ params }: { params: Promise<{ table: string }> }) {
  const { table } = await params
  return <MenuScreen table={table} />
}
