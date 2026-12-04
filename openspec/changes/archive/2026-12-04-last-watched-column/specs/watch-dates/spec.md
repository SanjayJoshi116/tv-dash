## Purpose

When a show was last watched, recorded by the generator and shown by the dashboard, as the first step towards time-based views.

## ADDED Requirements

### Requirement: Generator records when a show was last watched
The CSV generator SHALL write the current date as the show's last-watched date whenever it adds a show or adds watched seasons to one. Saving without new watched seasons SHALL keep the existing date. Rows written before this column existed SHALL keep an empty value until updated.

#### Scenario: Adding a season
- **WHEN** the user adds season 3 to a saved show on 2027-02-01
- **THEN** that row's last-watched date is 2027-02-01

### Requirement: Dashboard reads the date when present
The dashboard SHALL accept CSV files with or without the last-watched column. A missing or empty value SHALL mean unknown; an unreadable value SHALL be treated as unknown and reported as a notice for that record. Show Detail SHALL show the last-watched date when known and nothing when unknown. Exports SHALL include the column.

#### Scenario: Older CSV
- **WHEN** the CSV has no last-watched column
- **THEN** it loads as before with no warning

#### Scenario: Known date
- **WHEN** a show's last-watched date is 2027-02-01
- **THEN** its detail page shows "Last watched Feb 1, 2027"
