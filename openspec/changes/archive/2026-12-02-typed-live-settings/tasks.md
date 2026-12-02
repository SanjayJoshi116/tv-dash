## 1. Typed subscription

- [x] 1.1 `settingsSchema.ts`: `STRICT_PARSERS` (`themeName: v => isThemePreference(v) ? v : undefined`) and `subscribeSetting(key, listener)` → `{ value, stored }`, delivered on every other-tab save; invalid under a strict parser → not delivered
- [x] 1.2 `settingsSchema.test.ts`: missing → `stored: false` + default; valid → delivered; strict-invalid → not delivered; other-key write → current value delivered; lenient key with garbage → default delivered; unsubscribe
- [x] 1.3 `ThemeContext.tsx`: two `subscribeSetting` calls replace the raw read (URL override + pending-save rules unchanged)
- [x] 1.4 `eslint.config.js`: `subscribeSettings` added to the settings fence; `npm run lint` clean

## 2. Verify & docs

- [x] 2.1 `npm test` (ThemeContext / settings tests), e2e `theme`, `settings-sync` (or the cross-tab specs)
- [x] 2.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P2 "Typed live settings"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.120 (`package.json` → `npx -y npm@10 install`); `CLAUDE.md` Persistence: one line "Cross-tab: `subscribeSetting` (raw `subscribeSettings` is fenced)" only if it fits under ~12 KB
