## Context

`TvDataStore` = `{ subscribe, getSnapshot, start, dispose, whenIdle }`. `getAppTvDataStore()` and `TvDataProvider` type the store as `TvDataStore`. App modules never import `createTvDataStore` (only `getAppTvDataStore` uses it, inside `tvDataStore.ts`). `resetBreakpointStores` is imported only by `matchMedia.fixture.ts` and `useBreakpoints.test.ts`; `writeLocalSource` only by tests and `csvCache.ts` itself. ESLint 9 flat config, one block for all of `src`.

## Goals / Non-Goals

**Goals:** app code can't reach the test-only members — by type for `whenIdle`, by lint for the three exports.

**Non-Goals:** moving the helpers into separate files (a `*.testing.ts` split would need the store's closures exposed anyway); a runtime guard.

## Decisions

- **`whenIdle` by type, not lint:** a method can't be fenced with `no-restricted-imports`. `export interface TvDataStore { subscribe; getSnapshot; start; dispose }` and `export interface TestableTvDataStore extends TvDataStore { whenIdle(): Promise<void> }`; `createTvDataStore(): TestableTvDataStore`; `getAppTvDataStore(): TvDataStore` (widening is free). Tests that call `whenIdle` already hold the result of `createTvDataStore()`.
- **Lint block:** a second config object `files: ['src/**/*.{ts,tsx}']`, `ignores: ['src/**/*.test.{ts,tsx}', 'src/**/*.fixture.{ts,tsx}']`, rule `no-restricted-imports` with three `patterns` entries using `regex` (`(^|/)breakpointStore$`, `(^|/)csvCache$`, `(^|/)tvDataStore$`) + `importNames`. Chosen during apply over gitignore-style `group` globs: a regex matches `../utils/csvCache` and `./csvCache` alike without relying on how `..` segments are globbed. ESLint ≥ 9 supports `regex` / `importNames` in `patterns` (installed: 9.39).
- **Same-module use is fine:** `csvCache.ts` calls its own `writeLocalSource`, `tvDataStore.ts` its own `createTvDataStore` — no import, no lint hit.
- **Comment on each export** stays ("tests only — lint-fenced, see eslint.config.js").

## Risks / Trade-offs

- [A pattern doesn't match a specifier spelling] → verified with a deliberate violating import in an app file during the task (then removed).
- [`TvDataProvider`'s `store` prop is `TvDataStore`] → tests passing `createTvDataStore()` still type-check (subtype).
