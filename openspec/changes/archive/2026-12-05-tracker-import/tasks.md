## 1. Parsers & matching

- [x] 1.1 Trakt / TV Time / Netflix parsers → `WatchEvent`s; synthetic fixtures; tests
- [x] 1.2 TMDB matcher (certain vs review); merge into existing rows

## 2. Entry points

- [x] 2.1 CLI `import --from …` (review via prompts; `--dry-run`)
- [x] 2.2 GUI import dialog with review list

## 3. Verify & docs

- [x] 3.1 `pytest`, `ruff`, `mypy`, `npm run test:gen`
- [x] 3.2 README (import), `docs/Claude_History.md`, `docs/IDEAS.md` (remove Outside `src/` P3 "Import from other trackers"), `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", version 0.4.186 (`package.json` → the CLAUDE.md lock-file command)
