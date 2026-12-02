## ADDED Requirements

### Requirement: Favorites in the picker
Among otherwise equal candidates, a favorite show SHALL be twice as likely to be suggested as a show that isn't a favorite. The picker SHALL offer a "Favorites only" toggle, shown only when at least one candidate is a favorite, that restricts the candidates to favorites, combined with the other restrictions. A suggested favorite SHALL be marked with a heart and its accessible name SHALL say it is a favorite. Dropped shows remain excluded.

#### Scenario: Favorites only
- **WHEN** the user turns on "Favorites only" and one in-progress show is a favorite
- **THEN** that show is suggested and "Pick again" is unavailable

#### Scenario: No favorites among candidates
- **WHEN** none of the current candidates is a favorite
- **THEN** the "Favorites only" toggle is not offered
