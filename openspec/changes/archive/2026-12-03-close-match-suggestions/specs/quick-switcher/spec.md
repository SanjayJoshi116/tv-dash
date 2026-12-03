## ADDED Requirements

### Requirement: Close match on a typo
When the quick switcher's text matches no show name but is close to one, its results SHALL end with that show offered as "Did you mean <name>?", which opens the show when chosen.

#### Scenario: Misspelled title
- **WHEN** the user types "brekaing bad" in the quick switcher
- **THEN** the results end with "Did you mean Breaking Bad?"
