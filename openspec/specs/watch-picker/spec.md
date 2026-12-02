# watch-picker Specification

## Purpose

Suggests one show to watch next from the user's unfinished shows, so deciding what to watch takes one click.

## Requirements

### Requirement: Suggest an unfinished show
The Dashboard SHALL offer a "What should I watch?" action that suggests one show chosen at random from the shows that are not started or in progress. Completed shows SHALL never be suggested. Higher-rated shows SHALL be more likely to be suggested than lower-rated ones; shows with an unknown rating SHALL be treated as average. The suggestion SHALL show the poster (or placeholder), name, rating, genres, progress and remaining time when known, and offer to open the show.

#### Scenario: Suggestion shown
- **WHEN** the user activates "What should I watch?"
- **THEN** a dialog shows one not-started or in-progress show with an action to open it

#### Scenario: Open the suggestion
- **WHEN** the user activates "Open show" in the dialog
- **THEN** the dialog closes and that show's detail page opens

### Requirement: Narrow the pick
The picker SHALL let the user restrict candidates to in-progress shows, not-started shows, or either (the default), and to one or more genres chosen from those present among the candidates. Changing a restriction SHALL produce a new suggestion from the narrowed pool.

#### Scenario: Continue something
- **WHEN** the user chooses "Continue" and the genre Crime
- **THEN** the suggestion is an in-progress Crime show

### Requirement: Pick again
"Pick again" SHALL suggest a different show than the current one whenever the pool has more than one candidate.

#### Scenario: Re-roll
- **WHEN** the pool has several candidates and the user activates "Pick again"
- **THEN** a different show is suggested

### Requirement: Nothing to suggest
When no show matches, the picker SHALL say so and offer to clear its restrictions, and SHALL NOT show an empty suggestion.

#### Scenario: Everything finished
- **WHEN** every show in the library is completed
- **THEN** the picker says there is nothing left to start or continue

### Requirement: Favorites in the picker
Among otherwise equal candidates, a favorite show SHALL be twice as likely to be suggested as a show that isn't a favorite. The picker SHALL offer a "Favorites only" toggle, shown only when at least one candidate is a favorite, that restricts the candidates to favorites, combined with the other restrictions. A suggested favorite SHALL be marked with a heart and its accessible name SHALL say it is a favorite. Dropped shows remain excluded.

#### Scenario: Favorites only
- **WHEN** the user turns on "Favorites only" and one in-progress show is a favorite
- **THEN** that show is suggested and "Pick again" is unavailable

#### Scenario: No favorites among candidates
- **WHEN** none of the current candidates is a favorite
- **THEN** the "Favorites only" toggle is not offered
