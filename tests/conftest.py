"""Shared pytest fixtures: the generator core (no Tk window, no side effects), a fake TMDB
(`fake_tmdb.py`) and a temp CSV.
`pythonpath = ["."]` (pyproject.toml) puts the repo root on sys.path, so `tvdash_gen` imports by name."""

from typing import Any

import pytest
from fake_tmdb import KEY, FakeTmdb

from tvdash_gen import core


@pytest.fixture
def tmdb() -> FakeTmdb:
    return FakeTmdb()


@pytest.fixture
def client(tmdb: FakeTmdb) -> core.TmdbClient:
    return core.TmdbClient(core.Credential("key", KEY), session=tmdb)


@pytest.fixture
def store(tmp_path: Any) -> core.CsvStore:
    return core.CsvStore(str(tmp_path / "public" / "tv_series.csv"))
