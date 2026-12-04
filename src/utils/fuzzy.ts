import type { TvData } from '../types/series'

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
// decoding: for text that is already decoded (route params, show names).
// `keepNewlines` (v0.4.128, the search index): '\n' is a hard field separator — each line comes out
// exactly as normalizeText(line) would (empty lines kept), so one call over fields joined with '\n'
// equals normalizing each field and joining. A normalized query never contains '\n'.
export function normalizeText(
  s: string,
  { keepNewlines = false }: { keepNewlines?: boolean } = {}
): string {
  const folded = s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
  if (!keepNewlines) return folded.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  return folded
    .replace(/[^\p{L}\p{N}\n]+/gu, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/^ | $/g, '')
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
export const similarity = (a: string, b: string): number =>
  dice(normalizeForMatch(a), normalizeForMatch(b))

// Dice on already-normalized strings
function dice(x: string, y: string): number {
  if (!x || !y) return 0
  if (x === y) return 1
  if (x.length < 2 || y.length < 2) return 0
  const bx = bigrams(x)
  const by = bigrams(y)
  let shared = 0
  bx.forEach((n, g) => {
    shared += Math.min(n, by.get(g) ?? 0)
  })
  return (2 * shared) / (x.length - 1 + (y.length - 1))
}

// Below this a show is not suggested
const SHOW_MATCH_THRESHOLD = 0.5

// The up-to-n shows whose names best match `text`: equal name 1, a name starting with the text
// 0.9, else bigram Dice; below SHOW_MATCH_THRESHOLD dropped. Ties → the more recently watched
// (later CSV row) first. `text` must already be decoded (useParams decodes): decoding it again
// would turn a literal `%41` into `A`.
export function bestShowMatches(text: string, data: TvData, n = 3): TvData {
  const q = normalizeText(text)
  if (!q) return []
  return data
    .map((s, i) => {
      const name = normalizeText(s.name)
      // Equal → dice 1; a blank name → 0
      const score = Math.max(dice(q, name), name.startsWith(q) ? 0.9 : 0)
      return { s, i, score }
    })
    .filter((m) => m.score >= SHOW_MATCH_THRESHOLD)
    .sort((a, b) => b.score - a.score || b.i - a.i)
    .slice(0, n)
    .map((m) => m.s)
}

// Optimal string alignment distance (Damerau–Levenshtein with adjacent transpositions)
// One flat typed table, row-major (cell (i, j) at i * w + j). Every read is in range by the loop
// bounds; `?? 0` only satisfies the index type and keeps the inner loop allocation-free
export function editDistance(a: string, b: string): number {
  const w = b.length + 1
  const d = new Uint32Array((a.length + 1) * w)
  for (let j = 0; j < w; j++) d[j] = j
  for (let i = 1; i <= a.length; i++) {
    d[i * w] = i
    const row = i * w,
      up = row - w,
      up2 = up - w
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min((d[up + j] ?? 0) + 1, (d[row + j - 1] ?? 0) + 1, (d[up + j - 1] ?? 0) + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, (d[up2 + j - 2] ?? 0) + 1)
      d[row + j] = v
    }
  }
  return d[a.length * w + b.length] ?? 0
}

// Largest edit distance still suggested
const PATH_MAX_DISTANCE = 2

const firstSegment = (path: string) =>
  decodeSafe(path).toLowerCase().split('/').filter(Boolean)[0] ?? ''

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

// Shows search fallback (v0.4.116): how many edits a query word may be off by, by its length.
// Short words (< 4) only match exactly or as the start of a word — anything looser is noise
const maxWordEdits = (len: number): number => (len >= 8 ? 2 : len >= 4 ? 1 : 0)

// 0 = `q` starts `w` (or equals it); 1 / 2 = edits within the limit; null = no match
function wordScore(q: string, w: string): number | null {
  if (w.startsWith(q)) return 0
  const max = maxWordEdits(q.length)
  if (max === 0 || Math.abs(w.length - q.length) > max) return null
  const d = editDistance(q, w)
  return d <= max ? d : null
}

// The distinct words of a normalized text (first-seen order) — what closeMatchScore matches against
export const distinctWords = (norm: string): string[] => [
  ...new Set(norm.split(/\s+/).filter(Boolean)),
]

/**
 * How closely a show's words match a search, for the Shows fallback when nothing matches exactly:
 * every query word must match one of the show's words (prefix → 0, else its edit distance within
 * `maxWordEdits`); the score is the sum (lower = closer). null when any query word has no match, or
 * there are no query words. Both sides already normalized (normalizeText) and split into words.
 */
export function closeMatchScore(
  queryWords: readonly string[],
  showWords: readonly string[]
): number | null {
  if (queryWords.length === 0) return null
  let total = 0
  for (const q of queryWords) {
    let best: number | null = null
    for (const w of showWords) {
      const score = wordScore(q, w)
      if (score != null && (best == null || score < best)) best = score
      if (best === 0) break
    }
    if (best == null) return null
    total += best
  }
  return total
}
