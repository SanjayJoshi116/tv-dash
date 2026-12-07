## Why

The Dropped switch lives only in "Your take". The hero shows no mark, and Watch History still says "Time left · 12 h" and "Next · Season 4" as if the show were waiting to be watched. The Dashboard already treats a dropped show as off the to-watch lists; Show Detail should say so too.

## What Changes

- A "Dropped" tag in the hero next to the status tag when the show is marked dropped (live: toggling the switch adds / removes it)
- Watch History starts with "Dropped at 40 %" (the episode completion when dropped is not recorded, so it is the current completion); Time left and Next stay below it, de-emphasized, for picking the show up again
- The hero's tag is part of the page heading area for assistive technology ("Dropped" read after the status)
- No change to what "dropped" does elsewhere

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `personal-data`: new requirement "Dropped shows say so on Show Detail"

## Impact

- `src/pages/ShowDetailPage.tsx` only (reads `personalEntry(personal.entries, tvId)`, already on the page); the hero skeleton unchanged
- e2e `personal.spec.ts` (toggle Dropped → hero tag + Watch History line)
