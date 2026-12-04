# csv-generator Specification

## Purpose

The CSV generator (`series-search.py`) searches TMDB and writes the library CSV the dashboard reads; this capability covers how it adds, updates and maintains rows.
## Requirements
### Requirement: Updating a show moves it to the end
When the generator saves changes to a show already in the CSV, it SHALL move that row to the end of the file, so the library's row order keeps reflecting watch order. When the user chooses to keep the position, the row SHALL be updated where it is. Other rows SHALL keep their relative order.

#### Scenario: New season of an old show
- **WHEN** the user adds season 4 to a show saved earlier in the file
- **THEN** that show's row is the last row of the CSV and the dashboard lists it first under Recently Watched

#### Scenario: Metadata-only fix
- **WHEN** the user saves a show with "Keep position" selected
- **THEN** the row stays at its current position

### Requirement: Refresh every show's TMDB details
The generator SHALL offer a refresh of all saved shows that re-fetches each show's TMDB details and updates only TMDB-sourced fields. It SHALL NOT change watched seasons, watched episodes, watched runtime or the order of rows. It SHALL write the CSV once, after all fetches, and SHALL report how many rows changed, how many shows changed status (for example to Ended) and how many gained episodes. A show whose fetch fails SHALL be reported and left unchanged. Popularity and vote count, which change on almost every fetch, SHALL be updated only together with another changed TMDB field of the same row and SHALL NOT by themselves count a row as changed or cause a write.

#### Scenario: A show ended
- **WHEN** a saved "Returning Series" is now "Ended" on TMDB and the user refreshes all
- **THEN** its status becomes Ended, its watched fields and position are unchanged, and the summary counts it as now Ended

#### Scenario: A fetch fails
- **WHEN** one show's details can't be fetched
- **THEN** that row is unchanged, the summary names it, and the other rows are still refreshed

#### Scenario: Only popularity changed
- **WHEN** a refresh finds that only the popularity and vote count of every show changed
- **THEN** the CSV is not written and the summary says everything is up to date

### Requirement: Search results show saved shows
The generator's search results SHALL mark each show that is already in the CSV, with the seasons watched as compressed ranges (for example "✓ S1–S3, S5"). The mark SHALL update when the user saves a show from the results.

#### Scenario: Saved show in results
- **WHEN** the user searches and a result is already saved with seasons 1, 2, 3 and 5
- **THEN** its row shows "✓ S1–S3, S5"

#### Scenario: Saving updates the mark
- **WHEN** the user saves a new show from the results
- **THEN** its row shows the saved mark without searching again

### Requirement: TMDB credentials from the environment
The generator SHALL read TMDB credentials only from the environment: a v4 read token or a v3 API key. When a read token is set it SHALL be sent in the request header and SHALL NOT appear in request URLs. Neither credential SHALL appear in any output, log or error message. With neither set, the generator SHALL exit with a message naming both variables.

#### Scenario: Read token
- **WHEN** only the read token is set
- **THEN** requests carry it in the authorization header and no URL contains it

#### Scenario: Error text
- **WHEN** a request fails while a credential is configured
- **THEN** the error shown contains neither the token nor the key

### Requirement: Backups before every save
Before replacing the CSV, the generator SHALL keep a timestamped copy of the current file, keeping only the most recent ten. The user SHALL be able to undo the last save, which restores the newest copy after backing up the current file. Backups SHALL NOT be published with the dashboard.

#### Scenario: Wrong save undone
- **WHEN** the user saves a change and then chooses Undo last save
- **THEN** the CSV is exactly as it was before that save

#### Scenario: Only recent backups kept
- **WHEN** an eleventh backup is written
- **THEN** the oldest backup is removed

#### Scenario: Not published
- **WHEN** the dashboard is built for production
- **THEN** no backup file is part of the build output
