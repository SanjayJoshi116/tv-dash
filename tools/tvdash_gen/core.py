"""Tk-free core of the CSV generator: TMDB client, CSV store and row helpers.

Shared by the window (`gui.py`) and the command line (`cli.py`), so both write the same rows.
Nothing here touches Tk; the TMDB calls block, so the window runs them in worker threads.
"""

import csv
import os
import re
import shutil
import tempfile
from collections.abc import Callable, Iterable, Iterator, Mapping, Sequence
from concurrent.futures import ThreadPoolExecutor, as_completed
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any, Literal, TextIO

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

BASE_URL = "https://api.themoviedb.org/3"
# The file the dashboard fetches — resolved from the repo (tools/tvdash_gen/core.py → <repo>), not the
# working directory
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CSV_PATH = os.path.join(REPO_ROOT, "public", "tv_series.csv")

# CSV contract with the dashboard (src/utils/parseSeriesCsv.ts) — column order of new files
FIELDNAMES = [
    "TV ID",
    "Name",
    "Language",
    "Seasons",
    "Episode Runtime",
    "First Air Year",
    "Genres",
    "Creators",
    "Networks",
    "Status",
    "Total Episodes",
    "Last Episode Air Date",
    "Popularity",
    "Vote Count",
    "Vote Average",
    "Actors/Actresses",
    "Keywords/Tags",
    "First Air Date",
    "Overview",
    "Tagline",
    "Poster URL",
    "Age Rating",
    "Seasons Watched",
    "Episodes Watched",
    "Total Runtime Watched (min)",
    "Last Watched",
    "Partial Season",
]
# The columns the user's watching fills in; every other column comes from TMDB (new_row).
# Last Watched (0.4.182): the date seasons were last added (YYYY-MM-DD), '' on rows from before it.
# Partial Season (0.4.183): the season in progress, `S3:5/8` (PartialSeason), '' when none.
WATCHED_FIELDS = (
    "Seasons Watched",
    "Episodes Watched",
    "Total Runtime Watched (min)",
    "Last Watched",
    "Partial Season",
)

# The one poster host the dashboard loads from (src/utils/posterUrl.ts, POSTER_HOST)
POSTER_PREFIX = "https://image.tmdb.org/"


# ---------------------------------------------------------------------------------------------
# TMDB
# ---------------------------------------------------------------------------------------------


# TMDB JSON object / one CSV row (DictReader gives str values; new rows mix str and numbers)
Json = dict[str, Any]
Row = dict[str, Any]


class TmdbError(Exception):
    """A TMDB request failed. The message is safe to show: the credential is redacted."""


def redact(text: str, secret: str | None) -> str:
    """Strip the credential from error text — requests' messages include the full request URL (with a
    v3 key), and any message could echo a header: the `api_key=` value and the secret itself go."""
    text = re.sub(r"(api_key=)[^&\s'\"]+", r"\1***", text)
    return text.replace(secret, "***") if secret else text


@dataclass(frozen=True, repr=False)
class Credential:
    """A TMDB credential: a v4 read access token (`token`, sent as `Authorization: Bearer …`, never in a
    URL) or a v3 API key (`key`, the `api_key` query parameter). repr hides the secret."""

    kind: Literal["token", "key"]
    secret: str

    def __repr__(self) -> str:
        return f"Credential({self.kind}, ***)"


# Environment variables, in order of preference: the token wins when both are set
TOKEN_ENV, KEY_ENV = "TMDB_READ_TOKEN", "TMDB_API_KEY"


def read_credential(environ: Mapping[str, str]) -> Credential:
    """The TMDB credential, from the environment only — never hardcode it, it must not land in git history."""
    token, key = environ.get(TOKEN_ENV, "").strip(), environ.get(KEY_ENV, "").strip()
    if token:
        return Credential("token", token)
    if key:
        return Credential("key", key)
    raise SystemExit(f"Set {TOKEN_ENV} (TMDB v4 read access token) or {KEY_ENV} (v3 API key) before running.")


class TmdbClient:
    """HTTP layer. Blocking: the window calls it from worker threads only."""

    def __init__(self, credential: Credential, session: Any = None) -> None:
        """`session`: anything with requests.Session's get() and `headers` — tests pass a fake."""
        self.credential = credential
        if session is None:
            session = requests.Session()
            retry = Retry(total=3, status_forcelist=[429, 500, 502, 503, 504], allowed_methods=["GET"], backoff_factor=2)
            session.mount("https://", HTTPAdapter(max_retries=retry))
            session.headers.update({"User-Agent": "Mozilla/5.0"})
        if self.credential.kind == "token":  # set once, in a header: never part of a URL
            session.headers.update({"Authorization": f"Bearer {self.credential.secret}"})
        self.session = session
        # Query parameters every request carries: the v3 key, or none with a token
        self._auth_params = {"api_key": self.credential.secret} if self.credential.kind == "key" else {}
        # Successful detail responses by TV ID. One request carries credits, keywords and US rating
        # (append_to_response); the save path reuses what the search table already fetched.
        self._details: dict[str, Json] = {}

    def get(self, path: str, **params: Any) -> Json:
        """Every failure leaves as TmdbError with the credential redacted — the one place that rule lives."""
        try:
            # requests URL-encodes params (e.g. a '&' in a search term)
            response = self.session.get(f"{BASE_URL}{path}", params={**self._auth_params, **params}, timeout=10)
            response.raise_for_status()
            return response.json()
        except (requests.exceptions.RequestException, ValueError) as e:  # ValueError: non-JSON body
            # `from None`: the chained exception's traceback would print the URL (with a v3 key)
            raise TmdbError(redact(str(e), self.credential.secret)) from None

    def search(self, name: str, page: int) -> tuple[list[Json], int]:
        data = self.get("/search/tv", query=name, page=page)
        return data.get("results", []), data.get("total_pages", 1)

    def details(self, tv_id: int | str, fresh: bool = False) -> Json:
        """`fresh`: fetch again even if cached (bulk refresh). A fresh response replaces a cached one
        but isn't added: a refresh of every saved show would otherwise keep them all for the session."""
        key = str(tv_id)
        cached = self._details.get(key)
        if cached is not None and not fresh:
            return cached
        result = self.get(f"/tv/{tv_id}", append_to_response="credits,keywords,content_ratings")
        if not fresh or cached is not None:
            self._details[key] = result
        return result

    def poster(self, poster_path: str, size: str = "w92") -> bytes:
        """A poster image (JPEG) from TMDB's image host — the window's search preview. The path comes
        from TMDB details (`/abc.jpg`); anything that would leave image.tmdb.org is refused. No
        credential is sent: the host doesn't need one (the token header is dropped for this call)."""
        url = f"{POSTER_PREFIX}t/p/{size}{poster_path}"
        if not re.fullmatch(r"/[A-Za-z0-9._-]+", poster_path) or not is_allowed_poster_url(url):
            raise TmdbError(f"Not a TMDB poster path: {poster_path!r}")
        try:
            response = self.session.get(url, headers={"Authorization": None}, timeout=10)
            response.raise_for_status()
            return bytes(response.content)
        except requests.exceptions.RequestException as e:
            raise TmdbError(redact(str(e), self.credential.secret)) from None

    def season_episodes(self, tv_id: int | str, season_number: int) -> list[Json]:
        return self.get(f"/tv/{tv_id}/season/{season_number}").get("episodes", [])


def fetch_seasons(client: TmdbClient, tv_id: int | str, seasons: Iterable[int]) -> tuple[dict[int, list[Json]], dict[int, str]]:
    """Episodes per season, fetched in parallel → (episodes, errors by season). A failed season is
    reported in `errors`, never recorded as 0 episodes."""
    episodes: dict[int, list[Json]] = {}
    errors: dict[int, str] = {}
    with ThreadPoolExecutor(max_workers=4) as executor:
        futures = {executor.submit(client.season_episodes, tv_id, sn): sn for sn in seasons}
        for future in as_completed(futures):
            sn = futures[future]
            try:
                episodes[sn] = future.result()
            except TmdbError as e:
                errors[sn] = str(e)
    return episodes, errors


# ---------------------------------------------------------------------------------------------
# Rows
# ---------------------------------------------------------------------------------------------


def names(items: list[Json], limit: int | None = None) -> str:
    return ", ".join(item["name"] for item in items[:limit])


def us_certification(details: Json) -> str:
    for entry in details.get("content_ratings", {}).get("results", []):
        if entry.get("iso_3166_1") == "US":
            return entry.get("rating") or ""
    return ""


def first_runtime(details: Json) -> int | None:
    """First listed episode runtime (minutes), or None."""
    run_times = details.get("episode_run_time") or []
    return run_times[0] if run_times else None


def air_year(item: Json) -> str:
    """Year of first_air_date ('2010-01-01' -> '2010'), or '' — search results and details alike."""
    return (item.get("first_air_date") or "").split("-")[0]


def candidate_label(item: Json) -> str:
    """A search result as the window and the CLI list it: 'Name (2010) — TMDB ID 123'."""
    return f"{item.get('name') or '—'} ({air_year(item) or '—'}) — TMDB ID {item.get('id')}"


# Unknown values are written as '' (not 'N/A') — the dashboard reads blank as unknown
def field(details: Json, key: str) -> Any:
    value = details.get(key)
    return "" if value is None else value


def total_episodes(details: Json) -> Any:
    """The show's episode count: TMDB's number_of_episodes, raised to the sum of its real seasons'
    episode counts (specials left out) when that is larger. TMDB's show-level total can lag a new
    season or simply be wrong (a 1 for a six-episode miniseries), while Episodes Watched counts the
    seasons' episodes — so the total must hold them, or the dashboard flags the row as inconsistent."""
    shown = details.get("number_of_episodes")
    listed = sum(season_episode_count(details, sn) or 0 for sn in tmdb_seasons(details))
    best = max(shown if isinstance(shown, int) else 0, listed)
    return best or field(details, "number_of_episodes")


def new_row(tv_id: int | str, details: Json) -> Row:
    """CSV row for a show not yet in the file (watch-progress columns filled in by the caller)."""
    runtime = first_runtime(details)
    poster_path = details.get("poster_path")
    return {
        "TV ID": tv_id,
        "Name": field(details, "name"),
        "Language": field(details, "original_language"),
        "Seasons": field(details, "number_of_seasons"),
        "Episode Runtime": "" if runtime is None else runtime,
        "First Air Year": air_year(details),
        "Genres": names(details.get("genres", [])),
        "Creators": names(details.get("created_by", [])),
        "Networks": names(details.get("networks", [])),
        "Status": field(details, "status"),
        "Total Episodes": total_episodes(details),
        "Last Episode Air Date": field(details, "last_air_date"),
        "Popularity": field(details, "popularity"),
        "Vote Count": field(details, "vote_count"),
        "Vote Average": field(details, "vote_average"),
        "Actors/Actresses": names(details.get("credits", {}).get("cast", []), limit=5),
        "Keywords/Tags": names(details.get("keywords", {}).get("results", [])),
        "First Air Date": field(details, "first_air_date"),
        "Overview": field(details, "overview"),
        "Tagline": field(details, "tagline"),
        "Poster URL": f"https://image.tmdb.org/t/p/w500{poster_path}" if poster_path else "",
        "Age Rating": us_certification(details),
    }


# Every column new_row() fills from TMDB: all of FIELDNAMES but the TV ID and the watched columns.
# Bulk refresh rewrites only these (tests pin it against FIELDNAMES and new_row).
TMDB_FIELDS = tuple(c for c in FIELDNAMES if c != "TV ID" and c not in WATCHED_FIELDS)

# Catalog columns that change while a show runs (a new season adds episodes). Refreshed from TMDB
# whenever seasons are added to a saved row, or the dashboard flags "episodes watched exceed total
# episodes" once the new season's episodes are counted against the old total.
REFRESHED_ON_UPDATE = ("Seasons", "Total Episodes", "Status", "Last Episode Air Date")


def saved_seasons(row: Row | None) -> set[int]:
    """Season numbers already recorded in a CSV row (None → empty)."""
    raw = (row or {}).get("Seasons Watched", "")
    return {int(s) for s in raw.split(",") if s.strip().isdigit()}


def season_ranges(seasons: Iterable[int]) -> str:
    """[1, 2, 3, 5] → 'S1–S3, S5' (sorted, deduped; consecutive seasons collapse into a range)."""
    ordered = sorted(set(seasons))
    parts: list[str] = []
    i = 0
    while i < len(ordered):
        j = i
        while j + 1 < len(ordered) and ordered[j + 1] == ordered[j] + 1:
            j += 1
        parts.append(f"S{ordered[i]}" if i == j else f"S{ordered[i]}–S{ordered[j]}")
        i = j + 1
    return ", ".join(parts)


def saved_mark(row: Row | None) -> str:
    """The search table's "Saved" cell: '' for a show not in the CSV, else '✓ S1–S3, S5' ('✓' alone
    when no season is recorded yet)."""
    if row is None:
        return ""
    ranges = season_ranges(saved_seasons(row))
    return f"✓ {ranges}" if ranges else "✓"


def tmdb_seasons(details: Json) -> list[int]:
    """The show's real season numbers from its TMDB details (specials, season 0, left out)."""
    return sorted(s["season_number"] for s in details.get("seasons", []) if s.get("season_number", 0) != 0)


def parse_seasons(spec: str) -> list[int]:
    """'1-3,5' → [1, 2, 3, 5] (sorted, deduped). ValueError on anything else (a range must ascend)."""
    seasons: set[int] = set()
    for part in spec.split(","):
        part = part.strip()
        match = re.fullmatch(r"(\d+)(?:\s*-\s*(\d+))?", part)
        if not match:
            raise ValueError(f"not a season or range: {part!r}")
        start = int(match.group(1))
        end = int(match.group(2)) if match.group(2) else start
        if start < 1 or end < start:
            raise ValueError(f"not a season or range: {part!r}")
        seasons.update(range(start, end + 1))
    return sorted(seasons)


def is_allowed_poster_url(url: str) -> bool:
    """The dashboard's poster allow-list (src/utils/posterUrl.ts): https on image.tmdb.org, or blank."""
    return url.strip() == "" or url.startswith(POSTER_PREFIX)


@dataclass(frozen=True)
class SaveOutcome:
    """What save_seasons() wrote: `added` (new row), `updated` (seasons added to a saved row) or
    `unchanged` (every season was already saved)."""

    kind: Literal["added", "updated", "unchanged"]
    seasons: list[int]  # seasons newly recorded
    episodes: int
    runtime_min: int
    missing_columns: list[str]  # FIELDNAMES columns an existing file lacks (added rows only)
    partial: "PartialSeason | None" = None  # the season in progress after the save
    partial_changed: bool = False  # the save set, moved or cleared it


MAX_SEASONS = 1000  # the dashboard's bound on a season number (parseSeriesCsv.ts MAX_SEASONS)


@dataclass(frozen=True)
class PartialSeason:
    """The one season in progress (Partial Season column, 0.4.183): `episodes` watched of it, and the
    season's episode count when TMDB gave it. Written `S3:5/8`, or `S3:5` without a count."""

    season: int
    episodes: int
    total: int | None = None

    def __str__(self) -> str:
        return f"S{self.season}:{self.episodes}" + (f"/{self.total}" if self.total else "")

    @property
    def valid(self) -> bool:
        """Season 1 … MAX_SEASONS, at least one episode and, when the count is known, fewer than all
        (all = a watched season)."""
        return 1 <= self.season <= MAX_SEASONS and self.episodes >= 1 and (self.total is None or self.episodes < self.total)


def parse_partial(text: str | None) -> PartialSeason | None:
    """'S3:5' / 'S3:5/8' → PartialSeason; anything else (blank, malformed, 0 episodes, 8/8) → None —
    the same rule as the dashboard's parser (parseSeriesCsv.ts, kind 'partial')."""
    match = re.fullmatch(r"\s*S([0-9]+):([0-9]+)(?:/([0-9]+))?\s*", text or "", re.IGNORECASE)  # ASCII digits only
    if not match:
        return None
    total = int(match.group(3)) if match.group(3) else None
    partial = PartialSeason(int(match.group(1)), int(match.group(2)), total or None)
    return partial if partial.valid else None


def season_episode_count(details: Json, season: int) -> int | None:
    """A season's episode count from the show's TMDB details (the season list), or None."""
    for s in details.get("seasons", []):
        if s.get("season_number") == season and s.get("episode_count"):
            return int(s["episode_count"])
    return None


def save_seasons(
    store: "CsvStore",
    tv_id: int | str,
    details: Json,
    episodes: Mapping[int, list[Json]],
    keep_position: bool = False,
    today: date | None = None,
    full: Iterable[int] | None = None,
    partial: PartialSeason | None = None,
    clear_partial: bool = False,
) -> SaveOutcome:
    """Record fetched seasons for a show — the one save path of the window and the CLI.
    `episodes`: fetched episodes by season; `full`: the seasons to record as fully watched (default:
    every fetched one — the others were fetched for the season in progress). `partial`: the new season
    in progress (None keeps the saved one, unless `clear_partial`); a season that is (or becomes) fully
    watched clears it.
    Episodes / runtime watched count the in-progress episodes exactly: its first N episodes' runtime
    (an estimate from the episode runtime only when a new one's season wasn't fetched). The saved one
    is only moved or cleared when its season was fetched; otherwise it is kept (`partial_changed` False).
    Re-reads the row first: the file may have changed while fetching (another save of the same
    season, a hand edit), so only seasons the row doesn't have yet are counted — never twice.
    An updated row moves to the end of the file (it was just watched) unless `keep_position`.
    Last Watched = `today` (default: the local date) when seasons are added or the season in progress
    changes; a save that changes nothing keeps the saved date, and a new row with nothing watched
    (CLI `add` without seasons) gets none."""
    last_watched = (today or date.today()).isoformat()
    existing = store.get(tv_id)
    already = saved_seasons(existing)
    full_set = set(episodes) if full is None else set(full) & set(episodes)
    added = sorted(sn for sn in full_set if sn not in already)
    episodes_watched = sum(len(episodes[sn]) for sn in added)
    runtime_min = sum(ep.get("runtime") or 0 for sn in added for ep in episodes[sn])
    seasons_watched = ",".join(str(s) for s in sorted(already | set(added)))

    def partial_runtime(p: PartialSeason) -> int:
        if p.season in episodes:
            return sum(ep.get("runtime") or 0 for ep in episodes[p.season][: p.episodes])
        return p.episodes * (first_runtime(details) or 0)

    old_partial = parse_partial((existing or {}).get("Partial Season"))
    target = None if clear_partial else old_partial
    if partial is not None:  # a new one: its count from the fetched season, else the season list
        fetched = len(episodes[partial.season]) if partial.season in episodes else None
        total = fetched or season_episode_count(details, partial.season) or partial.total
        target = PartialSeason(partial.season, partial.episodes, total)
        if not target.valid:
            raise ValueError(f"{target}: episodes in progress must be at least 1 and fewer than the season has")
    if target is not None and (target.season in already or target.season in added):
        target = None  # fully watched now: nothing in progress
    if target != old_partial and old_partial is not None and old_partial.season not in episodes:
        # Its exact runtime was added when it was saved and can only be taken back exactly from its
        # fetched season: without it, keep the saved one (an estimate would drift the total for good)
        target = old_partial
    partial_changed = target != old_partial
    if partial_changed:
        if old_partial is not None:
            episodes_watched -= old_partial.episodes
            runtime_min -= partial_runtime(old_partial)
        if target is not None:
            episodes_watched += target.episodes
            runtime_min += partial_runtime(target)
    partial_text = "" if target is None else str(target)
    if existing is not None:
        if not added and not partial_changed:
            return SaveOutcome("unchanged", [], 0, 0, [], target, False)
        updated = dict(existing)
        fresh = new_row(tv_id, details)
        for col in REFRESHED_ON_UPDATE:
            if col in updated and fresh[col] != "":  # TMDB sent nothing -> keep what's saved
                updated[col] = fresh[col]
        updated["Episodes Watched"] = int(existing.get("Episodes Watched") or 0) + episodes_watched
        updated["Total Runtime Watched (min)"] = int(existing.get("Total Runtime Watched (min)") or 0) + runtime_min
        updated["Seasons Watched"] = seasons_watched
        updated["Last Watched"] = last_watched
        updated["Partial Season"] = partial_text
        store.update(tv_id, updated, move_to_end=not keep_position)
        return SaveOutcome("updated", added, episodes_watched, runtime_min, [], target, partial_changed)
    # From the full details (the window's table cells may still show a placeholder)
    missing = store.append(
        {
            **new_row(tv_id, details),
            "Seasons Watched": seasons_watched,
            "Episodes Watched": episodes_watched,
            "Total Runtime Watched (min)": runtime_min,
            "Last Watched": last_watched if added or partial_changed else "",
            "Partial Season": partial_text,
        }
    )
    return SaveOutcome("added", added, episodes_watched, runtime_min, missing, target, partial_changed)


# ---------------------------------------------------------------------------------------------
# Bulk refresh
# ---------------------------------------------------------------------------------------------


@dataclass(frozen=True)
class RefreshResult:
    """What apply_refresh() changed. Names are the rows' saved names (what the user knows them by)."""

    total: int  # shows refreshed (fetched or failed)
    changed: list[str]  # rows with at least one TMDB field changed
    status_changes: list[tuple[str, str, str]]  # (name, old status, new status)
    new_episodes: list[tuple[str, int, int]]  # (name, old total episodes, new total episodes)
    failed: list[tuple[str, str]]  # (name, error) — rows left unchanged


def row_id(row: Row) -> str:
    """A row's TV ID as every lookup compares it: the cell, trimmed (a hand-edited ' 1399' is 1399)."""
    return (row.get("TV ID") or "").strip()


def refreshable_ids(rows: Iterable[Row]) -> list[str]:
    """TV IDs of the rows a refresh can fetch (a positive integer; a duplicate fetched once), in file order."""
    ids = (row_id(row) for row in rows)
    return list(dict.fromkeys(t for t in ids if t.isdigit() and int(t) > 0))


def fetch_all_details(
    client: TmdbClient,
    tv_ids: Sequence[str],
    on_progress: Callable[[int, int], None] | None = None,
    cancelled: Callable[[], bool] = lambda: False,
) -> tuple[dict[str, Json], dict[str, str]] | None:
    """Fresh TMDB details for every ID, in parallel → (details by ID, errors by ID), or None once
    `cancelled()` turns true (fetches not started yet are skipped). Blocking — the window runs it in a
    worker; `on_progress(done, total)` is called from that worker thread."""
    details: dict[str, Json] = {}
    errors: dict[str, str] = {}

    def fetch(tv_id: str) -> Json | None:
        return None if cancelled() else client.details(tv_id, fresh=True)

    with ThreadPoolExecutor(max_workers=6) as executor:
        futures = {executor.submit(fetch, tv_id): tv_id for tv_id in tv_ids}
        for done, future in enumerate(as_completed(futures), 1):
            tv_id = futures[future]
            try:
                result = future.result()
            except TmdbError as e:
                errors[tv_id] = str(e)
            else:
                if result is not None:
                    details[tv_id] = result
            if on_progress:
                on_progress(done, len(tv_ids))
    return None if cancelled() else (details, errors)


def _int_or_none(value: Any) -> int | None:
    try:
        return int(str(value).strip())
    except ValueError:
        return None


# TMDB columns that change on almost every fetch: written only along with another changed TMDB field of
# the row, never a reason to count it as updated (else every refresh rewrites + backs up the whole file)
RIDE_ALONG_FIELDS = frozenset({"Popularity", "Vote Count"})


def apply_refresh(store: "CsvStore", details: Mapping[str, Json], errors: Mapping[str, str]) -> RefreshResult:
    """Write fetched details into the CSV: TMDB_FIELDS only, never the watched columns or the row order,
    one atomic write (none when nothing changed). Re-reads the file first, so a save made while the
    details were fetching is kept. A blank from TMDB keeps the saved value. A row whose only changes
    are RIDE_ALONG_FIELDS is left as is."""
    _, rows = store.load()
    names_by_id = {row_id(row): row.get("Name") or row_id(row) for row in rows}
    updates: dict[str, dict[str, Any]] = {}
    changed: list[str] = []
    status_changes: list[tuple[str, str, str]] = []
    new_episodes: list[tuple[str, int, int]] = []
    for row in rows:
        tv_id = row_id(row)
        if tv_id not in details or tv_id in updates:
            continue
        fresh = new_row(tv_id, details[tv_id])
        fields = {
            col: fresh[col]
            for col in TMDB_FIELDS
            if col in row and fresh[col] != "" and str(fresh[col]) != (row[col] or "")  # blank from TMDB: keep
        }
        if not fields.keys() - RIDE_ALONG_FIELDS:
            continue  # nothing but the ever-drifting counts: no write, no backup
        updates[tv_id] = fields
        name = row.get("Name") or tv_id
        changed.append(name)
        if "Status" in fields:
            status_changes.append((name, row.get("Status") or "", str(fields["Status"])))
        old_total, new_total = _int_or_none(row.get("Total Episodes")), _int_or_none(fields.get("Total Episodes"))
        if old_total is not None and new_total is not None and new_total > old_total:
            new_episodes.append((name, old_total, new_total))
    if updates:
        store.update_fields(updates)
    failed = [(names_by_id.get(tv_id, tv_id), error) for tv_id, error in errors.items()]
    return RefreshResult(len(details) + len(errors), changed, status_changes, new_episodes, failed)


def missing_columns_note(columns: Iterable[str]) -> str:
    """The front ends' message for columns an existing CSV lacks (their values aren't saved)."""
    return "tv_series.csv has no column for: " + ", ".join(columns)


def refresh_summary(result: RefreshResult) -> str:
    """'12 of 40 shows updated: 3 changed status (2 now Ended), 5 have new episodes.' + failures."""
    if result.changed:
        parts = []
        if result.status_changes:
            ended = sum(1 for _, _, new in result.status_changes if new == "Ended")
            parts.append(f"{len(result.status_changes)} changed status" + (f" ({ended} now Ended)" if ended else ""))
        if result.new_episodes:
            parts.append(f"{len(result.new_episodes)} have new episodes")
        text = f"{len(result.changed)} of {result.total} shows updated" + (": " + ", ".join(parts) if parts else "") + "."
    else:
        text = f"Everything is up to date ({result.total} shows)." if not result.failed else "Nothing changed."
    lines = [text]
    lines += [f"{name}: {old or '—'} → {new}" for name, old, new in result.status_changes]
    lines += [f"{name}: {old} → {new} episodes" for name, old, new in result.new_episodes]
    if result.failed:
        lines.append(f"{len(result.failed)} could not be fetched and were left unchanged:")
        lines += [f"{name}: {error}" for name, error in result.failed]
    return "\n".join(lines)


# ---------------------------------------------------------------------------------------------
# CSV
# ---------------------------------------------------------------------------------------------


def upgraded_header(header: Sequence[str]) -> list[str]:
    """The header to write: FIELDNAMES when the file's header is a prefix of it (a file from before the
    newest columns, e.g. Last Watched — they are added, empty on old rows), else the header as is (an
    older or hand-edited layout keeps its columns)."""
    header = list(header)
    return list(FIELDNAMES) if header == FIELDNAMES[: len(header)] else header


class BackupError(OSError):
    """The current CSV couldn't be backed up, so nothing was saved."""


BACKUPS_KEPT = 10  # newest backups kept in <csv folder>/backups/; older ones are deleted
BACKUP_STAMP = "%Y%m%d-%H%M%S-%f"  # tv_series-<stamp>.csv: sortable, unique per save


class CsvStore:
    """The dashboard CSV. One thread at a time (the window's main thread; small file, fast I/O).
    Every write first copies the current file to `backups/tv_series-<timestamp>.csv` next to it
    (newest BACKUPS_KEPT kept), so a wrong save can be undone (`undo()`)."""

    def __init__(self, path: str = CSV_PATH, keep: int = BACKUPS_KEPT) -> None:
        self.path = path
        self.keep = keep
        self.backup_dir = os.path.join(os.path.dirname(path) or ".", "backups")
        self._batch = False  # inside batch(): writes share one backup
        self._batch_backed_up = False  # that backup is made (lazily, before the batch's first write)

    @contextmanager
    def batch(self) -> Iterator[None]:
        """Several writes as one undo step (an import): one backup before the first write inside, none
        per write — and none at all when nothing is written (an Undo then still restores the last real
        save). A failed backup raises BackupError at that first write, before anything is written.
        Nested batches join the outer one."""
        if self._batch:
            yield
            return
        self._batch, self._batch_backed_up = True, False
        try:
            yield
        finally:
            self._batch = self._batch_backed_up = False  # writes after the batch back up again

    # --- backups ----------------------------------------------------------------------------

    def backups(self) -> list[str]:
        """Backup file paths, oldest first (the timestamp in the name sorts by time). Only names this
        store writes (`<stem>-<BACKUP_STAMP><ext>`): a hand-made `tv_series-old.csv` would sort as the
        newest and be what undo() restores."""
        try:
            names = os.listdir(self.backup_dir)
        except FileNotFoundError:
            return []
        return [os.path.join(self.backup_dir, n) for n in sorted(names) if self._backup_time(n) is not None]

    def _backup_time(self, name: str) -> datetime | None:
        stem, ext = os.path.splitext(os.path.basename(self.path))
        if not (name.startswith(f"{stem}-") and name.endswith(ext)):
            return None
        try:
            return datetime.strptime(name[len(stem) + 1 : len(name) - len(ext)], BACKUP_STAMP)
        except ValueError:
            return None

    def backup(self) -> str | None:
        """Copy the current CSV into the backups folder and prune it → the backup's path (None: no
        CSV yet). Raises BackupError when the copy fails — callers then don't write."""
        if not os.path.exists(self.path):
            return None
        stem, ext = os.path.splitext(os.path.basename(self.path))
        try:
            os.makedirs(self.backup_dir, exist_ok=True)

            # Name = the time, so names sort oldest → newest; a name already taken (two saves within the
            # clock's resolution, or the clock went back) moves on to the next free microsecond after
            # the newest backup, so the order still holds
            def name(when: datetime) -> str:
                return os.path.join(self.backup_dir, f"{stem}-{when:{BACKUP_STAMP}}{ext}")

            when = datetime.now()
            existing = self.backups()
            last = self._backup_time(os.path.basename(existing[-1])) if existing else None
            if last is not None:
                when = max(when, last + timedelta(microseconds=1))
            target = name(when)
            while os.path.exists(target):
                when += timedelta(microseconds=1)
                target = name(when)
            shutil.copy2(self.path, target)
        except OSError as e:
            raise BackupError(f"Could not back up {os.path.basename(self.path)} before saving, so nothing was saved: {e}") from e
        for old in self.backups()[: -self.keep] if self.keep > 0 else []:
            try:
                os.remove(old)
            except OSError:
                pass  # pruning is best effort; the save itself is safe
        return target

    def undo(self) -> str | None:
        """Restore the newest backup → its path, or None when there is none. The current file is
        backed up first, so an undo can itself be undone; the restored backup is removed (it is now
        the live file)."""
        existing = self.backups()
        if not existing:
            return None
        newest = existing[-1]
        # Read before the write's backup(): its pruning could remove `newest`. newline="": byte-exact
        with open(newest, encoding="utf-8", newline="") as file:
            text = file.read()

        def write(file: TextIO) -> None:
            file.write(text)

        self._write_atomically(write)
        try:
            os.remove(newest)
        except OSError:
            pass
        return newest

    def load(self) -> tuple[Sequence[str] | None, list[Row]]:
        """(fieldnames, rows) of the existing CSV, or (None, []) if there is none.
        utf-8-sig: a file re-saved by Excel ("CSV UTF-8") starts with a BOM, which would otherwise
        turn the first header into '﻿TV ID' — every lookup would miss and saves would duplicate rows."""
        try:
            # newline="": the csv module handles line breaks itself, so ones inside quoted fields survive
            with open(self.path, encoding="utf-8-sig", newline="") as file:
                reader = csv.DictReader(file)
                return reader.fieldnames, list(reader)
        except FileNotFoundError:
            return None, []

    def get(self, tv_id: int | str) -> Row | None:
        _, rows = self.load()
        key = str(tv_id).strip()
        return next((row for row in rows if row_id(row) == key), None)

    def update(self, tv_id: int | str, updated_row: Row, move_to_end: bool = True) -> None:
        """Replace the show's row. `move_to_end` (default): the row becomes the last one — row order is
        the watch history, so a show watched again must reach "Recently Watched". False keeps its place
        (metadata-only fixes, bulk refresh). Other rows keep their order either way."""
        fieldnames, rows = self.load()
        if fieldnames is None:
            return
        key = str(tv_id).strip()
        if move_to_end:
            others = [row for row in rows if row_id(row) != key]
            rows = others + [updated_row] if len(others) < len(rows) else rows
        else:
            rows = [updated_row if row_id(row) == key else row for row in rows]

        self._write_rows(upgraded_header(fieldnames), rows)

    def update_fields(self, updates: Mapping[str, Mapping[str, Any]]) -> None:
        """Set columns of several rows (by TV ID) in one atomic write. Rows keep their order; a column
        the file lacks is skipped."""
        header, rows = self.load()
        if header is None:
            return
        fieldnames = upgraded_header(header)
        merged: list[Row] = []
        for row in rows:
            fields = updates.get(row_id(row))
            merged.append({**row, **{k: v for k, v in fields.items() if k in fieldnames}} if fields else row)
        self._write_rows(fieldnames, merged)

    def _write_rows(self, fieldnames: Sequence[str], rows: list[Row]) -> None:
        # extrasaction="ignore": a hand-edited row with too many fields comes back from DictReader with
        # a None key — dropped here (the dashboard skips that row anyway) rather than aborting the write.
        def write(file: TextIO) -> None:
            writer = csv.DictWriter(file, fieldnames=fieldnames, restval="", extrasaction="ignore")
            writer.writeheader()
            writer.writerows(rows)

        self._write_atomically(write)

    def _write_atomically(self, write: Callable[[TextIO], None]) -> None:
        """Every write: a temp file in the same directory, then swap it in — a failure mid-write (disk,
        a bad row, the file locked by Excel) leaves the original CSV untouched instead of truncated.
        The current file is backed up first (once per batch(), at its first write); if that fails nothing is
        written (BackupError)."""
        directory = os.path.dirname(self.path) or "."
        os.makedirs(directory, exist_ok=True)
        if not self._batch_backed_up:
            self.backup()
            self._batch_backed_up = self._batch  # inside a batch: the one backup is made
        fd, tmp_path = tempfile.mkstemp(dir=directory, prefix=".tv_series-", suffix=".csv.tmp")
        try:
            with os.fdopen(fd, mode="w", newline="", encoding="utf-8") as file:
                write(file)
            os.replace(tmp_path, self.path)
        except BaseException:
            try:
                os.remove(tmp_path)
            except OSError:
                pass
            raise

    def append(self, row: Row) -> list[str]:
        """Append a row; returns FIELDNAMES columns the existing file lacks (their values are dropped).
        Follows the existing file's header (an older or hand-edited file may differ from FIELDNAMES)
        so values land under the right columns; FIELDNAMES only for a new file. A file written before
        the newest columns (its header a prefix of FIELDNAMES) is rewritten once with the full header."""
        header, rows = self.load()
        if header and list(header) != upgraded_header(header):
            self._write_rows(FIELDNAMES, [*rows, row])
            return []
        # The existing text is copied as is (newline="" keeps its line endings), then the row is added —
        # through the temp file, like update(), so a failed append can't leave a half-written row.
        try:
            with open(self.path, encoding="utf-8-sig", newline="") as file:
                existing = file.read()
        except FileNotFoundError:
            existing = ""

        def write(file: TextIO) -> None:
            file.write(existing)
            writer = csv.DictWriter(file, fieldnames=header or FIELDNAMES, restval="", extrasaction="ignore")
            if not header:
                writer.writeheader()
            writer.writerow(row)

        self._write_atomically(write)
        return [c for c in FIELDNAMES if c not in header] if header else []
