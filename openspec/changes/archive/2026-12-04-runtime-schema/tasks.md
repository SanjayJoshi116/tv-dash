## 1. Baseline

- [x] 1.1 Record `npm run build` gzip sizes and validator line counts (settings parsers, personal import, `parseCustomTheme`)

## 2. Convert

- [x] 2.1 Add `valibot` (`npx -y npm@10 install`; check the esbuild lock line)
- [x] 2.2 Schemas for settings records (filters, presets, dashboard layout, custom theme, theme preference, others in `SETTINGS_SCHEMA`) with per-field fallbacks; types from `InferOutput`
- [x] 2.3 Personal-data import schema
- [x] 2.4 Existing parse tests pass unchanged

## 3. Gate

- [x] 3.1 Bundle ≤ +3 KB gzip and validator code smaller → keep; otherwise revert 2.x and record why

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`; e2e settings sync / personal import
- [x] 4.2 `CLAUDE.md` Persistence (new setting = a schema row) if kept, `Claude_History.md` (measurement), `IDEAS.md` (remove Types P3 "Runtime schema"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.159 (`package.json` → `npx -y npm@10 install`)


## Outcome (2026-12-04)

Gate failed → reverted. Baseline 625.4 kB gzip / 130 validator lines; converted 627.4 kB (+2.0, passed) / 147 lines (failed). 2.4 not run (no tests yet, and moot after the revert); theme / dismissed-warnings parsers not convertible (import-fenced boot-script modules). Recorded in `Claude_History.md` and CHANGELOG 0.4.161.
