"""A fake TMDB for the generator tests: stands in for requests.Session (TmdbClient's `session`)."""

from typing import Any

import requests

KEY = "dummy-test-key"


class FakeResponse:
    def __init__(self, url: str, data: Any, status: int = 200) -> None:
        self.url, self.data, self.status = url, data, status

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

    def add(self, details: dict[str, Any]) -> dict[str, Any]:
        self.shows[details["id"]] = details
        return details

    def get(self, url: str, params: dict[str, Any] | None = None, timeout: float | None = None, **_: Any) -> FakeResponse:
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
