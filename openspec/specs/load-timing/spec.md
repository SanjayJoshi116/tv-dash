# load-timing Specification

## Purpose

Makes the dashboard's data loading measurable, so developers can see how long getting and parsing the CSV takes and compare the different ways data arrives.

## Requirements

### Requirement: Data loads are measured
Every successful data load — the saved copy at start, a full load or background refresh of the site's CSV, an opened local file, and the development demo data — SHALL record a browser performance measure for getting the text and one for parsing it, named with a `tvdash:` prefix and carrying where the data came from and whether the parse ran in the background. A refresh answered "not modified" SHALL record only the request. Loads that fail or are superseded SHALL NOT record measures. Missing browser support for performance measures SHALL NOT affect loading.

#### Scenario: First visit
- **WHEN** the dashboard loads the site's CSV with no saved copy
- **THEN** the browser's performance timeline holds a `tvdash:` fetch measure and a `tvdash:` parse measure for that load, labelled as coming from the network

#### Scenario: Unchanged refresh
- **WHEN** a background refresh is answered "not modified"
- **THEN** a fetch measure is recorded and no parse measure

### Requirement: Start-up milestones are measured
The dashboard SHALL record, once per page load, the time from the start of the page load to the first data being displayed and to the first chart being drawn, as `tvdash:` performance measures.

#### Scenario: Statistics opened directly
- **WHEN** the user opens the Statistics page in a new tab
- **THEN** the performance timeline holds one "data shown" measure and one "first chart" measure

### Requirement: Timing is shown in development only
In development builds, the Refresh data tooltip SHALL include the last load's request and parse durations in milliseconds. Production builds SHALL NOT show timing text.

#### Scenario: Development tooltip
- **WHEN** a developer hovers Refresh data in the development server after the data loaded
- **THEN** the tooltip shows the age of the data and the fetch and parse durations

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

### Requirement: Loading steps can be logged
With `?debug=store` in the address (or in development), each data-loading step SHALL be logged to the browser console.

#### Scenario: Debug flag
- **WHEN** the app is opened with `?debug=store` and the user refreshes
- **THEN** the console shows the refresh step with its outcome and duration
