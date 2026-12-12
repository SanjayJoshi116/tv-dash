## Context

`MineFilter` (`'favorites' | 'rated' | 'dropped'`) is one value; `matchesMine` switches on it, `MINE_FILTERS` validates URLs and saved views (`isMineFilter`), `MINE_LABELS` feeds the Select options and the chip. `filterShows` applies it last and returns `[]` when no personal data is passed. The Dashboard drops dropped shows in `DashboardPage` (`!isDropped(personal, s)`) before the sections; the View all buttons call `go(showsLink({ progress }))`.

## Goals / Non-Goals

**Goals:** the View all lists match their cards; one place decides "dropped" (`isDropped`).

**Non-Goals:** making `mine` multi-valued (Favorites + Not dropped at once); a separate "Hide dropped" toggle; changing what the cards themselves show.

## Decisions

- **A fourth `MineFilter` value, not a toggle.** It reuses the URL key, the chip, the badge count, saved views and URL sanitizing with no new state. A toggle would need its own URL key, chip, saved-view field and migration. Cost: on that list the user can't also pick Favorites without replacing it; acceptable for a "View all".
- **Value `notDropped`, label "Not dropped".** Plain, and sorts after "Dropped" in the Select so the pair reads together.
- **No personal data → `notDropped` keeps every row.** Today any Mine value returns `[]` without personal data. That is right for the positive filters (nothing is a favorite) but wrong for a negative one: with no marks, nothing is dropped. There is no shared empty `PersonalData` constant, so `filterShows` gets one explicit branch: no personal data + `notDropped` → keep the rows. (Statistics never passes `mine`: its scope is genres / statuses / progress / years only.)
- **Links set it through `showsLink({ progress, mine: 'notDropped' })`.** `showsLink` already takes `mine`.

## Risks / Trade-offs

- [An older tab or build sees `mine=notDropped`] → `isMineFilter` rejects it and the URL is corrected (existing rule): the list shows dropped shows, as today. No data risk.
- [Shows facet counts (genre / status / … option counts) run `filterShows` with the same filters] → they count the not-dropped shows, matching the list; covered by the existing facet tests once a `notDropped` case is added.
