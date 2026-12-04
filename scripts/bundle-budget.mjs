// CI bundle budget: gzip size of every built JS chunk in dist/assets against bundle-budget.json.
// A chunk is matched by its name without the content hash (`DashboardPage-Ab12Cd34.js` →
// `DashboardPage`); one not listed falls under `default`. Exits 1 when any chunk is over budget, a
// budgeted chunk is missing, or there is no JS at all — a check that measured nothing must not pass.
// Budgets = measured size + 10 %; raise one only for a deliberate addition (CHANGELOG says why).
//
//   node scripts/bundle-budget.mjs [distDir]      (after `npm run build`)
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const dist = process.argv[2] ?? 'dist'
const assets = path.join(dist, 'assets')
const { chunks: budgets, default: fallback } = JSON.parse(
  fs.readFileSync(new URL('../bundle-budget.json', import.meta.url), 'utf8')
)

if (!fs.existsSync(assets)) {
  console.error(`bundle-budget: ${assets} not found — run \`npm run build\` first`)
  process.exit(1)
}

const kb = (n) => (n / 1024).toFixed(1)
const rows = fs
  .readdirSync(assets)
  .filter((f) => f.endsWith('.js'))
  .map((file) => {
    const name = file.replace(/-[\w-]{8}\.js$/, '')
    const gzip = zlib.gzipSync(fs.readFileSync(path.join(assets, file)), { level: 9 }).length
    const own = Object.hasOwn(budgets, name) // never Object.prototype keys (`constructor`, …)
    const budget = own ? budgets[name] : fallback
    return { name, file, gzip, budget, own, over: gzip > budget }
  })
  .sort((a, b) => b.gzip - a.gzip)

if (!rows.length) {
  console.error(`bundle-budget: no .js chunks in ${assets} — did the build output move?`)
  process.exit(1)
}

// Budgets are keyed by name: two chunks with one name would share a budget unnoticed
const names = rows.map((r) => r.name)
const dupes = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))]
if (dupes.length) {
  console.error(
    `bundle-budget: several chunks named ${dupes.join(', ')} — budgets would be ambiguous`
  )
  process.exit(1)
}

const width = Math.max(...rows.map((r) => r.name.length), 5)
console.log(`${'chunk'.padEnd(width)}  gzip kB  budget kB`)
for (const r of rows) {
  const mark = r.over ? '  OVER' : ''
  const src = r.own ? '' : ' (default)'
  console.log(
    `${r.name.padEnd(width)}  ${kb(r.gzip).padStart(7)}  ${kb(r.budget).padStart(9)}${src}${mark}`
  )
}

const missing = Object.keys(budgets).filter((name) => !names.includes(name))
const over = rows.filter((r) => r.over)
if (missing.length) {
  console.error(
    `\nbundle-budget: no chunk named ${missing.join(', ')} (renamed? update bundle-budget.json)`
  )
}
if (over.length) {
  console.error(
    `\nbundle-budget: ${over.length} chunk(s) over budget: ${over.map((r) => r.file).join(', ')}`
  )
}
if (missing.length || over.length) process.exit(1)
console.log('\nbundle-budget: all chunks within budget')
