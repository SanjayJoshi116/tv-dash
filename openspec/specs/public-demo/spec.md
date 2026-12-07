# public-demo Specification

## Purpose

A public demo of the dashboard built from synthetic data, so the project can be tried without anyone's personal library.
## Requirements
### Requirement: Demo site uses synthetic data only
The published demo SHALL load a synthetic library generated for the demo and SHALL NOT contain the owner's library file. It SHALL be served under its sub-path with working deep links and the offline features of a production build.

#### Scenario: Visiting the demo
- **WHEN** someone opens the demo URL
- **THEN** the dashboard loads the synthetic library

#### Scenario: Private data never deployed
- **WHEN** the demo is built in CI
- **THEN** the build output's library file is the synthetic one, regardless of any local library file

#### Scenario: Own file
- **WHEN** a visitor opens their own CSV from the Data panel
- **THEN** it is used for that visit as on any other deployment

### Requirement: Demo library loads cleanly
The published demo's synthetic library SHALL load without any skipped record or notice, and SHALL include at least one show of every known status and of every progress state (not started, in progress, completed). The demo build SHALL fail rather than publish a library that loads with warnings.

#### Scenario: First visit
- **WHEN** someone opens the demo URL for the first time
- **THEN** the shows load and no data warning banner is shown

#### Scenario: Statuses and progress covered
- **WHEN** the demo library is loaded
- **THEN** every known status and every progress state has at least one show

#### Scenario: A library with warnings is not published
- **WHEN** the demo build's synthetic library would load with a skipped record or a notice
- **THEN** the build fails and names the problem

### Requirement: Demo library looks like a real one
The published demo's synthetic library SHALL hold at least 120 shows with fictional titles and people, spread over several genres, decades, networks, languages and statuses, with a watch order whose most recent shows carry Last Watched dates and with some seasons in progress. It SHALL contain no data copied from a real show. It SHALL be identical on every build.

#### Scenario: Charts and lists are populated
- **WHEN** someone opens the demo's Dashboard and Statistics
- **THEN** the charts, Continue Watching and the insights show a varied library rather than a handful of shows

#### Scenario: Same library every build
- **WHEN** the demo is built twice from the same source
- **THEN** both builds publish byte-identical library files

#### Scenario: Recent shows are dated
- **WHEN** the demo library is loaded
- **THEN** the most recently watched shows have Last Watched dates that do not decrease in watch order, and older shows may have none
