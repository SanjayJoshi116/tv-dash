import Papa from 'papaparse'
import type { IsoDate, PartialSeason, TvSeries, TvData } from '../types/series'
import { isIsoDate } from './format'
import { isAllowedPosterUrl } from './posterUrl'

// Pure CSV → TvData logic, kept out of the fetch hook so it's testable without fetch mocks.

// How a column's text becomes its TvSeries field (and, in exportData.ts, back)
export type ColumnKind =
  | 'id' // positive integer, validated separately (rows without one are skipped)
  | 'string' // as is ('' when missing)
  | 'optString' // blank / 'N/A' → null (trimmed)
  | 'date' // optString, and a real YYYY-MM-DD date (isIsoDate) — anything else → null (v0.4.150)
  | 'number' // non-numeric → 0
  | 'optNumber' // blank / non-numeric / ≤ 0 → null
  | 'seasons' // optNumber, and an integer ≤ MAX_SEASONS
  | 'list' // comma-separated, trimmed, deduped
  | 'numberList' // comma-separated unique positive integers
  | 'poster' // trimmed string; null unless isAllowedPosterUrl (https on image.tmdb.org) — v0.4.113
  | 'partial' // the season in progress, `S3:5` or `S3:5/8` → PartialSeason; anything else → null (v0.4.183)

// The one column table: header ↔ field ↔ kind, in the file's column order. It must match
// the generator's FIELDNAMES (tools/tvdash_gen/core.py; it writes the file) — parseSeriesCsv.test.ts pins it.
// Parsing reads headers from here and toSeriesCsv (exportData.ts) writes them, so a rename
// happens in one place. `aliases` (v0.4.111) = other names a hand-made / spreadsheet file may use
// for the column; only `header` is ever written.
export const CSV_COLUMNS = [
  { header: 'TV ID', field: 'tvId', kind: 'id' },
  { header: 'Name', field: 'name', kind: 'string' },
  { header: 'Language', field: 'language', kind: 'optString' },
  { header: 'Seasons', field: 'seasons', kind: 'seasons' },
  { header: 'Episode Runtime', field: 'episodeRuntime', kind: 'optNumber' },
  { header: 'First Air Year', field: 'firstAirYear', kind: 'optNumber' },
  { header: 'Genres', field: 'genres', kind: 'list' },
  { header: 'Creators', field: 'creators', kind: 'list' },
  { header: 'Networks', field: 'networks', kind: 'list' },
  { header: 'Status', field: 'status', kind: 'string' },
  { header: 'Total Episodes', field: 'totalEpisodes', kind: 'number' },
  { header: 'Last Episode Air Date', field: 'lastEpisodeAirDate', kind: 'date' },
  { header: 'Popularity', field: 'popularity', kind: 'number' },
  { header: 'Vote Count', field: 'voteCount', kind: 'number' },
  { header: 'Vote Average', field: 'voteAverage', kind: 'optNumber' },
  { header: 'Actors/Actresses', field: 'actors', kind: 'list', aliases: ['Actors', 'Cast'] },
  { header: 'Keywords/Tags', field: 'keywords', kind: 'list', aliases: ['Keywords', 'Tags'] },
  { header: 'First Air Date', field: 'firstAirDate', kind: 'date' },
  { header: 'Overview', field: 'overview', kind: 'optString' },
  { header: 'Tagline', field: 'tagline', kind: 'optString' },
  { header: 'Poster URL', field: 'posterUrl', kind: 'poster' },
  { header: 'Age Rating', field: 'ageRating', kind: 'optString' },
  { header: 'Seasons Watched', field: 'seasonsWatched', kind: 'numberList' },
  { header: 'Episodes Watched', field: 'episodesWatched', kind: 'number' },
  {
    header: 'Total Runtime Watched (min)',
    field: 'totalRuntimeWatched',
    kind: 'number',
    aliases: ['Total Runtime Watched', 'Runtime Watched'],
  },
  // v0.4.182: optional, last (older files simply lack it). The date the generator last added seasons
  { header: 'Last Watched', field: 'lastWatched', kind: 'date' },
  // v0.4.183: optional. The one season in progress (episodes watched of it; Episodes Watched and
  // Total Runtime Watched already include them)
  { header: 'Partial Season', field: 'partialSeason', kind: 'partial' },
] as const satisfies readonly {
  header: string
  field: keyof TvSeries
  kind: ColumnKind
  aliases?: readonly string[]
}[]

// Compile-time: every TvSeries field has a column (a new field without one fails here)
type UncoveredField = Exclude<keyof TvSeries, (typeof CSV_COLUMNS)[number]['field']>
const EVERY_FIELD_HAS_A_COLUMN: [UncoveredField] extends [never] ? true : UncoveredField = true
void EVERY_FIELD_HAS_A_COLUMN

// Field → header, built once (complete: every field has a column, checked above)
const HEADER = Object.fromEntries(CSV_COLUMNS.map((c) => [c.field, c.header])) as Record<
  keyof TvSeries,
  string
>

// Loose header matching: trimmed, inner whitespace collapsed, case ignored ("  tv  id " = "TV ID")
const headerKey = (h: string): string => h.trim().replace(/\s+/g, ' ').toLowerCase()

// headerKey of every header and alias → its canonical header (CSV_COLUMNS is the one source)
const CANONICAL_HEADER: ReadonlyMap<string, string> = new Map(
  CSV_COLUMNS.flatMap((c) =>
    [c.header, ...('aliases' in c ? c.aliases : [])].map(
      (name) => [headerKey(name), c.header] as const
    )
  )
)

// A recognized header → its canonical name, anything else → trimmed. Stateless and idempotent —
// only the fallback when resolveHeaderRow couldn't read the header row
const canonicalHeader = (header: string): string =>
  CANONICAL_HEADER.get(headerKey(header)) ?? header.trim()

/**
 * The header row, resolved per column index before Papa sees it (v0.4.125): each column's canonical
 * name (unknown → trimmed). Exact headers claim their field first, wherever they are; then the other
 * columns in order. A column whose name is already taken — an alias beaten by an exact header, a
 * second alias, a repeated name — becomes `__ignored_<i>`, which nothing reads. (Papa's own `Name_1`
 * rename runs on the raw text first, so it can't do this.) null = the first record couldn't be read
 * on its own (fall back to canonicalHeader).
 */
function resolveHeaderRow(chunk: string): string[] | null {
  const first = Papa.parse<string[]>(firstRecordText(chunk), { preview: 1, delimiter: ',' })
  const row = first.data[0]
  // [''] = no header text at all (empty file): nothing to resolve
  if (!row || first.errors.length > 0 || (row.length === 1 && row[0] === '')) return null
  const keys = row.map((h) => headerKey(h))
  const canon = keys.map((k) => CANONICAL_HEADER.get(k))
  const exact = (i: number) => canon[i] != null && headerKey(canon[i]) === keys[i]
  const names: string[] = []
  const taken = new Set<string>()
  const claim = (i: number) => {
    const name = canon[i] ?? (row[i] ?? '').trim()
    names[i] = taken.has(name) ? `__ignored_${i}` : name
    taken.add(name)
  }
  row.forEach((_, i) => {
    if (exact(i)) claim(i)
  })
  row.forEach((_, i) => {
    if (!exact(i)) claim(i)
  })
  return names
}

// Longest header row read in full by the pre-scan (a quoted header with a line break in it); a longer
// one fails to parse there and falls back to canonicalHeader
const HEADER_SCAN_MAX_CHARS = 64 * 1024

// Only the text resolveHeaderRow needs, so the pre-scan never splits the whole file (Papa's no-quotes
// fast path splits all of it before applying `preview`). The chunk starts at the header: parseSeriesCsv
// drops leading empty lines first (stripLeadingNewlines). Up to the first line break when no quote
// comes before it, else a bounded prefix
function firstRecordText(text: string): string {
  const end = text.search(/[\r\n]/)
  const line = end < 0 ? text : text.slice(0, end)
  return line.includes('"') ? text.slice(0, HEADER_SCAN_MAX_CHARS) : line
}

// TV ID is required: it's the React key and the /shows/:id route param
const REQUIRED_COLUMNS = (['tvId', 'name', 'voteAverage', 'genres', 'status'] as const).map(
  (f) => HEADER[f]
)

// What exportData's safeCell puts an apostrophe in front of: a cell a spreadsheet would read as a formula
export const FORMULA_START = /^[=+\-@\t\r]/

// Reverses safeCell: a leading apostrophe before a formula character is dropped (a genuine title
// starting with `'=` would lose its apostrophe — accepted, vanishingly rare)
export function unguardCell(val: string | undefined): string | undefined {
  return val != null && val.startsWith("'") && FORMULA_START.test(val.slice(1)) ? val.slice(1) : val
}

// Papa header mode without dynamicTyping yields strings; a short row leaves fields undefined
type RawRow = Record<string, string | undefined>

// Trimmed, non-empty, deduped (first occurrence kept): a name listed twice in one row must not
// count the show twice in a chart whose drill-down lists it once
function splitList(val: string | undefined): string[] {
  return [
    ...new Set(
      (val ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  ]
}

// Season numbers: unique positive integers only (a duplicate would inflate seasonsWatched.length)
function parseNumList(val: string | undefined): number[] {
  return [...new Set(splitList(val).map(Number))].filter((n) => Number.isInteger(n) && n > 0)
}

// Blank or non-numeric → fallback (e.g. 'N/A' runtime → null)
function num<F>(val: string | undefined, fallback: F): number | F {
  const n = val == null || val.trim() === '' ? NaN : Number(val)
  return Number.isFinite(n) ? n : fallback
}

// Positive number or null — 0 means "unknown" for year / rating (TMDB's 0.0 = no votes) / runtime
function posNum(val: string | undefined): number | null {
  const n = num(val, null)
  return n != null && n > 0 ? n : null
}

// Season count drives an Array.from on the detail page — a fraction or a huge value
// ('1e7' from a hand edit) would render nonsense or freeze the tab, so treat it as unknown
const MAX_SEASONS = 1000
function seasonCount(val: string | undefined): number | null {
  const n = posNum(val)
  return n != null && Number.isInteger(n) && n <= MAX_SEASONS ? n : null
}

// Blank or 'N/A' → null
function optStr(val: string | undefined): string | null {
  const s = (val ?? '').trim()
  return s === '' || s.toUpperCase() === 'N/A' ? null : s
}

// The one place an IsoDate is made: a blank / 'N/A' / unreadable date is unknown
function isoDateOrNull(val: string | undefined): IsoDate | null {
  const s = optStr(unguardCell(val))
  return s != null && isIsoDate(s) ? s : null
}

// Text cells (string / optString / date / list) are unguarded first, so an exported file reads back as written
const PARSE: Record<ColumnKind, (val: string | undefined) => unknown> = {
  id: (val) => num(val, 0),
  string: (val) => unguardCell(val) ?? '',
  optString: (val) => optStr(unguardCell(val)),
  date: isoDateOrNull,
  number: (val) => num(val, 0),
  optNumber: posNum,
  seasons: seasonCount,
  list: (val) => splitList(unguardCell(val)),
  numberList: parseNumList,
  poster: posterText,
  partial: parsePartialSeason,
}

// `S<season>:<episodes>` or `S<season>:<episodes>/<season's episode count>` (the generator's
// PartialSeason, tools/tvdash_gen/core.py — same rule): season ≥ 1, episodes ≥ 1 and, with a count, fewer
// than it (all of them = a watched season). A count of 0 = unknown. Anything else → null
const PARTIAL_SEASON = /^S(\d+):(\d+)(?:\/(\d+))?$/i
export function parsePartialSeason(val: string | undefined): PartialSeason | null {
  const m = PARTIAL_SEASON.exec((unguardCell(val) ?? '').trim())
  if (!m) return null
  const season = Number(m[1])
  const episodes = Number(m[2])
  const total = m[3] != null && Number(m[3]) > 0 ? Number(m[3]) : null
  const ok =
    Number.isSafeInteger(season) &&
    season >= 1 &&
    season <= MAX_SEASONS &&
    Number.isSafeInteger(episodes) &&
    episodes >= 1 &&
    (total == null || (Number.isSafeInteger(total) && episodes < total))
  return ok ? { season, episodes, total } : null
}

// The cell for a PartialSeason (export round trip): `S3:5/8`, or `S3:5` without a count
export const formatPartialSeason = (p: PartialSeason): string =>
  `S${p.season}:${p.episodes}${p.total != null ? `/${p.total}` : ''}`

// The poster cell (unguarded, trimmed) when known (optStr: not blank / 'N/A') and allowed by
// isAllowedPosterUrl, else null
function posterText(val: string | undefined): string | null {
  const s = optStr(unguardCell(val))
  return s != null && isAllowedPosterUrl(s) ? s : null
}

// The notices whose field *was* changed to null (unknown) from a non-blank cell — called only when
// the parsed field is already null, so a valid row pays nothing extra:
// a poster off the allow-list (→ `unsafe-poster`; the URL is attacker text and is not echoed).
// Blank / 'N/A' is an unknown poster, not a dropped one (older generator rows wrote 'N/A')
const posterDropped = (raw: RawRow): boolean => optStr(unguardCell(raw[HEADER.posterUrl])) != null
// an unreadable cell (its text as the detail), one reason per column so a row gets at most one notice
// per reason: First Air Date (→ `bad-date`; shown as '–' before v0.4.150 too), Last Watched
// (→ `bad-last-watched`), Partial Season (→ `bad-partial-season`). Blank / 'N/A' / a missing column
// is unknown, not unreadable (older generator rows wrote 'N/A'; older files lack the newer columns).
// A new column that normalizes bad text to null gets a row here.
const UNREADABLE = [
  ['firstAirDate', 'bad-date'],
  ['lastWatched', 'bad-last-watched'],
  ['partialSeason', 'bad-partial-season'],
] as const
const unreadableCell = (raw: RawRow, field: (typeof UNREADABLE)[number][0]): string | null =>
  optStr(unguardCell(raw[HEADER[field]]))

// null when the row has no usable TV ID (blank → would be 0, garbage → NaN:
// duplicate React keys / unreachable /shows/:id)
function toSeries(row: RawRow): TvSeries | null {
  const tvId = num(row[HEADER.tvId], 0)
  // Safe integers only: parseTvId (routes, stored keys) rejects anything past 2^53, so a larger id
  // would load but never open, and its personal marks would be dropped on reload
  if (!Number.isSafeInteger(tvId) || tvId <= 0) return null
  const out: Record<string, unknown> = {}
  for (const c of CSV_COLUMNS) out[c.field] = PARSE[c.kind](row[c.header])
  // Each field's type follows its column kind; parseSeriesCsv.test.ts / exportData.test.ts round
  // trips pin the mapping (the table can't express "kind K yields TvSeries[field]'s type")
  return out as unknown as TvSeries
}

// Why a row was skipped (the first three), or why a kept row looks inconsistent (notices) — fixed
// order (WARNING_REASONS) for the banner's summary: skips first, then notices
const SKIP_REASONS = ['field-count', 'invalid-id', 'duplicate-id'] as const
const NOTICE_REASONS = [
  'episodes-over-total',
  'season-over-count',
  'negative-value',
  'bad-date',
  'bad-last-watched',
  'bad-partial-season',
  'unsafe-poster',
] as const
export const WARNING_REASONS = [...SKIP_REASONS, ...NOTICE_REASONS] as const
export type WarningReason = (typeof WARNING_REASONS)[number]
type SkipReason = (typeof SKIP_REASONS)[number]
type NoticeReason = (typeof NOTICE_REASONS)[number]

// 'skipped' = the row was dropped; 'notice' = the row was kept as is, but its values contradict.
// Derived from the reason, never stored beside it
export type WarningLevel = 'skipped' | 'notice'
export const warningLevel = (reason: WarningReason): WarningLevel =>
  (SKIP_REASONS as readonly string[]).includes(reason) ? 'skipped' : 'notice'

export interface CsvWarning {
  record: number // 1-based data row
  name: string | null // the row's Name cell, when the row could be read
  tvId: number | null // the parsed TV ID, for duplicates
  reason: WarningReason
  // The human-readable line: listed, copied and hashed (saved dismissals) — keep its wording stable
  // (notice messages too, since v0.4.105)
  message: string
  // A notice's values ("24 watched, 13 total"): listed and copied after the message, never hashed —
  // they change in normal use, and a dismissal must survive that
  detail?: string
}

function formatWarning(record: number, name: string | null, why: string): string {
  return name === null
    ? `tv_series.csv: skipped record ${record} — ${why}`
    : `tv_series.csv: skipped record ${record} (${name || 'unnamed'}) — ${why}`
}

// A kept row: no "skipped" in the line
function formatNotice(record: number, name: string, why: string): string {
  return `tv_series.csv: record ${record} (${name || 'unnamed'}) — ${why}`
}

// Counts that can't be negative, by field (popularity / vote count too: TMDB never sends one)
const NON_NEGATIVE = [
  'totalEpisodes',
  'episodesWatched',
  'totalRuntimeWatched',
  'popularity',
  'voteCount',
] as const

/**
 * Soft checks on a row that was kept (v0.4.105): values that contradict each other or can't be
 * right. The row is never changed — these only become `notice` warnings. At most one per reason.
 * An unreadable cell (a date, Partial Season) is reported from the raw cell (UNREADABLE): the
 * parsed field is already null.
 */
export function checkRow(s: TvSeries): { reason: NoticeReason; why: string; detail: string }[] {
  const out: { reason: NoticeReason; why: string; detail: string }[] = []
  if (s.totalEpisodes > 0 && s.episodesWatched > s.totalEpisodes) {
    out.push({
      reason: 'episodes-over-total',
      why: 'episodes watched exceed total episodes',
      detail: `${s.episodesWatched} watched, ${s.totalEpisodes} total`,
    })
  }
  const seasons = s.seasons
  if (seasons != null) {
    const beyond = s.seasonsWatched.find((n) => n > seasons)
    const inProgress = s.partialSeason?.season
    if (beyond != null)
      out.push({
        reason: 'season-over-count',
        why: 'a watched season is beyond the season count',
        detail: `season ${beyond} of ${seasons}`,
      })
    else if (inProgress != null && inProgress > seasons)
      out.push({
        reason: 'season-over-count',
        why: 'a watched season is beyond the season count',
        detail: `season ${inProgress} of ${seasons} (in progress)`,
      })
  }
  const negative = NON_NEGATIVE.find((f) => s[f] < 0)
  if (negative)
    out.push({
      reason: 'negative-value',
      why: `negative ${HEADER[negative]}`,
      detail: String(s[negative]),
    })
  return out
}

// Count per reason that occurs, in WARNING_REASONS order
export function summarizeWarnings(
  warnings: readonly CsvWarning[]
): { reason: WarningReason; count: number }[] {
  // One pass (v0.4.124): a file with thousands of notices is counted once, not once per reason
  const counts = new Map<WarningReason, number>()
  for (const w of warnings) counts.set(w.reason, (counts.get(w.reason) ?? 0) + 1)
  return WARNING_REASONS.flatMap((reason) => {
    const count = counts.get(reason)
    return count ? [{ reason, count }] : []
  })
}

/**
 * Parses tv_series.csv text. Throws on file-level problems: quote/delimiter errors, missing
 * required columns, or every data row skipped. Row-level problems (wrong field count, invalid
 * or duplicate TV ID) only drop that row and are reported in `warnings` (kept rows that look
 * inconsistent add `notice` warnings — see checkRow), so one malformed line
 * doesn't take down every page. Warnings say "record N" (Nth data row), not a file line number:
 * quoted newlines in Overview and skipped blank lines make line numbers unreliable.
 *
 * One driver (v0.4.94): Papa's step mode, row by row, optionally reporting how much of the text has
 * been consumed (`onProgress(fraction)`, 0–1, never decreasing — the worker's progress indication).
 * `onPartial(rows)` (v0.4.208, progressive first paint): called once, with the first PARTIAL_ROWS
 * kept rows — only when the header has every required column and the file has more rows than that;
 * never the warnings (they come with the result, which has every row).
 */
export function parseSeriesCsv(
  text: string,
  onProgress?: (fraction: number) => void,
  onPartial?: (rows: TvSeries[]) => void
): { rows: TvData; warnings: CsvWarning[] } {
  const input = stripLeadingNewlines(stripBom(text))
  const acc = createAccumulator()
  let fields: string[] = []
  let index = 0
  let fatal: unknown = null
  // Set by beforeFirstChunk for this parse only; read by index, so Papa calling transformHeader
  // more than once per header is harmless
  let resolved: string[] | null = null
  Papa.parse<RawRow>(input, {
    ...PAPA_OPTIONS,
    beforeFirstChunk: (chunk) => {
      resolved = resolveHeaderRow(chunk)
    },
    // A blank column resolves to '' or an ignored name; nothing reads either
    transformHeader: (header, i) => resolved?.[i] ?? canonicalHeader(header),
    step: (results, parser) => {
      if (fatal) return
      try {
        let bad = false
        for (const e of results.errors) {
          acc.error(e)
          bad = true
        }
        fields = results.meta.fields ?? fields
        acc.row(results.data, index++, bad)
        if (onPartial) acc.partial(fields, onPartial)
        if (input.length > 0) onProgress?.(Math.min(1, results.meta.cursor / input.length))
      } catch (err) {
        // A fatal error stops the parse; it's rethrown below
        fatal = err
        parser.abort()
      }
    },
  })
  if (fatal) throw fatal
  onProgress?.(1)
  return acc.finish(fields)
}

// How many kept rows the one onPartial call carries (progressive first paint, v0.4.208)
export const PARTIAL_ROWS = 5_000

// Fixed delimiter: auto-detect fails on an empty file ("UndetectableDelimiter"), which would show a
// parse error instead of the Dashboard's empty state
const PAPA_OPTIONS = { header: true, skipEmptyLines: true, delimiter: ',' } as const

// A UTF-8 BOM (Excel, our own export) would otherwise stick to the first header ('TV ID')
const stripBom = (text: string) => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text)

// Empty lines before the header, whatever their line endings (0.4.247): Papa guesses the line ending
// from the first break it sees, so a CRLF empty line before LF rows read the whole file as one header
// line. Dropped here, Papa guesses from the header and rows. Warnings say `record N`, so none moves
const stripLeadingNewlines = (text: string) => text.replace(/^(?:\r\n|\r|\n)+/, '')

// The row / warning rules. Field-count warnings and row warnings are kept in two lists and joined
// field-count first — the order the warnings have always had (they're listed, copied and hashed for
// saved dismissals, so the order must not change). Notices (v0.4.105) come after both, so a file
// without any keeps the exact warning list — and hash — it had before.
function createAccumulator() {
  const fieldWarnings: CsvWarning[] = []
  const rowWarnings: CsvWarning[] = []
  const noticeWarnings: CsvWarning[] = []
  const rows: TvSeries[] = [] // built here, published read-only (TvData)
  // Duplicate IDs → duplicate React keys, an unreachable second /shows/:id, double-counted stats
  const seenIds = new Set<number>()
  let total = 0
  // onPartial had its rows (it's called once: a first paint, not a stream)
  let sent = false
  return {
    // Past the first PARTIAL_ROWS kept rows: hand those over, once (a header missing a required
    // column: never — the parse will fail)
    partial(cols: string[], onPartial: (rows: TvSeries[]) => void) {
      if (sent || rows.length <= PARTIAL_ROWS) return
      sent = true
      if (REQUIRED_COLUMNS.some((c) => !cols.includes(c))) return
      onPartial(rows.slice(0, PARTIAL_ROWS))
    },
    // Only FieldMismatch is safely row-local. A bad quote makes Papa swallow every following line
    // into one field, and its `row` is off by one (counts the header) — so skipping "that row" would
    // keep the corrupted one and silently lose the rest of the file.
    error(e: Papa.ParseError) {
      if (e.type !== 'FieldMismatch' || e.row == null)
        throw new Error(`CSV parse error: ${e.message}`)
      fieldWarnings.push({
        record: e.row + 1,
        name: null,
        tvId: null,
        reason: 'field-count',
        message: formatWarning(e.row + 1, null, e.message),
      })
    },
    // Data row `i` (0-based); `bad` = it had a field-count error (already warned about)
    row(raw: RawRow, i: number, bad: boolean) {
      total++
      if (bad) return
      const name = raw[HEADER.name] ?? ''
      const skip = (reason: SkipReason, why: string, tvId: number | null = null) => {
        rowWarnings.push({
          record: i + 1,
          name: name || null,
          tvId,
          reason,
          message: formatWarning(i + 1, name, why),
        })
      }
      const series = toSeries(raw)
      if (!series) return skip('invalid-id', 'invalid TV ID')
      if (seenIds.has(series.tvId))
        return skip('duplicate-id', `duplicate TV ID ${series.tvId}`, series.tvId)
      seenIds.add(series.tvId)
      rows.push(series)
      const notice = (reason: NoticeReason, why: string, detail?: string) => {
        noticeWarnings.push({
          record: i + 1,
          name: name || null,
          tvId: series.tvId,
          reason,
          message: formatNotice(i + 1, name, why),
          ...(detail != null ? { detail } : {}),
        })
      }
      for (const { reason, why, detail } of checkRow(series)) notice(reason, why, detail)
      for (const [field, reason] of UNREADABLE) {
        const text = series[field] == null ? unreadableCell(raw, field) : null
        if (text != null) notice(reason, `unreadable ${HEADER[field]}`, text)
      }
      if (series.posterUrl == null && posterDropped(raw))
        notice('unsafe-poster', 'poster URL not allowed, placeholder shown')
    },
    finish(cols: string[]): { rows: TvData; warnings: CsvWarning[] } {
      const missing = REQUIRED_COLUMNS.filter((c) => !cols.includes(c))
      if (total > 0 && missing.length > 0) {
        throw new Error(`CSV missing required columns: ${missing.join(', ')}`)
      }
      const warnings = [...fieldWarnings, ...rowWarnings, ...noticeWarnings]
      // Every row skipped is a file-level problem (e.g. header/column-count drift), not row noise —
      // fail visibly instead of rendering the "no data" empty state
      if (total > 0 && rows.length === 0) {
        throw new Error(
          `CSV has no valid rows — all ${total} skipped. First: ${warnings[0]?.message ?? 'none'}`
        )
      }
      return { rows, warnings }
    },
  }
}
