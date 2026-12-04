import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import type { MenuItemInsert } from '../lib/types'

function loadEnvFile(path: string) {
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    return
  }

  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

loadEnvFile(resolve(process.cwd(), '.env.local'))

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  console.error(
    'Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local',
  )
  process.exit(1)
}

const supabase = createClient(url, anonKey)

function isMenuItemInsert(value: unknown): value is MenuItemInsert {
  if (!value || typeof value !== 'object') return false
  const item = value as MenuItemInsert
  return (
    typeof item.name === 'string' &&
    typeof item.category === 'string' &&
    typeof item.price === 'number' &&
    typeof item.is_veg === 'boolean' &&
    typeof item.onion_optional === 'boolean' &&
    typeof item.available === 'boolean' &&
    typeof item.sort_order === 'number'
  )
}

async function main() {
  const file = resolve(process.cwd(), 'data/menu.json')
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'))

  if (!Array.isArray(parsed) || !parsed.every(isMenuItemInsert)) {
    console.error('data/menu.json must be an array of menu items')
    process.exit(1)
  }

  const rows = parsed.map((item) => ({
    name: item.name,
    category: item.category,
    description: item.description ?? null,
    price: item.price,
    is_veg: item.is_veg,
    photo_url: item.photo_url ?? null,
    allergens: item.allergens ?? [],
    sizes: item.sizes ?? null,
    addons: item.addons ?? null,
    onion_optional: item.onion_optional,
    available: item.available,
    sort_order: item.sort_order,
  }))

  const { data, error } = await supabase
    .from('menu_items')
    .insert(rows)
    .select('id, name')

  if (error) {
    console.error(error.message)
    process.exit(1)
  }

  console.log(`Inserted ${data.length} menu items`)
  for (const row of data) {
    console.log(`- ${row.name} (${row.id})`)
  }
}

main()
