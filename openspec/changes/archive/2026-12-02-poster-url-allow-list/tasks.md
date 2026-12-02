## 1. Allow-list

- [x] 1.1 `posterUrl.ts`: `isAllowedPosterUrl` (+ tests: TMDB https, http, other host, `data:`, `javascript:`, relative, garbage, blank)
- [x] 1.2 `parseSeriesCsv.ts`: `poster` column kind → `''` + `unsafe-poster` notice when not allowed; reason appended to `WARNING_REASONS`; parser tests
- [x] 1.3 `CsvWarningBanner.tsx`: reason label ("poster URL not allowed" / "poster URLs not allowed")

## 2. e2e

- [x] 2.1 `e2e/fixtures.ts`: `BROKEN_POSTER` → `https://image.tmdb.org/t/p/w500/e2e-broken.jpg`, fulfilled with the non-image body; poster-tint / show-detail specs still green
- [x] 2.2 New case: a foreign-host poster → placeholder, no request to that host (`page.on('request')`), notice in the banner

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run e2e`
- [x] 3.2 `CLAUDE.md` Security (allow-list in the parser), `Claude_History.md`, `IDEAS.md` (remove Utils P2 "Poster URL allow-list"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.113
