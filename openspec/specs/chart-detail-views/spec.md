# chart-detail-views Specification

## Purpose

Gives every Statistics chart an exact, accessible table of its values and a large view for dense charts, and makes chart drill-down reachable from the keyboard.

## Requirements

### Requirement: Chart as table
Every Statistics chart card SHALL offer a "View as table" toggle that replaces the chart with a table of the same rows (label and value columns, in chart order) and a toggle back to the chart. The table SHALL show full names (no truncation) and the values the chart plots. The choice SHALL apply to that card only and SHALL NOT be saved or put in the URL.

#### Scenario: Genres as table
- **WHEN** the user switches the Top Genres card to table view
- **THEN** the card lists each genre with its show count in the same order as the pie, and the pie is not shown

#### Scenario: Back to chart
- **WHEN** the user switches the same card back
- **THEN** the chart is shown again and other cards are unaffected

### Requirement: Keyboard drill-down from the table
On drillable charts, each table row's label SHALL be a link to the same destination a click on that chart element opens (with the current Statistics scope applied the same way). Non-drillable charts (Actors, Creators, Age Ratings) SHALL show plain text labels.

#### Scenario: Keyboard opens a genre
- **WHEN** a keyboard user tabs to "Drama" in the Top Genres table and presses Enter
- **THEN** the Shows page opens filtered to Drama, exactly as clicking the Drama slice does

#### Scenario: Non-drillable labels
- **WHEN** the Top Actors card is in table view
- **THEN** actor names are plain text, not links

### Requirement: Expanded chart
Every Statistics chart card SHALL offer an "Expand" action opening a dialog that shows the same chart at a larger size (most of the viewport height), with the same tooltip, drill-down and table toggle. Closing the dialog (Escape, close button) SHALL return focus to the Expand action. A drill-down from the dialog SHALL close it and navigate. Global keyboard shortcuts SHALL be inactive while the dialog is open.

#### Scenario: Expand the scatter
- **WHEN** the user expands Rating vs Popularity
- **THEN** a dialog shows the scatter chart taller than the card, and hovering a dot shows its tooltip

#### Scenario: Drill-down from the dialog
- **WHEN** the user clicks a dot in the expanded scatter
- **THEN** the dialog closes and that show's page opens

#### Scenario: Escape
- **WHEN** the dialog is open and the user presses Escape
- **THEN** the dialog closes and focus is on the card's Expand action
