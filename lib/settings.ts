import { createAdminClient } from '@/lib/supabase-admin'

export type Settings = {
  wifi_name: string
  wifi_password: string
  cafe_lat: number | null
  cafe_lng: number | null
  radius_m: number
  location_check_enabled: boolean
}

const DEFAULTS: Settings = {
  wifi_name: '',
  wifi_password: '',
  cafe_lat: null,
  cafe_lng: null,
  radius_m: 150,
  location_check_enabled: false,
}

function validateSettings(input: Partial<Settings>): { ok: true; data: Partial<Settings> } | { ok: false; error: string } {
  if (input.wifi_name !== undefined) {
    if (typeof input.wifi_name !== 'string' || input.wifi_name.length > 64) {
      return { ok: false, error: 'WiFi name must be a string up to 64 characters' }
    }
  }
  if (input.wifi_password !== undefined) {
    if (typeof input.wifi_password !== 'string' || input.wifi_password.length > 64) {
      return { ok: false, error: 'WiFi password must be a string up to 64 characters' }
    }
  }
  if (input.cafe_lat !== undefined) {
    if (input.cafe_lat !== null && (typeof input.cafe_lat !== 'number' || input.cafe_lat < -90 || input.cafe_lat > 90)) {
      return { ok: false, error: 'Latitude must be between -90 and 90' }
    }
  }
  if (input.cafe_lng !== undefined) {
    if (input.cafe_lng !== null && (typeof input.cafe_lng !== 'number' || input.cafe_lng < -180 || input.cafe_lng > 180)) {
      return { ok: false, error: 'Longitude must be between -180 and 180' }
    }
  }
  if (input.radius_m !== undefined) {
    if (typeof input.radius_m !== 'number' || input.radius_m < 30 || input.radius_m > 1000) {
      return { ok: false, error: 'Radius must be between 30 and 1000 metres' }
    }
  }
  if (input.location_check_enabled !== undefined) {
    if (typeof input.location_check_enabled !== 'boolean') {
      return { ok: false, error: 'Location check enabled must be a boolean' }
    }
  }
  return { ok: true, data: input }
}

export async function getSettings(): Promise<Settings> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from('settings').select('key, value')
  if (error) {
    const err = new Error(error.message) as Error & { code?: string }
    err.code = error.code
    throw err
  }

  const settings = { ...DEFAULTS }
  for (const row of data ?? []) {
    const key = row.key as keyof Settings
    if (key in settings) {
      ;(settings as any)[key] = row.value
    }
  }
  return settings
}

export async function updateSettings(input: Partial<Settings>): Promise<Settings> {
  const validation = validateSettings(input)
  if (!validation.ok) throw new Error(validation.error)

  const supabase = createAdminClient()
  const updates = Object.entries(validation.data).map(([key, value]) =>
    supabase.from('settings').upsert({ key, value }, { onConflict: 'key' })
  )
  const results = await Promise.all(updates)
  for (const result of results) {
    if (result.error) {
      const err = new Error(result.error.message) as Error & { code?: string }
      err.code = result.error.code
      throw err
    }
  }
  return getSettings()
}