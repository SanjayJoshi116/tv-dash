## Context

Dates: `ShowDetailPage.formatDate` = `toLocaleDateString('en-US', { …, timeZone: 'UTC' })`. Numbers: `StatCard` (`value.toLocaleString()`), `StatsBar` hover, Show Detail vote count. `relativeTime` (Refresh tooltip, data-source / stale notices) is hand-rolled English by design ("no Intl.RelativeTimeFormat" comment).

## Decisions

- **`LOCALE = 'en-US'`** constant in `format.ts`; `Intl.NumberFormat` / `RelativeTimeFormat` instances created once at module level (all engines we target have them).
- **`formatDuration(mins)`:** < 24 h → `formatRuntime`; else `${d}d ${h}h` (minutes dropped, rounded to the hour). `formatRuntime` unchanged for episode lengths. Used for per-show totals only — the "Hours Watched" tiles (Dashboard, Statistics) are numbers with a count-up and an `h` suffix, so they stay in hours.
- **`displayedRating` moves too:** `formatRating` needs it and `derive.ts` imports `formatRating` (`showAccessibleName`), so keeping it in `derive.ts` would make the two modules import each other.
- **`formatCompact`** = `Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 })`; only for axis ticks ≥ 10,000 (below that, `formatCount`) — `formatAxisValue`, on every numeric chart axis (replaces the popularity axis' own `1.2k` rule). Tooltips keep full numbers.
- **`relativeTime`** keeps the "just now" (< 45 s) and `null` rules; units chosen as today (min / h / day), formatted by `RelativeTimeFormat` long style. e2e only asserts "just now".
- **No re-exports from `derive.ts`** — one home per helper; imports updated mechanically.
- **Chart table / screen-reader text** (`chartTable.tsx`) uses `formatCount` so numbers match visible labels.

## Risks / Trade-offs

- [Tests asserting "5 min ago" / "312h 40m"] → updated; spec scenarios define the new text.
- [`truncate` is not a number/date formatter] → moved anyway: it is display formatting and the idea lists it.
