## 1. Logic

- [x] 1.1 `similarShows` returns `SimilarShow[]` (`show` + `reasons`: creator, shared genre / keyword counts, network) in the same pass; ranking unchanged
- [x] 1.2 `similarReasonLabel(reasons)` (fixed order, up to two, `countLabel`)
- [x] 1.3 `derive.test.ts`: existing ranking tests adapted (`.show`); reasons counts; label order / singular / two-reason cap; no suggestion with empty reasons

## 2. Page

- [x] 2.1 `ShowDetailPage.tsx` More like this: reason line, "Not started" tag, accessible name with both
- [x] 2.2 `ShowDetailSkeleton`: match the card height if it changed

## 3. Tests

- [x] 3.1 e2e `show-detail.spec.ts`: a More like this card on `TEST_CSV` shows its reason line; a not-started suggestion shows the mark

## 4. Docs & ship

- [x] 4.1 Verify (targeted): `derive.test.ts`, the ShowDetailPage tests, e2e `show-detail.spec`; lint, `tsc -b`, format check
- [x] 4.2 README, `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md`, `docs/IDEAS.md` (remove `showDetail/` P1 "Why it's More like this"; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
