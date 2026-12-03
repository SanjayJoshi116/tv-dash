## 1. Contract test

- [x] 1.1 `themes.test.ts`: per theme, every pair of tier fills ≥ 1.4:1 luminance contrast (`contrastRatio`); list which themes fail today

## 2. Palettes

- [x] 2.1 Retune failing themes' tier fills in `src/themes.ts` (same hue, lightness moved), re-pick `onFill`s; all tier contract tests green (separation, 3:1 on bg, 4.5:1 text)
- [x] 2.2 Review every tier-colored element (rating badge, completion text / progress, rating distribution bars, StatsBar tiles, Highlights) shows its number; fix any that don't

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`; eyeball each theme's Dashboard + Show Detail (and grayscale via devtools rendering emulation)
- [x] 3.2 `Claude_History.md` (§ Theme System: separation rule), `IDEAS.md` (remove Constants P2 "Colorblind-safe tiers"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.139 (`package.json` → `npx -y npm@10 install`)
