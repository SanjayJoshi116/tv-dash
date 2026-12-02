## Why

0.4.96–0.4.101 left three members that exist only for tests in app modules: `whenIdle()` on the public `TvDataStore` interface (any component holding the store can call it), `resetBreakpointStores()` (`utils/breakpointStore.ts`), and `writeLocalSource` (`utils/csvCache.ts`) exported only so tests can seed exact records — the app must remember files through `rememberLocalFile`. Nothing stops app code from starting to depend on them. First of two sequential changes from `IDEAS.md` → Hooks; covers P3 "Test-only members out of production modules".

## What Changes

- `TvDataStore` (what the app sees — `getAppTvDataStore()`, `TvDataProvider`'s `store` prop) loses `whenIdle`. `createTvDataStore()` returns `TestableTvDataStore = TvDataStore & { whenIdle }`; only tests call `createTvDataStore()` directly.
- An ESLint `no-restricted-imports` block for non-test files (`src/**` minus `*.test.*` / `*.fixture.*`) forbids importing `resetBreakpointStores`, `writeLocalSource` and `createTvDataStore`, with messages pointing at the app-side API (`getBreakpointStore`, `rememberLocalFile`, `getAppTvDataStore`). `tvDataStore.ts` itself (the definition) and its one app caller are exempt where needed.
- Hand-built fake stores in tests drop the `whenIdle` stub they had to add in 0.4.101.
- No user-visible behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none — internal tooling -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/data/tvDataStore.ts` (types), `eslint.config.js`, `src/context/TvDataProvider.test.tsx` (fake store), tests typing a store as `TvDataStore` that call `whenIdle`.
- Docs: `CLAUDE.md` (Tests: test-only helpers are lint-fenced), `Claude_History.md`, `IDEAS.md`, `CHANGELOG.md`, `features.txt`, `README.md` if the lint section mentions rules, version 0.4.102.
