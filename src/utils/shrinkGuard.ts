// The shrink guard: a background reload (refresh, a followed file's re-read, the check after an
// instant start) that would replace the library with a much smaller one — or one with many more
// skipped rows — is held for the user to confirm. A half-written or broken save looks like this.

// At least this many fewer shows…
export const SHRINK_MIN_ROWS = 10
// …and at least this share of the current shows
export const SHRINK_MIN_SHARE = 0.3
// Or at least this many more skipped rows
export const SHRINK_MIN_MORE_SKIPPED = 10

export interface LibrarySize {
  rows: number
  skipped: number
}

// Which rule holds the reload (the notice names it), or null to let it through. Fewer shows wins
// when both fire.
export type HoldReason = 'fewer-shows' | 'more-skipped'

export function holdReason(current: LibrarySize, next: LibrarySize): HoldReason | null {
  const fewer = current.rows - next.rows
  if (fewer >= SHRINK_MIN_ROWS && fewer >= SHRINK_MIN_SHARE * current.rows) return 'fewer-shows'
  if (next.skipped - current.skipped >= SHRINK_MIN_MORE_SKIPPED) return 'more-skipped'
  return null
}

export function shouldHold(current: LibrarySize, next: LibrarySize): boolean {
  return holdReason(current, next) !== null
}
