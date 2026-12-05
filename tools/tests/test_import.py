"""Importer (tools/tvdash_gen/importer.py): parsers on the synthetic exports in tools/tests/fixtures/imports/,
grouping, TMDB matching, season planning, the batch write and the CLI `import` command."""

import os
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from fake_tmdb import eps, show
from fake_tmdb import run_cli as run

from tvdash_gen import core, importer

FIXTURES = Path(__file__).parent / "fixtures" / "imports"


def read(name: str) -> str:
    return (FIXTURES / name).read_text(encoding="utf-8")


# --- parsers --------------------------------------------------------------------------------


def test_parse_netflix() -> None:
    parsed = importer.parse_export("netflix", read("netflix.csv"))
    assert [(e.title, e.season, e.episode, e.watched_at) for e in parsed.events] == [  # oldest first
        ("Alpha Show", 1, "Pilot", date(2023, 1, 20)),
        ("Beta Saga", 1, "Part One", date(2023, 1, 25)),  # Limited Series = season 1
        ("Alpha Show", 1, "Finale", date(2023, 1, 30)),
        ("Alpha Show", 2, "The Return", date(2023, 2, 3)),
    ]
    assert len(parsed.problems) == 1 and "Movie Night Special" in parsed.problems[0]


def test_parse_trakt() -> None:
    parsed = importer.parse_export("trakt", read("trakt.json"))
    assert [(e.title, e.season, e.episode, e.year, e.tmdb_id) for e in parsed.events] == [  # oldest first
        ("Gamma Files", 1, 1, 2019, 301),
        ("Gamma Files", 1, 2, 2019, 301),
    ]
    assert len(parsed.problems) == 1  # the special (season 0); the movie is skipped silently


def test_parse_tvtime() -> None:
    parsed = importer.parse_export("tvtime", read("tvtime.csv"))
    assert [(e.title, e.season, e.episode, e.watched_at) for e in parsed.events] == [
        ("Epsilon Road", 1, 1, date(2022, 5, 1)),
        ("Epsilon Road", 1, 2, date(2022, 5, 2)),
        ("Zeta Peak", 3, 4, date(2022, 6, 10)),
    ]
    assert parsed.problems == ["line 5: no show name or season"]


def test_same_day_ties_follow_watch_order() -> None:
    """Netflix lists the newest first and dates have no time: on one day the line above is the later watch."""
    lines = ["Title,Date", "Show: Season 2: Opener,3/1/23", "Show: Season 1: Finale,3/1/23", "B: Season 1: x,2/3/23"]
    text = "\n".join([*lines, "A: Season 1: y,2/3/23", ""])
    shows = importer.group_shows(importer.parse_export("netflix", text).events)
    assert [s.title for s in shows] == ["A", "B", "Show"]  # B watched after A on 2/3; Show last
    assert shows[-1].latest_season == 2  # season 2 was started after season 1 ended, the same day


def test_netflix_day_first_dates_and_full_download() -> None:
    text = "\n".join(["Title,Date", "Show: Season 1: Two,20/01/23", "Show: Season 1: One,05/01/23", ""])  # a UK account
    assert [e.watched_at for e in importer.parse_export("netflix", text).events] == [date(2023, 1, 5), date(2023, 1, 20)]
    full = "\n".join(["Profile Name,Start Time,Duration,Title", "Ann,2023-01-05 20:00:00,00:40:00,Show: Season 1: One", ""])
    assert importer.detect_format(full) == "netflix"
    try:
        importer.parse_export("netflix", full)
    except ValueError as e:
        assert "NetflixViewingHistory.csv" in str(e)
    else:
        raise AssertionError("the all-profiles data download must be refused")


def test_trakt_time_counts_on_the_local_date(monkeypatch: Any) -> None:
    monkeypatch.setattr(importer, "_local_date", lambda instant: (instant + timedelta(hours=5, minutes=30)).date())
    text = '[{"watched_at": "2023-03-01T21:04:00.000Z", "show": {"title": "G"}, "episode": {"season": 1, "number": 1}}]'
    assert importer.parse_export("trakt", text).events[0].watched_at == date(2023, 3, 2)  # 02:34 the next day (IST)


def test_wrong_format_and_detection() -> None:
    for fmt, name in (("netflix", "trakt.json"), ("trakt", "netflix.csv"), ("tvtime", "trakt.json")):
        try:
            importer.parse_export(fmt, read(name))
        except ValueError:
            pass
        else:
            raise AssertionError(f"{name} is not a {fmt} export")
    assert [importer.detect_format(read(n)) for n in ("netflix.csv", "trakt.json", "tvtime.csv")] == [
        "netflix",
        "trakt",
        "tvtime",
    ]


# --- grouping / matching / seasons --------------------------------------------------------------


def test_group_shows_oldest_watched_first() -> None:
    shows = importer.group_shows(importer.parse_export("netflix", read("netflix.csv")).events)
    assert [(s.title, sorted(s.seasons), s.last_watched, s.latest_season) for s in shows] == [
        ("Beta Saga", [1], date(2023, 1, 25), 1),
        ("Alpha Show", [1, 2], date(2023, 2, 3), 2),
    ]
    assert shows[1].episodes == {1: {"Finale", "Pilot"}, 2: {"The Return"}}


def test_match_certain_review_unmatched(tmdb: Any, client: core.TmdbClient) -> None:
    tmdb.add(show(1, "Alpha Show", {1: 2}))
    tmdb.add(show(2, "Twin", {1: 2}, first_air_date="2001-01-01"))
    tmdb.add(show(3, "Twin", {1: 2}, first_air_date="2015-01-01"))
    one = importer.ImportShow("Alpha Show", None, None)
    twin = importer.ImportShow("Twin", None, None)
    twin_2015 = importer.ImportShow("Twin", 2015, None)
    nothing = importer.ImportShow("Nope", None, None)
    by_id = importer.ImportShow("Whatever", None, 77)
    plan = importer.match_shows(client, [one, twin, twin_2015, nothing, by_id])
    assert [(p.status, p.tv_id) for p in plan] == [
        ("certain", "1"),
        ("review", None),
        ("certain", "3"),  # one exact name with the export's year
        ("unmatched", None),
        ("certain", "77"),  # the export's TMDB ID: no search
    ]
    assert [c["id"] for c in plan[1].candidates] == [2, 3]


def test_plan_seasons_latest_partial() -> None:
    details = show(9, "S", {1: 8, 2: 8})
    gamma = importer.group_shows(importer.parse_export("trakt", read("trakt.json")).events)[0]
    assert importer.plan_seasons(gamma, details) == ([], core.PartialSeason(1, 2, 8))  # 2 of 8 seen
    many = importer.ImportShow("S", None, None, episodes={1: {1, 2}, 2: set(range(1, 9))}, seasons={1, 2, 7}, latest_season=2)
    assert importer.plan_seasons(many, details) == ([1, 2], None)  # all of 2 seen; season 7 unknown to TMDB


# --- write ----------------------------------------------------------------------------------


def test_write_import_one_backup_merges_and_dates(tmdb: Any, client: core.TmdbClient, store: core.CsvStore) -> None:
    tmdb.add(show(1, "Alpha Show", {1: 2, 2: 3}))
    tmdb.add(show(2, "Beta Saga", {1: 4}))
    saved_on = date(2020, 1, 1)  # before the imported dates: the import is newer
    core.save_seasons(store, 1, show(1, "Alpha Show", {1: 2, 2: 3}), {1: eps(2)}, today=saved_on)  # saved: S1
    backups_before = len(store.backups())
    plan = importer.match_shows(client, importer.group_shows(importer.parse_export("netflix", read("netflix.csv")).events))
    result = importer.write_import(store, importer.prepare_import(client, plan), plan)
    assert (result.added, result.updated, result.failed) == (["Beta Saga"], ["Alpha Show"], [])
    assert len(store.backups()) == backups_before + 1  # the whole import = one undo step
    rows = store.load()[1]
    assert [r["TV ID"] for r in rows] == ["2", "1"]  # oldest watched first; Alpha merged, moved last
    alpha = store.get(1) or {}
    assert (alpha["Seasons Watched"], alpha["Partial Season"], alpha["Last Watched"]) == ("1", "S2:1/3", "2023-02-03")
    assert (store.get(2) or {})["Partial Season"] == "S1:1/4"  # 1 of 4 parts seen
    store.undo()
    assert [r["TV ID"] for r in store.load()[1]] == ["1"]


def test_write_import_older_history_keeps_saved_date_and_place(tmdb: Any, client: core.TmdbClient, store: core.CsvStore) -> None:
    tmdb.add(show(1, "Alpha Show", {1: 2, 2: 3}))
    tmdb.add(show(9, "Other", {1: 1}))
    core.save_seasons(store, 1, show(1, "Alpha Show", {1: 2, 2: 3}), {2: eps(3)}, today=date(2026, 11, 1))
    core.save_seasons(store, 9, show(9, "Other", {1: 1}), {1: eps(1)}, today=date(2026, 11, 2))
    plan = importer.match_shows(client, importer.group_shows(importer.parse_export("netflix", read("netflix.csv")).events))
    importer.write_import(store, importer.prepare_import(client, [p for p in plan if p.tv_id == "1"]), plan)
    assert [r["TV ID"] for r in store.load()[1]] == ["1", "9"]  # not moved: the 2023 history is older
    alpha = store.get(1) or {}
    assert (alpha["Last Watched"], "1" in alpha["Seasons Watched"]) == ("2026-11-01", True)  # S1 merged, date kept


def test_batch_without_writes_makes_no_backup(store: core.CsvStore) -> None:
    core.save_seasons(store, 1, show(1, "A", {1: 2}), {1: eps(2)})
    before = store.backups()
    with store.batch():
        pass  # e.g. an import where every show failed
    assert store.backups() == before  # Undo still restores the last real save


# --- CLI ------------------------------------------------------------------------------------


def test_cli_import_dry_run_review_and_yes(tmdb: Any, client: core.TmdbClient, store: core.CsvStore) -> None:
    tmdb.add(show(1, "Alpha Show", {1: 2, 2: 3}))
    tmdb.add(show(2, "Beta Saga", {1: 4}))
    tmdb.add(show(3, "Beta Saga", {1: 4}, first_air_date="2020-01-01"))  # two exact names: review
    path = str(FIXTURES / "netflix.csv")

    code, out, err = run(["import", path, "--from", "netflix", "--dry-run"], client, store)
    assert code == 0 and "Dry run" in out and "1 line(s) skipped" in err and not os.path.exists(store.path)

    code, out, _ = run(["import", path, "--from", "netflix", "--yes"], client, store)
    assert code == 0 and "1 added" in out and "Skipped: Beta Saga" in out
    assert [r["TV ID"] for r in store.load()[1]] == ["1"]

    code, out, _ = run(["import", path, "--from", "netflix"], client, store, answers="2\nn\n")
    assert code == 0 and "Nothing was written." in out and [r["TV ID"] for r in store.load()[1]] == ["1"]

    code, out, _ = run(["import", path, "--from", "netflix"], client, store, answers="1\ny\n")
    assert code == 0 and "1 added, 0 updated, 1 already up to date." in out
    assert [r["TV ID"] for r in store.load()[1]] == ["1", "2"]  # Alpha unchanged (stays), Beta appended


def test_cli_import_unreadable_file(client: core.TmdbClient, store: core.CsvStore, tmp_path: Any) -> None:
    bad = tmp_path / "x.json"
    bad.write_text("not json", encoding="utf-8")
    code, _, err = run(["import", str(bad), "--from", "trakt"], client, store)
    assert code == 1 and "Could not read" in err
