## ADDED Requirements

### Requirement: Search suggestions
While the user types in the Shows search field, it SHALL offer suggestions from show names, actors and creators that match the typed text (case- and accent-insensitive), grouped by kind and limited to a few per group. Choosing a suggestion SHALL put its text into the search field (filtering as typing does). Typing SHALL behave as before when no suggestion is chosen, and suggestion text SHALL be displayed as text only.

#### Scenario: Pick an actor
- **WHEN** the user types "cran" and chooses "Bryan Cranston" under Actors
- **THEN** the search field contains "Bryan Cranston" and the list shows that actor's shows

#### Scenario: Keep typing
- **WHEN** suggestions are shown and the user keeps typing without choosing
- **THEN** the field contains exactly what was typed and the list filters as before
