## ADDED Requirements

### Requirement: Full loads are revalidated with the server
A full load of the site's CSV — the first visit without a saved copy, and Retry — SHALL ask the server whether the file changed instead of using a browser-cached copy unchecked: an unchanged file MAY be served from the browser's cache after the server confirms it, a changed file SHALL be downloaded. A background refresh that receives a web page instead of the CSV SHALL fail like any other failed refresh (the current data stays).

#### Scenario: Stale heuristic cache
- **WHEN** the browser holds a heuristically cached copy of the CSV, the file on the server has changed, and the dashboard has no saved copy of the data when it is opened (or the user chooses Retry)
- **THEN** the new file's shows are displayed

#### Scenario: Refresh gets the app page
- **WHEN** a background refresh of the CSV is answered with the app's `index.html`
- **THEN** the shows on screen are unchanged and Refresh data reports that the data couldn't be refreshed
