## Why

Notices are unbounded and never fatal, so one systematic problem (every date written `DD/MM/YYYY`) yields one notice per row: the banner scans N warnings per reason on every `AppLayout` render, "Show all" renders N list items, and "Copy" copies them all. Fifth of 12 changes for `IDEAS.md` → Utils; covers P3 "Notice volume".

## What Changes

- One memoized counting pass (`summarizeWarnings` result reused for title, type and summary; keyed on the warnings array).
- The expanded list shows at most 50 notices per reason, then one line "+ 1,234 more <reason>"; skipped-row warnings are always listed in full. Copy copies the same capped list plus the "more" lines.
- The dismissal hash still covers the full warning list (no saved dismissal changes); the hash is memoized per warnings array.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `csv-warnings`: notice listing is capped per reason.

## Impact

- `src/components/CsvWarningBanner.tsx`, `src/utils/` warning helpers (`summarizeWarnings`, `hashWarnings`) (+ tests); e2e `csv-warnings` (add a many-notices case via `TEST_CSV` only if small — otherwise unit-only).
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Notice volume"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.124 (`package.json` → `npx -y npm@10 install`)
