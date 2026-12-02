## 1. languageName

- [x] 1.1 `derive.ts`: lazy `Intl.DisplayNames(['en'], { type: 'language' })` (null when unavailable); `languageName` returns its name, else `code.toUpperCase()` (RangeError or echoed code); delete `LANGUAGE_NAMES`
- [x] 1.2 `derive.test.ts`: `tr` → Turkish, `da` → Danish, `en` → English, `qq` → QQ, `x!` → X!, `constructor` → uppercase (no prototype leak)

## 2. Show Detail

- [x] 2.1 `ShowDetailPage.tsx` meta row: text `languageName(series.language)`, `title` = the code
- [x] 2.2 `ShowDetailPage.test.tsx`: a `ja` show renders "Japanese"

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test` (derive, ShowDetailPage, FilterBar tests), e2e `shows` language cases
- [x] 3.2 `Claude_History.md` (Shared Constants), `IDEAS.md` (remove Utils P1 "`Intl.DisplayNames`"; "Last updated"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.104
