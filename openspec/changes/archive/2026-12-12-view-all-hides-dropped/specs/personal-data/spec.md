## MODIFIED Requirements

### Requirement: Mine filter on Shows
The Shows filters SHALL include "Mine" with the options Favorites, Rated by me, Dropped and Not dropped, combined with all other filters, shown as a removable chip and counted in the filter badges. Not dropped SHALL list every show the user has not marked as dropped, including shows with no personal entry.

#### Scenario: Rated by me
- **WHEN** the user selects Mine → Rated by me
- **THEN** only shows with a personal rating are listed and a "Rated by me" chip is shown

#### Scenario: Not dropped
- **WHEN** the library has 10 shows, 2 of them marked dropped and 5 with no personal entry, and the user selects Mine → Not dropped
- **THEN** the 8 shows not marked dropped are listed and a "Not dropped" chip is shown
