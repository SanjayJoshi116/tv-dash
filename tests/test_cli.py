"""CLI tests (tvdash_gen/cli.py): a fake TMDB session and a temp CSV — no Tk, no network."""

import io
from typing import Any

import pytest
from fake_tmdb import KEY, FakeTmdb, show

from tvdash_gen import cli, core


def run(argv: list[str], client: core.TmdbClient, store: core.CsvStore) -> tuple[int, str, str]:
    out, err = io.StringIO(), io.StringIO()
    status = cli.main(argv, client=client, store=store, out=out, err=err)
    return status, out.getvalue(), err.getvalue()


def rows(store: core.CsvStore) -> list[dict[str, Any]]:
    return store.load()[1]


@pytest.fixture
def severance(tmdb: FakeTmdb) -> dict[str, Any]:
    return tmdb.add(show(95396, "Severance", {1: 9, 2: 10}))


# --- add -------------------------------------------------------------------------------------


def test_add_unique_title_writes_the_window_row(
    tmdb: FakeTmdb, client: core.TmdbClient, store: core.CsvStore, severance: dict[str, Any], tmp_path: Any
) -> None:
    status, out, _ = run(["add", "Severance", "--seasons", "1-2"], client, store)
    assert status == 0 and "Severance saved" in out
    # The same row the window's save path writes for these seasons
    expected = core.CsvStore(str(tmp_path / "window.csv"))
    episodes, _ = core.fetch_seasons(client, "95396", [1, 2])
    core.save_seasons(expected, "95396", severance, episodes)
    assert rows(store) == rows(expected)
    row = rows(store)[0]
    assert (row["Seasons Watched"], row["Episodes Watched"], row["Total Runtime Watched (min)"]) == ("1,2", "19", "855")


def test_add_ambiguous_title_writes_nothing(tmdb: FakeTmdb, client: core.TmdbClient, store: core.CsvStore) -> None:
    tmdb.add(show(1, "The Office", {1: 6}, first_air_date="2005-03-24"))
    tmdb.add(show(2, "The Office", {1: 6}, first_air_date="2001-07-09"))
    status, out, err = run(["add", "The Office", "--seasons", "1"], client, store)
    assert status == cli.EXIT_AMBIGUOUS and out == ""
    assert "1. The Office (2005) — TMDB ID 1" in err and "2. The Office (2001) — TMDB ID 2" in err
    assert store.load() == (None, [])
    status, _, _ = run(["add", "The Office", "--seasons", "1", "--pick", "2"], client, store)
    assert status == 0 and [r["TV ID"] for r in rows(store)] == ["2"]


def test_add_by_id_updates_a_saved_show(client: core.TmdbClient, store: core.CsvStore, severance: dict[str, Any]) -> None:
    run(["add", "--id", "95396", "--seasons", "1"], client, store)
    status, out, _ = run(["add", "--id", "95396", "--seasons", "1-2"], client, store)
    assert status == 0 and "season(s) [2] added" in out
    (row,) = rows(store)
    assert (row["Seasons Watched"], row["Episodes Watched"]) == ("1,2", "19")


def test_add_moves_an_updated_show_to_the_end_unless_kept(
    tmdb: FakeTmdb, client: core.TmdbClient, store: core.CsvStore, severance: dict[str, Any]
) -> None:
    tmdb.add(show(1, "Other", {1: 2}))
    run(["add", "--id", "95396", "--seasons", "1"], client, store)
    run(["add", "--id", "1", "--seasons", "1"], client, store)
    run(["add", "--id", "95396", "--seasons", "2", "--keep-position"], client, store)
    assert [r["TV ID"] for r in rows(store)] == ["95396", "1"]
    run(["add", "--id", "1", "--seasons", "1"], client, store)  # nothing new: no write, no move
    assert [r["TV ID"] for r in rows(store)] == ["95396", "1"]
    tmdb.shows[1]["seasons"].append({"season_number": 2, "episode_count": 3})
    run(["add", "--id", "1", "--seasons", "2"], client, store)
    run(["add", "--id", "95396", "--seasons", "1-2"], client, store)  # already saved: stays
    assert [r["TV ID"] for r in rows(store)] == ["95396", "1"]
    tmdb.shows[95396]["seasons"].append({"season_number": 3, "episode_count": 8})
    run(["add", "--id", "95396", "--seasons", "3"], client, store)
    assert [r["TV ID"] for r in rows(store)] == ["1", "95396"]


def test_add_without_seasons(client: core.TmdbClient, store: core.CsvStore, severance: dict[str, Any]) -> None:
    status, out, _ = run(["add", "--id", "95396"], client, store)
    assert status == 0 and "no seasons watched yet" in out
    (row,) = rows(store)
    assert (row["Seasons Watched"], row["Episodes Watched"]) == ("", "0")
    status, out, _ = run(["add", "--id", "95396"], client, store)
    assert status == 0 and "already saved" in out and len(rows(store)) == 1


def test_add_rejects_bad_input(client: core.TmdbClient, store: core.CsvStore, severance: dict[str, Any]) -> None:
    assert run(["add", "--id", "95396", "--seasons", "2-1"], client, store)[0] == 1
    status, _, err = run(["add", "--id", "95396", "--seasons", "3"], client, store)
    assert status == 1 and "no season(s) [3]" in err
    status, _, err = run(["add", "Nothing like it"], client, store)
    assert status == 1 and "No TV series found" in err
    assert run(["add", "Severance", "--pick", "5"], client, store)[0] == 1
    assert store.load() == (None, [])
    with pytest.raises(SystemExit):  # argparse: a title and --id together
        run(["add", "Severance", "--id", "1"], client, store)


def test_add_failed_season_is_skipped_and_redacted(
    tmdb: FakeTmdb, client: core.TmdbClient, store: core.CsvStore, severance: dict[str, Any]
) -> None:
    tmdb.fail.add("/tv/95396/season/2")
    status, _, err = run(["add", "--id", "95396", "--seasons", "1-2"], client, store)
    assert status == 1 and "Season 2 failed" in err and KEY not in err
    (row,) = rows(store)
    assert row["Seasons Watched"] == "1"
    tmdb.fail.add("/tv/95396/season/1")
    status, _, err = run(["add", "--id", "95396", "--seasons", "1-2"], client, store)
    assert status == 1 and "Nothing was saved" in err


def test_add_reads_the_key_from_the_environment(store: core.CsvStore) -> None:
    with pytest.raises(SystemExit, match="TMDB_API_KEY"):
        cli.main(["add", "--id", "1"], store=store, environ={}, out=io.StringIO(), err=io.StringIO())


# --- list ------------------------------------------------------------------------------------


def test_list_filters(tmdb: FakeTmdb, client: core.TmdbClient, store: core.CsvStore) -> None:
    tmdb.add(show(1, "Ended Show", {1: 2}))
    tmdb.add(show(2, "Airing Show", {1: 2}, status="Returning Series", poster_path=None))
    for tv_id in ("1", "2"):
        run(["add", "--id", tv_id, "--seasons", "1"], client, store)
    status, out, _ = run(["list"], client, store)
    assert status == 0 and out.splitlines() == ["Ended Show\t1\t1", "Airing Show\t2\t1"]
    assert run(["list", "--returning"], client, store)[1].splitlines() == ["Airing Show\t2\t1"]
    assert run(["list", "--missing-posters"], client, store)[1].splitlines() == ["Airing Show\t2\t1"]


def test_list_flags_a_disallowed_poster(tmp_path: Any, client: core.TmdbClient) -> None:
    path = tmp_path / "tv_series.csv"
    path.write_text("TV ID,Name,Poster URL,Seasons Watched\n1,Bad,http://evil.example/p.jpg,1\n", encoding="utf-8")
    status, out, _ = run(["list", "--missing-posters"], client, core.CsvStore(str(path)))
    assert status == 0 and out.splitlines() == ["Bad\t1\t1"]


def test_list_without_a_csv(client: core.TmdbClient, store: core.CsvStore) -> None:
    status, out, err = run(["list"], client, store)
    assert status == 1 and out == "" and "No CSV" in err


# --- refresh ---------------------------------------------------------------------------------


def test_refresh(tmdb: FakeTmdb, client: core.TmdbClient, store: core.CsvStore, severance: dict[str, Any]) -> None:
    tmdb.add(show(1, "Other", {1: 2}))
    run(["add", "--id", "95396", "--seasons", "1"], client, store)
    run(["add", "--id", "1", "--seasons", "1"], client, store)
    before = rows(store)
    severance["status"] = "Returning Series"
    severance["seasons"].append({"season_number": 3, "episode_count": 8})
    severance["number_of_episodes"] = 27
    tmdb.fail.add("/tv/1")
    status, out, err = run(["refresh"], client, store)
    assert status == 1  # one show failed
    assert "1 of 2 shows updated: 1 changed status, 1 have new episodes." in out
    assert "Other: " in out and KEY not in out + err and "Fetched 2 / 2" in err
    after = rows(store)
    assert [r["TV ID"] for r in after] == ["95396", "1"] and after[1] == before[1]
    assert (after[0]["Status"], after[0]["Total Episodes"], after[0]["Seasons Watched"]) == ("Returning Series", "27", "1")


def test_refresh_without_a_csv(client: core.TmdbClient, store: core.CsvStore) -> None:
    status, _, err = run(["refresh"], client, store)
    assert status == 1 and "No CSV" in err


# --- undo ------------------------------------------------------------------------------------


def test_undo(client: core.TmdbClient, store: core.CsvStore, severance: dict[str, Any]) -> None:
    status, _, err = run(["undo"], client, store)
    assert status == 1 and "Nothing to undo" in err
    run(["add", "--id", "95396", "--seasons", "1"], client, store)
    run(["add", "--id", "95396", "--seasons", "2"], client, store)
    status, out, _ = run(["undo"], client, store)
    assert status == 0 and "Restored tv_series-" in out
    assert [r["Seasons Watched"] for r in rows(store)] == ["1"]  # exactly as before the last save
    run(["undo"], client, store)  # redo
    assert [r["Seasons Watched"] for r in rows(store)] == ["1,2"]
