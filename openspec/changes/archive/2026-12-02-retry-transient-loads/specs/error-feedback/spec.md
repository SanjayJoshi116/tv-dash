## ADDED Requirements

### Requirement: Transient load failures are retried
When the full load of the site's CSV fails because the request could not be made or the server returned a 5xx status, the dashboard SHALL retry it automatically up to two more times, about 1 second and then about 3 seconds after the failure, keeping the loading placeholder on screen; the error SHALL be shown only if every attempt fails. A "not found" answer, any other 4xx status, a file that can't be read, and a load that timed out SHALL show their error at once. No automatic retry SHALL happen while the browser reports it is offline. Choosing a different data source, pressing Retry or leaving the dashboard during the wait SHALL cancel the pending retry. Background refreshes SHALL NOT be retried automatically.

#### Scenario: One dropped connection
- **WHEN** the first CSV request fails with a network error and the second succeeds
- **THEN** the shows are displayed and no error screen was shown

#### Scenario: Server keeps failing
- **WHEN** every CSV request returns HTTP 503
- **THEN** three requests are made in total and then the server-error message is shown

#### Scenario: Missing file
- **WHEN** the CSV request returns 404
- **THEN** the "data file not found" error is shown after a single request
