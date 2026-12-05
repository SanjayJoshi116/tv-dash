## ADDED Requirements

### Requirement: Search result preview
The generator SHALL show the poster and overview of the selected search result. Posters SHALL only be loaded from the TMDB image host; a missing poster SHALL show a placeholder.

#### Scenario: Selecting a result
- **WHEN** the user selects a search result with a poster
- **THEN** its poster thumbnail and overview are shown next to the results

### Requirement: Keyboard-only flow
The generator SHALL be usable from search to save with the keyboard: Enter runs the search, arrow keys move between results, Enter opens or saves the selected show, and Space toggles the focused season.

#### Scenario: Save without the mouse
- **WHEN** the user types a title, presses Enter, ↓, Enter, Space on season 1 and Enter
- **THEN** the show is saved with season 1 watched
