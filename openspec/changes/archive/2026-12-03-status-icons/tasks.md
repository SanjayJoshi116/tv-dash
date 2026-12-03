## 1. Data + component

- [x] 1.1 `constants/colors.ts`: `description` per `STATUSES` entry; `statusDescription(status)` (`lookup()`, unknown → `undefined`); test
- [x] 1.2 `components/StatusTag.tsx`: `STATUS_ICONS` (`satisfies Record<KnownStatus, …>`), `statusIcon()`, `<StatusTag>` (tooltip outside links, `title` inside); jsdom test: icon `aria-hidden`, description shown on hover / focus, unknown → text only, `constructor` safe

## 2. Call sites

- [x] 2.1 ShowCard hover preview, ShowTable, ShowDetailPage → `<StatusTag>`
- [x] 2.2 `SidebarTabs` status bars and `ChartsSection` status legend prepend `statusIcon()`

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, targeted e2e (Show Detail, Dashboard, Statistics)
- [x] 3.2 `Claude_History.md` (§ Shared Constants; add `StatusTag` to the shared components list), `IDEAS.md` (remove Constants P2 "Status icon + description"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.141 (`package.json` → `npx -y npm@10 install`)
