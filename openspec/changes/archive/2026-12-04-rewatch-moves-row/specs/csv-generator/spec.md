## Purpose

The CSV generator (`series-search.py`) searches TMDB and writes the library CSV the dashboard reads; this capability covers how it adds, updates and maintains rows.

## ADDED Requirements

### Requirement: Updating a show moves it to the end
When the generator saves changes to a show already in the CSV, it SHALL move that row to the end of the file, so the library's row order keeps reflecting watch order. When the user chooses to keep the position, the row SHALL be updated where it is. Other rows SHALL keep their relative order.

#### Scenario: New season of an old show
- **WHEN** the user adds season 4 to a show saved earlier in the file
- **THEN** that show's row is the last row of the CSV and the dashboard lists it first under Recently Watched

#### Scenario: Metadata-only fix
- **WHEN** the user saves a show with "Keep position" selected
- **THEN** the row stays at its current position
