"""Command-line interface of the generator: `add`, `list`, `refresh` and `undo`, no Tk.

    python series-search.py add "Severance" --seasons 1-2
    python series-search.py add --id 95396 --seasons 3
    python series-search.py list --returning
    python series-search.py refresh
    python series-search.py undo

Synchronous: TMDB calls block (season fetches still run in parallel through `fetch_seasons`).
Writes go through the same `save_seasons` / `CsvStore` as the window, so a row added here is the
row the window would write.
"""

import argparse
import os
import sys
from collections.abc import Mapping, Sequence
from typing import TextIO

from .core import (
    CsvStore,
    Json,
    TmdbClient,
    TmdbError,
    air_year,
    apply_refresh,
    fetch_all_details,
    fetch_seasons,
    is_allowed_poster_url,
    missing_columns_note,
    parse_seasons,
    read_credential,
    refresh_summary,
    refreshable_ids,
    save_seasons,
    tmdb_seasons,
)

# Exit statuses: 0 done, 1 failed (TMDB, CSV, bad input), 2 usage (argparse) or an ambiguous title
EXIT_OK, EXIT_FAILED, EXIT_AMBIGUOUS = 0, 1, 2

# TMDB statuses of a show that is still making episodes (list --returning)
RETURNING_STATUSES = ("Returning Series", "In Production")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="series-search.py",
        description="TMDB → public/tv_series.csv generator. Without a command the search window opens.",
    )
    commands = parser.add_subparsers(dest="command", required=True, metavar="command")

    add = commands.add_parser("add", help="add a show, or add watched seasons to a saved one")
    which = add.add_mutually_exclusive_group(required=True)
    which.add_argument("title", nargs="?", help="title to search TMDB for")
    which.add_argument("--id", type=int, dest="tv_id", metavar="N", help="TMDB TV ID (no search)")
    add.add_argument("--seasons", metavar="LIST", help="seasons watched, e.g. 1-3,5 (omit to save a new show unwatched)")
    add.add_argument("--pick", type=int, metavar="N", help="which search result to use when the title matches several")
    add.add_argument(
        "--keep-position", action="store_true", help="update a saved show where it is (default: move it to the end, just watched)"
    )

    show = commands.add_parser("list", help="print the saved shows (name, TMDB ID, seasons watched)")
    show.add_argument("--missing-posters", action="store_true", help="only rows with an empty or disallowed poster URL")
    show.add_argument("--returning", action="store_true", help="only shows still returning (or in production)")

    commands.add_parser(
        "refresh", help="re-fetch every saved show's TMDB details (status, episodes, rating…); watched columns and order kept"
    )
    commands.add_parser("undo", help="restore the CSV from before the last save (run again to redo)")
    return parser


def main(
    argv: Sequence[str],
    *,
    client: TmdbClient | None = None,
    store: CsvStore | None = None,
    environ: Mapping[str, str] | None = None,
    out: TextIO | None = None,
    err: TextIO | None = None,
) -> int:
    """Run one command → exit status. Tests pass a client (fake session), store (temp CSV) and streams."""
    args = build_parser().parse_args(list(argv))
    out = out or sys.stdout
    err = err or sys.stderr
    store = store or CsvStore()
    try:
        if args.command == "list":
            return cmd_list(args, store, out, err)
        if args.command == "undo":
            return cmd_undo(store, out, err)
        if client is None:
            client = TmdbClient(read_credential(os.environ if environ is None else environ))
        if args.command == "refresh":
            return cmd_refresh(client, store, out, err)
        return cmd_add(args, client, store, out, err)
    except TmdbError as e:  # already redacted
        print(f"TMDB request failed: {e}", file=err)
    except OSError as e:  # the CSV can't be written (open in Excel, disk full)
        print(f"Could not write the CSV: {type(e).__name__}: {e}", file=err)
    return EXIT_FAILED


def run() -> None:
    """Script entry: a title with characters the console can't encode must not crash the output."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="replace")
    raise SystemExit(main(sys.argv[1:]))


# --- add ------------------------------------------------------------------------------------


def candidate_line(index: int, item: Json) -> str:
    return f"  {index}. {item.get('name') or '—'} ({air_year(item) or '—'}) — TMDB ID {item.get('id')}"


def resolve_show(args: argparse.Namespace, client: TmdbClient, err: TextIO) -> int | str:
    """The TMDB ID to add, or an exit status when the title doesn't pick exactly one show."""
    if args.tv_id is not None:
        return str(args.tv_id)
    results = [r for r in client.search(args.title, 1)[0] if r.get("id") is not None]
    if not results:
        print(f"No TV series found for {args.title!r}.", file=err)
        return EXIT_FAILED
    if args.pick is not None:
        if not 1 <= args.pick <= len(results):
            print(f"--pick must be between 1 and {len(results)}.", file=err)
            return EXIT_FAILED
        return str(results[args.pick - 1]["id"])
    if len(results) == 1:
        return str(results[0]["id"])
    print(f"{args.title!r} matches {len(results)} shows; nothing was saved. Choose one with --pick N or --id:", file=err)
    for i, item in enumerate(results, 1):
        print(candidate_line(i, item), file=err)
    return EXIT_AMBIGUOUS


def cmd_add(args: argparse.Namespace, client: TmdbClient, store: CsvStore, out: TextIO, err: TextIO) -> int:
    try:
        requested = parse_seasons(args.seasons) if args.seasons is not None else []
    except ValueError as e:
        print(f"--seasons: {e} (use e.g. 1-3,5)", file=err)
        return EXIT_FAILED
    resolved = resolve_show(args, client, err)
    if isinstance(resolved, int):
        return resolved
    tv_id = resolved
    details = client.details(tv_id)
    name = details.get("name") or tv_id
    known = tmdb_seasons(details)
    unknown = sorted(set(requested) - set(known)) if known else []
    if unknown:
        print(f"{name} has no season(s) {unknown} on TMDB (seasons: {known}). Nothing was saved.", file=err)
        return EXIT_FAILED

    episodes, errors = fetch_seasons(client, tv_id, requested)
    failed = sorted(errors)
    for sn in failed:
        print(f"Season {sn} failed to fetch and was not saved: {errors[sn]}", file=err)
    if requested and not episodes:
        print("Nothing was saved.", file=err)
        return EXIT_FAILED
    existing = store.get(tv_id)
    if existing is not None and not episodes:
        print(f"{name} is already saved; no seasons given, nothing changed.", file=out)
        return EXIT_OK

    outcome = save_seasons(store, tv_id, details, episodes, keep_position=args.keep_position)
    totals = f"{outcome.episodes} episodes, {outcome.runtime_min} min"
    if outcome.kind == "unchanged":
        print(f"{name}: season(s) {sorted(episodes)} are already saved. Nothing changed.", file=out)
    elif outcome.kind == "updated":
        print(f"{name}: season(s) {outcome.seasons} added ({totals}).", file=out)
    else:
        seasons = f"season(s) {outcome.seasons} ({totals})" if outcome.seasons else "no seasons watched yet"
        print(f"{name} saved (TMDB ID {tv_id}): {seasons}.", file=out)
        if outcome.missing_columns:
            print(missing_columns_note(outcome.missing_columns) + " (not saved).", file=err)
    return EXIT_FAILED if failed else EXIT_OK


# --- list -----------------------------------------------------------------------------------


def cmd_list(args: argparse.Namespace, store: CsvStore, out: TextIO, err: TextIO) -> int:
    header, rows = store.load()
    if header is None:
        print(f"No CSV at {store.path}.", file=err)
        return EXIT_FAILED
    for row in rows:
        if args.missing_posters and (row.get("Poster URL") or "").strip() and is_allowed_poster_url(row.get("Poster URL") or ""):
            continue
        if args.returning and (row.get("Status") or "") not in RETURNING_STATUSES:
            continue
        seasons = row.get("Seasons Watched") or "—"
        print(f"{row.get('Name') or '—'}\t{row.get('TV ID') or '—'}\t{seasons}", file=out)
    return EXIT_OK


# --- refresh --------------------------------------------------------------------------------

PROGRESS_EVERY = 10  # progress line on stderr every N shows (and at the end)


def cmd_refresh(client: TmdbClient, store: CsvStore, out: TextIO, err: TextIO) -> int:
    header, rows = store.load()
    if header is None:
        print(f"No CSV at {store.path}.", file=err)
        return EXIT_FAILED
    tv_ids = refreshable_ids(rows)

    def progress(done: int, total: int) -> None:  # from the fetch loop (one thread)
        if done % PROGRESS_EVERY == 0 or done == total:
            print(f"Fetched {done} / {total}", file=err)

    fetched = fetch_all_details(client, tv_ids, progress)
    assert fetched is not None  # never cancelled here
    result = apply_refresh(store, *fetched)
    print(refresh_summary(result), file=out)
    return EXIT_FAILED if result.failed else EXIT_OK


# --- undo -----------------------------------------------------------------------------------


def cmd_undo(store: CsvStore, out: TextIO, err: TextIO) -> int:
    restored = store.undo()
    if restored is None:
        print(f"Nothing to undo: no backups in {store.backup_dir}.", file=err)
        return EXIT_FAILED
    print(f"Restored {os.path.basename(restored)} (the CSV before the last save). Run undo again to redo.", file=out)
    return EXIT_OK
