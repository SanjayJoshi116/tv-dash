## 1. Core

- [x] 1.1 Backup-before-write + prune to 10; undo (backs up current first); tests in a temp dir

## 2. Entry points & build

- [x] 2.1 GUI "Undo last save"; CLI `undo`
- [x] 2.2 `.gitignore` `public/backups/`; Vite excludes `backups/` from `dist` and the precache (build check)

## 3. Verify & docs

- [x] 3.1 `pytest`, `ruff`, `mypy`, `npm run test:gen`, `npm run build` (no backups in `dist`)
- [x] 3.2 README, `CLAUDE.md` CSV generator (writes: backup, temp file, `os.replace`), `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Rolling CSV backups"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.181 (`package.json` → the CLAUDE.md lock-file command)
