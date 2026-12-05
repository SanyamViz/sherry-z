import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = process.cwd()
const IN = path.join(ROOT, 'photos-raw', 'categories')
const OUT = path.join(ROOT, 'public', 'menu', 'categories')
const SLUGS = ['burgers','pasta','garlic-bread','pizza','sandwiches','wraps','salads','quick-bites','coffee','shakes','soft-drinks','desserts']
fs.mkdirSync(OUT, { recursive: true })
if (!fs.existsSync(IN)) { console.log('no input dir'); process.exit(0) }
const files = fs.readdirSync(IN).filter(f => /\.(jpe?g|png|webp)$/i.test(f))
const found = new Set()
for (const f of files) {
  const base = path.basename(f, path.extname(f))
  const slug = base.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim().replace(/\s+/g,'-')
  if (!SLUGS.includes(slug)) {
    // closest
    let best = SLUGS[0], bestD = 999
    for (const s of SLUGS) {
      const d = Math.abs(s.length - slug.length)
      if (d < bestD) { bestD = d; best = s }
    }
    console.log(`unknown slug "${slug}" -> suggested "${best}"`)
  }
  try {
    const buf = fs.readFileSync(path.join(IN, f))
    await sharp(buf).resize(800,800,{fit:'cover'}).webp({quality:75}).toFile(path.join(OUT, slug + '.webp'))
    found.add(slug)
    console.log('optimized', slug)
  } catch (e) { console.log('fail', f, e.message) }
}
console.log('Photos present:')
for (const s of SLUGS) console.log(s, found.has(s) ? 'YES' : 'MISSING')
