## 1. Test

- [x] 1.1 `parseSeriesCsv.test.ts`: read `series-search.py`, extract `FIELDNAMES` (regex, both quote styles), length guard; delete the hand-copied list
- [x] 1.2 Sanity: temporarily rename a header in a scratch copy of the regex input → the test fails (then revert)

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test` (parseSeriesCsv)
- [x] 2.2 `Claude_History.md` (Tests), `IDEAS.md` (remove Utils P2 "Read `FIELDNAMES`"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.112
