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
- the CSV was not found (HTTP 404): say the data file wasn't found and how to provide it (add `tv_series.csv` to `public/` or run `series-search.py`);
- another HTTP error: say the server returned an error, with the status code and its standard description when the server sends none (never a trailing colon);
- no answer within the load timeout: say the server didn't respond within 10 seconds and suggest checking the connection;
- the request could not be made: say the server couldn't be reached;
- the file was received but couldn't be read: say the data file couldn't be read, followed by the parser's reason.
"Copy details" SHALL include the cause and, for HTTP errors, the status code. Offline errors keep the existing "You're offline" message.

#### Scenario: Missing CSV
- **WHEN** the CSV request returns 404 with an empty status text
- **THEN** the error says the data file wasn't found, mentions `public/` and `series-search.py`, and no text ends in "HTTP 404:"

#### Scenario: Slow server
- **WHEN** the CSV request gets no response within 10 seconds
- **THEN** the error says the server didn't respond within 10 seconds and does not suggest the file is missing

#### Scenario: Broken file
- **WHEN** the CSV is missing required columns
- **THEN** the error says the data file couldn't be read and lists the missing columns

#### Scenario: Copy details of a server error
- **WHEN** the CSV request returns HTTP 500 and the user chooses Copy details
- **THEN** the clipboard holds the error title, the cause and "500"

