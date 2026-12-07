## Context

`ShowDetailPage` already has `personal = usePersonal()` and passes `personalEntry(personal.entries, series.tvId)` to `PersonalCard`. The hero row holds the title and a `StatusTag` (inside a `FilterLink`); Watch History renders completion, "x of y episodes", Time left, Next and the season in progress as secondary `Text` lines. The Shows grid marks a dropped card with a "Dropped" chip (`theme.headerBg`, `theme.chartText`, `theme.borderColor`).

## Goals / Non-Goals

**Goals:** say "dropped" where the page currently implies "waiting"; page-only change.

**Non-Goals:** recording when / at what point a show was dropped (a new personal field: not worth it, and the current completion is what the user sees); hiding Time left / Next.

## Decisions

- **Read the entry once** (`const entry = personalEntry(…)`) and pass it to `PersonalCard` and the two new spots.
- **Hero mark:** an antd `Tag` "Dropped" after the status link, styled like the grid chip (same theme fields, padding longhands) so a dropped show looks the same everywhere; not a link (no Mine filter link needed; can come later). Uses `marks`-only state, so typing a note doesn't re-render it.
- **Watch History:** first line `Dropped at {completion} %` (`id="dropped-at"`, `formatCount`-free integer already computed as `completion`); the existing Time left / Next lines keep `type="secondary"` and get the smaller `FONT.small` while dropped, so they read as secondary. The completion `Progress` stays.
- **Skeleton:** the hero tag sits in the existing wrapping title row; Watch History grows by one line only for dropped shows, skeleton unchanged.

## Risks / Trade-offs

- ["Dropped at" is the current completion, not the point of dropping] → stated in the spec; if the user watches more later, the number follows, which matches what the page shows.
