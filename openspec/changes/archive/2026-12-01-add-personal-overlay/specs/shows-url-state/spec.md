## ADDED Requirements

### Requirement: Personal filter is part of the URL
The Shows URL SHALL carry the "Mine" filter (favorites, rated by me, or dropped) alongside the other filters, omitted when inactive. An unknown value SHALL fall back to inactive, with the URL corrected without adding a history entry. Selecting or clearing it SHALL add a history entry like the other filters, and saved views SHALL include it.

#### Scenario: Shared favorites view
- **WHEN** the user selects Mine → Favorites on the Shows page
- **THEN** the URL contains the favorites filter and only shows the user marked as favorite are listed

#### Scenario: Unknown value
- **WHEN** the user opens a Shows URL with an unknown Mine value
- **THEN** the Mine filter is inactive and the parameter is removed from the URL
