## Why

Indexing is typed as always-present: `chartColors[i]`, `buckets[idx].count++`, `entries[0][0]` (`topGenreByWatchTime`), `warnings[0]` all compile even when the array is empty. Turning on `noUncheckedIndexedAccess` today reports 235 errors (97 in app code: `color.ts` 18, `fuzzy.ts` 14, `posterColor.ts` 12, `StatsBar.tsx` 10, `chartTable.tsx` 9, `derive.ts` 6, …; 138 in tests). 8 of 13 changes for `IDEAS.md` → Types; covers P2 "`noUncheckedIndexedAccess`".

## What Changes

- `tsconfig.json`: `noUncheckedIndexedAccess: true`.
- App code: each error fixed by handling the empty / out-of-range case (early return, `?? fallback`, `.at()` with a check), or — where an index is provably in range (loop bounds, fixed-length tuples, `Uint8ClampedArray` pixel math) — by a typed accessor or tuple type, not a `!`. Real edge-case bugs found are listed in CHANGELOG.
- Tests: `!` / `expect(x).toBeDefined()` narrowing is acceptable in tests; a small `at(arr, i)` test helper that throws on miss.
- Lint: `@typescript-eslint/no-non-null-assertion` on in app code (off for tests), so the flag isn't bypassed with `!`.
- No intended behavior change (`skip_specs`); any edge-case fix that changes output (e.g. empty library) gets a unit test.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `tsconfig.json`, `eslint.config.js`, ~35 app files, ~25 test files, a test helper in an existing fixture.
- Done after `readonly-data` / `es2023-lib` (`.at()` available) and before `type-level-tests`.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P2 "`noUncheckedIndexedAccess`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.155 (`package.json` → `npx -y npm@10 install`)
