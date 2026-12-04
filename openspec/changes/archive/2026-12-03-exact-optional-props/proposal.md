## Why

Optional props can't tell "missing" from "explicitly `undefined`" (`StatCard`'s `suffix` / `precision`, `PersonalEntry` fields where "absent" is the stored meaning). The idea pairs it with the settings schema; turning it on today reports 35 errors in 21 files (`chartTable.tsx` 5, `StatsBar.tsx` 4, `StatisticsPage.tsx` 3, `ChartsSection.tsx` 3, …). 9 of 13 changes for `IDEAS.md` → Types; covers P3 "`exactOptionalPropertyTypes`". Done right after the other compiler flag.

## What Changes

- `tsconfig.json`: `exactOptionalPropertyTypes: true`.
- Each error fixed by not passing `undefined` (conditional spread `...(x != null ? { x } : {})`) or, where `undefined` is a meaningful input, declaring `prop?: T | undefined` explicitly.
- `PersonalEntry` keeps "a field is present only when set" — now enforced (assigning `undefined` is a compile error).
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `tsconfig.json`; ~21 files (chart table / cards, StatsBar, StatCard, Statistics, Show Detail, ShowCard / ShowGrid, StatusTag, DataGate, `tvDataStore.ts`, `parseCsvAsync.ts`, personal card, dashboard drawer, `App.tsx`) + 3 tests.
- Third-party prop types (antd) that already declare `| undefined` are unaffected.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Types P3 "`exactOptionalPropertyTypes`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.156 (`package.json` → `npx -y npm@10 install`)
