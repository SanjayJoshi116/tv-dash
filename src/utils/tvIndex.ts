import type { TvSeries } from '../types/series'

// Lookups derived once per loaded data array, shared by every page and the page title.
export interface TvIndex {
  // TV ID → show (ids are unique after parseSeriesCsv)
  byId: ReadonlyMap<number, TvSeries>
  // TV ID → 0-based CSV position (= watch order)
  position: ReadonlyMap<number, number>
  // Show → lowercase search text: '\n'-joined name / actors / keywords / genres / creators /
  // networks, so a query (no newline) can't match across two fields
  search: ReadonlyMap<TvSeries, string>
}

// Keyed by the array itself: data arrays are never mutated, and an unchanged refresh keeps the same
// array — so every caller (and every re-render) gets the same index without provider state
const cache = new WeakMap<TvSeries[], TvIndex>()

export function getTvIndex(data: TvSeries[]): TvIndex {
  let index = cache.get(data)
  if (!index) {
    // The search text is built on first use (only the Shows search needs it)
    let search: Map<TvSeries, string> | null = null
    index = {
      byId: new Map(data.map(s => [s.tvId, s])),
      position: new Map(data.map((s, i) => [s.tvId, i])),
      get search() {
        search ??= new Map(data.map(s => [s, [s.name, ...s.actors, ...s.keywords, ...s.genres, ...s.creators, ...s.networks].join('\n').toLowerCase()]))
        return search
      },
    }
    cache.set(data, index)
  }
  return index
}
