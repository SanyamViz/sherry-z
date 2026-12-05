import fs from 'node:fs'
import path from 'node:path'
const ROOT = process.cwd()
const DIR = path.join(ROOT, 'public', 'menu', 'categories')
const SLUGS = ['burgers','pasta','garlic-bread','pizza','sandwiches','wraps','salads','quick-bites','coffee','shakes','soft-drinks','desserts']
for (const s of SLUGS) {
  const p = path.join(DIR, s + '.webp')
  console.log(s, fs.existsSync(p) ? 'EXISTS' : 'MISSING')
}
