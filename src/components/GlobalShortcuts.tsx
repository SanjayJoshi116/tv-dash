import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useHotkeys, type HotkeyMap } from '../hooks/useHotkeys'
import { useSuspendShortcuts } from '../hooks/useShortcutsSuspended'
import { useThemeSetting } from '../ThemeContext'
import { THEME_OPTIONS } from '../themes'
import type { ShortcutKey } from '../constants/shortcuts'
import { normalizePath } from '../utils/pageTitle'
import { SHOWS_SEARCH_ID, cancelSearchFocusRequest, requestSearchFocus } from '../utils/searchFocus'
import { ShortcutsHelp } from './ShortcutsHelp'
import { QuickSwitcher } from './QuickSwitcher'
import type { TvData } from '../types/series'
import { onQuickSwitcherRequest } from '../utils/quickSwitcherEvents'
import { useGo } from '../routes/useGo'

// App-wide keys (SHORTCUTS) + the `?` cheat sheet. Rendered once by AppLayout; its own component
// so opening the sheet re-renders only this, not the shell. The open sheet holds a shortcut
// suspension (useSuspendShortcuts), which turns off every useHotkeys — these keys and page-scoped
// ones such as Show Detail's `[` / `]`. It also owns the quick switcher (Ctrl/⌘ K or the header
// button via requestQuickSwitcher), which suspends shortcuts itself while open.
export function GlobalShortcuts({ data }: { data: TvData }) {
  const go = useGo()
  const { pathname } = useLocation()
  const { preference, setPreference } = useThemeSetting()
  const [helpOpen, setHelpOpen] = useState(false)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  useEffect(() => onQuickSwitcherRequest(() => setSwitcherOpen(true)), [])
  useSuspendShortcuts(helpOpen)
  const onShows = normalizePath(pathname) === '/shows'

  // A `/` request belongs to the Shows visit it was made for: landing anywhere else drops it.
  // Keyed on the pathname, not onShows — Dashboard → (Shows requested) → Statistics never flips it.
  useEffect(() => {
    if (normalizePath(pathname) !== '/shows') cancelSearchFocusRequest()
  }, [pathname])

  // Record<ShortcutKey, …>: an entry in SHORTCUTS without a handler fails to compile
  const handlers: Record<ShortcutKey, () => void> = {
    // Works in fields too (useHotkeys' Mod+ exception)
    'Mod+k': () => setSwitcherOpen(true),
    'g d': () => go('/'),
    'g s': () => go('/shows'),
    'g t': () => go('/stats'),
    // Field already there: focus it. Otherwise (another page, or Shows still loading its data /
    // code) ShowsPage takes the request once FilterBar is up.
    '/': () => {
      const field = onShows ? document.getElementById(SHOWS_SEARCH_ID) : null
      if (field) return field.focus()
      requestSearchFocus()
      if (!onShows) go('/shows')
    },
    // Same setter as the theme selector (saves it), next option in the selector's order
    t: () => {
      const next = THEME_OPTIONS[(THEME_OPTIONS.indexOf(preference) + 1) % THEME_OPTIONS.length]
      if (next) setPreference(next)
    },
    '?': () => setHelpOpen(true),
  }
  useHotkeys(handlers as HotkeyMap)

  return (
    <>
      <ShortcutsHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
      <QuickSwitcher open={switcherOpen} onClose={() => setSwitcherOpen(false)} data={data} />
    </>
  )
}
