import { NAV_PAGES, type PageKey } from '../routes/pages'

// Global keyboard shortcuts — the one list, plus the go-to keys derived from the page table.
// GlobalShortcuts maps every entry to a handler (typed by ShortcutKey, so an entry without one
// fails to compile) and ShortcutsHelp renders them, so the cheat sheet can't drift from the
// behavior. Keys are useHotkeys keys (`e.key`, two-key `'g d'` sequences, or `'Mod+k'` — shown
// via formatKeys as Ctrl K / ⌘ K). Uniqueness across all of them: shortcuts.test.ts.

// One per nav page, in nav order: the row's `nav.keys` (a new nav page brings its own)
export const NAV_SHORTCUTS = NAV_PAGES.map((p) => ({
  keys: p.nav.keys,
  label: `Go to ${p.nav.label}`,
  to: p.path,
}))

// The rest. `group` places each entry before or after the go-to keys in the cheat sheet
export const SHORTCUTS = [
  {
    keys: 'Mod+k',
    label: 'Quick switcher (jump to a show, person, page or command)',
    group: 'before-nav',
  },
  { keys: '/', label: 'Search shows', group: 'after-nav' },
  { keys: 't', label: 'Next theme', group: 'after-nav' },
  { keys: '?', label: 'Show keyboard shortcuts', group: 'after-nav' },
] as const

export type ShortcutKey = (typeof SHORTCUTS)[number]['keys']

export interface ShortcutItem {
  keys: string
  label: string
  // The component that handles the key, where a page splits its keys (Show Detail)
  owner?: string
}

// Keys that work on one page only — listed in the cheat sheet under that page's name
// (pageName(row)). The page maps its group's items as Record<…Key, handler> (same compile-time
// pairing as SHORTCUTS). Show Detail's keys are split by `owner`, the component that handles them
// (next to the state each changes): WatchOrderNav maps 'watchOrder', PersonalCard 'yourTake'.
// No Dropped key on purpose: a stray press would hide the show from Continue Watching unnoticed.
export const PAGE_SHORTCUTS = {
  showDetail: {
    items: [
      { keys: '[', label: 'Show watched before', owner: 'watchOrder' },
      { keys: ']', label: 'Show watched after', owner: 'watchOrder' },
      { keys: 'f', label: 'Toggle favorite', owner: 'yourTake' },
      { keys: '1', label: 'Rate 1 star', owner: 'yourTake' },
      { keys: '2', label: 'Rate 2 stars', owner: 'yourTake' },
      { keys: '3', label: 'Rate 3 stars', owner: 'yourTake' },
      { keys: '4', label: 'Rate 4 stars', owner: 'yourTake' },
      { keys: '5', label: 'Rate 5 stars', owner: 'yourTake' },
      { keys: 'n', label: 'Focus notes', owner: 'yourTake' },
    ],
  },
} as const satisfies Partial<Record<PageKey, { items: readonly ShortcutItem[] }>>

type ShowDetailShortcut = (typeof PAGE_SHORTCUTS)['showDetail']['items'][number]

type ShowDetailShortcutOwner = ShowDetailShortcut['owner']

// The keys one owner handles (all of them by default)
export type ShowDetailShortcutKey<O extends ShowDetailShortcutOwner = ShowDetailShortcutOwner> =
  Extract<ShowDetailShortcut, { owner: O }>['keys']

// A page's group by key (typed key, not CSV input)
export function pageShortcuts(page: PageKey): readonly ShortcutItem[] | undefined {
  const groups: Partial<Record<PageKey, { items: readonly ShortcutItem[] }>> = PAGE_SHORTCUTS
  return groups[page]?.items
}
