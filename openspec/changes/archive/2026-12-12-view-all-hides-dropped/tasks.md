## 1. Filter value

- [x] 1.1 `MineFilter` gains `'notDropped'`; `MINE_FILTERS` and `MINE_LABELS` ("Not dropped") follow; `matchesMine` returns `!isDropped(data, s)`
- [x] 1.2 `filterShows`: with no personal data, `notDropped` keeps every row (the other Mine values still return none)
- [x] 1.3 `types/types.test.ts` / exhaustiveness still compile; `personal.test.ts` + showFilters tests: `notDropped` lists shows with no entry and leaves out dropped ones; URL round-trip and an unknown value still fall back

## 2. Dashboard links

- [x] 2.1 Continue Watching and Not Started "View all": `showsLink({ progress, mine: 'notDropped' })`
- [x] 2.2 Section tests: the View all target carries `mine=notDropped`
- [x] 2.3 e2e (`dashboard` or `personal`, reuse `TEST_CSV` + the personal fixture): drop an in-progress show → Continue Watching "View all" doesn't list it; removing the "Not dropped" chip lists it

## 3. Ship 0.4.246

- [x] 3.1 `package.json` → 0.4.246, `npx -y npm@11 install`
- [x] 3.2 Targeted tests (changed files + `personal` / `dashboard` e2e), lint, `tsc -b`
- [x] 3.3 `CHANGELOG.md` with the verification; `docs/features.txt` (Mine filter, View all) + header; `README.md` if it lists the Mine options
- [x] 3.4 `docs/IDEAS.md`: remove the follow-up, "Last updated"; `docs/BUG_BACKLOG.md` "Last updated"
