"""Pure-function tests for series-search.py — no Tk, no network (CI's `python` job).
The widget-driven scenarios stay in tools/test_series_search.py (`npm run test:gen`, local)."""

import csv
import os
from datetime import date
from typing import Any

import pytest
from fake_tmdb import POSTER_BYTES, eps, show

from tvdash_gen import core

DETAILS: dict[str, Any] = {
    "name": "Example",
    "original_language": "en",
    "number_of_seasons": 3,
    "episode_run_time": [45, 50],
    "first_air_date": "2010-01-05",
    "genres": [{"name": "Drama"}, {"name": "Crime"}],
    "created_by": [{"name": "A. Creator"}],
    "networks": [{"name": "HBO"}],
    "status": "Ended",
    "number_of_episodes": 30,
    "last_air_date": "2013-06-01",
    "popularity": 12.5,
    "vote_count": 900,
    "vote_average": 8.4,
    "credits": {"cast": [{"name": f"Actor {i}"} for i in range(7)]},
    "keywords": {"results": [{"name": "heist"}, {"name": "family"}]},
    "overview": "Text, with a comma",
    "tagline": None,
    "poster_path": "/p.jpg",
    "content_ratings": {"results": [{"iso_3166_1": "GB", "rating": "15"}, {"iso_3166_1": "US", "rating": "TV-MA"}]},
}


# --- redact ----------------------------------------------------------------------------------


def test_redact_hides_api_key_param_and_raw_secret() -> None:
    text = "404 for url: https://api/tv/1?api_key=SECRET123&language=en (key SECRET123)"
    out = core.redact(text, "SECRET123")
    assert "SECRET123" not in out
    assert "api_key=***&language=en" in out


def test_redact_without_secret_still_masks_param() -> None:
    assert core.redact("x?api_key=abc def", None) == "x?api_key=*** def"
    assert core.redact("x?api_key=abc def", "") == "x?api_key=*** def"


def test_redact_hides_a_bearer_token() -> None:
    out = core.redact("401 for url: https://api/tv/1 (Authorization: Bearer eyJTOKEN.x-y)", "eyJTOKEN.x-y")
    assert "eyJTOKEN" not in out and "Bearer ***" in out


# --- credentials -----------------------------------------------------------------------------


def test_read_credential_prefers_the_token() -> None:
    both = core.read_credential({"TMDB_READ_TOKEN": "tok", "TMDB_API_KEY": "key"})
    assert (both.kind, both.secret) == ("token", "tok")
    key = core.read_credential({"TMDB_READ_TOKEN": "  ", "TMDB_API_KEY": "key"})
    assert (key.kind, key.secret) == ("key", "key")
    assert repr(both) == "Credential(token, ***)" and repr(key) == "Credential(key, ***)"


def test_read_credential_names_both_variables() -> None:
    try:
        core.read_credential({})
    except SystemExit as e:
        assert "TMDB_READ_TOKEN" in str(e) and "TMDB_API_KEY" in str(e)
    else:
        raise AssertionError("no credential should exit")


def test_token_goes_in_the_header_never_the_url(tmdb: Any) -> None:
    tmdb.add(show(1, "A", {1: 2}))
    client = core.TmdbClient(core.Credential("token", "SECRET-TOKEN"), session=tmdb)
    client.details(1)
    assert tmdb.headers["Authorization"] == "Bearer SECRET-TOKEN"
    assert tmdb.calls and all("api_key" not in params and "SECRET-TOKEN" not in str(params) for _, params in tmdb.calls)
    tmdb.fail.add("/tv/2")
    for secret, credential in (
        ("SECRET-TOKEN", core.Credential("token", "SECRET-TOKEN")),
        ("SECRET-KEY", core.Credential("key", "SECRET-KEY")),
    ):
        try:
            core.TmdbClient(credential, session=tmdb).details(2)
        except core.TmdbError as e:
            assert secret not in str(e)
        else:
            raise AssertionError("the request should fail")


def test_key_goes_in_the_query(tmdb: Any) -> None:
    core.TmdbClient(core.Credential("key", "SECRET-KEY"), session=tmdb).search("x", 1)
    assert tmdb.calls[-1][1]["api_key"] == "SECRET-KEY" and "Authorization" not in tmdb.headers


# --- us_certification / first_runtime --------------------------------------------------------


def test_us_certification_picks_us_entry() -> None:
    assert core.us_certification(DETAILS) == "TV-MA"


def test_us_certification_missing_or_blank() -> None:
    assert core.us_certification({}) == ""
    assert core.us_certification({"content_ratings": {"results": [{"iso_3166_1": "GB", "rating": "15"}]}}) == ""
    assert core.us_certification({"content_ratings": {"results": [{"iso_3166_1": "US", "rating": None}]}}) == ""


def test_first_runtime() -> None:
    assert core.first_runtime(DETAILS) == 45
    assert core.first_runtime({"episode_run_time": []}) is None
    assert core.first_runtime({"episode_run_time": None}) is None
    assert core.first_runtime({}) is None


# --- new_row ---------------------------------------------------------------------------------


def test_new_row_maps_every_tmdb_column() -> None:
    row = core.new_row(42, DETAILS)
    assert row["TV ID"] == 42
    assert row["Name"] == "Example"
    assert row["Episode Runtime"] == 45
    assert row["First Air Year"] == "2010"
    assert row["Genres"] == "Drama, Crime"
    assert row["Actors/Actresses"] == "Actor 0, Actor 1, Actor 2, Actor 3, Actor 4"  # first five
    assert row["Keywords/Tags"] == "heist, family"
    assert row["Poster URL"] == "https://image.tmdb.org/t/p/w500/p.jpg"
    assert row["Age Rating"] == "TV-MA"
    # Every column except the three watched ones, which the caller fills in
    assert set(row) == set(core.FIELDNAMES) - set(core.WATCHED_FIELDS)
    watched = {"Seasons Watched", "Episodes Watched", "Total Runtime Watched (min)", "Last Watched", "Partial Season"}
    assert set(core.WATCHED_FIELDS) == watched


def test_new_row_unknowns_are_blank_not_na() -> None:
    row = core.new_row(7, {})
    assert row["TV ID"] == 7
    for key, value in row.items():
        if key != "TV ID":
            assert value == "", key
    assert core.new_row(7, DETAILS)["Tagline"] == ""  # None from TMDB


# --- saved_seasons ---------------------------------------------------------------------------


def test_saved_seasons() -> None:
    assert core.saved_seasons({"Seasons Watched": "1,2, 4"}) == {1, 2, 4}
    assert core.saved_seasons({"Seasons Watched": "1,x,,3"}) == {1, 3}
    assert core.saved_seasons({"Seasons Watched": ""}) == set()
    assert core.saved_seasons({}) == set()
    assert core.saved_seasons(None) == set()


# --- CsvStore --------------------------------------------------------------------------------


def read_rows(path: str) -> tuple[list[str], list[dict[str, str]]]:
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        return list(reader.fieldnames or []), list(reader)


def test_store_missing_file(tmp_path: Any) -> None:
    store = core.CsvStore(str(tmp_path / "public" / "tv_series.csv"))
    assert store.load() == (None, [])
    assert store.get(1) is None
    store.update(1, {"TV ID": "1"})  # no file: nothing written
    assert not os.path.exists(store.path)


def test_store_append_creates_file_with_fieldnames(tmp_path: Any) -> None:
    path = str(tmp_path / "public" / "tv_series.csv")
    store = core.CsvStore(path)
    assert store.append({"TV ID": 1, "Name": "A, with comma"}) == []
    header, rows = read_rows(path)
    assert header == core.FIELDNAMES
    assert rows[0]["Name"] == "A, with comma"
    assert rows[0]["Status"] == ""
    assert store.get("1") is not None and store.get(1) is not None


def test_store_append_follows_existing_header(tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    path.write_text("Name,TV ID\nOld,1\n", encoding="utf-8")  # not a FIELDNAMES prefix: kept as is
    store = core.CsvStore(str(path))
    missing = store.append({"TV ID": 2, "Name": "New", "Status": "Ended"})
    assert "Status" in missing and "TV ID" not in missing
    header, rows = read_rows(str(path))
    assert header == ["Name", "TV ID"]
    assert [(r["Name"], r["TV ID"]) for r in rows] == [("Old", "1"), ("New", "2")]


def test_store_upgrades_a_file_from_before_the_newest_columns(tmp_path: Any) -> None:
    old = core.FIELDNAMES[: core.FIELDNAMES.index("Last Watched")]  # the 0.4.181 layout
    path = tmp_path / "tv_series.csv"
    path.write_text(",".join(old) + "\n1,Old" + "," * (len(old) - 2) + "\n", encoding="utf-8")
    store = core.CsvStore(str(path))
    assert store.append({"TV ID": 2, "Name": "New", "Last Watched": "2027-02-01"}) == []  # nothing dropped
    header, rows = read_rows(str(path))
    assert header == core.FIELDNAMES
    assert [(r["Name"], r["Last Watched"]) for r in rows] == [("Old", ""), ("New", "2027-02-01")]
    path.write_text(",".join(old) + "\n1,Old" + "," * (len(old) - 2) + "\n", encoding="utf-8")
    row = store.get(1)
    assert row is not None
    store.update(1, {**row, "Last Watched": "2027-02-02"})
    header, rows = read_rows(str(path))
    assert header == core.FIELDNAMES and rows[0]["Last Watched"] == "2027-02-02"


def test_save_seasons_stamps_last_watched(store: core.CsvStore) -> None:
    core.save_seasons(store, 1, DETAILS, {1: eps(10)}, today=date(2027, 1, 5))
    assert (store.get(1) or {})["Last Watched"] == "2027-01-05"
    core.save_seasons(store, 1, DETAILS, {1: eps(10)}, today=date(2027, 2, 1))  # nothing new: date kept
    assert (store.get(1) or {})["Last Watched"] == "2027-01-05"
    core.save_seasons(store, 1, DETAILS, {3: eps(6)}, today=date(2027, 2, 1))  # season 3 added
    assert (store.get(1) or {})["Last Watched"] == "2027-02-01"


def test_store_update_moves_the_row_to_the_end_atomically(tmp_path: Any) -> None:
    path = str(tmp_path / "tv_series.csv")
    store = core.CsvStore(path)
    for i in (1, 2, 3, 4):
        store.append({"TV ID": i, "Name": f"S{i}"})
    row = store.get(2)
    assert row is not None
    store.update(2, {**row, "Name": "Changed"})
    _, rows = read_rows(path)
    assert [r["Name"] for r in rows] == ["S1", "S3", "S4", "Changed"]  # others keep their order
    assert not [n for n in os.listdir(tmp_path) if n.endswith(".tmp")]
    store.update(99, {"TV ID": "99", "Name": "Unknown"})  # not in the file: nothing changes
    assert [r["Name"] for r in read_rows(path)[1]] == ["S1", "S3", "S4", "Changed"]


def test_store_update_keeps_position(tmp_path: Any) -> None:
    path = str(tmp_path / "tv_series.csv")
    store = core.CsvStore(path)
    for i in (1, 2, 3):
        store.append({"TV ID": i, "Name": f"S{i}"})
    row = store.get(2)
    assert row is not None
    store.update(2, {**row, "Name": "Changed"}, move_to_end=False)
    assert [r["Name"] for r in read_rows(path)[1]] == ["S1", "Changed", "S3"]


def test_store_reads_bom_file(tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    path.write_bytes(b"\xef\xbb\xbfTV ID,Name\r\n5,Bom\r\n")
    store = core.CsvStore(str(path))
    header, _ = store.load()
    assert header is not None and header[0] == "TV ID"
    row = store.get(5)
    assert row is not None and row["Name"] == "Bom"


def test_store_append_with_bare_relative_path(tmp_path: Any, monkeypatch: Any) -> None:
    monkeypatch.chdir(tmp_path)
    store = core.CsvStore("tv_series.csv")  # no directory part
    store.append({"TV ID": 1, "Name": "A"})
    store.append({"TV ID": 2, "Name": "B"})
    _, rows = read_rows(str(tmp_path / "tv_series.csv"))
    assert [r["Name"] for r in rows] == ["A", "B"]


def test_store_append_keeps_existing_text_and_leaves_no_temp(tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    original = b'TV ID,Name,Overview\r\n1,Old,"line one\r\nline two"\r\n'
    path.write_bytes(original)
    core.CsvStore(str(path)).append({"TV ID": 2, "Name": "New"})
    data = path.read_bytes()
    assert data.startswith(original)
    assert data.endswith(b"2,New,\r\n")
    assert not [n for n in os.listdir(tmp_path) if n.endswith(".tmp")]


def test_store_update_keeps_line_breaks_inside_quoted_fields(tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    path.write_bytes(b'TV ID,Name,Overview\r\n1,A,"crlf\r\ninside"\r\n2,B,"lf\ninside"\r\n')
    store = core.CsvStore(str(path))
    row = store.get(2)
    assert row is not None
    store.update(2, {**row, "Name": "B2"})
    _, rows = read_rows(str(path))
    assert rows[0]["Overview"] == "crlf\r\ninside"
    assert rows[1]["Overview"] == "lf\ninside" and rows[1]["Name"] == "B2"


def test_store_failed_append_leaves_file_untouched(tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    original = b"TV ID,Name\r\n1,Old\r\n"
    path.write_bytes(original)

    class Boom:
        def __str__(self) -> str:
            raise OSError("disk full")

    try:
        core.CsvStore(str(path)).append({"TV ID": 2, "Name": Boom()})
    except OSError:
        pass
    else:
        raise AssertionError("append should have failed")
    assert path.read_bytes() == original
    assert not [n for n in os.listdir(tmp_path) if n.endswith(".tmp")]


# --- parse_seasons / tmdb_seasons / is_allowed_poster_url ------------------------------------


def test_parse_seasons() -> None:
    assert core.parse_seasons("1-3,5") == [1, 2, 3, 5]
    assert core.parse_seasons(" 2 , 1, 2 ") == [1, 2]
    assert core.parse_seasons("4 - 4") == [4]
    for bad in ("", "0", "3-1", "a", "1-", "1,,2", "-2"):
        try:
            core.parse_seasons(bad)
        except ValueError:
            continue
        raise AssertionError(f"accepted {bad!r}")


def test_tmdb_seasons_skips_specials() -> None:
    assert core.tmdb_seasons({"seasons": [{"season_number": 0}, {"season_number": 2}, {"season_number": 1}]}) == [1, 2]
    assert core.tmdb_seasons({}) == []


def test_is_allowed_poster_url() -> None:
    assert core.is_allowed_poster_url("https://image.tmdb.org/t/p/w500/x.jpg")
    assert core.is_allowed_poster_url("  ")
    assert not core.is_allowed_poster_url("http://image.tmdb.org/t/p/w500/x.jpg")
    assert not core.is_allowed_poster_url("https://example.com/x.jpg")


# --- save_seasons ----------------------------------------------------------------------------


def test_save_seasons_new_then_more_then_same(store: core.CsvStore) -> None:
    first = core.save_seasons(store, 42, DETAILS, {1: eps(10), 2: eps(8)})
    assert (first.kind, first.seasons, first.episodes, first.runtime_min) == ("added", [1, 2], 18, 810)
    row = store.get(42)
    assert row is not None and row["Seasons Watched"] == "1,2" and row["Episodes Watched"] == "18"
    more = core.save_seasons(store, 42, {**DETAILS, "number_of_episodes": 40}, {2: eps(8), 3: eps(6)})
    assert (more.kind, more.seasons, more.episodes) == ("updated", [3], 6)  # season 2 not counted twice
    row = store.get(42)
    assert row is not None
    assert (row["Seasons Watched"], row["Episodes Watched"], row["Total Episodes"]) == ("1,2,3", "24", "40")
    assert core.save_seasons(store, 42, DETAILS, {3: eps(6)}).kind == "unchanged"


def test_save_seasons_moves_an_updated_row_unless_kept(store: core.CsvStore) -> None:
    for tv_id in (1, 2, 3):
        core.save_seasons(store, tv_id, DETAILS, {1: eps(10)})
    core.save_seasons(store, 1, DETAILS, {2: eps(8)})  # a new season of the oldest show
    assert [r["TV ID"] for r in store.load()[1]] == ["2", "3", "1"]
    core.save_seasons(store, 2, DETAILS, {2: eps(8)}, keep_position=True)
    assert [r["TV ID"] for r in store.load()[1]] == ["2", "3", "1"]
    row = store.get(2)
    assert row is not None and row["Seasons Watched"] == "1,2"


# --- bulk refresh ----------------------------------------------------------------------------


def test_tmdb_fields_are_every_column_but_id_and_watched() -> None:
    assert set(core.TMDB_FIELDS) == set(core.FIELDNAMES) - {"TV ID"} - set(core.WATCHED_FIELDS)
    assert set(core.TMDB_FIELDS) == set(core.new_row(1, DETAILS)) - {"TV ID"}
    assert list(core.TMDB_FIELDS) == [c for c in core.FIELDNAMES if c in core.TMDB_FIELDS]  # file order


def test_total_episodes_holds_every_season() -> None:
    def seasons(*counts: int | None) -> list[dict[str, int | None]]:
        specials: dict[str, int | None] = {"season_number": 0, "episode_count": 9}  # never counted
        return [specials] + [{"season_number": i, "episode_count": c} for i, c in enumerate(counts, start=1)]

    assert core.total_episodes({"number_of_episodes": 30}) == 30  # no season list: TMDB's total
    assert core.total_episodes({"number_of_episodes": 13, "seasons": seasons(13, 12)}) == 25  # lags season 2
    assert core.total_episodes({"number_of_episodes": 1, "seasons": seasons(6)}) == 6  # a wrong show total
    assert core.total_episodes({"number_of_episodes": 26, "seasons": seasons(13, 12)}) == 26  # larger: kept
    assert core.total_episodes({"seasons": seasons(10, None)}) == 10  # no show total, unaired season
    assert core.total_episodes({"number_of_episodes": None, "seasons": []}) == ""  # unknown stays blank


def test_refresh_raises_a_lagging_total_to_the_seasons(store: core.CsvStore) -> None:
    lagging = {**DETAILS, "number_of_episodes": 13, "seasons": [{"season_number": 1, "episode_count": 13}]}
    core.save_seasons(store, 7, lagging, {1: eps(13)})
    fixed = {**lagging, "seasons": [{"season_number": 1, "episode_count": 13}, {"season_number": 2, "episode_count": 12}]}
    result = core.apply_refresh(store, {"7": fixed}, {})
    row = store.get(7)
    assert row is not None and row["Total Episodes"] == "25"
    assert result.new_episodes == [("Example", 13, 25)]


def test_refreshable_ids() -> None:
    rows = [{"TV ID": "3"}, {"TV ID": "x"}, {"TV ID": "0"}, {"TV ID": " 5 "}, {"TV ID": "3"}, {}]
    assert core.refreshable_ids(rows) == ["3", "5"]


def test_apply_refresh_updates_tmdb_fields_only(store: core.CsvStore) -> None:
    for tv_id in (1, 2, 3):
        core.save_seasons(store, tv_id, {**DETAILS, "status": "Returning Series", "number_of_episodes": 20}, {1: eps(10)})
    before = store.load()[1]
    fresh = {**DETAILS, "number_of_episodes": 30, "tagline": None}  # Ended now; blank tagline keeps the saved one
    same = {**DETAILS, "status": "Returning Series", "number_of_episodes": 20}
    result = core.apply_refresh(store, {"1": fresh, "3": same}, {"2": "500"})
    after = store.load()[1]
    assert [r["TV ID"] for r in after] == ["1", "2", "3"]
    assert after[1] == before[1] and after[2] == before[2]  # failed / unchanged rows untouched
    assert (after[0]["Status"], after[0]["Total Episodes"]) == ("Ended", "30")
    for col in core.WATCHED_FIELDS:
        assert after[0][col] == before[0][col]
    assert result.total == 3 and result.changed == ["Example"]
    assert result.status_changes == [("Example", "Returning Series", "Ended")]
    assert result.new_episodes == [("Example", 20, 30)]
    assert result.failed == [("Example", "500")]
    summary = core.refresh_summary(result)
    assert summary.startswith("1 of 3 shows updated: 1 changed status (1 now Ended), 1 have new episodes.")
    assert "1 could not be fetched" in summary


def test_apply_refresh_without_changes_writes_nothing(tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    store = core.CsvStore(str(path))
    core.save_seasons(store, 1, DETAILS, {1: eps(10)})
    mtime = os.stat(path).st_mtime_ns
    result = core.apply_refresh(store, {"1": DETAILS}, {})
    assert result.changed == [] and os.stat(path).st_mtime_ns == mtime
    assert core.refresh_summary(result) == "Everything is up to date (1 shows)."


def test_fetch_all_details_cancelled_returns_none(tmdb: Any, client: core.TmdbClient) -> None:
    a, b = tmdb.add(show(1, "A", {1: 2})), tmdb.add(show(2, "B", {1: 2}))
    assert core.fetch_all_details(client, ["1", "2"], cancelled=lambda: True) is None
    progress: list[tuple[int, int]] = []
    fetched = core.fetch_all_details(client, ["1", "2"], lambda d, t: progress.append((d, t)))
    assert fetched == ({"1": a, "2": b}, {}) and progress == [(1, 2), (2, 2)]


# --- season_ranges / saved_mark --------------------------------------------------------------


def test_season_ranges() -> None:
    assert core.season_ranges([1, 2, 3, 5]) == "S1–S3, S5"
    assert core.season_ranges([5, 1, 2, 2]) == "S1–S2, S5"
    assert core.season_ranges([4]) == "S4"
    assert core.season_ranges([1, 3, 5, 6]) == "S1, S3, S5–S6"
    assert core.season_ranges([]) == ""


def test_saved_mark() -> None:
    assert core.saved_mark(None) == ""
    assert core.saved_mark({"Seasons Watched": "1,2,3,5"}) == "✓ S1–S3, S5"
    assert core.saved_mark({"Seasons Watched": ""}) == "✓"


# --- backups / undo --------------------------------------------------------------------------


def test_every_write_backs_up_the_previous_file(tmp_path: Any) -> None:
    path = tmp_path / "public" / "tv_series.csv"
    store = core.CsvStore(str(path))
    store.append({"TV ID": 1, "Name": "A"})  # new file: nothing to back up
    assert store.backups() == []
    first = path.read_bytes()
    store.append({"TV ID": 2, "Name": "B"})
    (backup,) = store.backups()
    assert os.path.dirname(backup) == str(tmp_path / "public" / "backups")
    assert os.path.basename(backup).startswith("tv_series-") and open(backup, "rb").read() == first


def test_backups_are_pruned_to_the_newest(tmp_path: Any) -> None:
    store = core.CsvStore(str(tmp_path / "tv_series.csv"), keep=3)
    for i in range(6):
        store.append({"TV ID": i, "Name": f"S{i}"})
    kept = store.backups()
    assert len(kept) == 3
    # the newest three: the file as it was before the 4th, 5th and 6th append
    assert [len(open(p, encoding="utf-8").read().splitlines()) for p in kept] == [4, 5, 6]


def test_eleventh_backup_removes_the_oldest(store: core.CsvStore) -> None:
    for i in range(12):
        store.append({"TV ID": i, "Name": f"S{i}"})
    assert len(store.backups()) == core.BACKUPS_KEPT == 10


def test_undo_restores_the_file_before_the_last_save(tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    store = core.CsvStore(str(path))
    assert store.undo() is None  # nothing to undo
    store.append({"TV ID": 1, "Name": "A"})
    store.append({"TV ID": 2, "Name": "B"})
    before = path.read_bytes()
    row = store.get(1)
    assert row is not None
    store.update(1, {**row, "Name": "Wrong"})
    after = path.read_bytes()
    assert store.undo() is not None
    assert path.read_bytes() == before
    assert store.undo() is not None  # the undo was backed up: undo it
    assert path.read_bytes() == after
    assert not [n for n in os.listdir(tmp_path) if n.endswith(".tmp")]


def test_failed_backup_writes_nothing(tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    store = core.CsvStore(str(path))
    store.append({"TV ID": 1, "Name": "A"})
    original = path.read_bytes()
    (tmp_path / "backups").write_text("a file where the folder should be", encoding="utf-8")
    try:
        store.append({"TV ID": 2, "Name": "B"})
    except core.BackupError as e:
        assert "nothing was saved" in str(e)
    else:
        raise AssertionError("the save should have failed")
    assert path.read_bytes() == original


# --- season in progress (Partial Season) -----------------------------------------------------


def test_parse_partial() -> None:
    assert str(core.parse_partial("S3:5/8")) == "S3:5/8"
    assert core.parse_partial(" s3:5 ") == core.PartialSeason(3, 5, None)
    for bad in ("", None, "S3:x", "3:5", "S0:1", "S3:0", "S3:8/8", "S3:9/8", "S3:5/", "S3:5/8 extra", "S1001:1", "S\uff11:3"):
        assert core.parse_partial(bad) is None, bad
    assert core.parse_partial("S3:5/0") == core.PartialSeason(3, 5, None)  # an unknown count


def eps_rt(*runtimes: int) -> list[dict[str, Any]]:
    return [{"runtime": r} for r in runtimes]


SEASON_3 = eps_rt(40, 41, 42, 43, 44, 45, 46, 47)  # 8 episodes, 348 min


def test_save_seasons_season_in_progress(store: core.CsvStore) -> None:
    core.save_seasons(store, 1, DETAILS, {1: eps(10), 2: eps(8)})  # 18 eps, 810 min
    # Halfway through season 3: its first 5 episodes count exactly (40 + 41 + 42 + 43 + 44 = 210)
    out = core.save_seasons(store, 1, DETAILS, {3: SEASON_3}, full=[], partial=core.PartialSeason(3, 5))
    row = store.get(1) or {}
    assert (out.kind, out.partial_changed, str(out.partial)) == ("updated", True, "S3:5/8")
    assert (row["Seasons Watched"], row["Episodes Watched"], row["Total Runtime Watched (min)"]) == ("1,2", "23", "1020")
    assert row["Partial Season"] == "S3:5/8"
    # Further into it: 7 of 8 replaces 5 of 8
    core.save_seasons(store, 1, DETAILS, {3: SEASON_3}, full=[], partial=core.PartialSeason(3, 7))
    row = store.get(1) or {}
    assert (row["Episodes Watched"], row["Total Runtime Watched (min)"], row["Partial Season"]) == ("25", "1111", "S3:7/8")
    # Season 3 fully watched: the in-progress episodes are replaced by the whole season, and it clears
    out = core.save_seasons(store, 1, DETAILS, {3: SEASON_3})
    row = store.get(1) or {}
    assert out.partial is None and out.partial_changed
    assert (row["Seasons Watched"], row["Episodes Watched"], row["Total Runtime Watched (min)"]) == ("1,2,3", "26", "1158")
    assert row["Partial Season"] == ""


def test_save_seasons_partial_kept_cleared_and_validated(store: core.CsvStore) -> None:
    core.save_seasons(store, 1, DETAILS, {1: eps(10), 3: SEASON_3}, full=[1], partial=core.PartialSeason(3, 2))
    row = store.get(1) or {}
    assert (row["Episodes Watched"], row["Total Runtime Watched (min)"], row["Partial Season"]) == ("12", "531", "S3:2/8")
    core.save_seasons(store, 1, DETAILS, {2: eps(8)})  # another season: the one in progress stays
    assert (store.get(1) or {})["Partial Season"] == "S3:2/8"
    out = core.save_seasons(store, 1, DETAILS, {3: SEASON_3}, full=[], clear_partial=True)
    row = store.get(1) or {}
    assert out.kind == "updated" and row["Partial Season"] == "" and row["Episodes Watched"] == "18"
    assert core.save_seasons(store, 1, DETAILS, {}, full=[]).kind == "unchanged"
    try:
        core.save_seasons(store, 1, DETAILS, {3: SEASON_3}, full=[], partial=core.PartialSeason(3, 8))
    except ValueError:
        pass
    else:
        raise AssertionError("8 of 8 episodes is a watched season, not one in progress")


def test_save_seasons_keeps_the_saved_partial_when_its_season_was_not_fetched(store: core.CsvStore) -> None:
    core.save_seasons(store, 1, DETAILS, {1: eps(10), 3: SEASON_3}, full=[1], partial=core.PartialSeason(3, 5))
    before = store.get(1) or {}
    # Clearing / moving it without season 3's episodes: its exact 210 min can't be taken back
    for kwargs in ({"clear_partial": True}, {"partial": core.PartialSeason(2, 2)}):
        out = core.save_seasons(store, 1, DETAILS, {2: eps(8)}, full=[], **kwargs)
        assert out.kind == "unchanged" and not out.partial_changed and str(out.partial) == "S3:5/8"
        assert store.get(1) == before


def test_add_without_seasons_has_no_last_watched(store: core.CsvStore) -> None:
    out = core.save_seasons(store, 1, DETAILS, {}, today=date(2027, 1, 5))
    assert out.kind == "added" and (store.get(1) or {})["Last Watched"] == ""
    core.save_seasons(store, 1, DETAILS, {1: eps(10)}, today=date(2027, 2, 1))  # first watched season
    assert (store.get(1) or {})["Last Watched"] == "2027-02-01"


def test_apply_refresh_popularity_alone_is_not_a_change(store: core.CsvStore) -> None:
    core.save_seasons(store, 1, DETAILS, {1: eps(10)})
    before = store.backups()
    drift = {**DETAILS, "popularity": 99.9, "vote_count": 901}
    result = core.apply_refresh(store, {"1": drift}, {})
    assert result.changed == [] and store.backups() == before  # no write, no backup
    assert (store.get(1) or {})["Popularity"] == "12.5"
    # Along with a real change they are written too
    result = core.apply_refresh(store, {"1": {**drift, "status": "Canceled"}}, {})
    row = store.get(1) or {}
    assert result.changed == ["Example"] and (row["Status"], row["Popularity"], row["Vote Count"]) == ("Canceled", "99.9", "901")


def test_rows_match_by_trimmed_tv_id(store: core.CsvStore) -> None:
    store.append({**core.new_row(" 7", DETAILS), "TV ID": " 7"})
    assert core.refreshable_ids(store.load()[1]) == ["7"]
    result = core.apply_refresh(store, {"7": {**DETAILS, "status": "Canceled"}}, {})
    assert result.changed == ["Example"] and (store.get(7) or {})["Status"] == "Canceled"


def test_undo_ignores_hand_made_files_in_backups(store: core.CsvStore) -> None:
    store.append({"TV ID": 1, "Name": "A"})
    store.append({"TV ID": 2, "Name": "B"})
    with open(os.path.join(store.backup_dir, "tv_series-old.csv"), "w", encoding="utf-8") as f:
        f.write("TV ID,Name\n9,Hand made\n")
    assert store.backups() and all("old" not in b for b in store.backups())
    store.undo()
    assert [r["TV ID"] for r in store.load()[1]] == ["1"]


# --- poster (window preview) ------------------------------------------------------------------


def test_poster_from_the_image_host_without_credential(tmdb: Any) -> None:
    client = core.TmdbClient(core.Credential("token", "SECRET-TOKEN"), session=tmdb)
    assert client.poster("/abc.jpg") == POSTER_BYTES
    url, headers = tmdb.image_calls[-1]
    assert url == "https://image.tmdb.org/t/p/w92/abc.jpg" and headers == {"Authorization": None}


def test_poster_refuses_a_path_off_the_image_host(client: core.TmdbClient, tmdb: Any) -> None:
    for bad in ("abc.jpg", "/../x.jpg/..", "//evil.example/x.jpg", "/a b.jpg", ""):
        with pytest.raises(core.TmdbError):
            client.poster(bad)
    assert tmdb.image_calls == []


def test_csv_path_is_the_repos_public_file() -> None:
    """The generator lives in tools/ (0.4.188): the CSV is still <repo>/public/tv_series.csv."""
    repo = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # tools/tests/ → repo
    assert core.REPO_ROOT == repo and core.CSV_PATH == os.path.join(repo, "public", "tv_series.csv")
    assert os.path.isfile(os.path.join(core.REPO_ROOT, "package.json"))
