# library-context Specification

## Purpose

Gives Show Detail's numbers a reference point within the user's own library, and links out to the show's TMDB page for information the data file doesn't hold.

## Requirements

### Requirement: Library ranks on Show Detail
Show Detail SHALL show the show's rank within the library by rating, by watch time and by popularity, as "#N of M", where M counts only shows with a known value and rank 1 is the highest. Shows with equal values SHALL share the same rank. When the show's own value is unknown, its rank SHALL NOT be shown. The raw popularity value SHALL remain available as hover text.

#### Scenario: Rating rank
- **WHEN** a show has the 5th highest rating among 152 shows with a known rating
- **THEN** Show Detail shows "#5 of 152" for rating

#### Scenario: Tie
- **WHEN** two shows have the same highest watch time
- **THEN** both show "#1" for watch time

#### Scenario: Unknown rating
- **WHEN** a show's rating is unknown
- **THEN** the rating shows "–" and no rating rank is shown

### Requirement: Top-of-library highlight
When a show ranks within the top 10% of the library by rating or by watch time, Show Detail SHALL show a highlight saying so (for example "Top 10% rated in your library"). No highlight SHALL be shown for libraries with fewer than 10 shows with a known value.

#### Scenario: Highly rated show
- **WHEN** a show ranks 3rd of 150 by rating
- **THEN** Show Detail shows a "Top 10% rated in your library" highlight

#### Scenario: Small library
- **WHEN** the library has 6 shows with a known rating
- **THEN** no top-10% highlight is shown

### Requirement: Open on TMDB
Show Detail SHALL offer an "Open on TMDB" link to the show's page on themoviedb.org, opening in a new tab without giving the new page access to the dashboard window. The link target SHALL be built only from the fixed TMDB address and the show's numeric ID; no text field from the data SHALL be part of it.

#### Scenario: Open externally
- **WHEN** the user activates "Open on TMDB" for the show with ID 1396
- **THEN** a new tab opens on the TMDB page for TV show 1396 and the dashboard tab stays on Show Detail
