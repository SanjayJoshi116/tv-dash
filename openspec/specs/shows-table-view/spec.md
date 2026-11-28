# shows-table-view Specification

## Purpose

Offers a dense, sortable table of shows alongside the poster grid, for comparing many shows at once.

## Requirements

### Requirement: Grid and table views
The Shows page SHALL offer a Grid view and a Table view of the same filtered, sorted and paginated list. The chosen view SHALL be saved and restored on the next visit; the Grid view SHALL be the default. An invalid saved view SHALL fall back to Grid.

#### Scenario: Switch to table
- **WHEN** the user switches to Table view
- **THEN** the same shows as on the current grid page are listed as table rows in the same order

#### Scenario: Remembered view
- **WHEN** the user switches to Table view and later opens the Shows page again
- **THEN** the Table view is shown

### Requirement: Table contents
Each table row SHALL show the poster (or the standard placeholder), name, first-air year, rating, progress as watched / total episodes with a percentage, watch time, status and genres. Unknown values SHALL show `–`. The rating SHALL use the rating tier colors with readable text. The name SHALL be a link that opens the show's detail page.

#### Scenario: Unknown values
- **WHEN** a show's rating and first-air year are unknown
- **THEN** its row shows `–` in both columns

#### Scenario: Open a show
- **WHEN** the user activates a show's name in the table
- **THEN** that show's detail page opens

### Requirement: Column sorting
Sortable column headers SHALL set the list's sort: activating a header sorts by that column, activating it again reverses the direction. The column sort and the sort menu SHALL always agree, and pagination SHALL return to the first page when the sort changes.

#### Scenario: Sort by year ascending
- **WHEN** the user activates the Year header twice
- **THEN** the oldest shows are listed first and the sort menu shows Year with ascending direction

### Requirement: Table fits small screens
The table SHALL never make the page scroll horizontally; wide content SHALL scroll inside the table.

#### Scenario: Phone width
- **WHEN** the Table view is shown at 375px width
- **THEN** the page has no horizontal scroll and the table content can be scrolled sideways within its area
