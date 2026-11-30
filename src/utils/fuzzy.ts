import type { TvSeries } from '../types/series'

// Dependency-free fuzzy matching for the not-found screens. Pure; inputs may come straight from
// the URL, so nothing here throws and the results are only ever rendered as text.

// decodeURIComponent that never throws (malformed `%` sequences → the raw string)
export function decodeSafe(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

// Decoded, then normalizeText — for raw URL text (a pathname segment)
export const normalizeForMatch = (s: string): string => normalizeText(decodeSafe(s))

// Lowercased, diacritics stripped (NFKD), every run of non-letters / digits → one space. No
// decoding: for text that is already decoded (route params, show names)
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function bigrams(s: string): Map<string, number> {
  const m = new Map<string, number>()
  for (let i = 0; i < s.length - 1; i++) {
    const g = s.slice(i, i + 2)
    m.set(g, (m.get(g) ?? 0) + 1)
  }
  return m
}

// Sørensen–Dice over character bigrams of the normalized strings: 0 … 1 (1 = equal)
export const similarity = (a: string, b: string): number => dice(normalizeForMatch(a), normalizeForMatch(b))

// Dice on already-normalized strings
function dice(x: string, y: string): number {
  if (!x || !y) return 0
  if (x === y) return 1
  if (x.length < 2 || y.length < 2) return 0
  const bx = bigrams(x)
  const by = bigrams(y)
  let shared = 0
  bx.forEach((n, g) => { shared += Math.min(n, by.get(g) ?? 0) })
  return (2 * shared) / (x.length - 1 + (y.length - 1))
}

// Below this a show is not suggested
const SHOW_MATCH_THRESHOLD = 0.5

// The up-to-n shows whose names best match `text`: equal name 1, a name starting with the text
// 0.9, else bigram Dice; below SHOW_MATCH_THRESHOLD dropped. Ties → the more recently watched
// (later CSV row) first. `text` must already be decoded (useParams decodes): decoding it again
// would turn a literal `%41` into `A`.
export function bestShowMatches(text: string, data: readonly TvSeries[], n = 3): TvSeries[] {
  const q = normalizeText(text)
  if (!q) return []
  return data
    .map((s, i) => {
      const name = normalizeText(s.name)
      // Equal → dice 1; a blank name → 0
      const score = Math.max(dice(q, name), name.startsWith(q) ? 0.9 : 0)
      return { s, i, score }
    })
    .filter(m => m.score >= SHOW_MATCH_THRESHOLD)
    .sort((a, b) => b.score - a.score || b.i - a.i)
    .slice(0, n)
    .map(m => m.s)
}

// Optimal string alignment distance (Damerau–Levenshtein with adjacent transpositions)
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

// Largest edit distance still suggested
const PATH_MAX_DISTANCE = 2

const firstSegment = (path: string) => decodeSafe(path).toLowerCase().split('/').filter(Boolean)[0] ?? ''

// The page path whose first segment is closest to the requested path's (≤ PATH_MAX_DISTANCE;
// ties → the earlier path), or null. `/` is never a target — every short path is "close" to it.
export function closestPath(path: string, paths: readonly string[]): string | null {
  const seg = firstSegment(path)
  if (!seg) return null
  let best: { path: string; dist: number } | null = null
  for (const p of paths) {
    const target = firstSegment(p)
    if (!target) continue
    const dist = editDistance(seg, target)
    if (dist <= PATH_MAX_DISTANCE && (best == null || dist < best.dist)) best = { path: p, dist }
  }
  return best?.path ?? null
}
