## 1. Fix

- [x] 1.1 `parseSeriesCsv`: after `stripBom`, drop leading line breaks (`/^(?:\r\n|\r|\n)+/`) from the input before `Papa.parse`; `firstRecordText`'s own strip becomes redundant — remove it and update both comments (the pre-scan and `transformHeader`'s "Papa passes a leading empty line")
- [x] 1.2 Check `onProgress` still ends at 1 (it divides by the stripped length)

## 2. Tests

- [x] 2.1 `parseSeriesCsv.test.ts`: CRLF empty line + LF rows, and LF empty line + CRLF rows, each load the same rows / fields as the file without it; proven to fail before 1.1
- [x] 2.2 The existing "empty lines before the header (LF / CRLF)" case and the BOM case still pass
- [x] 2.3 Worker / Blob path: the same text through `parseCsvAsync` with a Blob gives the same result (extend the existing equivalence test if it fits)

## 3. Ship 0.4.247

- [x] 3.1 `package.json` → 0.4.247, `npx -y npm@11 install`
- [x] 3.2 Targeted tests (`parseSeriesCsv`, `parseCsvAsync`, worker), lint, `tsc -b`
- [x] 3.3 `CHANGELOG.md` with the verification; `docs/features.txt` header (+ the CSV loading line if it lists empty lines)
- [x] 3.4 `docs/IDEAS.md`: remove the follow-up, "Last updated"; `docs/BUG_BACKLOG.md` "Last updated"
