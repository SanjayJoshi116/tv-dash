## Context

`series-search.py` line ~33: `FIELDNAMES = [` … `]` with double-quoted strings over several lines. The test also checks the fixture header (`csv()`). CI checks out the whole repo, so the `.py` file is present.

## Decisions

- **Regex, not a Python run:** `/^FIELDNAMES = \[([\s\S]*?)^\]/m`, then `/"([^"]*)"/g` over the body. No Python in the unit-test job.
- **Path:** `new URL('../../series-search.py', import.meta.url)` → `fileURLToPath` — independent of the working directory.
- **Guard:** `expect(fieldnames.length).toBeGreaterThan(20)` with a message pointing at the regex, so a reformatted `.py` fails loudly.
- Aliases (`forgiving-csv-headers`) are not compared — only canonical headers.

## Risks / Trade-offs

- [Someone switches the `.py` list to single quotes] → the guard fails; the regex accepts both quote styles to avoid that (`/["']([^"']*)["']/g`).
