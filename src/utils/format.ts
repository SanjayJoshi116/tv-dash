// Every display formatter (v0.4.110): ratings, runtimes / durations, counts, dates, relative times,
// label truncation. One pinned locale, so numbers and dates agree whatever the browser's language
// (the UI is English throughout). Never call toLocaleString() / toLocaleDateString() elsewhere.
// Counts inside labels go through countLabel (v0.4.122) — never `${n} ${n === 1 ? … : …}` inline.
import type { LoadTiming } from './loadTiming'
import type { LoadChange } from './reuseRows'
import type { IsoDate } from '../types/series'

export const LOCALE = 'en-US'

// Created on first use, then kept (v0.4.131): nothing is built at import, and the rarely used compact /
// relative formatters never are on most visits
let countFormat: Intl.NumberFormat | undefined
let compactFormat: Intl.NumberFormat | undefined
let relativeFormat: Intl.RelativeTimeFormat | undefined
let dateFormat: Intl.DateTimeFormat | undefined
const getCountFormat = () => (countFormat ??= new Intl.NumberFormat(LOCALE))
const getCompactFormat = () =>
  (compactFormat ??= new Intl.NumberFormat(LOCALE, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }))
const getRelativeFormat = () =>
  (relativeFormat ??= new Intl.RelativeTimeFormat(LOCALE, { numeric: 'always' }))
const getDateFormat = () =>
  (dateFormat ??= new Intl.DateTimeFormat(LOCALE, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }))

// The rating as displayed (one decimal, half up). The one rounding rule: formatRating, the rating
// chart's bands and the Shows rating filter all use it, so a band's count equals its drill-down
// list (toFixed alone rounds 8.45 → "8.4" while Math.round gives 8.5)
export const displayedRating = (v: number): number => Math.round(v * 10) / 10

// One decimal, or '–' for an unknown rating (null)
export function formatRating(v: number | null): string {
  return v == null ? '–' : displayedRating(v).toFixed(1)
}

// "1,234" — grouped, pinned locale
export const formatCount = (n: number): string => getCountFormat().format(n)

// "1,234 shows" / "1 show": a grouped count with its singular (exactly 1) or plural word. Verb
// agreement ("looks" / "look") stays with the caller
export const countLabel = (n: number, [one, many]: readonly [string, string]): string =>
  `${formatCount(n)} ${n === 1 ? one : many}`

// What a reload changed: "2 shows added, 1 updated, 1 removed" (the noun on the first part only);
// "No changes" when nothing did
export function describeChange(c: LoadChange): string {
  const parts = (
    [
      [c.added.length, 'added'],
      [c.updated.length, 'updated'],
      [c.removed.length, 'removed'],
    ] as const
  ).filter(([n]) => n > 0)
  if (parts.length === 0) return 'No changes'
  return parts
    .map(([n, verb], i) =>
      i === 0 ? `${countLabel(n, ['show', 'shows'])} ${verb}` : `${formatCount(n)} ${verb}`
    )
    .join(', ')
}

// "12.3K" — for tight spots (axis ticks); tooltips and tables keep formatCount
export const formatCompact = (n: number): string => getCompactFormat().format(n)

// Chart axis tick: compact from 10,000 up, grouped below
const COMPACT_FROM = 10_000
export const formatAxisValue = (n: number): string =>
  Math.abs(n) >= COMPACT_FROM ? formatCompact(n) : formatCount(n)

// Episode-length style: "45m", "2h", "4h 10m"
export function formatRuntime(mins: number): string {
  // CSV runtimes are Number()-parsed, so fractions can reach here
  const total = Math.round(mins)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

// A total watch time: under 24 h like formatRuntime; from 24 h, days + hours ("13d 0h", minutes
// rounded to the hour) — "312h 40m" is hard to read
export function formatDuration(mins: number): string {
  const total = Math.round(mins)
  if (total < 24 * 60) return formatRuntime(total)
  const hours = Math.round(total / 60)
  return `${Math.floor(hours / 24)}d ${hours % 24}h`
}

// A watch-time axis tick in formatDuration's units, whole: "13d" from 24 h, else "5h" — so the axis
// reads like its tooltip / table ("13d 0h"), never "312h" beside it
export function formatDurationAxis(mins: number): string {
  return mins >= 24 * 60
    ? `${formatCount(Math.round(mins / (24 * 60)))}d`
    : `${formatCount(Math.round(mins / 60))}h`
}

// "2.3 MB" / "840 KB" — the Data panel's file size
export function formatBytes(n: number): string {
  if (n < 1024) return `${formatCount(n)} B`
  if (n < 1024 * 1024) return `${formatCount(Math.round(n / 1024))} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

// "fetch 84 ms · parse 31 ms" (dev tooltip); parse omitted when nothing was parsed
export function formatLoadTiming(t: LoadTiming): string {
  const ms = (v: number) => `${formatCount(Math.round(v))} ms`
  const parse = t.parseMs === null ? '' : ` · parse ${ms(t.parseMs)}${t.worker ? ' (worker)' : ''}`
  return `fetch ${ms(t.fetchMs)}${parse}`
}

// Chart-label truncation: strings longer than `max` characters are cut to max-2 + '…'.
// Counts code points (Array.from), not UTF-16 units, so an emoji is never split in half;
// max is clamped to 2 so the result is never longer than the input.
export function truncate(s: string, max = 20): string {
  const chars = Array.from(s)
  const limit = Math.max(max, 2)
  return chars.length > limit ? chars.slice(0, limit - 2).join('') + '…' : s
}

// A poster placeholder's initials: the first grapheme of up to `max` words (whitespace-split), a
// leading The / A / An skipped when more words follow, upper-cased in LOCALE. Graphemes, not code
// units, so "Élite" → "É" and CJK / emoji stay whole. Pass the displayed name (`showName(s)`), so a
// blank name reads "Untitled show" → "US". Without Intl.Segmenter (Firefox < 125, still a build
// target): the first code point, so a combining accent may be dropped but nothing throws
let graphemes: Intl.Segmenter | null | undefined
const firstGrapheme = (w: string): string => {
  graphemes ??=
    typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(LOCALE, { granularity: 'grapheme' })
      : null
  return graphemes
    ? (graphemes.segment(w)[Symbol.iterator]().next().value?.segment ?? '')
    : (Array.from(w)[0] ?? '')
}
const ARTICLES = new Set(['the', 'a', 'an'])
export function posterInitials(name: string, max: number): string {
  let words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length > 1 && ARTICLES.has(words[0]?.toLocaleLowerCase(LOCALE) ?? ''))
    words = words.slice(1)
  return words.slice(0, Math.max(0, max)).map(firstGrapheme).join('').toLocaleUpperCase(LOCALE)
}

// A real YYYY-MM-DD calendar date (UTC; 2021-02-30 doesn't round-trip). The one date rule: the
// parser's `date` column kind uses it, so an IsoDate is always valid
export function isIsoDate(s: string): s is IsoDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

export const DAY_MS = 24 * 60 * 60 * 1000

// Calendar days between two times in local time: "today", "1 day ago", "40 days ago" (a future
// time reads as today)
export function formatRelativeDays(then: number, now: number): string {
  const start = (t: number) => {
    const d = new Date(t)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  }
  // Rounded: a DST day is 23 or 25 hours
  const days = Math.round((start(now) - start(then)) / DAY_MS)
  return days <= 0 ? 'today' : getRelativeFormat().format(-days, 'day')
}

// The user's local calendar day as YYYY-MM-DD (export file names, the daily Highlights choice) —
// local time on purpose, unlike CSV dates (UTC)
export function localDayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// A parsed date, read and shown in UTC (so never a day off — a loose Date parse would read it in
// local time and shift it); unknown → '–'. The parser already rejected anything that isn't YYYY-MM-DD
export function formatDate(iso: IsoDate | null): string {
  return iso == null ? '–' : getDateFormat().format(new Date(`${iso}T00:00:00Z`))
}

// "Loaded …" age (Refresh tooltip, data-source / stale notices): "just now" under 45 s, then
// "5 minutes ago", "2 hours ago", "1 day ago". Elapsed time, not calendar days — so never
// "yesterday" (23 h after 00:20 is the same day). null → null (nothing loaded yet).
export function relativeTime(then: number | null, now: number): string | null {
  if (then == null) return null
  const s = Math.max(0, Math.round((now - then) / 1000))
  if (s < 45) return 'just now'
  const m = Math.max(1, Math.round(s / 60))
  if (m < 60) return getRelativeFormat().format(-m, 'minute')
  const h = Math.round(m / 60)
  if (h < 24) return getRelativeFormat().format(-h, 'hour')
  return getRelativeFormat().format(-Math.round(h / 24), 'day')
}
