import type { TvId, TvSeries, TvData } from '../types/series'

// What a reload changed, by TV ID: shows that are new, shows whose row changed, shows that are gone
export interface LoadChange {
  added: TvId[]
  updated: TvId[]
  removed: TvId[]
}

export const isEmptyChange = (c: LoadChange) =>
  c.added.length === 0 && c.updated.length === 0 && c.removed.length === 0

export const noChange = (): LoadChange => ({ added: [], updated: [], removed: [] })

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
// Never mutates either array. `change`: which TV IDs were added / updated / removed — null when
// there was no previous data (a first load is not a change).
export function reuseRows(prev: TvData, next: TvData): { rows: TvData; change: LoadChange | null } {
  if (prev.length === 0) return { rows: next, change: null }
  const byId = new Map<TvId, TvSeries>()
  for (const row of prev) byId.set(row.tvId, row)
  const change = noChange()
  let allSame = prev.length === next.length
  const out = next.map((row, i) => {
    const old = byId.get(row.tvId)
    // What stays in byId afterwards is what was removed (TV IDs are unique per data set)
    byId.delete(row.tvId)
    let kept = row
    if (!old) change.added.push(row.tvId)
    else if (sameRow(old, row)) kept = old
    else change.updated.push(row.tvId)
    if (kept !== prev[i]) allSame = false
    return kept
  })
  change.removed.push(...byId.keys())
  return { rows: allSame ? prev : out, change }
}
