## Context

`data` is in CSV order (last row = most recent). `findShow(data, id)` is the one `/shows/:id` lookup. `useHotkeys(map, { enabled })` handles all app keys with typing / modifier / IME / repeat suppression; `SHORTCUTS` (global) is mapped by `GlobalShortcuts` as `Record<ShortcutKey, …>` and rendered by `ShortcutsHelp`; shortcuts are disabled while the cheat sheet is open (state owned by `GlobalShortcuts`).

## Goals / Non-Goals

**Goals:** O(n) neighbour lookup once per show; page-scoped keys that can't drift from the cheat sheet.

**Non-Goals:** watch-order navigation on other pages; a full timeline view.

## Decisions

- **Keys `[` / `]`, not `←` / `→`.** Arrows are owned by focused widgets on this page (antd Tabs, Segmented, Descriptions links, the browser's own horizontal scroll) — a global arrow handler would fire alongside them. `[` / `]` are free, layout-aware via `e.key`, and mirror "previous / next" in many apps. Alternative: arrows with a "skip inside role=tablist/radiogroup/slider" rule — more rules in `useHotkeys`, still surprising.
- **`watchOrderNeighbors(data, tvId)`** in `derive.ts`: `index = data.findIndex(s => s.tvId === tvId)`; returns `null` if absent, else `{ position: index + 1, total, before: data[index-1] ?? null, after: data[index+1] ?? null }`. Memoized on `[data, series.tvId]`.
- **Page-scoped shortcut list:** `PAGE_SHORTCUTS = { showDetail: { title: 'Show Detail', items: [{ keys: '[', label: 'Show watched before' }, { keys: ']', label: 'Show watched after' }] } } as const`; `ShowDetailPage` maps its items as `Record<…keys, handler>` (same compile-time pairing as global). `ShortcutsHelp` renders global then each page group.
- **Disabled while the cheat sheet is open:** the open flag lives in `GlobalShortcuts`; expose it through a tiny module store (`useShortcutsHelpOpen()` on `useSyncExternalStore`, set by `GlobalShortcuts`) so page hooks pass `{ enabled: !helpOpen }`. Keeps `GlobalShortcuts` the owner and avoids a context re-rendering the shell.
- **Controls:** a row above the hero: `Button type="text"` wrapped in `Link to={`/shows/${tvId}`}` with `LeftOutlined` / `RightOutlined`, name ellipsized (max ~28ch), badge `Tag` centered. `tvId` is a parsed positive integer — no CSV string enters the URL. Hover / focus → `prefetchShowDetail` (already loaded; harmless).

## Risks / Trade-offs

- [`[` / `]` hard to type on some layouts (e.g. German needs AltGr)] → AltGr reports `Ctrl+Alt` on Windows, which `useHotkeys` suppresses; the visible buttons remain. Documented in the cheat sheet description; acceptable.
- [Duplicate show rows] → parse step already dedupes `TV ID`.
