## Why

Getting to a specific show takes several steps: go to Shows, type, scan the grid, click. Power users expect Ctrl/⌘ K to jump anywhere, and the header has unused space between the page title and the theme selector. The Shows search box matches names, actors, creators and keywords but gives no hint what it will find, so users type full names or guess. The shortcut hook can't express Ctrl/⌘ K today — it ignores every modifier combination. `IDEAS.md` → Components P2 "Global quick switcher (Ctrl/⌘ K)", P2 "Search suggestions in `FilterBar`" (and the Keyboard shortcuts note "Ctrl/⌘ K would need a modifier option on the hook first").

## What Changes

- Keyboard shortcuts can include the platform modifier (Ctrl on Windows / Linux, ⌘ on macOS). Ctrl/⌘ K opens the quick switcher from anywhere, including while typing in a field. All other shortcuts keep ignoring modifier keys and typing fields.
- A quick switcher: a header search button (with the shortcut shown on wide screens) and Ctrl/⌘ K open a dialog with a search field. Results, grouped as Shows / Actors / Creators, update as the user types (accent- and case-insensitive); the last item is always "Search all shows for '…'". Arrow keys move, Enter opens: a show → its page; an actor / creator or "Search all" → the Shows page searching for that text. Escape closes and returns focus.
- Shows search field suggestions: typing shows matching show names, actors and creators grouped by kind; choosing one puts it into the search.
- The keyboard cheat sheet lists Ctrl/⌘ K.

## Capabilities

### New Capabilities
- `quick-switcher`: the global jump-to dialog — how it opens, what it finds, where results lead.

### Modified Capabilities
- `keyboard-shortcuts`: "Shortcuts never interfere with typing or system keys" — one exception: the quick-switcher shortcut uses the platform modifier and works while typing.
- `shows-filters`: ADDED requirement "Search suggestions".

## Impact

- `src/hooks/useHotkeys.ts` (`Mod+<key>` bindings), `src/constants/shortcuts.ts` (entry + platform label), `GlobalShortcuts.tsx` (handler, owns the switcher open state like the cheat sheet), new `src/components/QuickSwitcher.tsx`, `AppLayout.tsx` (header button), new pure `src/utils/suggestions.ts` (shared by the switcher and FilterBar), `FilterBar.tsx` (antd `AutoComplete` around the search input), `src/utils/fuzzy.ts` (`normalizeText` reused).
- Security: targets only `/shows/${tvId}` (integer) and `showsLink({ q })`; result text rendered as React text.
- Docs: `CLAUDE.md` (Keyboard shortcuts, form-field ids, Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README shortcuts table, version 0.4.61.
