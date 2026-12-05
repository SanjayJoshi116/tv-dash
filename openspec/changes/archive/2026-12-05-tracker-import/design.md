## Decisions

- **One parser per format → common `WatchEvent(title, season, episode, watched_at)`**; Netflix's CSV has only "Title: Season N: Episode" strings + date — parsed with a tolerant regex; unparsable lines are reported.
- **Matching:** TMDB search by title (+ year when the format has it); a single result or an exact-name match with year agreement is certain, everything else goes to review.
- **Seasons watched = seasons with ≥ 1 imported episode** (episode-level detail feeds `episode-progress`'s partial season for the latest one when available).
- **Batch write** through the backup-then-write path (`csv-backups`).

## Notes from apply (0.4.186)

- TV Time's export format couldn't be checked: the parser assumes a CSV with show / season / episode / date columns, found by header name (user decision).
- "Batch write" = `CsvStore.batch()`: one backup on entry, none per write, so Undo takes back the whole import.
- The window detects the format from the file (`detect_format`); the CLI takes `--from`.
- Last Watched = the show's last imported date.

## Risks / Trade-offs

- [Export formats change] → sample files are synthetic fixtures; parsers fail per line, not per file.
