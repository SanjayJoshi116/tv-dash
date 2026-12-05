# error-feedback Specification

## Purpose

Makes data-loading errors explain themselves and recover where possible, and keeps quick loads free of loading-indicator flashes.
## Requirements
### Requirement: Offline data errors
When loading the data fails while the browser reports it is offline, the error message SHALL say "You're offline" and SHALL retry automatically once the browser reports it is online again. Retry SHALL stay available.

#### Scenario: Comes back online
- **WHEN** the data failed to load while offline and the connection returns
- **THEN** loading is retried without user action and the page renders when it succeeds

### Requirement: Error details can be copied
When the browser is online, a data or page error message SHALL offer "Copy details" next to Retry, copying the error title and description as text, with a confirmation (or a failure message if the clipboard is unavailable).

#### Scenario: Copy details
- **WHEN** the data fails with "HTTP 500" and the user chooses Copy details
- **THEN** the clipboard holds the error title and "HTTP 500"

### Requirement: No loading-indicator flash
The generic loading indicator SHALL only become visible if loading is still in progress after 200ms. Page skeletons are not affected.

#### Scenario: Fast load
- **WHEN** loading finishes within 200ms
- **THEN** the generic loading indicator is never shown

### Requirement: Data errors name their cause
When loading the data fails while the browser is online, the error message SHALL name the cause and give a matching hint:
- the CSV was not found (HTTP 404, or the server answered with a web page instead of the CSV — a body starting with `<!doctype html` or `<html`, ignoring leading whitespace, a byte-order mark and letter case): say the data file wasn't found and how to provide it (add `tv_series.csv` to `public/` or run `tools/series-search.py`), and offer "Open a CSV file…";
- another HTTP error: say the server returned an error, with the status code and its standard description when the server sends none (never a trailing colon);
- no answer within the load timeout: say the server didn't respond within 10 seconds and suggest checking the connection;
- the request could not be made: say the server couldn't be reached;
- the file was received but couldn't be read: say the data file couldn't be read, followed by the parser's reason.
"Copy details" SHALL include the cause and, for HTTP errors, the status code; for a web page received instead of the CSV it SHALL say so. Whether a response is a web page SHALL be decided by its content, not by its `Content-Type` alone. Offline errors keep the existing "You're offline" message.

#### Scenario: Missing CSV
- **WHEN** the CSV request returns 404 with an empty status text
- **THEN** the error says the data file wasn't found, mentions `public/` and `tools/series-search.py`, and no text ends in "HTTP 404:"

#### Scenario: Host answers with the app page
- **WHEN** the CSV request returns 200 with the app's `index.html`
- **THEN** the error says the data file wasn't found, offers "Open a CSV file…", and Copy details says the server answered with a web page

#### Scenario: CSV with a wrong content type
- **WHEN** the CSV request returns a valid CSV body labelled `text/html`
- **THEN** the data loads normally

#### Scenario: Slow server
- **WHEN** the CSV request gets no response within 10 seconds
- **THEN** the error says the server didn't respond within 10 seconds and does not suggest the file is missing

#### Scenario: Broken file
- **WHEN** the CSV is missing required columns
- **THEN** the error says the data file couldn't be read and lists the missing columns

#### Scenario: Copy details of a server error
- **WHEN** the CSV request returns HTTP 500 and the user chooses Copy details
- **THEN** the clipboard holds the error title, the cause and "500"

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
