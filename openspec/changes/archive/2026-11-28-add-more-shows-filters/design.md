## Context

After the P1 changes, `Filters = { search, genres, status, progress, sortBy }`, validated by `parseFilters`, encoded by `filtersToParams` / `filtersFromParams`, applied by `filterAndSortShows`, sanitized against data by `sanitizeFilters`. `FilterBar` is one `Row` of five controls plus a chip row. `LANGUAGE_NAMES` (private, `derive.ts`) maps ~10 ISO codes, fallback uppercase code.

## Goals / Non-Goals

**Goals:** new fields flow through the same parse → sanitize → filter → codec pipeline; FilterBar stays one row by default.

**Non-Goals:** `Intl.DisplayNames` for languages (Utils P1 idea — `languageName()` is the seam it will replace); age-rating / runtime filters; saved presets.

## Decisions

- **Model:** `rating: [number, number] | null`, `years: [number, number] | null` (`null` = inactive, so "full span" never needs storing and doesn't go stale when the library's year span grows), `languages: string[]`, `networks: string[]`, `genreMode: 'all' | 'any'`. Setting a slider back to its full span stores `null`.
- **URL params:** `rating=8-10`, `years=1990-1999` (one param, `-` separated, validated: numbers, `min ≤ max`, rating within 0–10 with at most one decimal, years integers); `lang` and `network` repeated; `genreMode=any` (omitted for `all`). Same omission + replace-correction rules.
- **Sanitize:** languages / networks absent from the data dropped (like genres); a year range clamped to the library span, `null` if it then covers it fully.
- **Filter semantics:** range active → `value != null && min ≤ value ≤ max`; rating compares the **displayed** one-decimal value (`Math.round(v * 10) / 10`, same rounding as `formatRating`), so a show shown as 9.0 is in `9-10` even if TMDB stored 8.96 — and Statistics drill-down buckets can map to `8-8.9` exactly; `languages` → `languages.includes(s.language)` (null language never matches an active filter); networks → `s.networks.some(n => set.has(n))`; genre `any` → `some`.
- **UI:** "More filters" `Button` (`id="shows-more-filters"`, `aria-expanded`, `aria-controls`) at the end of the chip row's left side / main row on `xs`; badge = active extra count. Panel = second `Row`: rating `Slider range` (`id="shows-rating-filter"`, step 0.1, marks 0/5/10), years `Slider range` (`id="shows-year-filter"`), language `Select mode="multiple"` (`id="shows-language-filter"`), network `Select mode="multiple" showSearch` (`id="shows-network-filter"`), genre mode `Segmented` (`id="shows-genre-mode"`). Sliders commit on `onChangeComplete` (one history entry per drag, not per pixel) and show their live value locally while dragging. Panel open state is component state (not saved, not URL) but opens automatically on mount when an extra filter is active.
- **Helpers:** `languageName(code)` exported from `derive.ts` (`lookup` + uppercase fallback — `languageDistribution` uses it too); `yearBounds(data)` → `[min, max] | null`; `uniqueNetworks(data)` sorted by count desc then name.
- **Network link:** `showsLink({ network })` → `?network=…`; Show Detail switches networks to it.

## Risks / Trade-offs

- [FilterBar complexity] → panel collapsed by default; e2e form-field-id test covers new ids; visual check 375 / 768 / 1280px.
- [Slider keyboard a11y] → antd Slider handles arrows / Home / End with `aria-valuenow`; give each handle an `aria-label` ("Minimum rating" / "Maximum rating") via `ariaLabelForHandle`.
- [Old saved filters] → `parseFilters` defaults every new field; covered by tests.
