import type { Bucket, TvSeries, TvData } from '../types/series'
import { showName, topActors, topCreators } from './derive'
import { closeMatchScore, distinctWords, normalizeText } from './fuzzy'

// Name suggestions for the quick switcher and the Shows search field: shows (by name), actors and
// creators. Pure; one index per data array (cached — both UIs share it, and the switcher's dialog
// content is destroyed on close).

// words: the normalized name's distinct words (the "Did you mean" close match, v0.4.129)
interface ShowEntry {
  series: TvSeries
  norm: string
  order: number
  words: readonly string[]
}
interface PersonEntry {
  name: string
  norm: string
  count: number
}

export interface SuggestionIndex {
  shows: ShowEntry[]
  actors: PersonEntry[]
  creators: PersonEntry[]
  // Most recently watched first (CSV row order reversed)
  recent: TvData
}

export interface Suggestions {
  shows: TvData
  actors: string[]
  creators: string[]
  // v0.4.129: when no show name matches, the show whose name is closest to the text (a typo,
  // "braking bad"; v0.4.132: and no actor or creator matches either) — offered as "Did you mean <name>?" after the other suggestions; else null
  didYouMean: TvSeries | null
}

// Shortest normalized text that gets a "Did you mean" (shorter prefixes are too noisy)
const DID_YOU_MEAN_MIN_CHARS = 3

const RECENT_COUNT = 5
const DEFAULT_PER_GROUP = 5

// Distinct names with their show count — the same counting as the Statistics Actors / Creators bars
const people = (counts: Bucket<string>[]): PersonEntry[] =>
  counts.map(({ key: name, value: count }) => ({ name, norm: normalizeText(name), count }))

const cache = new WeakMap<TvData, SuggestionIndex>()

export function buildSuggestionIndex(data: TvData): SuggestionIndex {
  let index = cache.get(data)
  if (!index) {
    index = {
      shows: data.map((series, order) => {
        const norm = normalizeText(showName(series))
        return { series, norm, order, words: distinctWords(norm) }
      }),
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

function best<T extends { norm: string }>(
  entries: T[],
  q: string,
  n: number,
  tie: (a: T, b: T) => number
): T[] {
  return entries
    .flatMap((e) => {
      const r = rank(e.norm, q)
      return r < 0 ? [] : [{ e, r }]
    })
    .sort((a, b) => a.r - b.r || tie(a.e, b.e))
    .slice(0, n)
    .map((x) => x.e)
}

// Case- and accent-insensitive substring matches, word-prefix matches first; shows then by recency
// (later CSV row first), people by number of shows, then name. Blank text → the most recently
// watched shows and no people.
export function suggest(
  index: SuggestionIndex,
  text: string,
  { perGroup = DEFAULT_PER_GROUP } = {}
): Suggestions {
  const q = normalizeText(text)
  if (!q)
    return { shows: index.recent.slice(0, perGroup), actors: [], creators: [], didYouMean: null }
  const byPeople = (a: PersonEntry, b: PersonEntry) =>
    b.count - a.count || a.name.localeCompare(b.name)
  const shows = best(index.shows, q, perGroup, (a, b) => b.order - a.order).map((e) => e.series)
  const actors = best(index.actors, q, perGroup, byPeople).map((e) => e.name)
  const creators = best(index.creators, q, perGroup, byPeople).map((e) => e.name)
  // A typo only when nothing matched: a correct person name is not a misspelled show name
  const nothing = shows.length === 0 && actors.length === 0 && creators.length === 0
  return {
    shows,
    actors,
    creators,
    didYouMean: nothing && q.length >= DID_YOU_MEAN_MIN_CHARS ? closestName(index.shows, q) : null,
  }
}

// The show whose name words match every query word most closely (closeMatchScore, the Shows
// fallback's rule, over name words only — "Did you mean" must name what was plausibly typed);
// ties → the later CSV row (more recently watched), like the show suggestions. null when no name is close
function closestName(entries: readonly ShowEntry[], q: string): TvSeries | null {
  const queryWords = q.split(' ')
  let found: TvSeries | null = null
  let bestScore = Infinity
  // Latest row first, so the first strict improvement keeps the later row on ties; 0 can't be beaten
  for (let i = entries.length - 1; i >= 0 && bestScore > 0; i--) {
    const entry = entries[i]
    if (!entry) continue
    const score = closeMatchScore(queryWords, entry.words)
    if (score != null && score < bestScore) {
      bestScore = score
      found = entry.series
    }
  }
  return found
}
