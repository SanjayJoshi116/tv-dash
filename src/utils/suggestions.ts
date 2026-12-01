import type { TvSeries } from '../types/series'
import { showName, topActors, topCreators } from './derive'
import { normalizeText } from './fuzzy'

// Name suggestions for the quick switcher and the Shows search field: shows (by name), actors and
// creators. Pure; one index per data array (cached — both UIs share it, and the switcher's dialog
// content is destroyed on close).

interface ShowEntry { series: TvSeries; norm: string; order: number }
interface PersonEntry { name: string; norm: string; count: number }

export interface SuggestionIndex {
  shows: ShowEntry[]
  actors: PersonEntry[]
  creators: PersonEntry[]
  // Most recently watched first (CSV row order reversed)
  recent: TvSeries[]
}

export interface Suggestions {
  shows: TvSeries[]
  actors: string[]
  creators: string[]
}

const RECENT_COUNT = 5
const DEFAULT_PER_GROUP = 5

// Distinct names with their show count — the same counting as the Statistics Actors / Creators bars
const people = (counts: { name: string; count: number }[]): PersonEntry[] =>
  counts.map(({ name, count }) => ({ name, norm: normalizeText(name), count }))

const cache = new WeakMap<TvSeries[], SuggestionIndex>()

export function buildSuggestionIndex(data: TvSeries[]): SuggestionIndex {
  let index = cache.get(data)
  if (!index) {
    index = {
      shows: data.map((series, order) => ({ series, norm: normalizeText(showName(series)), order })),
      actors: people(topActors(data, Infinity)),
      creators: people(topCreators(data, Infinity)),
      recent: data.slice(-RECENT_COUNT).reverse(),
    }
    cache.set(data, index)
  }
  return index
}

// 0 = the whole name starts with the query, 1 = a word does, 2 = it's somewhere inside; -1 = no match
function rank(norm: string, q: string): number {
  if (!norm.includes(q)) return -1
  if (norm.startsWith(q)) return 0
  return ` ${norm}`.includes(` ${q}`) ? 1 : 2
}

function best<T extends { norm: string }>(entries: T[], q: string, n: number, tie: (a: T, b: T) => number): T[] {
  return entries
    .flatMap(e => {
      const r = rank(e.norm, q)
      return r < 0 ? [] : [{ e, r }]
    })
    .sort((a, b) => a.r - b.r || tie(a.e, b.e))
    .slice(0, n)
    .map(x => x.e)
}

// Case- and accent-insensitive substring matches, word-prefix matches first; shows then by recency
// (later CSV row first), people by number of shows, then name. Blank text → the most recently
// watched shows and no people.
export function suggest(index: SuggestionIndex, text: string, { perGroup = DEFAULT_PER_GROUP } = {}): Suggestions {
  const q = normalizeText(text)
  if (!q) return { shows: index.recent.slice(0, perGroup), actors: [], creators: [] }
  const byPeople = (a: PersonEntry, b: PersonEntry) => b.count - a.count || a.name.localeCompare(b.name)
  return {
    shows: best(index.shows, q, perGroup, (a, b) => b.order - a.order).map(e => e.series),
    actors: best(index.actors, q, perGroup, byPeople).map(e => e.name),
    creators: best(index.creators, q, perGroup, byPeople).map(e => e.name),
  }
}
