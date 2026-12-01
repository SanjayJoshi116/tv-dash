## Context

`useHotkeys(map)` (one `keydown` listener) returns early for Ctrl / Meta / Alt and typing targets; bindings are `e.key` values or `'g d'` sequences. `SHORTCUTS` drives `GlobalShortcuts` (`Record<ShortcutKey, handler>`) and `ShortcutsHelp`. `GlobalShortcuts` owns the cheat-sheet state and `useSuspendShortcuts`. `AppLayout`'s header = page `Title` (flex 1) + `ThemeToggle`. `FilterBar`'s search is an antd `Input` (`#shows-search`) updated with `flushSync` (controlled input inside a router transition). `fuzzy.ts` has `normalizeText` (case + diacritics), `similarity`. `data` is in context (`AppLayout` already reads it).

## Goals / Non-Goals

**Goals:** one suggestion function for both UIs; a modifier syntax in the existing hook (no second listener); accessible dialog with listbox semantics.

**Non-Goals:** searching overview / keywords in the switcher (the Shows search still does); recent-searches history; commands (e.g. "switch theme") in the switcher — possible later.

## Decisions

- **Hotkey syntax**: bindings may be `'Mod+k'`. In `onKeyDown`, before the modifier early-return: build `Mod+${e.key.toLowerCase()}` when exactly the platform modifier is held (`isMac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey`, no Alt / Shift) and look it up; a match fires even in typing targets (`preventDefault` stops the browser's Ctrl+K search-bar focus). Everything else unchanged. `isMac` = `/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)` in `utils/platform.ts` (tested). `formatKeys('Mod+k')` → `Ctrl K` / `⌘ K` for the cheat sheet and the header hint.
- **Suggestions** (`utils/suggestions.ts`, pure): `suggest(data, text, { perGroup })` → `{ shows: TvSeries[], actors: string[], creators: string[] }`. Query normalized with `normalizeText`; a candidate matches when its normalized form contains the query (word-prefix matches ranked first, then by number of shows / recency for shows); distinct names via `Set`; blank query → `{ shows: last 5 watched (CSV order reversed), actors: [], creators: [] }`. Index of normalized strings built once per `data` (`buildSuggestionIndex(data)`, memoized by callers — 400 rows, cheap).
- **QuickSwitcher** (`components/QuickSwitcher.tsx`): antd `Modal` (no footer, `destroyOnHidden`, top-aligned) with an `Input` (`#quick-switcher-input`, `role="combobox"`, `aria-controls`, `aria-activedescendant`) and a `role="listbox"` of `role="option"` rows grouped under `role="presentation"` headings; active index state, ↑ ↓ / Home / End inside the input, Enter opens. Rows: poster thumb + name for shows (`PosterThumb` 24×36), icon + name for people. Navigation: shows → `/shows/${tvId}`; people / search-all → `showsLink({ q })`; `navigate` then close. Data via props from `AppLayout` → `GlobalShortcuts` (it already reads context; `GlobalShortcuts` stays the owner of dialog state). Shortcut suspension via `useSuspendShortcuts(open)` — the `Mod+k` binding is registered by `GlobalShortcuts`'s `useHotkeys`, which is itself suspended while open (fine: pressing it again does nothing; Escape closes).
- **Header button**: `Button` with `SearchOutlined`, text "Search" + `formatKeys` hint from `md`, icon-only below, `aria-label="Search shows (Ctrl K)"`, `aria-keyshortcuts`. Placed before `ThemeToggle`. It calls an `openQuickSwitcher` exposed by `GlobalShortcuts` — implemented as a tiny module-level event (`quickSwitcherEvents` like `searchFocus.ts`'s request) so the shell doesn't re-render on open.
- **FilterBar**: wrap the existing `Input` in antd `AutoComplete` (`options` grouped `{ label: 'Shows', options }`, `onSelect` → same change path as typing with `{ replace: true }`), keep `id="shows-search"`, `name="q"`, `flushSync`. `filterOption={false}` (we filter). Suggestions only for ≥ 2 characters.
  - Risk noted: AutoComplete adds `role="combobox"` to the input → `isTypingTarget` already treats it as typing (good).

## Risks / Trade-offs

- [Ctrl+K overrides the browser's search-bar shortcut] → common app convention; only `preventDefault` when the binding exists.
- [AutoComplete + controlled `flushSync` input] → e2e "typing = one history step" and "snap back" tests guard it; fallback: suggestions in a `Dropdown` anchored to the Input.
- [`navigator.platform` deprecated] → userAgent fallback; only affects the label / which key is Mod.
