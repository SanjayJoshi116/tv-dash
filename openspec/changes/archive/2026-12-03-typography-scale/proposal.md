## Why

~90 inline `fontSize` literals sit across pages and components (12 ×31, 11 ×25, 13 ×18, 14 ×6, 10 ×3, 20 ×3, plus one-offs 16 / 18 / 22 / 28 / 48). The scale exists only by habit; a stray `fontSize: 15` would go unnoticed. 3 of 13 changes for `IDEAS.md` → Constants; covers P1 "Typography scale".

## What Changes

- `FONT = { micro: 10, caption: 11, small: 12, body: 13, emphasis: 14, stat: 20 } as const` in `constants/layout.ts` (next to `SPACING`).
- Every `fontSize` literal on the scale becomes `FONT.<step>`; the one-offs (16 / 18 / 22 / 28 / 48 — icons, hero, empty-state art) stay literal with a short comment.
- ESLint `no-restricted-syntax` fence: a `fontSize` property with a numeric literal that is on the scale is an error ("use FONT.*").
- The "chart axis ticks use `fontSize: 11`" rule becomes "use `FONT.caption`".
- No visual change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `src/constants/layout.ts`, ~40 component / page / chart files, `eslint.config.js`.
- `CLAUDE.md` (Shared helpers: `FONT`; axis-tick rule wording).
- Docs: `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P1 "Typography scale"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.136 (`package.json` → `npx -y npm@10 install`)
