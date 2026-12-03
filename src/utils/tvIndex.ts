import type { TvId, TvSeries, TvData } from '../types/series'
import { distinctWords, normalizeText } from './fuzzy'

// Lookups derived once per loaded data array, shared by every page and the page title.
export interface TvIndex {
  // TV ID → show (ids are unique after parseSeriesCsv)
  byId: ReadonlyMap<TvId, TvSeries>
  // TV ID → 0-based CSV position (= watch order)
  position: ReadonlyMap<TvId, number>
  // Show → search text: name / actors / keywords / genres / creators / networks, normalized (case,
  // accents, punctuation folded — like the suggestions), one line per field (showSearchText). A
  // normalized query never contains '\n', so it can't match across two fields
  search: ReadonlyMap<TvSeries, string>
  // Show → the distinct words of its search text (the Shows close-match fallback, v0.4.116)
  searchWords: ReadonlyMap<TvSeries, readonly string[]>
}

// The fields a search looks in, in order
export const searchFields = (s: TvSeries): string[] => [s.name, ...s.actors, ...s.keywords, ...s.genres, ...s.creators, ...s.networks]

// One show's search text: fields joined with '\n' (a newline inside a field → a space, as the
// per-field normalize made it), normalized in one call
const showSearchText = (s: TvSeries): string =>
  normalizeText(searchFields(s).map(f => f.replace(/\n/g, ' ')).join('\n'), { keepNewlines: true })

// Keyed by the array itself: data arrays are never mutated, and an unchanged refresh keeps the same
// array — so every caller (and every re-render) gets the same index without provider state
const cache = new WeakMap<TvData, TvIndex>()

export function getTvIndex(data: TvData): TvIndex {
  let index = cache.get(data)
  if (!index) {
    // The search text is built on first use (only the Shows search needs it)
    let search: Map<TvSeries, string> | null = null
    let searchWords: Map<TvSeries, readonly string[]> | null = null
    const searchText = () => (search ??= new Map(data.map(s => [s, showSearchText(s)])))
    index = {
      byId: new Map(data.map(s => [s.tvId, s])),
      position: new Map(data.map((s, i) => [s.tvId, i])),
      get search() {
        return searchText()
      },
      // Built on first use too — only a search with no exact match needs it
      get searchWords() {
        const text = searchText()
        return (searchWords ??= new Map(data.map(s => [s, distinctWords(text.get(s) ?? '')])))
      },
    }
    cache.set(data, index)
  }
  return index
}
