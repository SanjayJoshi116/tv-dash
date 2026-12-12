## 1. Specs

- [x] 1.1 Deltas: `personal-data` (imported export counts as a backup), `watch-picker` (time budget fits a phone), `stat-tiles` (Dashboard tiles fit a phone); `openspec validate --strict`

## 2. Tests

- [x] 2.1 `WatchPicker.test.tsx`: with a phone `stubMatchMedia` the time control reads Any · 30m · 1h · Evening; on desktop Any time · 30m · 1h · An evening (`resetBreakpointStores()` around the stub)
- [x] 2.2 `DashboardPage.test.tsx`: on a phone the tiles are compact (value block carries the full-value `title`); on desktop they aren't
- [x] 2.3 New `ShowCard.test.tsx` (jsdom): a rated show's rating sits in `.show-card-rating` with `position: absolute` and `top` / `right` set; an unrated show has no badge
- [x] 2.4 Prove each new test bites: temporarily undo the code (desktop labels on phone, `compact={false}`, the wrapper `style` dropped) and see it fail

## 3. Lint fence

- [x] 3.1 `no-restricted-syntax`: no `style` on a `Badge` whose `count` is a JSX element (message: wrap the count in a positioned element instead)
- [x] 3.2 Show it fires on a sample and that `npm run lint` is clean on the codebase

## 4. Ship 0.4.248

- [x] 4.1 `package.json` → 0.4.248, `npx -y npm@11 install`
- [x] 4.2 Targeted tests (the three test files), lint, `tsc -b`
- [x] 4.3 `CHANGELOG.md` with the verification; `docs/features.txt` header; `docs/Claude_History.md` (the 0.4.241 notes point to the new specs / tests; the lint fence)
- [x] 4.4 `docs/IDEAS.md`: remove both follow-ups ("Specs for the 0.4.241 behavior", "Tests for the phone layouts and the card badge"), "Last updated"; `docs/BUG_BACKLOG.md` "Last updated"
