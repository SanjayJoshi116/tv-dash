## 1. Split

- [x] 1.1 Move TMDB client / CSV store / row helpers to a Tk-free module; GUI imports it; `test:gen` green
- [x] 1.2 `series-search.py` dispatches: no args → GUI, subcommand → CLI

## 2. CLI

- [x] 2.1 `add` (title / `--id`, `--seasons`, `--pick`), ambiguity listing + exit code
- [x] 2.2 `list` (`--missing-posters`, `--returning`)
- [x] 2.3 pytest CLI tests with a fake TMDB session and a temp CSV

## 3. Verify & docs

- [x] 3.1 `pytest`, `ruff`, `mypy`, `npm run test:gen`
- [x] 3.2 README (CLI), `CLAUDE.md` CSV generator, `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Headless CLI"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.176 (`package.json` → the CLAUDE.md lock-file command)
