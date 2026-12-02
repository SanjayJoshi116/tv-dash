// `npm run bench` (v0.4.118) — main-thread parse time per library size; the data behind
// WORKER_MIN_CHARS (parseCsvAsync.ts). Not part of `npm test` or CI (timing noise).
import { bench, describe } from 'vitest'
import { parseSeriesCsv } from './parseSeriesCsv'
import { rowsCsv } from './parseWorker.fixture'

for (const rows of [1_000, 10_000, 50_000]) {
  const text = rowsCsv(rows)
  describe(`parseSeriesCsv — ${rows.toLocaleString('en-US')} rows (${(text.length / 1e6).toFixed(2)}M chars)`, () => {
    bench('parse', () => {
      parseSeriesCsv(text)
    })
  })
}
