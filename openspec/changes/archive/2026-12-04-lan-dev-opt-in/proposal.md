## Why

`vite.config.ts` sets `server.host: true`, so every `npm run dev` serves the app — and the personal `public/tv_series.csv` — to the whole local network. 9 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- `npm run dev` listens on localhost only.
- New `npm run dev:lan` (`vite --host`) for testing on a phone.
- README documents both.
- No app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `vite.config.ts`, `package.json` scripts, README, `Claude_History.md`; check `playwright.config.ts` (uses localhost) still works.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P3 "LAN dev server opt-in"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.173 (`package.json` → the CLAUDE.md lock-file command)
