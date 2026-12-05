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
import {
  categoryDomId,
  filterMenu,
  groupMenu,
  type DietFilter,
  type MenuSource,
} from '@/lib/menu'
import { fetchAvailableMenu } from '@/lib/menu'
import type { MenuItem } from '@/lib/types'

function parseTable(table: string) {
  const n = Number(table)
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null
}

export function MenuScreen({ table }: { table: string }) {
  const tableNo = parseTable(table)
  const { setTableNo, addItem, count } = useCart()
  const [menu, setMenu] = useState<MenuItem[]>([])
  const [source, setSource] = useState<MenuSource | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [query, setQuery] = useState('')
  const [diet, setDiet] = useState<DietFilter>('all')
  const [active, setActive] = useState('')
  const [selected, setSelected] = useState<MenuItem | null>(null)
  const [cartOpen, setCartOpen] = useState(false)

  useEffect(() => {
    if (tableNo !== null) setTableNo(tableNo)
  }, [tableNo, setTableNo])

  useEffect(() => {
    if (tableNo === null) return
    let cancelled = false
    setStatus('loading')
    setError('')
    fetchAvailableMenu()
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
    return () => {
      cancelled = true
    }
  }, [tableNo, reload])

  const groups = groupMenu(filterMenu(menu, diet, query))
  const categories = groups.map((group) => group.category)

  useEffect(() => {
    if (categories.length === 0) return
    if (!categories.includes(active)) setActive(categories[0])
  }, [active, categories])

  useEffect(() => {
    if (status !== 'ready' || categories.length === 0) return
    const sections = categories
      .map((category) => document.getElementById(categoryDomId(category)))
      .filter((section): section is HTMLElement => section !== null)
    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        const id = visible?.target.id
        const match = categories.find((category) => categoryDomId(category) === id)
        if (match) setActive(match)
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.1, 0.4, 0.7] },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [status, categories])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (selected) setSelected(null)
      else if (cartOpen) setCartOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, cartOpen])

  function selectCategory(category: string) {
    setActive(category)
    document.getElementById(categoryDomId(category))?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  if (tableNo === null) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col bg-[#f3eadf] px-4 py-8 text-[#3f2a22]">
        <p className="font-serif text-2xl">Sherry&apos;z</p>
        <p className="mt-3 text-sm text-[#8a6f60]">This table link isn&apos;t valid.</p>
      </main>
    )
  }

  return (
    <main
      className={`mx-auto min-h-dvh w-full max-w-lg bg-[#f3eadf] text-[#3f2a22] ${count > 0 ? 'pb-28' : 'pb-8'}`}
    >
      <header className="sticky top-0 z-20 border-b border-[#eadccb] bg-[#f3eadf]/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3">
          <p className="font-serif text-2xl leading-none tracking-tight">Sherry&apos;z</p>
          <p className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[#7a3b28] shadow-sm">
            Table {tableNo}
          </p>
        </div>
      </header>

      {status === 'loading' ? <MenuSkeleton /> : null}

      {status === 'error' ? (
        <div className="px-4 py-8">
          <p className="text-sm text-[#9b2c2c]">{error}</p>
          <button
            type="button"
            onClick={() => setReload((current) => current + 1)}
            className="mt-4 rounded-full bg-[#c46a45] px-4 py-2 text-sm font-medium text-white"
          >
            Try again
          </button>
        </div>
      ) : null}

      {status === 'ready' ? (
        <>
          {source === 'sample' ? (
            <p className="px-4 pt-3 text-xs text-[#8a6f60]">
              Sample menu until Supabase is connected.
            </p>
          ) : null}
          <MenuToolbar query={query} diet={diet} onQuery={setQuery} onDiet={setDiet} />
          <CategoryTabs categories={categories} active={active} onSelect={selectCategory} />
          {groups.length === 0 ? (
            <p className="px-4 py-10 text-sm text-[#8a6f60]">No dishes match.</p>
          ) : (
            <div className="space-y-6 px-4 pt-2">
              {groups.map((group) => (
                <section
                  key={group.category}
                  id={categoryDomId(group.category)}
                  className="scroll-mt-28"
                >
                  <h2 className="mb-3 text-sm font-semibold tracking-wide text-[#8a6f60] uppercase">
                    {group.category}
                  </h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {group.items.map((item) => (
                      <ItemCard key={item.id} item={item} onAdd={setSelected} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      ) : null}

      {cartOpen ? null : <CartBar onOpen={() => setCartOpen(true)} />}

      {selected ? (
        <ItemSheet item={selected} onClose={() => setSelected(null)} onAdd={addItem} />
      ) : null}

      {cartOpen ? (
        <CartSheet
          menu={menu}
          onClose={() => setCartOpen(false)}
          onPickItem={(item) => setSelected(item)}
        />
      ) : null}
    </main>
  )
}
