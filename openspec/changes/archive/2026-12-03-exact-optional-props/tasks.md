## 1. Flag

- [x] 1.1 `tsconfig.json` `exactOptionalPropertyTypes`; list errors

## 2. Fix

- [x] 2.1 Forwarded props → `?: T | undefined` (StatCard, chart table / cards, ShowCard, StatusTag, DataGate, …)
- [x] 2.2 Data records (`PersonalEntry` writers, store snapshot, `parseCsvAsync` options) → conditional spreads
- [x] 2.3 Tests compile

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`
- [x] 3.2 `Claude_History.md`, `IDEAS.md` (remove Types P3 "exactOptionalPropertyTypes"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.156 (`package.json` → `npx -y npm@10 install`)
