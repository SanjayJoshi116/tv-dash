# data-cache Specification

## Purpose
Makes the dashboard open instantly by showing the last successfully loaded data while a newer copy is fetched in the background, and stays usable with that saved data when the fetch fails.
## Requirements
### Requirement: Last loaded data is saved
After every successful load or refresh of the show data, the dashboard SHALL save the loaded CSV in the browser, for this site only, replacing the previous copy. A load that failed SHALL NOT replace the saved copy.

#### Scenario: Saved after a load
- **WHEN** the data loads successfully
- **THEN** a copy of that data is kept in the browser for the next visit

### Requirement: Instant start from the saved copy
When a saved copy exists, the dashboard SHALL show it immediately on start, without the loading skeleton, and SHALL then check for newer data in the background with the same behavior as Refresh data (page and URL kept; newer data replaces the saved one; unchanged data only updates the data age). When no saved copy exists, the dashboard SHALL load as before (skeleton, then data or the error screen).

#### Scenario: Second visit on a slow network
- **WHEN** the user opens the dashboard again and the CSV request takes several seconds
- **THEN** the shows from the previous visit are displayed at once, and the newer data replaces them when it arrives

#### Scenario: First visit
- **WHEN** nothing has been saved yet
- **THEN** the page skeleton is shown until the data loads

### Requirement: Out-of-date notice when the check fails
When the background check after an instant start fails, the dashboard SHALL keep showing the saved data and SHALL show an unobtrusive notice that the data may be out of date, stating when it was saved (e.g. "saved 3 days ago") and offering Retry. A later successful load or refresh SHALL remove the notice. While the browser is offline, the existing offline notice SHALL be shown instead.

#### Scenario: Server down
- **WHEN** the dashboard starts from a copy saved yesterday and the CSV request fails with HTTP 500
- **THEN** yesterday's shows are displayed with a notice "may be out of date — saved 1 day ago" and a Retry action

#### Scenario: Retry succeeds
- **WHEN** the user chooses Retry in the notice and the request succeeds
- **THEN** the new data is shown and the notice disappears

### Requirement: Broken saved copy is discarded
If the saved copy can't be read or no longer parses as a valid CSV, the dashboard SHALL ignore it, delete it, and load normally. Unavailable browser storage SHALL NOT prevent loading.

#### Scenario: Corrupt saved copy
- **WHEN** the saved copy is not a valid CSV
- **THEN** the dashboard loads the data from the network as on a first visit and the corrupt copy is removed

### Requirement: Tabs share a newly saved copy
When one tab saves a new copy of the site's data, other tabs showing the site's data SHALL adopt it from the saved copy without downloading the CSV again, with the same rules as a refresh.

#### Scenario: Refresh in one tab
- **WHEN** tab A refreshes and receives a changed CSV while tab B shows the site's data
- **THEN** tab B shows the new data without its own download
