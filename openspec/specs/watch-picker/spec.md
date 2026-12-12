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

### Requirement: Time budget
The picker SHALL offer a time budget: Any time (the default), 30 minutes, 1 hour or An evening (3 hours). The budget SHALL apply only while the dialog is open and SHALL NOT be saved. With Any time the suggestion SHALL be drawn exactly as without the control. With a budget set, among otherwise equal candidates: a show whose episode runtime is at most the budget SHALL be more likely than a show with an unknown runtime, which SHALL be more likely than a show whose episode runtime exceeds the budget; and a fitting show whose remaining unwatched time is known and at most the budget SHALL be more likely than a fitting show with more left. The budget SHALL NOT remove any candidate. Changing the budget SHALL produce a new suggestion.

#### Scenario: Default budget
- **WHEN** the dialog opens
- **THEN** the budget is Any time and the suggestion is drawn as before

#### Scenario: Short evening prefers short episodes
- **WHEN** the budget is 30 minutes and the candidates are a show with 25-minute episodes and an otherwise equal show with 60-minute episodes
- **THEN** the 25-minute show is more likely to be suggested than the 60-minute one, and the 60-minute one can still be suggested

#### Scenario: Unknown runtime is not excluded
- **WHEN** the budget is 1 hour and a candidate's episode runtime is unknown
- **THEN** that candidate can still be suggested, less likely than a fitting show and more likely than one whose episodes are longer than an hour

#### Scenario: Something to finish tonight
- **WHEN** the budget is An evening and two otherwise equal 45-minute shows have 2 and 40 episodes left
- **THEN** the show with 2 episodes left is more likely to be suggested

#### Scenario: Budget not kept
- **WHEN** the user sets 30 minutes, closes the dialog and opens it again
- **THEN** the budget is Any time

### Requirement: Time budget fits a phone
On a phone-width screen the time budget control SHALL label its options "Any", "30m", "1h" and "Evening", so each fits its segment on one line; wider screens SHALL keep "Any time", "30m", "1h" and "An evening". The options, their order and their meaning SHALL be the same on every width.

#### Scenario: Phone
- **WHEN** the picker opens on a 360 px wide screen
- **THEN** the time control reads Any · 30m · 1h · Evening, and Evening means 3 hours

#### Scenario: Desktop
- **WHEN** the picker opens on a 1280 px wide screen
- **THEN** the time control reads Any time · 30m · 1h · An evening

