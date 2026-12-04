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
