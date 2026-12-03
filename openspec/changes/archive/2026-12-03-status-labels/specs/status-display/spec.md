## ADDED Requirements

### Requirement: One word per status
Every place that badges a show's airing status SHALL use the same short word for it. A Returning Series SHALL be badged "Airing" on show cards and in Dashboard Continue Watching. No badge SHALL claim new episodes are available.

#### Scenario: Grid card
- **WHEN** the Shows grid lists a Returning Series
- **THEN** its card shows an "Airing" badge

#### Scenario: Continue Watching
- **WHEN** Dashboard Continue Watching lists an unfinished Returning Series
- **THEN** its row shows an "Airing" tag and no "New eps" tag

#### Scenario: Unknown status
- **WHEN** a show's status is "Hiatus" (not a known TMDB status)
- **THEN** any place that names its status shows "Hiatus"

### Requirement: Status badge text is readable
Text on a solid status-colored badge SHALL have a contrast ratio of at least 4.5:1 against the badge color.

#### Scenario: Airing badge
- **WHEN** a Returning Series card shows its "Airing" badge
- **THEN** the badge text meets 4.5:1 against the badge's green
