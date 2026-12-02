import type { TvSeries } from '../types/series'

// Field-by-field equality of two rows (list fields element-wise — the parser builds new arrays)
function sameRow(a: TvSeries, b: TvSeries): boolean {
  for (const key of Object.keys(b) as (keyof TvSeries)[]) {
    const x = a[key]
    const y = b[key]
    if (Array.isArray(x) && Array.isArray(y)) {
      if (x.length !== y.length || x.some((v, i) => v !== y[i])) return false
    } else if (!Object.is(x, y)) {
      return false
    }
  }
  return Object.keys(a).length === Object.keys(b).length
}

// A newly parsed row list where every row equal to the previous data's row with the same TV ID keeps
// the previous object — per-show consumers (useShow, memoized cards, per-row memos) then skip shows
// that didn't change. Order and membership follow `next`. Nothing changed at all → `prev` itself.
// Never mutates either array.
export function reuseRows(prev: readonly TvSeries[], next: TvSeries[]): TvSeries[] {
  if (prev.length === 0) return next
  const byId = new Map<number, TvSeries>()
  for (const row of prev) byId.set(row.tvId, row)
  let allSame = prev.length === next.length
  const out = next.map((row, i) => {
    const old = byId.get(row.tvId)
    const kept = old && sameRow(old, row) ? old : row
    if (kept !== prev[i]) allSame = false
    return kept
  })
  return allSame ? (prev as TvSeries[]) : out
}
