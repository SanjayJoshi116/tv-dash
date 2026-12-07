// Every UI duration / delay in one place. Import-free (plain data + one pure function), safe for any
// module.
//
// MOTION = CSS transitions: what animates. Reduced motion turns them off — always apply one through
// transition(MOTION.x, reducedMotion), the one place that zeroes animation.
// TIMING = milliseconds: debounces and delays. Not animation, so reduced motion never changes them
// (zeroing a save debounce would only add writes). Kept apart so nobody "reduces" a TIMING.
export const MOTION = {
  // Bottom nav sliding out / in (auto-hide on scroll)
  bottomNav: 'transform 0.25s ease',
  // Show Detail hero tint following the poster color
  detailTint: 'background-color 0.4s, border-color 0.4s',
  // Nav progress bar growing while page code loads
  navProgressWidth: 'width 4s cubic-bezier(0.1, 0.6, 0.2, 1)',
  // Donut legend fading in once the pie's own animation ends
  pieLegendFade: 'opacity 0.3s',
  // A poster image fading in once loaded (PosterThumb)
  posterFade: 'opacity 0.3s ease',
} as const

export const TIMING = {
  // Nav progress bar: fast navigations (page code already loaded) finish before this — no flash.
  // Hides flicker, not decoration, so it stays under reduced motion
  navProgressDelay: 150,
  // Recharts ResponsiveContainer `debounce` (lint-fenced: no literal)
  chartResizeDebounce: 200,
  // Shows filters → saved setting
  filtersSave: 300,
  // Custom theme accent / base → saved setting (a picker drag sets it every frame)
  customThemeSave: 300,
  // Personal notes → IndexedDB
  notesSave: 500,
  // Dev only: coalesces a CSV save's file events (temp file + replace) before refreshing
  devCsvReload: 200,
  // A followed file's change events (FileSystemObserver) coalesce this long before the re-read —
  // a save is often several writes / a temp file + replace
  fileObserveDebounce: 500,
  // Boot of the installed app opened with a CSV ("Open with"): how long it waits for the browser to
  // hand over the file before loading the remembered one instead
  launchWait: 3000,
  // "Use the site's data": how long its Undo offer shows (hovering it keeps it open); the remembered
  // file is forgotten once it closes
  undoSwitch: 6000,
  // LoadingState spinner: invisible for loads shorter than this
  loadingDelay: 200,
  // Back to the tab with data at least this old → background refresh
  refreshOnVisibleMinAge: 30_000,
  // useScrollDirection: ignore scroll events this long after mounting on a scrolled container
  // (layout reflow + scroll anchoring, not the user)
  scrollAnchorGuard: 800,
  // Show Detail "Your take" keys (f, 1–5): how long the confirming toast shows
  shortcutToast: 1500,
} as const

// A transition, or 'none' under reduced motion
export const transition = (value: string, reducedMotion: boolean): string =>
  reducedMotion ? 'none' : value
