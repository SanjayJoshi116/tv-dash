"""TMDB -> public/tv_series.csv generator: the window, or a command when one is given.

    TMDB_READ_TOKEN=... python tools/series-search.py                                # the search window (Tk)
    TMDB_READ_TOKEN=... python tools/series-search.py add "Severance" --seasons 1-2  # command line
    (or TMDB_API_KEY=... — a v3 key; the v4 read token wins when both are set)
    python tools/series-search.py list --missing-posters
    python tools/series-search.py --help

The code lives in tools/tvdash_gen/: `core` (TMDB client, CSV store, rows — no Tk), `gui` (the window),
`cli` (the commands). This file only dispatches, so the command line never imports Tk.
"""

import os
import sys

# Run by path (also as `python -I`, which leaves the script's folder off sys.path): find tvdash_gen next to it
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def main() -> None:
    if len(sys.argv) > 1:
        from tvdash_gen import cli

        cli.run()
    else:
        from tvdash_gen import gui

        gui.main()


if __name__ == "__main__":
    main()
