## Why

The app uses `vite@5` while Vitest 4 brings its own nested `vite` (newer major) with an optional-peer esbuild; that second tree caused the `npm ci` lock failures twice and is why CLAUDE.md carries the esbuild grep. 2 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- Upgrade `vite` to the major Vitest 4 depends on, with matching `@vitejs/plugin-react` and `vite-plugin-pwa`, so npm installs one Vite tree.
- Adapt `vite.config.ts` (custom plugins `tvdash-theme-boot`, `tvdash-csv-watch`, PWA options, `build.target`) to the new major's API changes.
- The nested-esbuild check in CLAUDE.md is replaced by "one Vite in the tree" (`npm ls vite` shows a single version).
- No app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `package.json`, `package-lock.json`, `vite.config.ts`, `vitest.config.ts`, possibly `playwright*.config.ts` (dev server / preview flags), `CLAUDE.md` lock-file section, `Claude_History.md` (build notes).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P1 "Dedupe Vite"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.165 (`package.json` → the CLAUDE.md lock-file command)
