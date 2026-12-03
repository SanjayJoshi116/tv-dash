## 1. Constants

- [x] 1.1 `constants/layout.ts`: `SPACING.inner = 10`; frozen `GUTTER`
- [x] 1.2 Replace every `gutter={[16, 16]}` / `gutter={[10, 10]}` (pages, components, skeletons) with `GUTTER.*`; flag any other tuple found in review
- [x] 1.3 Replace the spacing `10`s (`grep -rnE "(gap|margin\w*|padding\w*): 10\b" src`) that are inner-gutter spacing with `SPACING.inner`
- [x] 1.4 `eslint.config.js`: array-literal `gutter` fence; check it fires once on a scratch literal

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run build`
- [x] 2.2 `CLAUDE.md` Shared helpers: gutters → `GUTTER.outer` / `GUTTER.inner`, `SPACING.inner`
- [x] 2.3 `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P1 "Encode the gutter conventions"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.137 (`package.json` → `npx -y npm@10 install`)
