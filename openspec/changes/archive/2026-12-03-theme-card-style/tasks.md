## 1. Theme field

- [x] 1.1 `themes.ts`: `card` on `Theme`; set on every `THEME_DEFS` entry (defaults + Dracula / Nord tints)
- [x] 1.2 `customTheme.ts`: custom theme takes the base's `card`
- [x] 1.3 `themes.test.ts` contract: every theme has `card.radius > 0` and a non-empty `card.shadow`; custom theme matches its base

## 2. Helpers + callers

- [x] 2.1 `constants/layout.ts`: `cardShadow(theme)` / `cardStyle(theme)` read `theme.card`
- [x] 2.2 Update every caller (`grep -rn "cardStyle(\|cardShadow(" src`) to pass `theme`

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`; eyeball Dashboard in Dracula + Nord, and a skeleton
- [x] 3.2 `Claude_History.md` (§ Theme System), `IDEAS.md` (remove Constants P2 "Theme-owned card style"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.140 (`package.json` → `npx -y npm@10 install`)
