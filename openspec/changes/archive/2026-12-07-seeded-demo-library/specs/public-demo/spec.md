## ADDED Requirements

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
