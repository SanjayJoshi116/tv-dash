## 1. Table

- [x] 1.1 `constants/colors.ts`: `StatusStyle` gains `label`, `short`, `onHex`; fill all six entries; `statusLabel` / `statusShort` helpers (`lookup()`, fallback = input)
- [x] 1.2 `colors.test.ts`: every status's `onHex` ≥ 4.5:1 on its `hex`; helpers fall back for "Hiatus" / `constructor`

## 2. Call sites

- [x] 2.1 `ShowCard.tsx`: badge text `STATUSES['Returning Series'].short`, color `onHex`
- [x] 2.2 `ContinueWatching.tsx`: tag text `.short` (drop "New eps")
- [x] 2.3 Update unit / e2e assertions mentioning "Ongoing" / "New eps" (`grep -rn "Ongoing\|New eps" src e2e`)

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, targeted e2e for Shows grid + Dashboard
- [x] 3.2 `Claude_History.md` (§ Shared Constants), `IDEAS.md` (remove Constants P1 "Status display labels"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.138 (`package.json` → `npx -y npm@10 install`)
