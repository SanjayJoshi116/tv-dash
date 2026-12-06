## Context

`QuickSwitcher.tsx` builds `items: Item[]` (`group: 'Shows' | 'Actors' | 'Creators' | null`), show rows are `ShowLink`s (v0.4.132 real links), the rest navigate via `useGo`. Global key handlers live in `GlobalShortcuts`; the Data panel's file picker lives in `DataSourceButton`.

## Goals / Non-Goals

**Goals:** pages and commands from tables, no hand-listed rows; page rows real links; one implementation per command shared with its shortcut.

**Non-Goals:** fuzzy typo tolerance beyond what the switcher has; user-defined commands; turning actor / creator rows into links (the separate IDEAS follow-up).

## Decisions

1. **`COMMANDS` table** (`constants/commands.ts`): `{ id, label, shortcut?: ShortcutKey }` — data only. The actions live in one hook, `useAppCommands()` (in `GlobalShortcuts`' module): `Record<CommandId, () => void>`; the key handlers for `t` and `?` call the same functions (no second copy). Alternative — commands carry closures in the constant: rejected, constants can't use hooks.
2. **Open a file:** `DataSourceButton` already listens to `dataSourceEvents`; add a `requestFilePick()` event it handles by calling its picker (the File System Access path or the hidden input). The picker needs a user gesture: Enter / click in the switcher is one, and the event is dispatched synchronously in that handler. Alternative — move the picker into the store: rejected, it's UI.
3. **Refresh data** = `useTvMeta().refresh()` with the same toast as the Refresh button (shared helper the button already uses, or extract it).
4. **Page rows:** `NAV_PAGES` (label = `nav.label`) + `CHART_TABS` (label from the tab table's display name) → `pageLink('statistics', { tab })`. Rendered as `<Link>` with the show rows' click / modifier rules (factor the existing rule from the show row into one helper used by both).
5. **Matching:** the existing normalized `includes` / ranking used for actors; label + keywords (e.g. Statistics tabs also match "stats").
6. **Listbox a11y:** same `role="option"` rows; the known IDEAS note about links inside options applies equally (no new pattern).

## Risks / Trade-offs

- [File picker blocked without a gesture] → dispatched synchronously in the keydown / click handler; e2e covers Enter.
- [More rows push "Search all" further down] → group limit 3 for pages / commands.
