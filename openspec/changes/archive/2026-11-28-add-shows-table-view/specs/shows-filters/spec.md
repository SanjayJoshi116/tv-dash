## ADDED Requirements

### Requirement: Sort direction and progress sorts
Every Shows sort SHALL support ascending and descending direction, selectable next to the sort menu, with each sort's current default as its default direction (newest-watched first, A–Z, highest value first). Shows whose sort value is unknown SHALL be listed last in both directions. The sort options SHALL include progress (share of episodes watched) and episodes watched. The direction SHALL be saved with the other filters; saved filters without a direction SHALL use the default.

#### Scenario: Lowest rated first
- **WHEN** the user sorts by rating and switches the direction to ascending
- **THEN** the lowest-rated shows are listed first and shows with an unknown rating are listed last

#### Scenario: Watch order reversed
- **WHEN** the user picks the "Recently watched" sort with ascending direction
- **THEN** the first-watched show is listed first

#### Scenario: Progress sort
- **WHEN** the user sorts by progress descending
- **THEN** completed shows are listed first and not-started shows last
