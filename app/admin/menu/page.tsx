'use client'

import { useEffect, useState } from 'react'
import { createAdminClient } from '@/lib/supabase-admin'
import type { MenuItem } from '@/lib/types'
import { formatRupees } from '@/lib/money'

export default function AdminMenuPage() {
  const [status, setStatus] = useState<'loading' | 'authed' | 'pin'>('loading')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [rateLimited, setRateLimited] = useState(false)
  const [items, setItems] = useState<MenuItem[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState<string | null>(null)
  const [toast, setToast] = useState<{ message: string; kind: 'ok' | 'bad' } | null>(null)
  const [confirmAllAvailable, setConfirmAllAvailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/staff/session')
      .then((r) => { if (!cancelled) setStatus(r.ok ? 'authed' : 'pin') })
      .catch(() => { if (!cancelled) setStatus('pin') })
    return () => { cancelled = true }
  }, [])

  async function loadMenu() {
    try {
      const res = await fetch('/api/staff/menu')
      if (!res.ok) throw new Error('Failed to load menu')
      const data = (await res.json()) as MenuItem[]
      setItems(data)
      const cats = Array.from(new Set(data.map((item) => item.category))).sort()
      setCategories(cats)
      setSelectedCategory('all')
    } catch {
      setToast({ message: 'Failed to load menu', kind: 'bad' })
    }
  }

  useEffect(() => {
    if (status === 'authed') loadMenu()
  }, [status])

  async function submitPin() {
    const res = await fetch('/api/verify-pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) })
    if (res.status === 429) { setRateLimited(true); return }
    const data = await res.json()
    if (data.ok) setStatus('authed'); else { setPin(''); setPinError('Wrong PIN') }
  }

  async function logout() {
    await fetch('/api/logout', { method: 'POST' })
    setStatus('pin')
  }

  function showToast(message: string, kind: 'ok' | 'bad') {
    setToast({ message, kind })
    setTimeout(() => setToast(null), 4000)
  }

  async function updateItem(itemId: string, patch: Partial<MenuItem>, previousValue: any, field: string) {
    setSaving(itemId)
    try {
      const res = await fetch(`/api/staff/menu/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to save')
      }
      const updated = await res.json()
      setItems((prev) => prev.map((item) => (item.id === itemId ? updated : item)))
      showToast('Saved', 'ok')
    } catch (e) {
      setItems((prev) => prev.map((item) => (item.id === itemId ? { ...item, [field]: previousValue } : item)))
      showToast(e instanceof Error ? e.message : 'Failed to save', 'bad')
    } finally {
      setSaving(null)
    }
  }

  function handleNameChange(item: MenuItem, value: string) {
    const trimmed = value.trim()
    if (trimmed.length > 60) return
    updateItem(item.id, { name: trimmed }, item.name, 'name')
  }

  function handlePriceChange(item: MenuItem, value: string) {
    const price = Number(value)
    if (!Number.isInteger(price) || price < 0 || price > 5000) return
    updateItem(item.id, { price }, item.price, 'price')
  }

  function handleAvailableToggle(item: MenuItem) {
    updateItem(item.id, { available: !item.available }, item.available, 'available')
  }

  function handleBestsellerToggle(item: MenuItem) {
    updateItem(item.id, { is_bestseller: !item.is_bestseller }, item.is_bestseller, 'is_bestseller')
  }

  async function markAllAvailable() {
    const unavailableItems = items.filter((item) => !item.available)
    if (unavailableItems.length === 0) return
    for (const item of unavailableItems) {
      try {
        const res = await fetch(`/api/staff/menu/${item.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ available: true }),
        })
        if (!res.ok) throw new Error('Failed')
        setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, available: true } : i)))
      } catch {
        showToast(`Failed to mark ${item.name} available`, 'bad')
      }
    }
    showToast('All items marked available', 'ok')
    setConfirmAllAvailable(false)
  }

  const filteredItems = items.filter((item) => {
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false
    if (query.trim() && !item.name.toLowerCase().includes(query.trim().toLowerCase())) return false
    return true
  })

  if (status === 'loading') {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-3">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} />
          <div className="h-5 w-5 rounded-full border-4 border-[var(--line)] border-t-[var(--primary)] animate-[spin_1s_linear_infinite]" />
        </div>
      </main>
    )
  }
  if (status === 'pin') {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg)]">
        <div className="w-72 space-y-3 rounded-[24px] border border-[var(--line)] bg-[var(--card)] p-6 shadow">
          <img src="/logo-transparent.png" alt="" style={{ width: 52 }} className="mx-auto" />
          <h1 className="text-center text-2xl font-semibold text-[var(--ink)]">Admin PIN</h1>
          <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)]" />
          {rateLimited ? <p className="text-sm text-[var(--danger)]">Too many attempts. Try later.</p> : null}
          {pinError ? <p className="text-sm text-[var(--danger)]">{pinError}</p> : null}
          <button onClick={submitPin} className="h-11 w-full rounded-xl bg-[var(--primary)] text-white">Enter</button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-[var(--bg)] p-6">
      <header className="mb-6 flex items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
        <div className="flex items-center gap-3">
          <img src="/logo-transparent.png" alt="" style={{ width: 44 }} />
          <h1 className="font-serif text-2xl text-[var(--ink)]">Menu</h1>
        </div>
        <div className="flex items-center gap-3">
          <a href="/counter" className="text-sm text-[var(--primary)]">Counter</a>
          <a href="/kitchen" className="text-sm text-[var(--primary)]">Kitchen</a>
          <a href="/admin/settings" className="text-sm text-[var(--primary)]">Settings</a>
          <button onClick={logout} className="text-sm text-[var(--muted)]">Log out</button>
        </div>
      </header>

      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-xl px-4 py-3 text-white shadow-lg ${toast.kind === 'bad' ? 'bg-[var(--danger)]' : 'bg-[var(--ok)]'}`}>
          {toast.message}
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col gap-4">
          <input
            type="search"
            placeholder="Search menu items…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)]"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-full px-3 py-1.5 text-sm shadow-[0_1px_4px_rgba(27,36,51,0.08)] ${
                selectedCategory === 'all' ? 'bg-[var(--primary)] text-white' : 'bg-[var(--card)] text-[var(--ink)] border border-[var(--line)]'
              }`}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-3 py-1.5 text-sm shadow-[0_1px_4px_rgba(27,36,51,0.08)] ${
                  selectedCategory === category ? 'bg-[var(--primary)] text-white' : 'bg-[var(--card)] text-[var(--ink)] border border-[var(--line)]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-[var(--muted)]">
            {filteredItems.length} of {items.length} items
          </p>
          {items.some((item) => !item.available) && (
            <button
              type="button"
              onClick={() => setConfirmAllAvailable(true)}
              className="h-9 rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 text-sm text-[var(--ink)]"
            >
              Mark everything available
            </button>
          )}
        </div>

        {confirmAllAvailable && (
          <div className="rounded-xl border border-[var(--warn)] bg-[var(--warn-soft)] p-4 text-sm">
            <p className="font-medium text-[var(--warn)]">Mark all items as available?</p>
            <p className="mt-1 text-[var(--muted)]">This will set available=true for all currently unavailable items.</p>
            <div className="mt-3 flex gap-2">
              <button onClick={markAllAvailable} className="h-9 rounded-xl bg-[var(--warn)] px-4 text-white text-sm">Confirm</button>
              <button onClick={() => setConfirmAllAvailable(false)} className="h-9 rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 text-sm text-[var(--ink)]">Cancel</button>
            </div>
          </div>
        )}

        <div className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] overflow-hidden">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-[var(--muted)]">
              {query ? 'No items match your search.' : 'No items in this category.'}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {filteredItems.map((item) => (
                <li key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0 flex-1">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => handleNameChange(item, e.target.value)}
                      onBlur={(e) => handleNameChange(item, e.target.value)}
                      className="min-w-[200px] flex-1 h-10 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)] font-medium"
                      maxLength={60}
                    />
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-[var(--muted)]">{item.category}</span>
                      <span className={`text-sm font-medium ${item.price === 0 ? 'text-[var(--danger)]' : 'text-[var(--ink)]'}`}>
                        {item.price === 0 ? 'No price' : formatRupees(item.price)}
                      </span>
                      <input
                        type="number"
                        value={item.price}
                        onChange={(e) => handlePriceChange(item, e.target.value)}
                        onBlur={(e) => handlePriceChange(item, e.target.value)}
                        className="w-24 h-10 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)] text-right"
                        min={0}
                        max={5000}
                        step={1}
                        inputMode="numeric"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.available}
                        onChange={() => handleAvailableToggle(item)}
                        className="h-6 w-6 rounded border-[var(--line)] text-[var(--primary)]"
                      />
                      <span className="text-sm font-medium text-[var(--ink)]">Available</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.is_bestseller}
                        onChange={() => handleBestsellerToggle(item)}
                        className="h-6 w-6 rounded border-[var(--line)] text-[var(--warn)]"
                      />
                      <span className="text-sm font-medium text-[var(--ink)]">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className={item.is_bestseller ? 'text-[var(--warn)]' : 'text-[var(--muted)]'}><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                        Bestseller
                      </span>
                    </label>
                    {saving === item.id && (
                      <span className="text-xs text-[var(--muted)] animate-pulse">Saving…</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  )
}