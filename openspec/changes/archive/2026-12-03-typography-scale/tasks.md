## 1. Scale

- [x] 1.1 `constants/layout.ts`: `FONT` with role comments
- [x] 1.2 Replace every on-scale `fontSize` literal in `src/` (`grep -rnE "fontSize: (10|11|12|13|14|20)\b" src`); comment the remaining one-offs
- [x] 1.3 `eslint.config.js`: `no-restricted-syntax` rule for on-scale `fontSize` literals (app code only); confirm it fires on a scratch literal, then remove it

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run build`
- [x] 2.2 `CLAUDE.md`: Shared helpers line names `FONT`; axis-tick rule → `FONT.caption`
- [x] 2.3 `Claude_History.md` (§ Shared Constants: steps + roles), `IDEAS.md` (remove Constants P1 "Typography scale"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.136 (`package.json` → `npx -y npm@10 install`)
