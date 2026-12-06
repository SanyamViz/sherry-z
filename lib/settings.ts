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

const TEXT_KEYS = ['wifi_name', 'wifi_password'] as const
const NUMBER_KEYS = ['radius_m'] as const
const BOOLEAN_KEYS = ['location_check_enabled'] as const
const NULLABLE_NUMBER_KEYS = ['cafe_lat', 'cafe_lng'] as const

type TextKey = typeof TEXT_KEYS[number]
type NumberKey = typeof NUMBER_KEYS[number]
type BooleanKey = typeof BOOLEAN_KEYS[number]
type NullableNumberKey = typeof NULLABLE_NUMBER_KEYS[number]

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

  const settings = { ...DEFAULTS } as Settings
  for (const row of data ?? []) {
    const key = row.key as string
    if (key in settings) {
      const value = row.value
      if (key === 'wifi_name' || key === 'wifi_password') {
        settings[key as 'wifi_name' | 'wifi_password'] = typeof value === 'string' ? value : String(value)
      } else if (key === 'radius_m') {
        settings.radius_m = typeof value === 'number' ? value : Number(value)
      } else if (key === 'location_check_enabled') {
        settings.location_check_enabled = typeof value === 'boolean' ? value : Boolean(value)
      } else if (key === 'cafe_lat' || key === 'cafe_lng') {
        const num = value === null ? null : Number(value)
        if (key === 'cafe_lat') settings.cafe_lat = num
        else settings.cafe_lng = num
      }
    }
  }
  return settings
}

export async function updateSettings(input: Partial<Settings>): Promise<Settings> {
  const validation = validateSettings(input)
  if (!validation.ok) throw new Error(validation.error)

  const supabase = createAdminClient()

  const providedKeys = Object.keys(validation.data) as string[]
  for (const key of providedKeys) {
    const value = validation.data[key as keyof Settings]

    if (value === undefined) continue

    if ((key === 'wifi_name' || key === 'wifi_password') && value === '') {
      const { error } = await supabase.from('settings').delete().eq('key', key)
      if (error) {
        const err = new Error(error.message) as Error & { code?: string }
        err.code = error.code
        throw err
      }
      continue
    }

    let jsonValue: string | number | boolean | null = null
    if (key === 'wifi_name' || key === 'wifi_password') {
      jsonValue = value as string
    } else if (key === 'radius_m') {
      jsonValue = value as number
    } else if (key === 'location_check_enabled') {
      jsonValue = value as boolean
    } else if (key === 'cafe_lat' || key === 'cafe_lng') {
      jsonValue = value === null ? null : (value as number)
    }

    const { error } = await supabase
      .from('settings')
      .upsert({ key, value: jsonValue }, { onConflict: 'key' })
    if (error) {
      const err = new Error(error.message) as Error & { code?: string }
      err.code = error.code
      throw err
    }
  }

  return getSettings()
}