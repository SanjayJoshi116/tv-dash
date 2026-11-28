## ADDED Requirements

### Requirement: Statistics can be scoped to a subset of shows
The Statistics page SHALL offer a scope made of genres (with All / Any match mode), status, watch progress and first-air-year range, with the same meaning as the Shows filters. When a scope is active, the summary tiles and every chart SHALL describe only the shows in scope, and the page SHALL state how many of the library's shows are in scope and offer to clear the scope.

#### Scenario: Crime statistics
- **WHEN** the user scopes Statistics to the genre Crime
- **THEN** the tiles and charts describe only Crime shows and the page reads "Statistics for 26 of 159 shows"

#### Scenario: Clear scope
- **WHEN** the user clears the scope
- **THEN** the tiles and charts describe the whole library again

### Requirement: Scope lives in the URL only
The scope SHALL be kept in the Statistics URL together with the chart group, using the same parameter meanings as the Shows URL. Changing the scope SHALL add a history entry. The scope SHALL NOT be saved: opening Statistics without scope parameters SHALL show the whole library. Invalid scope values SHALL be dropped and the URL corrected without adding a history entry.

#### Scenario: Shared scoped view
- **WHEN** the user opens a Statistics URL scoped to In progress with the Ratings group
- **THEN** the Ratings charts for in-progress shows are shown

#### Scenario: Not remembered
- **WHEN** the user scopes Statistics to Comedy, goes to the Dashboard and opens Statistics from the navigation
- **THEN** Statistics shows the whole library

### Requirement: Drill-down keeps the scope
Drilling down from a chart while a scope is active SHALL open the Shows page filtered by both the scope and the clicked element.

#### Scenario: Scoped decade
- **WHEN** Statistics is scoped to Crime and the user clicks the 1990s point
- **THEN** the Shows page lists Crime shows first aired 1990–1999

### Requirement: Empty scope
When no show is in scope, the Statistics page SHALL show an empty state with a way to clear the scope instead of empty charts.

#### Scenario: Nothing in scope
- **WHEN** the scope matches no show
- **THEN** a message and a "Clear scope" action are shown and no charts are rendered
