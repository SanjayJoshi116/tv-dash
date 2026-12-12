## MODIFIED Requirements

### Requirement: Data diagnostics can be copied
The data panel SHALL offer to copy diagnostics for a bug report: the app version, the browser, the data source kind and state, recent load timings and the last data-loading steps with their outcomes and durations. Each step SHALL appear once, with one outcome. The copied text SHALL NOT contain any show data, show titles, TV IDs or file names.

#### Scenario: Copy diagnostics
- **WHEN** the user chooses "Copy diagnostics"
- **THEN** the clipboard holds a text with the version, source and recent loading steps, and the app confirms the copy

#### Scenario: Privacy
- **WHEN** the current source is a local file named `my-shows.csv`
- **THEN** the copied text names the source as a local `.csv` file without its name and contains no show data

#### Scenario: Failed refresh
- **WHEN** the user chooses Refresh data and the refresh fails
- **THEN** the copied diagnostics list that refresh once, as failed, with its duration
