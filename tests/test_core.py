"""Pure-function tests for series-search.py — no Tk, no network (CI's `python` job).
The widget-driven scenarios stay in scripts/test_series_search.py (`npm run test:gen`, local)."""

import csv
import os
from types import ModuleType
from typing import Any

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


def test_redact_hides_api_key_param_and_raw_secret(gen: ModuleType) -> None:
    text = "404 for url: https://api/tv/1?api_key=SECRET123&language=en (key SECRET123)"
    out = gen.redact(text, "SECRET123")
    assert "SECRET123" not in out
    assert "api_key=***&language=en" in out


def test_redact_without_secret_still_masks_param(gen: ModuleType) -> None:
    assert gen.redact("x?api_key=abc def", None) == "x?api_key=*** def"
    assert gen.redact("x?api_key=abc def", "") == "x?api_key=*** def"


# --- us_certification / first_runtime --------------------------------------------------------


def test_us_certification_picks_us_entry(gen: ModuleType) -> None:
    assert gen.us_certification(DETAILS) == "TV-MA"


def test_us_certification_missing_or_blank(gen: ModuleType) -> None:
    assert gen.us_certification({}) == ""
    assert gen.us_certification({"content_ratings": {"results": [{"iso_3166_1": "GB", "rating": "15"}]}}) == ""
    assert gen.us_certification({"content_ratings": {"results": [{"iso_3166_1": "US", "rating": None}]}}) == ""


def test_first_runtime(gen: ModuleType) -> None:
    assert gen.first_runtime(DETAILS) == 45
    assert gen.first_runtime({"episode_run_time": []}) is None
    assert gen.first_runtime({"episode_run_time": None}) is None
    assert gen.first_runtime({}) is None


# --- new_row ---------------------------------------------------------------------------------


def test_new_row_maps_every_tmdb_column(gen: ModuleType) -> None:
    row = gen.new_row(42, DETAILS)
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
    watched = {"Seasons Watched", "Episodes Watched", "Total Runtime Watched (min)"}
    assert set(row) == set(gen.FIELDNAMES) - watched


def test_new_row_unknowns_are_blank_not_na(gen: ModuleType) -> None:
    row = gen.new_row(7, {})
    assert row["TV ID"] == 7
    for key, value in row.items():
        if key != "TV ID":
            assert value == "", key
    assert gen.new_row(7, DETAILS)["Tagline"] == ""  # None from TMDB


# --- saved_seasons ---------------------------------------------------------------------------


def test_saved_seasons(gen: ModuleType) -> None:
    assert gen.saved_seasons({"Seasons Watched": "1,2, 4"}) == {1, 2, 4}
    assert gen.saved_seasons({"Seasons Watched": "1,x,,3"}) == {1, 3}
    assert gen.saved_seasons({"Seasons Watched": ""}) == set()
    assert gen.saved_seasons({}) == set()
    assert gen.saved_seasons(None) == set()


# --- CsvStore --------------------------------------------------------------------------------


def read_rows(path: str) -> tuple[list[str], list[dict[str, str]]]:
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        return list(reader.fieldnames or []), list(reader)


def test_store_missing_file(gen: ModuleType, tmp_path: Any) -> None:
    store = gen.CsvStore(str(tmp_path / "public" / "tv_series.csv"))
    assert store.load() == (None, [])
    assert store.get(1) is None
    store.update(1, {"TV ID": "1"})  # no file: nothing written
    assert not os.path.exists(store.path)


def test_store_append_creates_file_with_fieldnames(gen: ModuleType, tmp_path: Any) -> None:
    path = str(tmp_path / "public" / "tv_series.csv")
    store = gen.CsvStore(path)
    assert store.append({"TV ID": 1, "Name": "A, with comma"}) == []
    header, rows = read_rows(path)
    assert header == gen.FIELDNAMES
    assert rows[0]["Name"] == "A, with comma"
    assert rows[0]["Status"] == ""
    assert store.get("1") is not None and store.get(1) is not None


def test_store_append_follows_existing_header(gen: ModuleType, tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    path.write_text("TV ID,Name\n1,Old\n", encoding="utf-8")
    store = gen.CsvStore(str(path))
    missing = store.append({"TV ID": 2, "Name": "New", "Status": "Ended"})
    assert "Status" in missing and "TV ID" not in missing
    header, rows = read_rows(str(path))
    assert header == ["TV ID", "Name"]
    assert [r["Name"] for r in rows] == ["Old", "New"]


def test_store_update_replaces_row_in_place_atomically(gen: ModuleType, tmp_path: Any) -> None:
    path = str(tmp_path / "tv_series.csv")
    store = gen.CsvStore(path)
    for i in (1, 2, 3):
        store.append({"TV ID": i, "Name": f"S{i}"})
    row = store.get(2)
    assert row is not None
    store.update(2, {**row, "Name": "Changed"})
    _, rows = read_rows(path)
    assert [r["Name"] for r in rows] == ["S1", "Changed", "S3"]  # order kept
    assert not [n for n in os.listdir(tmp_path) if n.endswith(".tmp")]


def test_store_reads_bom_file(gen: ModuleType, tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    path.write_bytes(b"\xef\xbb\xbfTV ID,Name\r\n5,Bom\r\n")
    store = gen.CsvStore(str(path))
    header, _ = store.load()
    assert header is not None and header[0] == "TV ID"
    row = store.get(5)
    assert row is not None and row["Name"] == "Bom"


def test_store_append_with_bare_relative_path(gen: ModuleType, tmp_path: Any, monkeypatch: Any) -> None:
    monkeypatch.chdir(tmp_path)
    store = gen.CsvStore("tv_series.csv")  # no directory part
    store.append({"TV ID": 1, "Name": "A"})
    store.append({"TV ID": 2, "Name": "B"})
    _, rows = read_rows(str(tmp_path / "tv_series.csv"))
    assert [r["Name"] for r in rows] == ["A", "B"]


def test_store_append_keeps_existing_text_and_leaves_no_temp(gen: ModuleType, tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    original = b'TV ID,Name,Overview\r\n1,Old,"line one\r\nline two"\r\n'
    path.write_bytes(original)
    gen.CsvStore(str(path)).append({"TV ID": 2, "Name": "New"})
    data = path.read_bytes()
    assert data.startswith(original)
    assert data.endswith(b"2,New,\r\n")
    assert not [n for n in os.listdir(tmp_path) if n.endswith(".tmp")]


def test_store_update_keeps_line_breaks_inside_quoted_fields(gen: ModuleType, tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    path.write_bytes(b'TV ID,Name,Overview\r\n1,A,"crlf\r\ninside"\r\n2,B,"lf\ninside"\r\n')
    store = gen.CsvStore(str(path))
    row = store.get(2)
    assert row is not None
    store.update(2, {**row, "Name": "B2"})
    _, rows = read_rows(str(path))
    assert rows[0]["Overview"] == "crlf\r\ninside"
    assert rows[1]["Overview"] == "lf\ninside" and rows[1]["Name"] == "B2"


def test_store_failed_append_leaves_file_untouched(gen: ModuleType, tmp_path: Any) -> None:
    path = tmp_path / "tv_series.csv"
    original = b"TV ID,Name\r\n1,Old\r\n"
    path.write_bytes(original)

    class Boom:
        def __str__(self) -> str:
            raise OSError("disk full")

    try:
        gen.CsvStore(str(path)).append({"TV ID": 2, "Name": Boom()})
    except OSError:
        pass
    else:
        raise AssertionError("append should have failed")
    assert path.read_bytes() == original
    assert not [n for n in os.listdir(tmp_path) if n.endswith(".tmp")]
