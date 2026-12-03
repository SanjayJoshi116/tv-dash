## 1. Types and helpers

- [x] 1.1 `routes/paths.ts`: `PagePath` (from `PAGES` `as const`), `ShowPath`, query path types, `AppPath`, `showPath()`
- [x] 1.2 `useGo()` (`go(path: AppPath)` / `go(-1)`); `showsLink` / `drillTo` return typed paths
- [x] 1.3 Unit test: `showPath`, `useGo` delegates to `navigate`

## 2. Callers

- [x] 2.1 Every `navigate(...)` → `go(...)` (GlobalShortcuts, QuickSwitcher, RouteErrors, SearchShowsForm, dashboard sections, WatchPicker, NotFoundPage, WatchOrderNav, ShowDetailPage, ShowsPage, StatisticsPage)
- [x] 2.2 Every `` `/shows/${…}` `` → `showPath(...)`
- [x] 2.3 `eslint.config.js`: raw `useNavigate` and hand-built show paths fenced

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`; targeted e2e (navigation, quick switcher, watch order)
- [x] 3.2 `CLAUDE.md` Routing rule (`useGo` / `showPath`), `Claude_History.md`, `IDEAS.md` (remove Types P3 "Template-literal route types"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.152 (`package.json` → `npx -y npm@10 install`)
