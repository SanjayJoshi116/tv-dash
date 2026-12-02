## ADDED Requirements

### Requirement: Counts in labels are grouped
Every count shown inside a sentence or label (shows, rows, episodes, matches) SHALL use the same digit grouping as standalone numbers and SHALL use the singular word only for exactly one. Warning texts that are remembered for dismissal SHALL keep their wording.

#### Scenario: Big result count
- **WHEN** a filter leaves 1,234 shows
- **THEN** the result count reads "1,234 shows"

#### Scenario: One episode left
- **WHEN** a show has one episode left
- **THEN** Show Detail reads "1 episode", not "1 episodes"

### Requirement: Watch-time axis matches its tooltip
A chart of per-show watch time SHALL label its axis in the same units as its tooltip and table: whole days at 24 hours or more, whole hours below.

#### Scenario: Long-watched show
- **WHEN** the Top 10 by Watch Time chart's axis reaches 18,720 minutes
- **THEN** the tick reads "13d" and the hovered bar reads "13d 0h"
