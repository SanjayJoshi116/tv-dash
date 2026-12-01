// Global keyboard shortcuts — the one list. GlobalShortcuts maps every entry to a handler
// (typed by ShortcutKey, so an entry without one fails to compile) and ShortcutsHelp renders it,
// so the cheat sheet can't drift from the behavior. Keys are useHotkeys keys (`e.key`, two-key
// `'g d'` sequences, or `'Mod+k'` — shown via formatKeys as Ctrl K / ⌘ K).
export const SHORTCUTS = [
  { keys: 'Mod+k', label: 'Quick switcher (jump to a show, actor or creator)' },
  { keys: 'g d', label: 'Go to Dashboard' },
  { keys: 'g s', label: 'Go to Shows' },
  { keys: 'g t', label: 'Go to Statistics' },
  { keys: '/', label: 'Search shows' },
  { keys: 't', label: 'Next theme' },
  { keys: '?', label: 'Show keyboard shortcuts' },
] as const

export type ShortcutKey = (typeof SHORTCUTS)[number]['keys']

// Keys that work on one page only — listed in the cheat sheet under that page's title. The page
// maps its group's items as Record<…Key, handler> (same compile-time pairing as SHORTCUTS).
export const PAGE_SHORTCUTS = {
  showDetail: {
    title: 'Show Detail',
    items: [
      { keys: '[', label: 'Show watched before' },
      { keys: ']', label: 'Show watched after' },
    ],
  },
} as const

export type ShowDetailShortcutKey = (typeof PAGE_SHORTCUTS)['showDetail']['items'][number]['keys']
