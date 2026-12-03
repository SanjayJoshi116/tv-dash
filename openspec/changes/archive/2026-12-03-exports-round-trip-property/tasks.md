## 1. Property

- [x] 1.1 `arbTvSeries` arbitrary (parser-reachable values only) in a fixture
- [x] 1.2 `exportData.property.test.ts`: round trip equal + no warnings; with personal columns too
- [x] 1.3 Trim `exportData.test.ts` round-trip cases the property covers; keep format pins + the `'=` lossy example

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test` (also once with `FC_RUNS=2000`)
- [x] 2.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Export round-trip property"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.128 (`package.json` → `npx -y npm@10 install`); `Claude_History.md` § Tests lists the new file / fixture
