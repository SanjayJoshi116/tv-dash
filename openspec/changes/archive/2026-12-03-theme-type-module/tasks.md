## 1. Move types

- [x] 1.1 `src/types/theme.ts`: `ThemeDef`, `Tier`, `THEME_NAMES`, `ThemeName`, `CUSTOM_THEME`, `Theme`
- [x] 1.2 `themes.ts`: `THEME_DEFS satisfies Record<ThemeName, ThemeDef>`; `isThemeName` reads `THEME_NAMES`; contract test asserts key order
- [x] 1.3 Type importers → `types/theme` (`grep -rn "from '.*themes'" src`)

## 2. Boot script

- [x] 2.1 `tsconfig.node.json` include; `eslint.config.js` import fence on `themes.ts` / `settings.ts`; build + check generated boot script

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`; e2e theme / first-paint spec
- [x] 3.2 `CLAUDE.md` Theme rule wording, `Claude_History.md`, `IDEAS.md` (remove Types P3 "Theme type in src/types/"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.157 (`package.json` → `npx -y npm@10 install`)
