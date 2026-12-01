## 1. Helpers

- [x] 1.1 `derive.ts`: `showAccessibleName(s)` + tests (all parts, unknown year / rating, total 0, blank name)
- [x] 1.2 `utils/posterUrl.ts`: `tmdbSized(url, size)`, `tmdbSrcSet(url)`; `posterColor.ts` uses `tmdbSized(…, 'w92')`; tests (TMDB sizes, `original`, other hosts, http)

## 2. Links

- [x] 2.1 `src/components/ShowLink.tsx` (router `Link` to `/shows/${tvId}`, prefetch on hover / focus, passthrough of tabIndex / data attrs / onFocus / style)
- [x] 2.2 `ShowCard`, `ShowRowCard`, Not Started rows, Show Detail More like this use `ShowLink`; delete `showLinkProps` (+ its test), keep `activateOnKey`
- [x] 2.3 `ShowGrid`: `data-grid-index` / roving `tabIndex` on the link; hint text "Enter to open"

## 3. Card content

- [x] 3.1 `ShowCard`: progress bar + "w / t eps" + Completed mark (theme tiers, `aria-hidden` decorations), accessible name from `showAccessibleName`
- [x] 3.2 `PosterThumb`: `srcSet` / `sizes` (numeric width → px); `ShowGrid` passes `sizes` from its column count
- [x] 3.3 Hover preview `Popover` (fine-pointer hover only, 0.5s delay, tagline / overview excerpt / status tag)

## 4. Tests

- [x] 4.1 e2e `shows.spec.ts`: card is an `<a href="/shows/<id>">`; Ctrl-click → new tab (`context.waitForEvent('page')`), original stays; grid keyboard tests still pass (Enter opens; update any Space expectation); progress text + Completed mark for `TEST_CSV`'s Finished show; accessible name of Alpha
- [x] 4.2 e2e `dashboard.spec.ts`: Highlights / Not Started rows are links (click / Enter still open); `show-detail.spec.ts` More like this links
- [x] 4.3 e2e: thumbnail `img` has a `srcset` containing `w92` for a TMDB-shaped URL, none for another host; hover a card (mouse) → preview with overview text; `hasTouch` context → no preview
- [x] 4.4 `semantic-colors` / `skeletons` / `prefetch` e2e pass (prefetch: hovering cards still requests Show Detail once)

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 5.2 `CLAUDE.md` (clickable elements → `ShowLink`; poster `srcSet`; grid hint; Tests), `IDEAS.md` (five ideas → Completed), `CHANGELOG.md`, `features.txt`, README, version 0.4.58
