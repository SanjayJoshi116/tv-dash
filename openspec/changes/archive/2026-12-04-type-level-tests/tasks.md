## 1. Tests

- [x] 1.1 `src/types/types.test.ts`: sort keys, status autocomplete, `STATUSES` / sort options / genre colors exhaustive (via exported readers)
- [x] 1.2 Read-only data, `TvId`, `IsoDate`, `AppPath` / `showPath`, `Bucket`, `ThemeName` ↔ `THEME_DEFS`, `PersonalEntry` exact optionals
- [x] 1.3 Prove each negative works: temporarily break one guarantee, see `tsc -b` fail, restore

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run build`
- [x] 2.2 `CLAUDE.md` Tests line, `Claude_History.md` (§ Tests), `IDEAS.md` (remove Types P2 "Type-level tests" — section then closed), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.160 (`package.json` → `npx -y npm@10 install`)
