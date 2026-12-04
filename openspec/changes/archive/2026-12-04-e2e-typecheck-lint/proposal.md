## Why

`e2e/` and `playwright*.config.ts` are outside `tsconfig.json` and `eslint src`, so a type error or lint problem in a spec only shows when Playwright runs it; `Claude_History.md` documents a long ad-hoc `tsc` command instead. 3 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- New `tsconfig.e2e.json` (`types: ["node"]`, includes `e2e/` and the Playwright configs), referenced from the root `tsconfig.json`, so `tsc -b` (build, CI) type-checks it.
- `npm run lint` covers `e2e/` and `playwright*.config.ts` (same rules where they apply; Node globals).
- Existing errors found by the new checks are fixed.
- No app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- New `tsconfig.e2e.json`, `tsconfig.json` (references), `eslint.config.js`, `package.json` (`lint` script), `e2e/**`, `Claude_History.md` (E2E section: the ad-hoc command removed).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P1 "Type-check + lint `e2e/` in CI"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.166 (`package.json` → the CLAUDE.md lock-file command)
