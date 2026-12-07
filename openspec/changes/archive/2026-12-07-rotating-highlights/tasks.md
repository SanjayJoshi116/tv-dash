## 1. Helpers

- [x] 1.1 `fnv1a(text)` in `src/utils/hash.ts`; `hashWarnings` built on it (existing hash tests unchanged and green)
- [x] 1.2 `localDayKey(date)` in `src/utils/format.ts` + test; `exportFileName` uses it (its tests unchanged)

## 2. Highlights logic

- [x] 2.1 `src/pages/dashboard/highlights.ts`: `HIGHLIGHT_CANDIDATES` (six rows, each with its own `pick`) and `chooseHighlights(data, dayKey)` per design.md
- [x] 2.2 `highlights.test.ts`: each `pick` (incl. Newest Release skipping Planned / Pilot, Hidden Gem vote floor, Longest needs a runtime); same day → same result; 7 consecutive days → > 3 distinct candidates; show-less candidates only as filler; distinct shows; table order; pin the e2e day (classic three on a `TEST_CSV`-shaped fixture)

## 3. UI

- [x] 3.1 `Highlights.tsx`: render the chosen rows (icon + detail per `id`: watch time, rating, year, total runtime, episodes, rating + "hidden gem"); cards / "No data" / `ariaLabel` as today
- [x] 3.2 `DashboardPage.tsx`: memo `chooseHighlights(data, localDayKey(new Date()))`; drop `topShow` / `topRated` / `newestShow` if nothing else uses them
- [x] 3.3 Skeleton unchanged (three cards) — confirm

## 4. Tests

- [x] 4.1 `DashboardPage.test.tsx` / Highlights jsdom: fixed `Date` → expected labels
- [x] 4.2 e2e `dashboard.spec.ts`: `page.clock.setFixedTime(<pinned day>)` in the Highlights cases; one case on another pinned day with a different label set

## 5. Docs & ship

- [x] 5.1 Verify (targeted): `hash` / `format` / `exportData` / `highlights` / DashboardPage tests, e2e `dashboard.spec`; `npm run screenshots` (fixed clock) and review; lint, `tsc -b`, format check
- [x] 5.2 README (Dashboard line), `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md` (candidate table, daily hash ranking), `docs/IDEAS.md` (remove `dashboard/` P3 "Rotating highlights"; the `dashboard/` section closes; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
