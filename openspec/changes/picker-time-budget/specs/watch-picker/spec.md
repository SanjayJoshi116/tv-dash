## ADDED Requirements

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
