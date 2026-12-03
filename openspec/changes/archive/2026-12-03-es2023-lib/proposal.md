## Why

`tsconfig.json` targets and types against ES2020, so `toSorted` / `toReversed` / `findLast` / `Array.prototype.at` don't type-check and every sort needs a hand-made copy (`[...data].sort(…)`, `.slice().reverse()`). Immutable-by-construction methods fit the next change (`readonly-data`): `recentFirst` becomes `data.toReversed()`. 1 of 13 changes for `IDEAS.md` → Types; covers P2 "Bump `lib` / `target` to ES2023". First on purpose: the read-only change uses these methods.

## What Changes

- `tsconfig.json` `target` / `lib` → `ES2023`; Vite `build.target` set explicitly to the matching browser floor (Chrome / Edge 110, Firefox 115, Safari 16), since esbuild transpiles syntax only and does not polyfill the new methods.
- Copy-then-sort / copy-then-reverse idioms in `src/` (`[...x].sort(`, `.slice().sort(`, `.slice().reverse()`) → `toSorted` / `toReversed`; `arr[arr.length - 1]` → `.at(-1)` or `findLast` where it reads better.
- README states the supported browsers (new section or line under Requirements).
- No behavior change in supported browsers (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `tsconfig.json`, `vite.config.ts` (`build.target`), ~24 sort / reverse sites (`src/utils/derive.ts` `recentFirst`, `showFilters.ts`, `insights.ts`, charts), README.
- Browsers older than the floor (Safari 15, Chrome < 110) stop working — they already miss other features the app uses; record it in README and CHANGELOG.
- Node for tests: Vitest runs on Node ≥ 20 (has all ES2023 array methods) — check `engines` / CI `node-version`.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P2 "Bump `lib` / `target` to ES2023"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.148 (`package.json` → `npx -y npm@10 install`)
