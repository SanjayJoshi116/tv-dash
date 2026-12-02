## Why

Since v0.4.67 a page can be rendered in a jsdom test with one call (`renderWithTvData`), but only four page tests exist (Show Detail found / not found / loading, Dashboard empty library). Everything else a page decides — Shows' URL seeding and canonical-URL corrections, Statistics' scope and tab handling, the not-found suggestions, and the personal-data behavior added in 0.4.71–0.4.75 — is covered only by Playwright, which needs a dev server and minutes per run. Fast, deterministic page tests catch regressions in `npm test` and make the e2e suite the second line instead of the only one. Last of five sequential changes from `IDEAS.md` → Context; covers P2 "More page tests on `renderWithTvData`". Test-only: no behavior change, so no spec deltas (`skip_specs`).

## What Changes

- Page tests (jsdom, `renderWithTvData`) for:
  - **Shows**: saved filters seed a filter-less URL once (replace, no extra history entry); URL beats saved filters; invalid params corrected; stale genre dropped; page clamped only once loaded; `?mine=` and `?sort=myRating` with given personal entries.
  - **Statistics**: `?tab=` valid / unknown (corrected); scope from the URL narrows the stats; empty scope → Clear scope; personal rating chart empty / filled.
  - **Not found**: page suggestion for `/stat`; show suggestions for a slug id; numeric id → Browse all shows.
  - **Dashboard**: Favorites section present / absent; dropped show not in Continue Watching.
  - **Show Detail**: Your take controls update the provider (favorite, rating, dropped); notes placeholder while notes load.
- The helper grows what those need: an initial personal state (`personal` option on `renderWithTvData`, seeding a test `PersonalProvider` without touching real storage), a way to read the router's current location / history length, and an optional route table (for links between pages).
- The e2e cases these duplicate stay (they cover the real browser, router and storage); a short note in each page test file says which e2e spec covers the browser side.

## Capabilities

### New Capabilities
<!-- none — tests only (skip_specs) -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/context/tvData.fixture.tsx` (options: `personal`, routes, location access), `src/context/PersonalProvider.tsx` (optional `initial` prop + storage adapter injectable for tests — no behavior change), new `src/pages/*.test.tsx` per page (split from `pages.test.tsx` so Vitest runs them in parallel).
- Watch the suite time: each page file imports antd; keep each file to its page and reuse one render per `describe` where state allows (CLAUDE.md's `App.test` note).
- Docs: `CLAUDE.md` (Tests section, helper options), `IDEAS.md`, `CHANGELOG.md`, version 0.4.76.
