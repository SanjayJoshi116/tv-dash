## 1. Threshold

- [x] 1.1 `parseCsvAsync.ts`: `workerThreshold(env)`; used for strings and Blobs; `onStrategy` includes it
- [x] 1.2 Tests: default, low cores, low memory, both absent; string vs Blob just below / above (with a fake worker)

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`; e2e `data-source`
- [x] 2.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Worker threshold per input"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.130 (`package.json` → `npx -y npm@10 install`); `Claude_History.md` (Data sources: parse strategy)
