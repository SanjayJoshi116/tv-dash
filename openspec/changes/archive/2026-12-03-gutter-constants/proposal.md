## Why

CLAUDE.md says outer gutter `[16, 16]`, inner `[10, 10]`, but the tuples are retyped in 23 `gutter={[…]}` props and `10` is not a `SPACING` step, so 12 `gap: 10` / `margin*: 10` / `padding*: 10` stay raw. The convention lives in prose only. 4 of 13 changes for `IDEAS.md` → Constants; covers P1 "Encode the gutter conventions".

## What Changes

- `SPACING` gains `inner: 10` (the inner-gutter step).
- `GUTTER = { outer: [SPACING.lg, SPACING.lg], inner: [SPACING.inner, SPACING.inner] }` in `constants/layout.ts` (frozen, typed `[number, number]` so antd `Row gutter` accepts it).
- Every `gutter={[16, 16]}` / `[10, 10]` → `GUTTER.outer` / `GUTTER.inner`; raw `10` spacings → `SPACING.inner`.
- ESLint fence: a `gutter` JSX attribute with an array literal is an error ("use GUTTER.*").
- No visual change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/constants/layout.ts`, the pages / skeletons using `Row gutter`, `eslint.config.js`.
- `CLAUDE.md` (Shared helpers: "outer gutter `[16, 16]`, inner `[10, 10]`" → `GUTTER.outer` / `GUTTER.inner`).
- Docs: `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P1 "Encode the gutter conventions"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.137 (`package.json` → `npx -y npm@10 install`)
