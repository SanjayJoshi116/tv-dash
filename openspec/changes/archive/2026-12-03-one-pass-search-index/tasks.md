## 1. One pass

- [x] 1.1 `fuzzy.ts`: `keepNewlines` option; tests (separator kept, inner whitespace collapsed, empty fields dropped)
- [x] 1.2 `tvIndex.ts`: join raw fields (inner newlines → space) and normalize once; `searchWords` from the result
- [x] 1.3 Equivalence test vs the per-field reference (fixture + generated rows); no cross-field match test
- [x] 1.4 Bench case for index build; record numbers

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run bench`; e2e `shows` (search)
- [x] 2.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Search index in one pass"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.126 (`package.json` → `npx -y npm@10 install`)
