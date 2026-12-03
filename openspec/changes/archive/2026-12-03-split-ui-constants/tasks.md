## 1. Split

- [x] 1.1 Create `src/constants/layout.ts`, `colors.ts`, `labels.ts` with the exports listed in the proposal (code moved verbatim, comments kept)
- [x] 1.2 Migrate every `constants/ui` import (`grep -rn "constants/ui'" src`) to the new files; delete `src/constants/ui.ts`
- [x] 1.3 Rename `ui.test.ts` → `colors.test.ts`, update its import
- [x] 1.4 Grep `eslint.config.js`, `CLAUDE.md`, `Claude_History.md`, `openspec/specs` for `ui.ts` / `constants/ui` and update the references

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run build` (check the chunk list has no new unexpected chunk)
- [x] 2.2 `CLAUDE.md` "Shared helpers" heading → `src/constants/{layout,colors,labels}.ts`
- [x] 2.3 `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P3 "Split `ui.ts`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.134 (`package.json` → `npx -y npm@10 install`)
