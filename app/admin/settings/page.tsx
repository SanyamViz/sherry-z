'use client'

import { useEffect, useState } from 'react'

type Settings = {
  wifi_name: string
  wifi_password: string
  cafe_lat: number | null
  cafe_lng: number | null
  radius_m: number
  location_check_enabled: boolean
}

export default function AdminSettingsPage() {
  const [status, setStatus] = useState<'loading' | 'authed' | 'pin'>('loading')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [rateLimited, setRateLimited] = useState(false)
  const [settings, setSettings] = useState<Settings>({
    wifi_name: '',
    wifi_password: '',
    cafe_lat: null,
    cafe_lng: null,
    radius_m: 150,
    location_check_enabled: false,
  })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ message: string; kind: 'ok' | 'bad' } | null>(null)
  const [geoLocating, setGeoLocating] = useState(false)
  const [geoAccuracy, setGeoAccuracy] = useState<number | null>(null)
  const [pendingGeo, setPendingGeo] = useState<{ lat: number; lng: number; accuracy: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/staff/session')
      .then((r) => { if (!cancelled) setStatus(r.ok ? 'authed' : 'pin') })
      .catch(() => { if (!cancelled) setStatus('pin') })
    return () => { cancelled = true }
  }, [])

  async function loadSettings() {
    try {
      const res = await fetch('/api/staff/settings')
      if (!res.ok) throw new Error('Failed to load')
      const data = await res.json()
      setSettings(data)
    } catch {
      setToast({ message: 'Failed to load settings', kind: 'bad' })
    }
  }

  useEffect(() => {
    if (status === 'authed') loadSettings()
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

  function handleChange(key: keyof Settings, value: any) {
    setSettings((s) => ({ ...s, [key]: value }))
  }

  async function handleSave() {
    setSaving(true)
    try {
      const res = await fetch('/api/staff/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to save')
      }
      const data = await res.json()
      setSettings(data)
      showToast('Settings saved', 'ok')
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to save', 'bad')
    } finally {
      setSaving(false)
    }
  }

  function requestLocation() {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported', 'bad')
      return
    }
    setGeoLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        const accuracy = pos.coords.accuracy
        setGeoAccuracy(accuracy)
        setPendingGeo({ lat, lng, accuracy })
        setGeoLocating(false)
      },
      (err) => {
        setGeoLocating(false)
        showToast(`Location error: ${err.message}`, 'bad')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  function confirmLocation() {
    if (!pendingGeo) return
    handleChange('cafe_lat', Number(pendingGeo.lat.toFixed(4)))
    handleChange('cafe_lng', Number(pendingGeo.lng.toFixed(4)))
    setPendingGeo(null)
    setGeoAccuracy(null)
    showToast('Location set — remember to save', 'ok')
  }

  function cancelLocation() {
    setPendingGeo(null)
    setGeoAccuracy(null)
  }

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
          <h1 className="font-serif text-2xl text-[var(--ink)]">Settings</h1>
        </div>
        <div className="flex items-center gap-3">
          <a href="/counter" className="text-sm text-[var(--primary)]">Counter</a>
          <a href="/kitchen" className="text-sm text-[var(--primary)]">Kitchen</a>
          <button onClick={logout} className="text-sm text-[var(--muted)]">Log out</button>
        </div>
      </header>

      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-xl px-4 py-3 text-white shadow-lg ${toast.kind === 'bad' ? 'bg-[var(--danger)]' : 'bg-[var(--ok)]'}`}>
          {toast.message}
        </div>
      )}

      <div className="max-w-xl space-y-6">
        <section className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-6">
          <h2 className="mb-4 text-lg font-semibold">WiFi</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-[var(--muted)]">WiFi name (SSID)</label>
              <input
                type="text"
                value={settings.wifi_name}
                onChange={(e) => handleChange('wifi_name', e.target.value)}
                className="mt-1 w-full h-11 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)]"
                maxLength={64}
              />
            </div>
            <div>
              <label className="block text-sm text-[var(--muted)]">WiFi password</label>
              <input
                type="text"
                value={settings.wifi_password}
                onChange={(e) => handleChange('wifi_password', e.target.value)}
                className="mt-1 w-full h-11 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)] font-mono"
                maxLength={64}
              />
            </div>
          </div>
        </section>

        <section className="rounded-[20px] border border-[var(--line)] bg-[var(--card)] p-6">
          <h2 className="mb-4 text-lg font-semibold">Location check</h2>
          <div className="space-y-4">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={settings.location_check_enabled}
                onChange={(e) => handleChange('location_check_enabled', e.target.checked)}
                className="h-5 w-5 rounded border-[var(--line)] text-[var(--primary)]"
              />
              <span className="text-sm text-[var(--ink)]">Enable location check for ordering</span>
            </label>
            {settings.location_check_enabled && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm text-[var(--muted)]">Radius (metres)</label>
                  <input
                    type="number"
                    value={settings.radius_m}
                    onChange={(e) => handleChange('radius_m', Math.max(30, Math.min(1000, Number(e.target.value))))}
                    className="mt-1 w-full h-11 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 text-[var(--ink)]"
                    min={30}
                    max={1000}
                  />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={requestLocation}
                      disabled={geoLocating}
                      className="h-11 rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 text-[var(--ink)]"
                    >
                      {geoLocating ? 'Locating…' : 'Set cafe location to my current position'}
                    </button>
                    {geoAccuracy !== null && (
                      <span className="text-sm text-[var(--muted)]">Accuracy: ~{Math.round(geoAccuracy)} m</span>
                    )}
                  </div>
                  {pendingGeo && (
                    <div className="rounded-xl border border-[var(--primary)] bg-[var(--primary-soft)] p-3 text-sm">
                      <div>Latitude: {pendingGeo.lat.toFixed(4)}</div>
                      <div>Longitude: {pendingGeo.lng.toFixed(4)}</div>
                      <div className="mt-2 flex gap-2">
                        <button onClick={confirmLocation} className="rounded-xl bg-[var(--primary)] px-3 py-1.5 text-white">Confirm</button>
                        <button onClick={cancelLocation} className="rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-1.5 text-[var(--ink)]">Cancel</button>
                      </div>
                    </div>
                  )}
                  <div className="text-sm text-[var(--muted)]">
                    Current saved: {settings.cafe_lat !== null ? `${settings.cafe_lat.toFixed(4)}, ${settings.cafe_lng!.toFixed(4)}` : 'Not set'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="flex justify-end">
          <button onClick={handleSave} disabled={saving} className="h-11 rounded-xl bg-[var(--primary)] px-6 text-white disabled:opacity-60">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </main>
  )
}