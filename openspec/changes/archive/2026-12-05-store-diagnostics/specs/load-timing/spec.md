## ADDED Requirements

### Requirement: Data diagnostics can be copied
The data panel SHALL offer to copy diagnostics for a bug report: the app version, the browser, the data source kind and state, recent load timings and the last data-loading steps with their outcomes and durations. The copied text SHALL NOT contain any show data, show titles, TV IDs or file names.

#### Scenario: Copy diagnostics
- **WHEN** the user chooses "Copy diagnostics"
- **THEN** the clipboard holds a text with the version, source and recent loading steps, and the app confirms the copy

#### Scenario: Privacy
- **WHEN** the current source is a local file named `my-shows.csv`
- **THEN** the copied text names the source as a local `.csv` file without its name and contains no show data

### Requirement: Loading steps can be logged
With `?debug=store` in the address (or in development), each data-loading step SHALL be logged to the browser console.

#### Scenario: Debug flag
- **WHEN** the app is opened with `?debug=store` and the user refreshes
- **THEN** the console shows the refresh step with its outcome and duration
