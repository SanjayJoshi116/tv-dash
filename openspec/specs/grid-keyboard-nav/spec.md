# grid-keyboard-nav Specification

## Purpose

Makes the Shows poster grid a single keyboard stop that can be moved through in two dimensions with the arrow keys.

## Requirements

### Requirement: Grid is one Tab stop
Exactly one card in the Shows grid SHALL be reachable with Tab. Tabbing into the grid SHALL focus the card focused last time, or the first card when the list has changed since (new page, filter or sort).

#### Scenario: Tab past the grid
- **WHEN** the user tabs into the grid and presses Tab again
- **THEN** focus leaves the grid (for example to the pagination) instead of moving to the next card

#### Scenario: Return to the grid
- **WHEN** the user moves to the 7th card, tabs out of the grid and back in
- **THEN** the 7th card is focused

### Requirement: Arrow-key movement
Within the grid, Right / Left SHALL move focus to the next / previous card, Down / Up SHALL move by one row according to the number of columns currently shown, Home / End SHALL move to the first / last card of the current row, and Ctrl+Home / Ctrl+End SHALL move to the first / last card on the page. Movement SHALL stop at the edges rather than wrap. These keys SHALL NOT scroll the page while handled, and SHALL NOT trigger app-wide shortcuts.

#### Scenario: Move down a row
- **WHEN** the grid shows 6 columns, the 2nd card is focused and the user presses Down
- **THEN** the 8th card is focused

#### Scenario: Last row
- **WHEN** a card in the last row is focused and the user presses Down
- **THEN** focus stays on that card

### Requirement: Opening and describing
Enter SHALL open the focused show (cards are links, so link actions such as opening in a new tab also work). Space SHALL NOT be required to open a card. The grid SHALL have an accessible name and a description of the arrow-key navigation that mentions Enter to open.

#### Scenario: Open with Enter
- **WHEN** the user moves to a card with the arrow keys and presses Enter
- **THEN** that show's detail page opens
