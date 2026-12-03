## 1. Limits

- [x] 1.1 Inventory every list cap in `DashboardPage.tsx`, `pages/dashboard/*`, `ShowDetailPage.tsx` and their skeletons (`grep -rnE "slice\(0, ?[0-9]+\)|length > [0-9]+" …`)
- [x] 1.2 `sections.ts`: `limit` on list rows; `ListSectionId` + `sectionLimit()`; `sections.test.ts` case (every list section has a positive limit)
- [x] 1.3 `DashboardPage.tsx` (+ skeleton) use `sectionLimit`; `constants/layout.ts` `SHOW_DETAIL_LIMITS`; `ShowDetailPage.tsx` slice + "+N more" use it

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run build`
- [x] 2.2 `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P3 "Named Dashboard limits"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.143 (`package.json` → `npx -y npm@10 install`)
