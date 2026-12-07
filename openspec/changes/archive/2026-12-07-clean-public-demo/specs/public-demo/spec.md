## ADDED Requirements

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
