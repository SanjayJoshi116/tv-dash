## Why

Status badge text is hard-coded at its call sites: `ShowCard` says "Ongoing" and Dashboard Continue Watching says "New eps" for every Returning Series. Two words for one status, and "New eps" is wrong — it shows on any unfinished returning show whether or not anything new aired. The card badge also puts `#fff` on the status green (`#52c41a`, ~2.3:1). 5 of 13 changes for `IDEAS.md` → Constants; covers P1 "Status display labels".

## What Changes

- Each `STATUSES` entry gains `label` (full name, = TMDB's text today) and `short` (badge word): Returning Series → "Airing", Ended → "Ended", Canceled → "Canceled", In Production → "In production", Planned → "Planned", Pilot → "Pilot".
- Each entry gains `onHex`: text color on its `hex`, ≥ 4.5:1 (test-enforced).
- `statusLabel(status)` / `statusShort(status)` helpers for CSV text (own-key lookup; unknown status → its own text).
- `ShowCard` badge and Continue Watching tag both read `STATUSES['Returning Series'].short` ("Airing"); "Ongoing" and "New eps" are gone. The card badge uses `onHex`.

## Capabilities

### New Capabilities
- `status-display`: how a show's airing status is worded and badged.

### Modified Capabilities
<!-- none -->

## Impact

- `src/constants/colors.ts` (+ test), `ShowCard.tsx`, `pages/dashboard/ContinueWatching.tsx`; e2e / unit assertions on "Ongoing" / "New eps" (grep).
- Docs: `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P1 "Status display labels"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.138 (`package.json` → `npx -y npm@10 install`)
