## Purpose

Lets anyone use the dashboard with their own CSV file from disk — read only in the browser, never uploaded — and switch back to the site's data, with big files parsed without freezing the page.

## ADDED Requirements

### Requirement: Open a local CSV file
The header SHALL offer a Data control showing the current data source and an "Open CSV file…" action. Choosing a file, or dropping a `.csv` file anywhere on the window, SHALL read it in the browser only (never sent to any server), parse it with the same rules as the site's CSV (including skipped-row warnings) and, on success, replace the displayed data in place, keeping the current URL. While a file is dragged over the window, a drop target SHALL be shown.

#### Scenario: Open from the picker
- **WHEN** the user chooses "Open CSV file…" on the Shows page and selects a valid CSV with 12 shows
- **THEN** the Shows page lists those 12 shows, the URL is unchanged, and the Data control names the file

#### Scenario: Drop a file
- **WHEN** the user drags a CSV file over the window and drops it
- **THEN** a drop target is visible during the drag and the file's shows are displayed after the drop

### Requirement: Unusable files keep the current data
A file that is larger than 20 MB, is not a CSV, or fails with a fatal CSV error (e.g. missing required columns, no valid rows) SHALL NOT replace the current data or the current source; the dashboard SHALL show a message naming the file and the reason.

#### Scenario: Missing columns
- **WHEN** the user opens a CSV that lacks the "TV ID" column
- **THEN** the previous shows stay on screen and a message says the file couldn't be used because of missing columns

### Requirement: The local source is remembered
After a local file is opened successfully, later visits SHALL show that file's data until the user chooses "Use the site's data" or resets saved settings. The Data control SHALL show the file's name, size and when it was opened, and offer "Open again" to load an updated version of a file. Choosing "Use the site's data" SHALL load the site's CSV and forget the local file.

#### Scenario: Reload keeps the file
- **WHEN** the user opened a local file and reloads the page
- **THEN** the local file's shows are displayed, not the site's

#### Scenario: Switch back
- **WHEN** the user chooses "Use the site's data"
- **THEN** the site's CSV is loaded and a reload no longer shows the local file

### Requirement: Missing site data offers a local file
When loading the site's CSV fails because it wasn't found, the error SHALL offer "Open a CSV file…" in addition to Retry.

#### Scenario: Hosted copy without data
- **WHEN** the site has no `tv_series.csv` and the user chooses "Open a CSV file…" from the error
- **THEN** the chosen file's data is displayed

### Requirement: Big files don't freeze the page
Parsing a CSV of 1 MB or more SHALL NOT block the page: the dashboard SHALL stay responsive to input while it is parsed and SHALL show that the file is being loaded. Smaller files and environments that can't parse in the background SHALL parse as before, with the same result.

#### Scenario: Large export
- **WHEN** the user opens a 5 MB CSV
- **THEN** a loading indication is shown, the page still reacts to scrolling and clicks, and the data appears when parsing finishes

### Requirement: Demo data in development
In a development build, opening the app with `?data=demo` SHALL display a bundled synthetic dataset for that visit, without saving it as the source and without fetching the site's CSV. Production builds SHALL ignore the parameter.

#### Scenario: Demo in dev
- **WHEN** a developer opens `/?data=demo` on the dev server
- **THEN** the dashboard shows the demo shows, and opening `/` afterwards shows the usual data

#### Scenario: Production
- **WHEN** a user opens `/?data=demo` on a production build
- **THEN** the site's CSV is loaded as usual
