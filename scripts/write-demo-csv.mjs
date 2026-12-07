// Public demo (demo-deploy, v0.4.187): writes the synthetic dev demo library (src/demo/demoCsv.ts,
// DEMO_CSV) as the build's tv_series.csv, so the deployed site never carries anyone's real library.
// Run after the build — it overwrites whatever the build copied from public/ (in CI there is none:
// public/tv_series.csv is gitignored; locally this is the second guard).
// Usage: node scripts/write-demo-csv.mjs [outDir]   (default: dist)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { runnerImport } from 'vite'

const outDir = process.argv[2] ?? 'dist'
if (!existsSync(join(outDir, 'index.html'))) {
  console.error(`write-demo-csv: ${outDir}/index.html not found — run the build first`)
  process.exit(1)
}

// Vite's module runner loads the TypeScript modules as the app does (no extra TS tooling). No
// config file: the demo data needs none of the app's plugins.
const load = (id) =>
  runnerImport(id, { configFile: false, logLevel: 'error' }).then((r) => r.module)
const [{ DEMO_CSV }, { CSV_FILE }, { parseSeriesCsv }] = await Promise.all([
  load('/src/demo/demoCsv.ts'),
  load('/src/constants/csvFile.ts'),
  load('/src/utils/parseSeriesCsv.ts'),
])
if (typeof DEMO_CSV !== 'string' || !DEMO_CSV.includes('\n')) {
  console.error('write-demo-csv: DEMO_CSV is missing or empty')
  process.exit(1)
}
// The public library must load cleanly (public-demo spec, v0.4.223): no skipped record, no notice
let warnings
try {
  warnings = parseSeriesCsv(DEMO_CSV).warnings
} catch (err) {
  const why = err instanceof Error ? err.message : String(err)
  console.error(`write-demo-csv: DEMO_CSV does not parse — ${why}`)
  process.exit(1)
}
if (warnings.length > 0) {
  console.error('write-demo-csv: the demo library loads with warnings:')
  for (const w of warnings) console.error(`  ${w.message}${w.detail ? ` (${w.detail})` : ''}`)
  process.exit(1)
}

const target = join(outDir, CSV_FILE)
const text = DEMO_CSV.endsWith('\n') ? DEMO_CSV : `${DEMO_CSV}\n`
writeFileSync(target, text, 'utf8')
// The one check that the deployed library is byte-for-byte the demo set (pages.yml relies on it)
if (readFileSync(target, 'utf8') !== text) {
  console.error(`write-demo-csv: ${target} is not the demo library`)
  process.exit(1)
}
console.log(
  `write-demo-csv: ${target} ← the demo library (${DEMO_CSV.split('\n').length - 1} rows)`
)
