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
