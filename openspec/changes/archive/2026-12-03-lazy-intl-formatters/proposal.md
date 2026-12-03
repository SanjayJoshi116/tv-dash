## Why

`format.ts` builds four `Intl` formatters at import, in the main bundle — compact `NumberFormat` and `RelativeTimeFormat` are rarely used. Creating them on first use (`??=`, like `languageName`) saves ~1 ms at startup. Last of 12 changes for `IDEAS.md` → Utils; covers P3 "Lazy `Intl` in `format.ts`".

## What Changes

- `countFormat`, `compactFormat`, `relativeFormat`, `dateFormat` become lazily created module singletons behind tiny getters; exported functions unchanged.
- No behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/utils/format.ts` (existing tests pin outputs).
- Docs: `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Lazy `Intl` in `format.ts`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.131 (`package.json` → `npx -y npm@10 install`)
