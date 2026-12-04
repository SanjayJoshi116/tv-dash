## Why

There is no coverage signal, so a pure helper or hook can lose its tests unnoticed. 7 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- `@vitest/coverage-v8`; `npm run test:coverage` (`vitest run --coverage`).
- Thresholds per directory for `src/utils` and `src/hooks` (lines / branches / functions), set a little below the measured baseline.
- CI runs the coverage variant instead of plain `npm test` and uploads the HTML report as an artifact.
- No app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `package.json`, `package-lock.json`, `vitest.config.ts`, `.github/workflows/ci.yml`, `.gitignore` (`coverage/` is already ignored), `Claude_History.md` (Tests).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P3 "Coverage report + thresholds"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.171 (`package.json` → the CLAUDE.md lock-file command)
