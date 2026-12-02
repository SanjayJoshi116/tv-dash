## Context

Dashboard sections come from `DASHBOARD_SECTIONS` (`pages/dashboard/sections.ts`, `id` / `label` / `column`); `DashboardPage` maps every id to a node in a `Record<SectionId, ReactNode>` (`null` = skipped, also for the "everything hidden" empty state); `parseDashboardLayout` already inserts a missing id visible after its nearest default-order predecessor. Section components receive props only (precomputed lists + `theme`); rows are `ShowRowCard`. `DashboardPage` already reads `usePersonal()` and builds `toWatch` (minus dropped shows). The picker: pure `utils/picker.ts` (`pickerPool`, `pickerCandidates(data, { mode, genres })`, `pickerWeight(s, mean)`, `pickWeighted(rng, …)`), state in `WatchPicker`'s dialog body. `showsLink` builds the only allowed `/shows?…` hrefs.

## Goals / Non-Goals

**Goals:** a new section = one table row + one renderer (the documented recipe); picker logic stays pure and RNG-injected.

**Non-Goals:** a favorites-only Dashboard mode; ordering favorites by own rating (watch order matches every other Dashboard list); favorites on Statistics.

## Decisions

- **Section** — `{ id: 'favorites', label: 'Favorites', column: 'main' }` inserted after `recent` in `DASHBOARD_SECTIONS` (the repair rule then places it right for old layouts — pinned by a `dashboardLayout.test.ts` case). `DashboardPage`: `favorites = useMemo(() => recentFirst(data).filter(s => isFavorite(personal, s)).slice(0, 6), [data, favoriteKey])` with `favoriteKey` = favorite ids joined (the `droppedKey` pattern, so notes typed elsewhere don't recompute). Renderer: `favorites.length ? <FavoritesSection shows={favorites} personal={personal} theme={theme} navigate={navigate} /> : null`. `FavoritesSection` (`#dashboard-section-favorites` via the existing wrapper) = Card "Favorites" with compact Not Started-style rows (thumb, name, progress, "You 8" when rated) + "View all" → `showsLink({ mine: 'favorites' })`.
- **showsLink** — `ShowsLinkInput` gains `mine?: MineFilter`; the value is one of three literals, so the safe-link argument holds (no CSV text).
- **Picker weight** — `pickerWeight(s, mean, favorite = false)` multiplies by `FAVORITE_WEIGHT = 2`. `PickerOptions` gains `favoritesOnly: boolean` and an `isFavorite: (s) => boolean` predicate (injected like the RNG, so `picker.ts` stays free of personal-data imports); `pickerCandidates` filters by it when `favoritesOnly`. `WatchPicker` gets `isFavorite` from the Dashboard (closure over the entries); the toggle `#picker-favorites` (an `aria-pressed` button like the mood genres) shows only when some candidate (before the favorites restriction) is a favorite; switching modes keeps it only while still meaningful (the existing "drop genres on mode change" rule extended).
- **Heart** — the suggestion title gets a `HeartFilled` in `theme.star` (`aria-hidden`) and the Open button's accessible name uses `showAccessibleName(s, { favorite: true })`.

## Risks / Trade-offs

- [A new section shifts existing users' layouts] → it renders only with favorites; nobody has favorites before v0.4.71's Your take card.
- [Weight ×2 is arbitrary] → a named constant with a test of the cumulative weights; easy to tune.
