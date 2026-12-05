"""A fake TMDB for the generator tests: stands in for requests.Session (TmdbClient's `session`)."""

import io
import struct
import zlib
from typing import Any

import requests

KEY = "dummy-test-key"
IMAGE_HOST = "https://image.tmdb.org/"


def _png_1x1() -> bytes:
    """A valid 1x1 PNG: what the fake image host serves (Pillow decodes it like the real JPEG)."""

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    header = struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)  # 1x1, 8-bit RGB
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(bytes(4))) + chunk(b"IEND", b"")


POSTER_BYTES = _png_1x1()


class FakeResponse:
    def __init__(self, url: str, data: Any, status: int = 200) -> None:
        self.url, self.data, self.status = url, data, status
        self.content = data if isinstance(data, bytes) else b""  # an image body

    def raise_for_status(self) -> None:
        if self.status >= 400:  # real requests puts the full URL (incl. api_key) in this message
            raise requests.HTTPError(f"{self.status} Server Error for url: {self.url}")

    def json(self) -> Any:
        return self.data


def show(tv_id: int, name: str, seasons: dict[int, int], **extra: Any) -> dict[str, Any]:
    """TMDB details for a fake show; `seasons` = season number → episode count (45 min each)."""
    return {
        "id": tv_id,
        "name": name,
        "original_language": "en",
        "number_of_seasons": len(seasons),
        "episode_run_time": [45],
        "first_air_date": "2010-01-01",
        "genres": [{"name": "Drama"}],
        "created_by": [],
        "networks": [{"name": "Net"}],
        "status": "Ended",
        "number_of_episodes": sum(seasons.values()),
        "seasons": [{"season_number": 0, "episode_count": 1}]
        + [{"season_number": sn, "episode_count": n} for sn, n in seasons.items()],
        "credits": {"cast": []},
        "keywords": {"results": []},
        "content_ratings": {"results": []},
        "poster_path": "/p.jpg",
        **extra,
    }


class FakeTmdb:
    """Stands in for requests.Session (TmdbClient's `session` parameter): `shows` by TV ID, `search`
    results by query (default: every show whose name contains the query), failing paths in `fail`."""

    def __init__(self) -> None:
        self.shows: dict[int, dict[str, Any]] = {}
        self.search: dict[str, list[int]] = {}
        self.fail: set[str] = set()
        self.calls: list[tuple[str, dict[str, Any]]] = []
        self.headers: dict[str, str] = {}
        self.image_calls: list[tuple[str, dict[str, Any]]] = []  # (url, per-request headers)

    def add(self, details: dict[str, Any]) -> dict[str, Any]:
        self.shows[details["id"]] = details
        return details

    def get(
        self,
        url: str,
        params: dict[str, Any] | None = None,
        timeout: float | None = None,
        headers: dict[str, Any] | None = None,
        **_: Any,
    ) -> FakeResponse:
        if url.startswith(IMAGE_HOST):  # posters: no API path, no credential
            self.image_calls.append((url, dict(headers or {})))
            return FakeResponse(url, None, 500) if url in self.fail else FakeResponse(url, POSTER_BYTES)
        params = dict(params or {})
        path = url.split("/3", 1)[1]
        self.calls.append((path, params))
        # like requests' error text: the full URL (with a v3 key); the auth header too, to prove redaction
        full = f"{url}?api_key={params.get('api_key')} {self.headers.get('Authorization', '')}"
        if path in self.fail:
            return FakeResponse(full, None, 500)
        if path == "/search/tv":
            query = params["query"]
            ids = self.search.get(query, [i for i, s in self.shows.items() if query.lower() in s["name"].lower()])
            results = [{k: self.shows[i][k] for k in ("id", "name", "original_language", "first_air_date")} for i in ids]
            return FakeResponse(full, {"results": results, "total_pages": 1})
        parts = path.strip("/").split("/")
        details = self.shows.get(int(parts[1]))
        if details is None:
            return FakeResponse(full, None, 404)
        if len(parts) == 2:
            return FakeResponse(full, details)
        count = next((s["episode_count"] for s in details["seasons"] if s["season_number"] == int(parts[3])), None)
        if count is None:
            return FakeResponse(full, None, 404)
        return FakeResponse(full, {"episodes": [{"runtime": 45}] * count})


# --- shared test helpers (one copy for test_core / test_cli / test_import) ---------------------


def eps(n: int) -> list[dict[str, Any]]:
    """n fetched episodes of 45 minutes each (save_seasons' `episodes` values)."""
    return [{"runtime": 45}] * n


def run_cli(argv: list[str], client: Any, store: Any, answers: str = "") -> tuple[int, str, str]:
    """cli.main with captured streams and `answers` as stdin → (exit status, stdout, stderr)."""
    from tvdash_gen import cli

    out, err = io.StringIO(), io.StringIO()
    status = cli.main(argv, client=client, store=store, out=out, err=err, inp=io.StringIO(answers))
    return status, out.getvalue(), err.getvalue()
