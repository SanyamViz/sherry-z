import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = process.cwd()
const MENU = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/menu.json'), 'utf8'))
const CATEGORIES = [...new Set(MENU.map((m) => m.category))]
const QUERIES = { Burgers: 'veggie burger', Wraps: 'wrap', Drinks: 'soft drink glass' }
const BAD = ['chicken','beef','meat','pork','bacon','sausage','ham','steak','fish','shrimp','prawn','salmon','tuna','egg','eggs','pepperoni','salami','lamb','mutton','seafood','beer','wine','whiskey','vodka','alcohol','cocktail','liquor','person','people','man','woman','portrait']

function slugify(c) { return c.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim().replace(/\s+/g,'-') }

const cachePath = path.join(ROOT, 'photos-raw', 'cache.json')
const creditsPath = path.join(ROOT, 'photos-raw', 'credits.json')
const outDir = path.join(ROOT, 'public', 'menu', 'categories')
fs.mkdirSync(path.join(ROOT,'photos-raw'), {recursive:true})
fs.mkdirSync(outDir, {recursive:true})

let cache = {}
if (fs.existsSync(cachePath)) cache = JSON.parse(fs.readFileSync(cachePath,'utf8'))
let credits = {}
if (fs.existsSync(creditsPath)) credits = JSON.parse(fs.readFileSync(creditsPath,'utf8'))

function sleep(ms){return new Promise(r=>setTimeout(r,ms))}

async function fetchJson(url) {
  const res = await fetch(url)
  if (res.status === 429) { console.log('rate limited, run again in an hour'); process.exit(0) }
  if (!res.ok) throw new Error('http '+res.status)
  return res.json()
}

for (const cat of CATEGORIES) {
  const slug = slugify(cat)
  const outFile = path.join(outDir, slug + '.webp')
  if (fs.existsSync(outFile)) { console.log('skip existing', slug); continue }
  const q = QUERIES[cat] || cat.toLowerCase()
  if (!cache[cat]) {
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license=cc0,pdm,by&license_type=commercial&category=photograph&aspect_ratio=square&page_size=20&mature=false`
    const data = await fetchJson(url)
    cache[cat] = data.results || []
    fs.writeFileSync(cachePath, JSON.stringify(cache,null,2))
    await sleep(2000)
  }
  const results = cache[cat] || []
  const keywords = q.toLowerCase().split(/\s+/)
  const candidates = results.filter((r) => {
    const title = (r.title||'').toLowerCase()
    const tags = (r.tags||[]).map(t=>(t.name||'').toLowerCase())
    const all = [title, ...tags].join(' ')
    if (BAD.some(b => all.includes(b))) return false
    if (!(title.includes(keywords[0]) || tags.some(t=>keywords.some(k=>t.includes(k))))) return false
    if (r.width && r.height) {
      const short = Math.min(r.width, r.height)
      if (short < 600) return false
    }
    return true
  })
  // prefer cc0/pdm
  let pool = candidates.filter(r => r.license === 'cc0' || r.license === 'pdm')
  if (pool.length === 0) pool = candidates.filter(r => r.license === 'by')
  let chosen = null
  for (const c of pool) {
    try {
      const controller = new AbortController()
      const t = setTimeout(() => controller.abort(), 20000)
      const res = await fetch(c.url, { signal: controller.signal })
      clearTimeout(t)
      if (!res.ok) continue
      const buf = Buffer.from(await res.arrayBuffer())
      await sharp(buf).resize(800,800,{fit:'cover'}).webp({quality:75}).toFile(outFile)
      chosen = c
      break
    } catch { continue }
  }
  if (!chosen) { console.log('no candidate for', cat); continue }
  credits[slug] = {
    title: chosen.title,
    creator: chosen.creator,
    license: chosen.license,
    license_version: chosen.license_version,
    foreign_landing_url: chosen.foreign_landing_url,
    attribution: chosen.attribution,
  }
  fs.writeFileSync(creditsPath, JSON.stringify(credits,null,2))
  console.log('done', slug)
}
console.log('finished')
PY