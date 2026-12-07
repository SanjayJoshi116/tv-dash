## Why

The README's six screenshots (`docs/screenshots/*.png`) were taken by hand at 0.3.1 (2026-07) and have gone stale over ~200 versions (new Dashboard sections, page transitions, chart changes). Retaking them by hand is slow and, from a dev server, risks showing the owner's own library. With the believable demo library (`seeded-demo-library`, 0.4.224), a script can retake all six from the demo build in one command. 4 of 4 changes for `docs/IDEAS.md` → `src/demo/` (P2 "Screenshots from the demo"); the same setup is meant to host `src/components/` P2 "Visual regression over the demo" later (baselines instead of docs images).

## What Changes

- `npm run screenshots` (local only, not in CI): builds the demo (base `/tv-dash/`, the demo library), serves it with `vite preview`, and writes the six README images with the same names and sizes: `dashboard`, `shows`, `show-detail`, `statistics`, `theme-light` at 1440 × 900 and `mobile` at 390 × 844.
- Deterministic shots: a fixed clock, reduced motion (no chart or page animations), service workers blocked, an explicit theme per shot (`default dark`, and `default light` for `theme-light`), and waits on stable content instead of fixed sleeps.
- The README images are retaken with it in this change.
- Tooling only: no app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none (tooling; skip_specs) -->

## Impact

- New `playwright.screenshots.config.ts` and `e2e/readme.shots.ts` (a `*.shots.ts` name, so `npm run e2e` never picks it up); `package.json` script `screenshots`; `.gitignore` (`dist-shots/`); the six `docs/screenshots/*.png` replaced.
- Docs: README (a line on how screenshots are made, under "Screenshots"), `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/demo/` P2 "Screenshots from the demo"; the `src/demo/` section closes; `src/components/` P2 "Visual regression over the demo" points to this setup), version 0.4.225 (`package.json` → the CLAUDE.md lock-file command).
