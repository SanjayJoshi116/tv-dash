## Context

`CsvWarningBanner` (rendered by `AppLayout`, reads `useTvMeta().warnings`) computes `bannerTitle`, type, `summarizeWarnings` and `hashWarnings(messages)` per render. Warnings: skipped (field count, invalid / duplicate ID) then notices (`warningLevel`). `message` is hashed — never reworded.

## Decisions

- **Cap is display-only:** `capNotices(warnings, 50)` → `{ shown: CsvWarning[], more: { reason, count }[] }`; skipped warnings pass through. Order preserved.
- **Memoize on array identity** (`useMemo([warnings])`): the store publishes a new array only on a new load.
- **Hash unchanged** — joins all messages once per array; cost moves out of the render path. Capping the hash would invalidate dismissals for files with > 50 notices (`IDEAS` note: "while no saved hash depends on the full list" — it does).
- **"more" line text** uses `countLabel` (from `count-label-policy`) and the reason's plural label.

## Risks / Trade-offs

- [User wants every row] → the copy states the count; fixing the file is the remedy. Accepted.
