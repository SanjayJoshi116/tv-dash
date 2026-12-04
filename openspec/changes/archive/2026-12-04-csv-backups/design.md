## Decisions

- **Copy, then write:** `shutil.copy2` to `backups/` before the temp-file + `os.replace`; a failed backup aborts the save (the user is told) rather than writing without one.
- **Timestamp** `YYYYMMDD-HHMMSS-ffffff` (sortable, unique per save).
- **Build exclusion:** Vite copies `public/` verbatim — a small `closeBundle` step deletes `dist/backups` (and `globIgnores` keeps them out of the precache); covered by a build check.
