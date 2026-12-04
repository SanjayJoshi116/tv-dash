// Roving focus in a grid of `count` items laid out `columns` per row (row-major). Pure.

export interface GridNavOptions {
  count: number
  columns: number
  // Ctrl (or ⌘) held: Home / End go to the first / last item instead of the row's
  ctrl?: boolean
}

// The index focus moves to for `key`, or null when the key isn't a grid key. Never wraps: at an
// edge the same index comes back (still handled — the caller prevents the default scroll).
export function nextIndex(
  index: number,
  key: string,
  { count, columns, ctrl = false }: GridNavOptions
): number | null {
  if (count <= 0) return null
  const cols = Math.max(1, Math.floor(columns))
  const i = Math.min(Math.max(0, index), count - 1)
  const rowStart = i - (i % cols)
  switch (key) {
    case 'ArrowRight':
      return Math.min(i + 1, count - 1)
    case 'ArrowLeft':
      return Math.max(i - 1, 0)
    case 'ArrowDown':
      return i + cols < count ? i + cols : i
    case 'ArrowUp':
      return i - cols >= 0 ? i - cols : i
    case 'Home':
      return ctrl ? 0 : rowStart
    case 'End':
      return ctrl ? count - 1 : Math.min(rowStart + cols - 1, count - 1)
    default:
      return null
  }
}
