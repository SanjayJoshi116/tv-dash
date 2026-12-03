## Why

Status tags and the status donut / bars say what a status is only by color + TMDB's terse text ("Pilot", "Planned"). Colorblind users lose the color channel, and nobody gets a hint of what "Canceled" vs "Ended" implies. 8 of 13 changes for `IDEAS.md` → Constants; covers P2 "Status icon + description".

## What Changes

- `STATUSES` entries gain `description` (one line, e.g. Canceled → "No further seasons planned").
- New `components/StatusTag.tsx`: a status icon per known status (`SyncOutlined` Returning, `CheckOutlined` Ended, `StopOutlined` Canceled, `ToolOutlined` In Production, `ClockCircleOutlined` Planned, `ExperimentOutlined` Pilot; table `satisfies Record<KnownStatus, …>`) + label + tooltip with the description. Unknown statuses: no icon, no tooltip.
- ShowCard hover preview, ShowTable and Show Detail render `<StatusTag>` instead of raw `<Tag>`; Dashboard status bars and the Statistics status legend show the icon before the name.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `status-display`: adds "Status tags carry an icon and explanation" (capability created by `status-labels`).

## Impact

- `src/constants/colors.ts` (+ test), new `src/components/StatusTag.tsx` (+ jsdom test), `ShowCard.tsx`, `ShowTable.tsx`, `ShowDetailPage.tsx`, `pages/dashboard/SidebarTabs.tsx`, `ChartsSection.tsx` (legend). Icons stay out of `constants/` (utils import it; no React there).
- Docs: `Claude_History.md` (§ Shared Constants + intentional component list if needed), `IDEAS.md` (remove Constants P2 "Status icon + description"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.141 (`package.json` → `npx -y npm@10 install`)
