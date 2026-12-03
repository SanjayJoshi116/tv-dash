## ADDED Requirements

### Requirement: Suggestions offer a close match on a typo
When the search text matches no show name but is close to one, the suggestion list SHALL offer that show as "Did you mean <name>?", after any other suggestions. Choosing it SHALL open the show. It SHALL NOT appear when some show name matches the text.

#### Scenario: Misspelled title
- **WHEN** the user types "braking bad" and no show name contains it
- **THEN** the suggestions include "Did you mean Breaking Bad?", which opens Breaking Bad

#### Scenario: Exact match present
- **WHEN** the user types "breaking"
- **THEN** no "Did you mean" entry is shown
