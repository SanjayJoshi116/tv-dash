## 1. Lazy formatters

- [x] 1.1 `format.ts`: four lazy getters; callers inside the module use them
- [x] 1.2 `format.test.ts` unchanged and green; add one test that importing the module constructs no `Intl.NumberFormat` (spy on the constructor before a fresh `import`)

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`, `npm run build`
- [x] 2.2 `Claude_History.md` (matching section), `IDEAS.md` (remove Utils P3 "Lazy `Intl` in `format.ts`"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.131 (`package.json` → `npx -y npm@10 install`)
