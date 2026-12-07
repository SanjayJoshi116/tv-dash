# watch-dates Specification

## Purpose

When a show was last watched, recorded by the generator and shown by the dashboard, as the first step towards time-based views.
## Requirements
### Requirement: Generator records when a show was last watched
The CSV generator SHALL write the current date as the show's last-watched date whenever it records watched seasons (for a new or a saved show) or changes the season in progress. Saving without either SHALL keep the existing date. A show added with nothing watched SHALL have no date. Rows written before this column existed SHALL keep an empty value until updated.

#### Scenario: Adding a season
- **WHEN** the user adds season 3 to a saved show on 2027-02-01
- **THEN** that row's last-watched date is 2027-02-01

#### Scenario: Adding a show not yet watched
- **WHEN** the user adds a show from the command line without any seasons
- **THEN** that row has no last-watched date

### Requirement: Dashboard reads the date when present
The dashboard SHALL accept CSV files with or without the last-watched column. A missing or empty value SHALL mean unknown; an unreadable value SHALL be treated as unknown and reported as a notice for that record. Show Detail SHALL show the last-watched date when known and nothing when unknown. Exports SHALL include the column.

#### Scenario: Older CSV
- **WHEN** the CSV has no last-watched column
- **THEN** it loads as before with no warning

#### Scenario: Known date
- **WHEN** a show's last-watched date is 2027-02-01
- **THEN** its detail page shows "Last watched Feb 1, 2027"

### Requirement: New episodes on Continue Watching
A Continue Watching entry SHALL be marked "New episodes" when the show's last episode aired after the date it was last watched. When either date is unknown the entry SHALL NOT be marked. The entry's accessible name SHALL include that it has new episodes. When at least one in-progress show that Continue Watching could list (dropped shows excluded) has new episodes, the section header SHALL say how many; when none has, the header SHALL say nothing about it. The count SHALL include shows beyond the section's visible limit.

#### Scenario: Show with new episodes
- **WHEN** an in-progress show was last watched on 2026-03-01 and its last episode aired on 2026-05-10
- **THEN** its Continue Watching entry is marked "New episodes" and its accessible name says so

#### Scenario: Unknown last-watched date
- **WHEN** an in-progress show has no last-watched date
- **THEN** its entry is not marked

#### Scenario: Watched after the last episode
- **WHEN** a show's last episode aired on 2026-05-10 and it was last watched on 2026-05-12
- **THEN** its entry is not marked

#### Scenario: Header count
- **WHEN** three in-progress shows have new episodes and only one of them is among the listed entries
- **THEN** the header says "3 with new episodes"

#### Scenario: None
- **WHEN** no in-progress show has new episodes
- **THEN** the header shows no new-episodes count

