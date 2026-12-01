// "Loaded …" age for the header's Refresh tooltip — fixed English like the rest of the UI
// (no Intl.RelativeTimeFormat). null → null (nothing loaded yet).
export function relativeTime(then: number | null, now: number): string | null {
  if (then == null) return null
  const s = Math.max(0, Math.round((now - then) / 1000))
  if (s < 45) return 'just now'
  const m = Math.max(1, Math.round(s / 60))
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return d === 1 ? '1 day ago' : `${d} days ago`
}
