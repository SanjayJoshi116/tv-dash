## 1. Suggestion

- [x] 1.1 `suggestions.ts`: name word lists in the index; `didYouMean` in `suggest`'s result (rules above) + tests
- [x] 1.2 `FilterBar.tsx`: "Did you mean <Name>?" option (`ShowLink`), after other groups
- [x] 1.3 `QuickSwitcher.tsx`: same entry at the end; keyboard navigation includes it

## 2. Verify & docs

- [x] 2.1 Component tests (FilterBar, QuickSwitcher); e2e `shows` + `quick-switcher` typo cases (add a typo-able title to `TEST_CSV` only if none fits)
- [x] 2.2 `npm run lint`, `npm test`
- [x] 2.3 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Close matches in the suggestions"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.129 (`package.json` → `npx -y npm@10 install`)
