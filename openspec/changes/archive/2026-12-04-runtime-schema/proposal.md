## Why

Hand-written validators live in three places: the CSV column table (`CSV_COLUMNS` kinds + `checkRow`), the settings schema (`SETTINGS_SCHEMA` parsers: `parseFilters`, `parseThemePreference`, `parseCustomTheme`, presets, dashboard layout, personal data import), and the Shows URL codec. Types are written separately from each validator and can drift. 12 of 13 changes for `IDEAS.md` → Types; covers P3 "Runtime schema → inferred types" — with the bundle-size gate the idea asks for.

## What Changes

- Add `valibot` (modular, tree-shaken) and define **settings records** and the **personal-data import** as schemas; their types come from `InferOutput`. These are the validators that parse untrusted JSON (localStorage, imported files).
- **Not converted:** the CSV parser (hot path, row-level warnings / notices / skip rules don't map to a schema library's error model) and the URL codec (string params with per-key fallbacks and history rules; already table-driven).
- **Gate:** the change ships only if (a) the production bundle grows ≤ 3 KB gzip (`vite build` report, before / after) and (b) the converted validators' code shrinks. Otherwise revert and record the measurement in `IDEAS.md` / `Claude_History.md` (as `fold-chart-passes` did with its bench gate).
- Fallback behavior per setting unchanged: invalid → default, never throw (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `package.json` (+ `valibot`; `npx -y npm@10 install`, `grep vitest/node_modules/esbuild package-lock.json`), `utils/settingsSchema.ts`, the parsers it lists, `utils/personal.ts` (`parsePersonal`, `parsePersonalExport`), `customTheme.ts` (`parseCustomTheme`).
- `settings.ts` stays import-free (the boot script): schemas live in `settingsSchema.ts` and the parser modules, never in `settings.ts` / `themes.ts`.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P3 "Runtime schema → inferred types"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.159 (`package.json` → `npx -y npm@10 install`)
