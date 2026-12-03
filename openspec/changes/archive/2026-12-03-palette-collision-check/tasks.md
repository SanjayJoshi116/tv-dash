## 1. Color math

- [x] 1.1 `utils/color.ts`: `hexToLab`, `deltaE` (CIE76); `color.test.ts` with reference pairs (identical → 0; black / white → 100)

## 2. Collision test

- [x] 2.1 `colors.test.ts`: frequent status tags (Returning / Ended / Canceled) ∩ common-genre tags = ∅; per theme, status hexes and common-genre preset -6 hexes vs tier fills + `star`, ΔE ≥ 15; failing pairs named in the message
- [x] 2.2 Fix failures (theme values first, then genre presets); all theme contract tests still green

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`; eyeball Show Detail in every theme
- [x] 3.2 `Claude_History.md` (§ Theme System: collision rules table), `IDEAS.md` (remove Constants P2 "Collision check between palettes"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.142 (`package.json` → `npx -y npm@10 install`)
