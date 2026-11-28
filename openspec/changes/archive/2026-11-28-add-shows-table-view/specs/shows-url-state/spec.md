## ADDED Requirements

### Requirement: Sort direction is part of the URL
The Shows URL SHALL carry the sort direction when it differs from the sort's default direction. An unknown direction SHALL fall back to the default and be removed from the URL without adding a history entry. The Grid / Table view choice SHALL NOT be part of the URL.

#### Scenario: Shared ascending sort
- **WHEN** the user opens a Shows URL sorting by year in ascending direction
- **THEN** the oldest shows are listed first

#### Scenario: Unknown direction
- **WHEN** the user opens a Shows URL with an unrecognized direction
- **THEN** the sort's default direction is used and the direction is removed from the URL
