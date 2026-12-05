"""Import viewing history from another tracker (Trakt, TV Time, Netflix) — no Tk.

    events = parse_export("netflix", text)       # → WatchEvents (+ problems: lines that didn't parse)
    shows = group_shows(events.events)           # → one ImportShow per show, oldest watched first
    plan = match_shows(client, shows)            # → certain / review / unmatched per show (TMDB search)
    ... the user reviews: Planned.choose(tv_id) / .skip() ...
    prepared = prepare_import(client, plan)      # network: details + the watched seasons (worker)
    result = write_import(store, prepared)       # one backup, then the rows (main thread)

Formats (exports change; a line that doesn't parse is reported, never fatal):
- Netflix viewing history CSV (`NetflixViewingHistory.csv`: Account → a profile → Viewing activity →
  Download all): `Title,Date`, newest first; Title = `Show: Season 2: Episode name` (also Series /
  Part / Volume / Book / Chapter N, and `Limited Series` = season 1); Date `1/20/23`, `1/20/2023`,
  day-first `20/01/23` (detected per file: a first number above 12) or `2023-01-20`. No episode
  numbers: distinct episode names are counted instead. The full data download (`ViewingActivity.csv`:
  every profile, `Start Time`) is refused with a pointer to the history file.
- Trakt history JSON: a list of `{watched_at, type: "episode", show: {title, year, ids: {tmdb}},
  episode: {season, number}}`, newest first — the TMDB ID is used directly (no search); watched_at
  (UTC) counts on the local date.

Every parser returns its events oldest watched first (the exports' own order reversed where it is
newest first), which group_shows relies on to break same-day ties.
- TV Time CSV (assumed, matched by header name): a show column (`tv_show_name`, `series_name`, `show`…),
  a season column (`episode_season_number`, `season`…), optionally episode (`episode_number`…) and date
  (`created_at`, `watched_at`…) columns.
"""

import csv
import io
import json
import re
from collections.abc import Callable, Iterable, Mapping, Sequence
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from datetime import UTC, date, datetime
from typing import Any, Literal, get_args

from .core import (
    CsvStore,
    Json,
    PartialSeason,
    TmdbClient,
    TmdbError,
    air_year,
    fetch_seasons,
    save_seasons,
    season_episode_count,
    tmdb_seasons,
)

Format = Literal["trakt", "tvtime", "netflix"]
FORMATS: tuple[Format, ...] = get_args(Format)
REVIEW_CANDIDATES = 5  # search results offered when a title isn't certain


@dataclass(frozen=True)
class WatchEvent:
    """One watched episode from an export. `episode`: its number, or its name (Netflix), or None."""

    title: str
    season: int
    episode: int | str | None = None
    watched_at: date | None = None
    year: int | None = None
    tmdb_id: int | None = None


@dataclass
class Parsed:
    events: list[WatchEvent]
    problems: list[str]  # "line 12: not an episode (…)" — skipped, reported


# --- parsers --------------------------------------------------------------------------------

_NETFLIX_TITLE = re.compile(
    r"^(?P<show>.+?): (?:(?:Season|Series|Part|Volume|Book|Chapter) (?P<n>[0-9]+)|(?P<limited>Limited Series|Miniseries))"
    r"(?:: (?P<ep>.+))?$",
    re.IGNORECASE,
)


def _parse_instant(text: str) -> datetime | None:
    """An ISO timestamp (Trakt, TV Time: 2023-01-20T21:04:00.000Z / 2023-01-20 21:04:00), or None."""
    try:
        return datetime.fromisoformat(text.strip().replace("Z", "+00:00"))
    except ValueError:
        return None


def _local_date(instant: datetime) -> date:
    """The day it was on this computer: a UTC timestamp at 23:30 is the next day east of UTC."""
    return (instant.astimezone() if instant.tzinfo else instant).date()


def _parse_date(text: str, day_first: bool = False) -> date | None:
    text = text.strip()
    slash = ("%d/%m/%y", "%d/%m/%Y") if day_first else ("%m/%d/%y", "%m/%d/%Y")
    for fmt in ("%Y-%m-%d", *slash, "%d.%m.%Y", "%d.%m.%y"):
        try:
            return datetime.strptime(text[:10] if fmt == "%Y-%m-%d" else text, fmt).date()
        except ValueError:
            continue
    instant = _parse_instant(text)
    return _local_date(instant) if instant else None


def _day_first(texts: Iterable[str]) -> bool:
    """A file of a/b/yy dates is day-first when any first number is above 12 (a UK / EU account)."""
    for text in texts:
        first = text.strip().split("/", 1)[0]
        if "/" in text and first.isdigit() and int(first) > 12:
            return True
    return False


def _csv_rows(text: str) -> tuple[list[str], list[dict[str, str]]]:
    reader = csv.DictReader(io.StringIO(text.lstrip("﻿"), newline=""))
    rows = [{(k or "").strip().lower(): (v or "").strip() for k, v in row.items() if k is not None} for row in reader]
    return [h.strip().lower() for h in reader.fieldnames or []], rows


def parse_netflix(text: str) -> Parsed:
    header, rows = _csv_rows(text)
    if "start time" in header or "profile name" in header:
        raise ValueError(
            "this is Netflix's full data download (ViewingActivity.csv, every profile) — export "
            "NetflixViewingHistory.csv instead: Account → a profile → Viewing activity → Download all"
        )
    if "title" not in header:
        raise ValueError("not a Netflix viewing history CSV (no Title column)")
    day_first = _day_first(row.get("date", "") for row in rows)
    events: list[WatchEvent] = []
    problems: list[str] = []
    for line, row in reversed(list(enumerate(rows, 2))):  # newest first in the file
        match = _NETFLIX_TITLE.match(row.get("title", ""))
        if not match:
            problems.append(f"line {line}: not an episode ({row.get('title', '')!r})")
            continue
        season = 1 if match.group("limited") else int(match.group("n"))
        events.append(
            WatchEvent(
                match.group("show").strip(),
                season,
                (match.group("ep") or "").strip() or None,
                _parse_date(row.get("date", ""), day_first),
            )
        )
    return Parsed(events, sorted(problems, key=_line_number))


def _line_number(problem: str) -> int:
    """'line 12: …' / 'entry 3: …' → 12 / 3: problems listed in file order whatever order they were found in."""
    head = problem.split(":", 1)[0].rsplit(" ", 1)[-1]
    return int(head) if head.isdigit() else 0


def parse_trakt(text: str) -> Parsed:
    try:
        items = json.loads(text)
    except json.JSONDecodeError as e:
        raise ValueError(f"not a Trakt history JSON ({e.msg})") from None
    if not isinstance(items, list):
        raise ValueError("not a Trakt history JSON (expected a list)")
    events: list[tuple[datetime | None, WatchEvent]] = []
    problems: list[str] = []
    for i, item in reversed(list(enumerate(items, 1))):  # newest first in the file
        if not isinstance(item, dict) or item.get("type", "episode") != "episode":
            continue  # movies and other entries: not for a TV list
        show = item.get("show") or {}
        episode = item.get("episode") or {}
        title = str(show.get("title") or "").strip()
        season = episode.get("season")
        if not title or not isinstance(season, int) or season < 1:
            problems.append(f"entry {i}: no show title or season (specials are skipped)")
            continue
        tmdb = (show.get("ids") or {}).get("tmdb")
        number = episode.get("number")
        instant = _parse_instant(str(item.get("watched_at") or ""))
        event = WatchEvent(
            title,
            season,
            number if isinstance(number, int) else None,
            _local_date(instant) if instant else None,
            show.get("year") if isinstance(show.get("year"), int) else None,
            tmdb if isinstance(tmdb, int) and tmdb > 0 else None,
        )
        events.append((instant, event))
    if all(instant is not None for instant, _ in events):  # full timestamps: exact order, ties kept
        events.sort(key=lambda pair: _aware(pair[0]))
    return Parsed([event for _, event in events], sorted(problems, key=_line_number))


def _aware(instant: datetime | None) -> datetime:
    """Comparable timestamps: a naive one is taken as UTC (Trakt's are all UTC)."""
    if instant is None:
        return datetime.min.replace(tzinfo=UTC)
    return instant if instant.tzinfo else instant.replace(tzinfo=UTC)


_TVTIME_COLUMNS = {
    "show": ("tv_show_name", "series_name", "show_name", "show", "series", "title"),
    "season": ("episode_season_number", "season_number", "season"),
    "episode": ("episode_number", "number", "episode"),
    "date": ("created_at", "watched_at", "seen_at", "date", "updated_at"),
}


def parse_tvtime(text: str) -> Parsed:
    header, rows = _csv_rows(text)
    cols = {key: next((c for c in names if c in header), None) for key, names in _TVTIME_COLUMNS.items()}
    show_col, season_col = cols["show"], cols["season"]
    if show_col is None or season_col is None:
        raise ValueError("not a TV Time export CSV (needs a show name and a season number column)")
    events: list[WatchEvent] = []
    problems: list[str] = []
    for line, row in enumerate(rows, 2):
        title = row.get(show_col, "")
        season_text = row.get(season_col, "")
        if not title or not season_text.isdigit() or int(season_text) < 1:
            problems.append(f"line {line}: no show name or season")
            continue
        ep_text = row.get(cols["episode"] or "", "")
        events.append(
            WatchEvent(
                title,
                int(season_text),
                int(ep_text) if ep_text.isdigit() else None,
                _parse_date(row.get(cols["date"] or "", "")),
            )
        )
    return Parsed(events, problems)


PARSERS: Mapping[Format, Callable[[str], Parsed]] = {"trakt": parse_trakt, "tvtime": parse_tvtime, "netflix": parse_netflix}


def detect_format(text: str) -> Format:
    """The window's guess (the CLI takes --from): JSON → Trakt, a CSV with Title + Date → Netflix
    (Title + Start Time too: Netflix's full data download, which parse_netflix refuses with a pointer to
    the history file), any other CSV → TV Time (parse_export then says if it isn't)."""
    if text.lstrip("﻿ \t\r\n").startswith(("[", "{")):
        return "trakt"
    header, _ = _csv_rows(text.split("\n", 1)[0])
    netflix = "title" in header and ("date" in header or "start time" in header)
    return "netflix" if netflix else "tvtime"


def parse_export(fmt: str, text: str) -> Parsed:
    """ValueError when the file isn't that format at all; per-line problems are in `problems`."""
    for name, parse in PARSERS.items():
        if name == fmt:
            return parse(text)
    raise ValueError(f"unknown format {fmt!r} (use one of: {', '.join(FORMATS)})")


# --- grouping -------------------------------------------------------------------------------


@dataclass
class ImportShow:
    """One show's imported history. `episodes`: distinct episodes seen per season."""

    title: str
    year: int | None
    tmdb_id: int | None
    episodes: dict[int, set[int | str]] = field(default_factory=dict)
    seasons: set[int] = field(default_factory=set)
    last_watched: date | None = None
    latest_season: int | None = None  # the season of the most recent event
    order: int = 0  # position of its most recent event (events are oldest first): ties and undated shows


def group_shows(events: Iterable[WatchEvent]) -> list[ImportShow]:
    """One entry per show (by TMDB ID, else title + year), oldest watched first — so the last one
    written is the most recently watched, like the CSV's row order. `events` must be oldest first (every
    parser returns them so): a later event wins a same-day tie, for the latest season and for the
    order of shows watched on one day. Undated shows come first, in watch order."""
    shows: dict[tuple[Any, ...], ImportShow] = {}
    for i, ev in enumerate(events):
        key: tuple[Any, ...] = ("id", ev.tmdb_id) if ev.tmdb_id else ("title", ev.title.casefold(), ev.year)
        show = shows.get(key)
        if show is None:
            show = shows[key] = ImportShow(ev.title, ev.year, ev.tmdb_id)
        show.order = i
        show.seasons.add(ev.season)
        if ev.episode is not None:
            show.episodes.setdefault(ev.season, set()).add(ev.episode)
        newer = ev.watched_at is not None and (show.last_watched is None or ev.watched_at >= show.last_watched)
        if newer or show.latest_season is None:
            show.latest_season = ev.season
        if newer:
            show.last_watched = ev.watched_at
    return sorted(shows.values(), key=lambda s: (s.last_watched is not None, s.last_watched or date.min, s.order))


# --- matching -------------------------------------------------------------------------------

Status = Literal["certain", "review", "unmatched"]


@dataclass
class Planned:
    """A show and its TMDB match. `tv_id`: the chosen show (certain, or picked in review); None = skip."""

    show: ImportShow
    status: Status
    candidates: list[Json] = field(default_factory=list)  # search results (review)
    tv_id: str | None = None

    def choose(self, tv_id: int | str) -> None:
        self.tv_id = str(tv_id)

    def skip(self) -> None:
        self.tv_id = None

    @property
    def picked(self) -> Json | None:
        """The chosen search result (None: skipped, or a TMDB ID not among the candidates)."""
        return next((c for c in self.candidates if str(c.get("id")) == self.tv_id), None)

    @property
    def label(self) -> str:
        return f"{self.show.title}" + (f" ({self.show.year})" if self.show.year else "")


def match_show(client: TmdbClient, show: ImportShow) -> Planned:
    """Certain: a TMDB ID in the export, a single search result, or one exact-name result (whose air
    year agrees when the export has a year). Anything else goes to review with the top results."""
    if show.tmdb_id:
        return Planned(show, "certain", tv_id=str(show.tmdb_id))
    results = [r for r in client.search(show.title, 1)[0] if r.get("id") is not None]
    if not results:
        return Planned(show, "unmatched")
    if len(results) == 1:
        return Planned(show, "certain", results[:1], str(results[0]["id"]))
    exact = [r for r in results if str(r.get("name") or "").casefold() == show.title.casefold()]
    if show.year is not None:
        exact = [r for r in exact if air_year(r) == str(show.year)]
    if len(exact) == 1:
        return Planned(show, "certain", exact, str(exact[0]["id"]))
    return Planned(show, "review", results[:REVIEW_CANDIDATES])


def match_shows(
    client: TmdbClient, shows: Sequence[ImportShow], on_progress: Callable[[int, int], None] | None = None
) -> list[Planned]:
    """Every show matched (searches in parallel), in the shows' order. A failed search → unmatched."""

    def one(show: ImportShow) -> Planned:
        try:
            return match_show(client, show)
        except TmdbError:
            return Planned(show, "unmatched")

    with ThreadPoolExecutor(max_workers=4) as executor:
        plan = []
        for done, planned in enumerate(executor.map(one, shows), 1):
            plan.append(planned)
            if on_progress:
                on_progress(done, len(shows))
    return plan


# --- prepare + write ------------------------------------------------------------------------


@dataclass
class Prepared:
    """What to save for one chosen show: fetched details and seasons; `error` when it can't be saved."""

    planned: Planned
    details: Json = field(default_factory=dict)
    episodes: dict[int, list[Json]] = field(default_factory=dict)
    full: list[int] = field(default_factory=list)
    partial: PartialSeason | None = None
    error: str = ""


def plan_seasons(show: ImportShow, details: Json) -> tuple[list[int], PartialSeason | None]:
    """(fully watched seasons, season in progress). Every season with an imported episode counts as
    watched, except the most recent one when fewer of its episodes were seen than it has (known
    count, episodes identified): that one is in progress. Seasons TMDB doesn't list are dropped."""
    known = set(tmdb_seasons(details))
    seasons = sorted(sn for sn in show.seasons if not known or sn in known)
    latest = show.latest_season
    if latest in seasons:
        seen = len(show.episodes.get(latest, ()))
        count = season_episode_count(details, latest)
        if seen and count and seen < count:
            return [sn for sn in seasons if sn != latest], PartialSeason(latest, seen, count)
    return seasons, None


# Shows fetched at once; each also fetches its seasons in parallel (fetch_seasons): 2 × 4 stays within
# urllib3's default connection pool of 10
PREPARE_WORKERS = 2


def _prepare_one(client: TmdbClient, planned: Planned) -> Prepared:
    tv_id = str(planned.tv_id)
    try:
        details = client.details(tv_id)
        full, partial = plan_seasons(planned.show, details)
        to_fetch = sorted(set(full) | ({partial.season} if partial else set()))
        episodes, errors = fetch_seasons(client, tv_id, to_fetch)
    except TmdbError as e:
        return Prepared(planned, error=str(e))
    if errors:
        failed = sorted(errors)
        return Prepared(planned, error=f"season(s) {failed} failed to fetch: {errors[failed[0]]}")
    return Prepared(planned, details, episodes, full, partial)


def prepare_import(client: TmdbClient, plan: Sequence[Planned]) -> list[Prepared]:
    """Network only (blocking — the window runs it in a worker): details + seasons of every chosen show,
    a few shows at a time; results in plan order."""
    chosen = [p for p in plan if p.tv_id is not None]
    with ThreadPoolExecutor(max_workers=PREPARE_WORKERS) as pool:
        return list(pool.map(lambda p: _prepare_one(client, p), chosen))


@dataclass
class ImportResult:
    added: list[str]  # names
    updated: list[str]
    unchanged: list[str]
    failed: list[tuple[str, str]]  # (label, error) — nothing written for them
    skipped: list[str]  # labels left out in review / unmatched


def write_import(store: CsvStore, prepared: Sequence[Prepared], plan: Sequence[Planned] = ()) -> ImportResult:
    """Save every prepared show in order (oldest first, so the newest ends last) through
    `save_seasons` — merged into a saved row, never a second one — inside one store batch: one
    backup first (at the first write), so Undo restores the CSV from before the whole import. Last
    Watched = the show's last imported date (today when the export has none) — unless the saved row
    has a later one: then that date stays and so does the row's place (older history never makes a
    show look just watched)."""
    result = ImportResult([], [], [], [], [p.label for p in plan if p.tv_id is None])
    with store.batch():
        for item in prepared:
            label = item.planned.label
            if item.error:
                result.failed.append((label, item.error))
                continue
            name = str(item.details.get("name") or label)
            tv_id = str(item.planned.tv_id)
            imported = item.planned.show.last_watched
            saved = _saved_date(store.get(tv_id))
            older = saved is not None and (imported is None or imported <= saved)
            outcome = save_seasons(
                store,
                tv_id,
                item.details,
                item.episodes,
                keep_position=older,
                today=saved if older else imported,
                full=item.full,
                partial=item.partial,
            )
            getattr(result, outcome.kind).append(name)
    return result


def _saved_date(row: Mapping[str, Any] | None) -> date | None:
    """A saved row's Last Watched as a date (None: no row, blank, or unreadable)."""
    try:
        return date.fromisoformat(str((row or {}).get("Last Watched") or "").strip())
    except ValueError:
        return None


def import_summary(result: ImportResult) -> str:
    lines = [
        f"{len(result.added)} added, {len(result.updated)} updated, {len(result.unchanged)} already up to date"
        + (f", {len(result.skipped)} skipped" if result.skipped else "")
        + (f", {len(result.failed)} failed" if result.failed else "")
        + "."
    ]
    lines += [f"Failed — {label}: {error}" for label, error in result.failed]
    if result.skipped:
        lines.append("Skipped: " + ", ".join(result.skipped))
    return "\n".join(lines)
