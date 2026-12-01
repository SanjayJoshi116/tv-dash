## Context

`FilterBar` lays out search / genre / status / progress / sort in a `Row` of `Col`s (`xs={24}` each) plus a "More filters" panel and a chip list (`{ key, label, patch }[]`); the result count is a `Text` in the export row. `ShowsPage` derives filters / page / size from the URL (`parsePage`, `parsePageSize` ∈ `PAGE_SIZE_OPTIONS`), pushes changes via `handleFiltersChange`, clamps the page in one canonical-URL effect. `ShowGrid` renders `data` in a CSS grid with `SHOW_GRID_COLUMNS` and a roving tabIndex (`nextIndex`, focus by `[data-grid-index]`). `Content` (not window) scrolls; `useScrollRestoration` restores `scrollTop` per history entry. Settings: `getSettings` / `saveSetting`, per-field parsing.

## Goals / Non-Goals

**Goals:** a phone layout without duplicating filter controls; presets stored and validated like other settings; windowing without a dependency and without breaking keyboard nav / scroll restore.

**Non-Goals:** syncing presets across tabs (they apply on next mount, like filters); sharing presets (the URL already does); virtualizing the table view (rows are light; "All" renders every row).

## Decisions

- **Phone layout**: `Grid.useBreakpoint()`; below `sm`, FilterBar renders search + `Badge`ed "Filters" button (`#shows-filters-button`, count = `activeFilterCount(f)` minus search) + chips; the controls themselves are the same JSX moved into an antd `Drawer` (`placement="bottom"`, `height="85vh"`, `#shows-filters-drawer`) — extracted into a `FilterControls` sub-component rendered in either place (one copy in the DOM at a time, so ids stay unique). `useSuspendShortcuts(open)`. The More filters toggle isn't needed in the drawer (everything shown).
- **Live count**: the count `Text` wrapped in `<span aria-live="polite" aria-atomic="true">`. Rendered from the deferred result (`filtered.length`), so it announces once typing settles.
- **Presets** (`utils/filterPresets.ts`, pure): `type FilterPreset = { name: string; filters: Filters }`; `parsePresets(raw)` (array check, each entry: string name trimmed 1–40 chars, `parseFilters(entry.filters)`, dedupe by name — first wins, max 12); `addPreset(list, preset)` (replace same name, refuse > 12 → `null`); `removePreset`; `presetSummary(filters)` for the default name (chip labels joined, truncated). Saved as `filterPresets` (read once per ShowsPage mount, saved at once). Apply = `handleFiltersChange(sanitizeFilters(preset.filters, sets))` (push, page 1). UI: `FilterPresets` row of `Tag.CheckableTag`-free buttons (`Button size="small"` + a close `Button` with `aria-label="Delete view <name>"` → `Popconfirm`); "Save view" button (`#shows-save-view`) in the export row → `Modal` with `Input #shows-view-name`. Preset names render as text.
- **`size=all`**: `PageSize = number | 'all'`; `parsePageSize` accepts `'all'`; `filtersToParams` writes `size=all` and omits `page`; `paged` = `filtered` when all; the Pagination size changer adds an "All" option (antd `pageSizeOptions` is numeric — use a separate `Select` `#shows-page-size` next to Pagination for the size, Pagination hidden when all).
- **Windowing** (`ShowGrid`, only when `windowed` prop = size all and `data.length > 96`): measure row height from the first rendered row (`ResizeObserver` on the grid's first card + gap), know `columnCount`; listen to `Content`'s scroll (rAF-throttled). The grid finds the scroll container as `document.getElementById('app-content')` — an id added to `AppLayout`'s `Content` — rather than threading a ref through context (pages take no shell props). Render rows `[first - 2, last + 2]` with top / bottom spacer divs (`gridColumn: 1 / -1`, height = rows × rowHeight). Keyboard: if `nextIndex` target isn't mounted, set `pendingFocus`, scroll Content so its row is in view, focus in a layout effect once mounted. Roving `tabStop` index may be unmounted → the first mounted card gets `tabIndex=0` temporarily (one Tab stop holds). Scroll restoration works unchanged (it restores `scrollTop`; the window follows the scroll event).
  - Alternative: `react-window` — rejected: new dependency, its own scroll container fights `Content` scrolling + scroll restoration.

## Risks / Trade-offs

- [Row height varies (two-line titles)] → cards are `height: 100%` in an equal-height grid row; rows are uniform per breakpoint; re-measure on breakpoint / resize.
- [Find-in-page can't find unrendered cards] → acceptable for "All"; the search field covers it.
- [Presets referencing removed values] → `sanitizeFilters` on apply, like links.
