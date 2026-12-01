## ADDED Requirements

### Requirement: Compact filters on phones
Below the small-screen breakpoint, the Shows page SHALL show only the search field, a "Filters" button showing the number of active filters (search excluded), and the active-filter chips above the results. The button SHALL open a drawer containing every other filter, the genre match mode and the sort; changes made there SHALL apply immediately, as on wide screens. Wider screens SHALL keep the current layout.

#### Scenario: Phone layout
- **WHEN** the Shows page is viewed 375px wide
- **THEN** the first show card is visible without scrolling past the filter controls, and a "Filters" button is shown

#### Scenario: Filter in the drawer
- **WHEN** the user opens Filters on a phone and selects the genre Drama
- **THEN** the list shows only Drama shows, the button shows "Filters (1)" and a Drama chip is shown

### Requirement: Result count is announced
The "N of M shows" count SHALL be in a polite live region, so assistive technology announces the new count after a filter change without moving focus.

#### Scenario: Filter change announced
- **WHEN** a screen-reader user selects a genre
- **THEN** the new "N of M shows" count is announced
