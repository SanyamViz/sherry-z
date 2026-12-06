'use client'

import { useEffect, useState } from 'react'
import { CartBar } from '@/components/cart/cart-bar'
import { CartSheet } from '@/components/cart/cart-sheet'
import { ItemSheet } from '@/components/cart/item-sheet'
import { useCart } from '@/components/cart/cart-provider'
import { CategoryTabs } from '@/components/menu/category-tabs'
import { ItemCard } from '@/components/menu/item-card'
import { MenuSkeleton } from '@/components/menu/menu-skeleton'
import { MenuToolbar } from '@/components/menu/menu-toolbar'
import { filterMenu, groupMenu, getCategoriesWithBestsellers, type MenuSource, categoryDomId } from '@/lib/menu'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import type { MenuItem } from '@/lib/types'

function parseTable(table: string) {
  const n = Number(table)
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null
}

export function MenuScreen({ table }: { table: string }) {
  const tableNo = parseTable(table)
  const searchParams = useSearchParams()
  const fromOrderId = searchParams.get('from') || undefined
  const { setTableNo, addItem, count, setParentOrderId, setCustomerName, setCustomerPhone } = useCart()
  const [menu, setMenu] = useState<MenuItem[]>([])
  const [source, setSource] = useState<MenuSource | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selected, setSelected] = useState<MenuItem | null>(null)
  const [cartOpen, setCartOpen] = useState(false)

  useEffect(() => {
    if (tableNo !== null) setTableNo(tableNo)
  }, [tableNo, setTableNo])

  useEffect(() => {
    if (fromOrderId) setParentOrderId(fromOrderId)
  }, [fromOrderId, setParentOrderId])

  useEffect(() => {
    try {
      const raw = localStorage.getItem('sherryz-customer')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed.name) setCustomerName(parsed.name)
        if (parsed.phone) setCustomerPhone(parsed.phone)
      }
    } catch {}
  }, [setCustomerName, setCustomerPhone])

  useEffect(() => {
    if (tableNo === null) return
    let cancelled = false
    setStatus('loading')
    setError('')
    fetch('/api/menu')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load menu')
        return res.json()
      })
      .then((result) => {
        if (cancelled) return
        setMenu(result.items)
        setSource(result.source)
        setStatus('ready')
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        setError(loadError instanceof Error ? loadError.message : 'Could not load the menu')
        setStatus('error')
      })
    return () => { cancelled = true }
  }, [tableNo, reload])

  const bestsellerCategories = getCategoriesWithBestsellers(menu)
  const hasBestsellers = bestsellerCategories.length > 0
  const normalCategories = Array.from(new Set(menu.map((item) => item.category))).sort()
  const allCategories = hasBestsellers ? ['Bestsellers', ...normalCategories] : normalCategories

  const groups = groupMenu(filterMenu(menu, 'all', query))
  const groupsMap = new Map(groups.map((g) => [g.category, g.items]))
  const categories = hasBestsellers
    ? ['Bestsellers', ...groups.map((g) => g.category)]
    : groups.map((g) => g.category)

  useEffect(() => {
    if (categories.length === 0) return
    if (!categories.includes(selectedCategory)) setSelectedCategory(categories[0])
  }, [categories, selectedCategory])

  useEffect(() => {
    if (status !== 'ready' || !selectedCategory || query.trim()) return
    const el = document.getElementById(categoryDomId(selectedCategory))
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [selectedCategory, status, query])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (selected) setSelected(null)
      else if (cartOpen) setCartOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, cartOpen])

  if (tableNo === null) {
    return (
<main className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4">
        <div className="w-full max-w-sm rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 text-center shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
          <img src="/logo-transparent.png" alt="Sherry'z" style={{ width: 52 }} className="mx-auto" />
          <p className="mt-4 text-lg font-semibold text-[var(--ink)]">This table link isn&apos;t valid.</p>
        </div>
      </main>
    )
  }

  const searching = query.trim().length > 0
  const visibleItems = searching
    ? groups.flatMap((g) => g.items.map((it) => ({ ...it, _cat: g.category })))
    : selectedCategory === 'Bestsellers'
      ? menu.filter((item) => item.is_bestseller)
      : (groupsMap.get(selectedCategory) ?? [])

  return (
<main className={`mx-auto min-h-dvh w-full max-w-[560px] px-4 text-[var(--ink)] ${count > 0 ? 'pb-28' : 'pb-8'}`}>
      <div aria-hidden className="pointer-events-none fixed inset-0" style={{ zIndex: -1, backgroundImage: 'url(/bg.webp)', backgroundSize: 'cover', backgroundPosition: 'center top', filter: 'grayscale(1) blur(2px)', opacity: 0.45 }} />
      <div aria-hidden className="pointer-events-none fixed top-0 left-0 right-0 h-20 z-[-1]" style={{ background: 'linear-gradient(to bottom, rgba(237,241,245,0.55), rgba(237,241,245,0))' }} />
      <header className="z-20">
        <div className="flex items-center justify-between py-3">
          <Image src="/logo-transparent.png" alt="Sherry'z" width={120} height={52} priority style={{ height: 52, width: 'auto' }} />
          <p className="rounded-full border border-[var(--line)] bg-[var(--card)] px-3.5 py-1.5 text-sm font-semibold text-[var(--primary)]">Table {tableNo}</p>
        </div>
      </header>

      {status === 'loading' ? <MenuSkeleton /> : null}
      {status === 'error' ? (
        <div className="px-4 py-8">
          <div className="rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 text-center shadow-[0_1px_3px_rgba(27,36,51,0.06)]">
            <img src="/logo-transparent.png" alt="" style={{ width: 48 }} className="mx-auto" />
            <p className="mt-3 text-sm text-[var(--ink)]">{error}</p>
            <button type="button" onClick={() => setReload((c) => c + 1)} className="mt-4 rounded-full bg-[var(--primary)] px-5 py-2 text-sm font-medium text-white">Try again</button>
          </div>
        </div>
      ) : null}

      {status === 'ready' ? (
        <>
          {source === 'sample' ? <p className="px-4 pt-3 text-xs text-[var(--muted)]">Sample menu until Supabase is connected.</p> : null}
          <MenuToolbar query={query} onQuery={setQuery} />
          <CategoryTabs categories={categories} active={selectedCategory} onSelect={(c) => { setSelectedCategory(c); (document.getElementById('dish-grid') as HTMLElement)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} />
          <div id="dish-grid" className="px-4 pt-2">
            <h2 className="mb-3 text-[13px] font-semibold tracking-[0.04em] text-[var(--muted)] uppercase">
              {searching ? `Results for '${query}'` : `${selectedCategory} · ${visibleItems.length} items`}
            </h2>
            {visibleItems.length === 0 ? (
              <p className="py-10 text-sm text-[var(--muted)]">{searching ? 'No dishes found' : 'No dishes match.'}</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {visibleItems.map((item: any) => (
                  <div key={item.id}>
                    <ItemCard item={item} onAdd={setSelected} priority={visibleItems.indexOf(item) < 4} />
                    {searching ? <p className="mt-1 text-xs text-[var(--muted)]">{item._cat}</p> : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}

      {cartOpen ? null : <CartBar onOpen={() => setCartOpen(true)} />}
      {selected ? <ItemSheet item={selected} onClose={() => setSelected(null)} onAdd={addItem} /> : null}
{cartOpen ? <CartSheet menu={menu} onClose={() => setCartOpen(false)} onPickItem={(item) => setSelected(item)} /> : null}
    </main>
  )
}

