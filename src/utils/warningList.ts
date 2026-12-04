import { warningLevel, type CsvWarning, type WarningReason } from './parseSeriesCsv'

// Notices per reason listed / copied by the CSV warning banner (v0.4.124). One systematic problem
// (every date written DD/MM/YYYY) gives one notice per row; past this the rest are one count line.
export const MAX_NOTICES_PER_REASON = 50

export interface CappedWarnings {
  // In the original order: every skipped-row warning, and the first MAX notices of each reason
  shown: CsvWarning[]
  // Notices left out, per reason, in the order each reason first went over the cap
  more: { reason: WarningReason; count: number }[]
}

// Display-only: the dismissal hash still covers the full list (a capped hash would bring back a
// dismissed banner for every file with more notices than the cap)
export function capNotices(
  warnings: readonly CsvWarning[],
  max = MAX_NOTICES_PER_REASON
): CappedWarnings {
  const seen = new Map<WarningReason, number>()
  const shown: CsvWarning[] = []
  for (const w of warnings) {
    if (warningLevel(w.reason) === 'skipped') {
      shown.push(w)
      continue
    }
    const n = (seen.get(w.reason) ?? 0) + 1
    seen.set(w.reason, n)
    if (n <= max) shown.push(w)
  }
  const more = [...seen]
    .filter(([, n]) => n > max)
    .map(([reason, n]) => ({ reason, count: n - max }))
  return { shown, more }
}
