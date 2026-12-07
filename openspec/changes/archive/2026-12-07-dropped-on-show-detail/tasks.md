## 1. Page

- [x] 1.1 `ShowDetailPage.tsx`: read the personal entry once; pass it to `PersonalCard`
- [x] 1.2 Hero: "Dropped" `Tag` after the status link when `entry?.dropped` (grid-chip theme fields, padding longhands)
- [x] 1.3 Watch History: "Dropped at N %" first (`id="dropped-at"`); Time left / Next kept after it at `FONT.small` while dropped

## 2. Tests

- [x] 2.1 ShowDetailPage jsdom test (or the existing personal test): dropped entry → hero tag + line order; not dropped → neither
- [x] 2.2 e2e `personal.spec.ts`: toggle Dropped on Show Detail → tag + "Dropped at" appear, toggle off → gone

## 3. Docs & ship

- [x] 3.1 Verify (targeted): the ShowDetailPage tests, e2e `personal.spec` + `show-detail.spec`; lint, `tsc -b`, format check
- [x] 3.2 README ("Your take" line), `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md` (the documented page exceptions if any), `docs/IDEAS.md` (remove `showDetail/` P1 "Dropped shows say so"; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
